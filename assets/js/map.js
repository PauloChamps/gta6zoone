/* Os marcadores ficam em assets/data/mapa.json.
   x e y são percentuais medidos da esquerda e do topo da imagem inteira. */
(async () => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const view = $('.map-viewport'), canvas = $('.map-canvas');
  if (!view || !canvas) return;
  const root = document.documentElement.dataset.root || './';
  const search = $('[data-map-search]'), panel = $('[data-map-detail]');
  const total = $('#map-summary'), list = $('.map-results');
  const normal = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const element = (tag, text, cls = '') => {
    const node = document.createElement(tag);
    node.textContent = text; node.className = cls;
    return node;
  };
  let records;
  try {
    const res = await fetch(root+'assets/data/mapa.json');
    if (!res.ok) throw new Error('Dados indisponíveis');
    records = (await res.json()).filter(p => p.nome && p.id && p.categoria && [p.x,p.y].every(n => Number.isFinite(n) && n>=0 && n<=100));
    if (!records.length) throw new Error('Sem dados');
  } catch {
    total.textContent = 'Para usar os marcadores, abra o site por HTTP ou HTTPS. A imagem e as páginas das regiões continuam disponíveis.';
    return;
  }
  $('#controles-mapa').hidden = false;
  const titles = {locais:'Locais',condados:'Condados',aeroportos:'Aeroportos',armas:'Armas',missoes:'Missões',
    veiculos:'Veículos',propriedades:'Propriedades',atividades:'Atividades',colecionaveis:'Colecionáveis',
    lojas:'Lojas',segredos:'Segredos','easter-eggs':'Easter eggs'};
  const filters = new Map(), active = new Set();
  let selected = null, zoom = 1, cx = .5, cy = .5, start;
  const limit = n => Math.max(.5/zoom,Math.min(1-.5/zoom,n));
  function draw() {
    cx = limit(cx); cy = limit(cy);
    canvas.style.transform = 'translate('+(50-cx*zoom*100)+'%,'+(50-cy*zoom*100)+'%) scale('+zoom+')';
    canvas.style.setProperty('--inverso', 1/zoom);
    view.classList.toggle('ampliado',zoom>1);
    $('[data-zoom-out]').disabled = zoom<=1;
    $('[data-zoom-in]').disabled = zoom>=5;
  }
  function changeZoom(amount) {
    zoom = Math.min(5,Math.max(1,zoom+amount));
    draw();
  }
  $('[data-zoom-in]').onclick = () => changeZoom(.5);
  $('[data-zoom-out]').onclick = () => changeZoom(-.5);
  view.addEventListener('wheel', e => {
    if (!e.shiftKey) return;
    e.preventDefault(); changeZoom(e.deltaY < 0 ? .25 : -.25);
  },{passive:false});
  view.addEventListener('pointerdown', e => {
    if (zoom === 1 || !e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    start = {x:e.clientX,y:e.clientY,cx,cy,id:e.pointerId};
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', e => {
    if (start?.id !== e.pointerId) return;
    cx = start.cx + (start.x-e.clientX)/view.clientWidth/zoom;
    cy = start.cy + (start.y-e.clientY)/view.clientHeight/zoom; draw();
  });
  view.addEventListener('lostpointercapture', () => {start = null;});
  view.addEventListener('keydown', e => {
    const keys = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if (zoom===1 || !Object.hasOwn(keys,e.key)) return;
    e.preventDefault(); cx+=keys[e.key][0]*.15/zoom; cy+=keys[e.key][1]*.15/zoom; draw();
  });
  const pointUrl = p => location.pathname+location.search+(p?'#'+p.id:'');
  function select(p, write = true) {
    selected = p;
    for (const q of records) {
      [q.pin,q.row].forEach(b=>b.setAttribute('aria-pressed',String(p===q)));
    }
    if (!p) {
      panel.replaceChildren(element('h2','Explore Leonida'), element('p','Escolha um ponto na imagem ou na lista. Para ver uma área de perto, use + e arraste o mapa. A letra indica a linha e o número indica a coluna.'));
    } else {
      cx = p.x/100; cy = p.y/100; zoom = Math.max(zoom, 2); draw();
      panel.replaceChildren(element('span',(titles[p.categoria]||p.categoria)+' · '+p.grade,'eyebrow'),
        element('h2',p.nome),element('p',p.descricao));
      if (p.url && /^[a-z0-9/-]+\/index\.html$/.test(p.url)) {
        const a = element('a','Explorar na Wiki →','btn');
        a.href = root + p.url; panel.append(a);
      }
    }
    if (write && location.protocol !== 'file:') history.replaceState(null,'',pointUrl(p));
  }
  function apply() {
    const term = normal(search.value);
    const matches = [];
    for (const p of records) {
      const match = (!active.size || active.has(p.categoria)) && p.terms.includes(term);
      p.pin.hidden = p.row.hidden = !match;
      if (match) matches.push(p);
    }
    for (const [k,b] of filters) {
      const on = active.has(k);
      b.classList.toggle('is-active',on); b.setAttribute('aria-pressed',String(on));
    }
    total.textContent = matches.length ? matches.length+' de '+records.length+' pontos' : 'Nenhum resultado. Remova os filtros ou tente outro nome.';
    if (selected && !matches.includes(selected)) select(null);
    if (term && matches.length === 1) select(matches[0]);
    else if (!selected) { zoom = 1; draw(); }
  }
  for (const p of records) {
    const category = p.categoria;
    if (!filters.has(category)) {
      const b = element('button',titles[category]||category,'filter');
      b.type='button'; b.dataset.mapCategory = category;
      b.onclick = () => {
        if (active.has(category)) active.delete(category); else active.add(category);
        select(null); apply();
      };
      filters.set(category,b); $('#map-filters').append(b);
    }
    p.terms = normal([p.nome,p.grade,p.categoria,titles[p.categoria],p.tags||''].join(' '));
    p.pin = element('button','','map-pin');
    p.pin.style.setProperty('--x',p.x); p.pin.style.setProperty('--y',p.y);
    p.pin.title=p.nome; p.pin.setAttribute('aria-label',p.nome);
    p.row = element('button',p.grade+' · '+p.nome);
    for (const b of [p.pin,p.row]) {
      b.type='button'; b.onclick = () => {
        select(p);
        if (matchMedia('(max-width:849px)').matches) {
          (b===p.pin?panel.parentElement:view).scrollIntoView({block:'nearest'});
        }
      };
    }
    canvas.append(p.pin); list.append(p.row);
  }
  search.oninput = () => { select(null); apply(); };
  function reset(readHash) {
    const target = readHash && records.find(p => p.id===location.hash.slice(1));
    active.clear(); search.value = ''; zoom = 1; select(null,!readHash); apply();
    if (target) { select(target,false); $('#controles-mapa').scrollIntoView(); }
  }
  $('[data-map-reset]').onclick = () => reset(false);
  window.addEventListener('hashchange',()=>reset(true));
  reset(true);
})();
