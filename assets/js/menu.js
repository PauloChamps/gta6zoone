/* GTA6Zoone • menu compartilhado
   Altere MENU para atualizar o cabeçalho no celular e no computador.
   Exemplo de link: ["Título", "pasta/subpasta/"]. Use caminhos a partir
   da raiz do site, sem barra inicial. Não edite os 68 cabeçalhos. */
(() => {
  'use strict';
  const MENU = [
    ['Início', ''],
    ['GTA 6', 'gta-6/'],
    ['Notícias', 'noticias/'],
    ['Mapa', 'mapa/'],
    ['Wiki', [
      ['Visão geral da Wiki', 'wiki/'],
      ['Personagens', 'personagens/'],
      ['Locais', 'locais/'],
      ['Veículos', 'veiculos/'],
      ['Armas', 'armas/'],
      ['Missões', 'missoes/'],
      ['Propriedades', 'propriedades/'],
      ['Atividades', 'atividades/'],
      ['Colecionáveis', 'colecionaveis/'],
      ['Troféus e conquistas', 'trofeus/']
    ]],
    ['Guias', [
      ['Central de guias', 'guias/'],
      ['Iniciantes', 'guias/iniciantes/'],
      ['Dinheiro', 'guias/dinheiro/'],
      ['Missões', 'guias/missoes/'],
      ['Veículos', 'guias/veiculos/'],
      ['Armas', 'guias/armas/'],
      ['Segredos', 'guias/segredos/'],
      ['Easter eggs', 'guias/easter-eggs/'],
      ['Guia 100%', 'guias/guia-100/']
    ]],
    ['Troféus', 'trofeus/'],
    ['Ferramentas', 'ferramentas/'],
    ['Pesquisar', 'buscar/']
  ];
  const REDES = [
    ['Instagram', 'https://www.instagram.com/gta6zoone/'],
    ['YouTube', 'https://www.youtube.com/channel/UCR-PxT2Lt8Pte8I_f_zdtDg']
  ];

  const header = document.querySelector('[data-site-menu]');
  if (!header) return;
  const root = document.documentElement.dataset.root || './';
  const file = location.protocol === 'file:';
  const route = path => root + path + (file ? 'index.html' : '');
  const current = location.pathname.replace(/index\.html$/, '');
  const el = (tag, cls, label, attrs = {}) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (label) node.textContent = label;
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const button = (cls, label, attrs) => el('button', cls, label, {type:'button', ...attrs});
  const link = (label, path) => {
    const a = el('a', '', label, {href:route(path)});
    const target = a.pathname.replace(/index\.html$/, '');
    if (current === target) a.setAttribute('aria-current', 'page');
    else if (path && current.startsWith(target)) a.classList.add('current-section');
    return a;
  };

  const wrap = el('div', 'container header-inner');
  const brand = el('a', 'brand', '', {href:route(''), 'aria-label':'GTA6Zoone — início'});
  brand.append(el('span', 'brand-text', 'GTA6ZOONE'));
  const desktop = el('nav','desktop-nav','',{'aria-label':'Navegação principal'});
  const openButton = button('menu-button','☰',{'data-menu-open':'','aria-controls':'mobile-menu','aria-expanded':'false','aria-label':'Abrir menu'});
  const overlay = el('div','mobile-overlay','',{'aria-hidden':'true'});
  const drawer = el('aside','mobile-menu','',{id:'mobile-menu',role:'dialog','aria-modal':'true','aria-label':'Navegação','aria-hidden':'true',inert:''});
  const head = el('div','mobile-menu-head');
  const closeButton = button('close-menu','×',{'data-menu-close':'','aria-label':'Fechar menu'});
  head.append(el('strong','','GTA6ZOONE'), closeButton);
  const mobile = el('nav','mobile-links','',{'aria-label':'Navegação no celular'});
  const socials = el('div','social-placeholders');
  REDES.forEach(([label,href], i) => {
    if (i) socials.append(' · ');
    socials.append(el('a','',label,{href,target:'_blank',rel:'noopener noreferrer'}));
  });

  let dismiss = null;
  MENU.forEach(([label,path], i) => {
    const title = label.toLocaleUpperCase('pt-BR');
    if (!Array.isArray(path)) {
      desktop.append(link(title, path));
      mobile.append(link(label, path));
      return;
    }
    const group = el('div','dropdown');
    const control = id => ({'aria-expanded':'false','aria-controls':id});
    const toggle = button('',title+' ▾',control('desktop-group-'+i));
    const list = el('div','dropdown-menu','',{id:'desktop-group-'+i,hidden:''});
    const sub = button('submenu-toggle',label+' +',control('mobile-group-'+i));
    const links = el('div','mobile-submenu','',{id:'mobile-group-'+i});
    for (const [name,href] of path) {
      list.append(link(name, href));
      links.append(link(name, href));
    }
    let pinned = false;
    const hide = () => {
      pinned = false;
      list.hidden = true;
      toggle.setAttribute('aria-expanded','false');
      if (dismiss === hide) dismiss = null;
    };
    const show = () => {
      if (dismiss && dismiss !== hide) dismiss();
      dismiss = hide;
      list.hidden = false;
      toggle.setAttribute('aria-expanded','true');
    };
    group.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
    group.addEventListener('pointerleave', () => { if (!pinned && !list.contains(document.activeElement)) hide(); });
    group.addEventListener('focusout', e => { if (!group.contains(e.relatedTarget)) hide(); });
    toggle.addEventListener('click', () => {
      if (pinned) hide();
      else { show(); pinned = true; }
    });
    group.addEventListener('keydown', e => {
      if (e.key === 'Escape') { hide(); toggle.focus(); }
      if (e.key === 'ArrowDown' && e.target === toggle) {
        e.preventDefault(); show(); list.firstElementChild.focus();
      }
    });
    sub.addEventListener('click', () => {
      const active = links.classList.toggle('open');
      sub.setAttribute('aria-expanded', String(active));
      sub.textContent = label + (active ? ' −' : ' +');
    });
    group.append(toggle, list);
    desktop.append(group);
    mobile.append(sub, links);
  });

  document.addEventListener('click', e => { if (!desktop.contains(e.target)) dismiss?.(); });
  const switchDrawer = (open, restore = true) => {
    if (!open && restore) openButton.focus();
    openButton.setAttribute('aria-expanded', String(open));
    drawer.toggleAttribute('inert', !open);
    drawer.setAttribute('aria-hidden', String(!open));
    drawer.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    overlay.classList.toggle('open', open);
    if (open) { drawer.scrollTop = 0; closeButton.focus(); }
  };
  openButton.addEventListener('click', () => switchDrawer(true));
  [overlay,closeButton].forEach(b => b.addEventListener('click', () => switchDrawer(false)));
  drawer.addEventListener('click', e => { if (e.target.closest('a')) switchDrawer(false); });
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Escape') switchDrawer(false);
    if (e.key !== 'Tab') return;
    const nodes = [...drawer.querySelectorAll('a,button')].filter(n => n.getClientRects().length);
    const last = nodes[nodes.length-1];
    if (e.shiftKey && e.target === nodes[0]) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && e.target === last) { e.preventDefault(); nodes[0].focus(); }
  });
  const breakpoint = matchMedia('(min-width:960px)');
  breakpoint.addEventListener('change', () => {
    dismiss?.();
    if (drawer.classList.contains('open')) { switchDrawer(false,false); brand.focus(); }
  });
  wrap.append(brand,desktop,openButton);
  drawer.append(head,mobile,socials);
  header.replaceChildren(wrap);
  header.after(overlay,drawer);
})();
