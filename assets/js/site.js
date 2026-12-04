function showPublications() {
  const main = document.querySelector('main');
  const panels = [...main.querySelectorAll('.publication-year')];
  const [path, query] = location.hash.split('?');
  const requested = path.split('/').at(-1) || '';
  const year = panels.find(p => p.dataset.year === requested)?.dataset.year ||
    panels.find(p => p.dataset.year === new URLSearchParams(query).get('year'))?.dataset.year || '';
  const previous = main.querySelector('[data-year-tab][aria-current]')?.dataset.yearTab;
  for (const panel of panels) {
    panel.hidden = Boolean(year && panel.dataset.year !== year);
  }
  for (const link of main.querySelectorAll('[data-year-tab]')) {
    if (link.dataset.yearTab === year) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  main.querySelector('.pub-scope').hidden = Boolean(year);
  document.title = 'Selected Publication' + (year ? ' · ' + year : '') + ' | ERL';
  if (previous !== undefined && previous !== year) window.scrollTo(0,0);
  if (previous !== undefined && previous !== year && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const panel of panels.filter(p => !p.hidden)) {
      panel.animate([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});
    }
  }
}


const branches = [...document.querySelectorAll('.nav-branch')];
function fitBranchMenus() {
  const rightEdge = document.querySelector('.site-header').getBoundingClientRect().right;
  for (const branch of branches) {
    const menu = branch.querySelector('.branch-menu');
    const room = Math.floor(rightEdge - menu.getBoundingClientRect().left - 8);
    menu.style.setProperty('--menu-room',room + 'px');
  }
}
fitBranchMenus();
new ResizeObserver(fitBranchMenus).observe(document.querySelector('.site-header'));
function openBranch(active) {
  if (active) fitBranchMenus();
  for (const branch of branches) {
    branch.querySelector('.branch-menu').inert = branch !== active;
    branch.querySelector('button').setAttribute('aria-expanded',String(branch === active));
  }
}
for (const branch of branches) {
  const button = branch.querySelector('button');
  const menu = branch.querySelector('.branch-menu');
  let pinned = false;
  branch.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') {pinned=false; openBranch(branch);} });
  branch.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse' && !pinned && !menu.contains(document.activeElement) && !menu.inert) openBranch(null);
  });
  button.addEventListener('click',event=>{
    const close = !menu.inert && (pinned || event.detail===0);
    pinned = !close;
    openBranch(close ? null : branch);
  });
  branch.addEventListener('focusout',event=>{
    if (!branch.contains(event.relatedTarget) && !menu.inert) { pinned=false; openBranch(null); }
  });
  branch.addEventListener('keydown',event=>{
    if (event.key==='ArrowDown' && !menu.contains(event.target)) {
      event.preventDefault(); openBranch(branch); menu.querySelector('a').focus();
    }
    if (event.key==='Escape' && !menu.inert) {
      event.preventDefault(); pinned=false; openBranch(null); button.focus();
    }
  });
}
document.addEventListener('click',event=>{
  if (!event.target.closest('.nav-branch') || event.target.closest('.nav-branch a')) openBranch(null);
});

const researchTip = document.createElement('div');
researchTip.id = 'research-summary';
researchTip.className = 'research-tip';
researchTip.setAttribute('role','tooltip');
researchTip.hidden = true;
document.body.append(researchTip);
let tipOwner;
let dismissedOwner;

function hideResearchTip() {
  tipOwner?.removeAttribute('aria-describedby');
  tipOwner = undefined;
  researchTip.hidden = true;
}
function placeResearchTip(x,y) {
  const {width,height} = researchTip.getBoundingClientRect();
  const left = x + width + 24 <= innerWidth ? x+14 : x-width-14;
  const top = y + height + 24 <= innerHeight ? y+16 : y-height-16;
  researchTip.style.left = Math.max(10,Math.min(left,innerWidth-width-10))+'px';
  researchTip.style.top = Math.max(10,Math.min(top,innerHeight-height-10))+'px';
}
function showResearchTip(owner,summary,x,y) {
  if (tipOwner !== owner) {
    hideResearchTip();
    tipOwner = owner;
    researchTip.textContent = summary;
    owner.setAttribute('aria-describedby',researchTip.id);
    researchTip.hidden = false;
  }
  placeResearchTip(x,y);
}
function setPortrait(button,open) {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded',String(open));
  panel.inert = !open;
  panel.setAttribute('aria-hidden',String(!open));
  if (open) button.setAttribute('aria-describedby',panel.id);
  else button.removeAttribute('aria-describedby');
}
function enableDetails(root) {
  hideResearchTip();
  for (const button of root.querySelectorAll('.portrait-flip')) {
    const card = button.closest('.portrait-card');
    function openDetails() {
      for (const other of root.querySelectorAll('.portrait-flip[aria-expanded=true]')) {
        if (other!==button) setPortrait(other,false);
      }
      setPortrait(button,true);
    }
    card.addEventListener('pointerenter',event=>{
      if (event.pointerType==='mouse' && matchMedia('(any-hover:hover)').matches) openDetails();
    });
    card.addEventListener('pointerleave',event=>{
      if (event.pointerType==='mouse' && !card.matches(':has(:focus-visible)')) setPortrait(button,false);
    });
    button.addEventListener('click',()=>{
      if (button.getAttribute('aria-expanded')==='true') setPortrait(button,false);
      else openDetails();
    });
    card.querySelector('.portrait-back').addEventListener('click',event=>{
      if (event.target.closest('a') || event.pointerType==='mouse') return;
      button.focus({preventScroll:true});
      setPortrait(button,false);
    });
    card.addEventListener('focusout',event=>{
      if (!card.contains(event.relatedTarget)) setPortrait(button,false);
    });
  }
  for (const owner of root.querySelectorAll('.pub-list a[data-summary]')) {
    const summary = owner.dataset.summary;
    const followPointer = event=>{
      if (event.pointerType==='mouse' && dismissedOwner!==owner) showResearchTip(owner,summary,event.clientX,event.clientY);
    };
    owner.addEventListener('pointerenter',followPointer);
    owner.addEventListener('pointermove',followPointer);
    owner.addEventListener('pointerleave',()=>{
      if (dismissedOwner===owner) dismissedOwner=undefined;
      if (tipOwner===owner) hideResearchTip();
    });
    owner.addEventListener('focus',()=>{
      if (!owner.matches(':focus-visible')) return;
      const box = owner.getBoundingClientRect();
      showResearchTip(owner,summary,box.left,box.bottom);
    });
    owner.addEventListener('blur',()=>{if(tipOwner===owner) hideResearchTip();});
  }
}
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') {
    dismissedOwner = tipOwner;
    hideResearchTip();
    document.querySelectorAll('.portrait-flip[aria-expanded=true]').forEach(b=>{
      if (b.parentElement.contains(document.activeElement)) b.focus({preventScroll:true});
      setPortrait(b,false);
    });
  }
});
window.addEventListener('hashchange',hideResearchTip);
window.addEventListener('scroll',hideResearchTip,{passive:true});
window.addEventListener('resize',hideResearchTip);

const outlet = document.querySelector('#content');
const nav = [...document.querySelectorAll('.main-nav [data-destination]')];
let currentPage;
let transition;
let homeRouteMotion;
let navigationId = 0;
let groupNavObserver;

function fitGroupNavigation(bar) {
  bar.setAttribute('data-labels-measured','');
  const labels = [...bar.querySelectorAll('.group-label-full')];
  function measure() {
    let required = parseFloat(getComputedStyle(bar).columnGap);
    for (const label of labels) {
      const style = getComputedStyle(label.parentElement);
      required += label.getBoundingClientRect().width + parseFloat(style.paddingLeft) +
        parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    }
    bar.toggleAttribute('data-compact',required > bar.getBoundingClientRect().width);
    bar.parentElement.style.setProperty('--roster-nav-height',bar.getBoundingClientRect().height+'px');
  }
  measure();
  groupNavObserver = new ResizeObserver(measure);
  groupNavObserver.observe(bar);
  for (const label of labels) groupNavObserver.observe(label);
}

function showLinkedMember() {
  const slug = new URLSearchParams(location.hash.split('?')[1]).get('member');
  const button = slug && document.getElementById('bio-' + slug)?.closest('.portrait-card')?.querySelector('.portrait-flip');
  for (const other of outlet.querySelectorAll('.portrait-flip[aria-expanded=true]')) {
    if (other !== button) setPortrait(other,false);
  }
  if (!button) return false;
  setPortrait(button,true);
  button.focus({preventScroll:true});
  button.closest('.person').scrollIntoView({block:'center',behavior:'instant'});
  return true;
}

function currentRoster() {
  const path = location.hash.split('?')[0].replace(/^#(?:[AB]\/)?/,'');
  return path === 'group/postgraduates-undergraduates' ? path : 'group/phd';
}

function markRoster(route) {
  for (const link of document.querySelectorAll('.group-page .section-nav a,#menu-group a')) {
    if (link.hash === '#' + route) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}

let rosterScrollFrame;
function stopRosterScroll() {
  cancelAnimationFrame(rosterScrollFrame);
}
function scrollToRoster(section) {
  stopRosterScroll();
  const start = window.scrollY;
  const duration = matchMedia('(prefers-reduced-motion:reduce)').matches ? 120 : 280;
  const started = performance.now();
  function step(now) {
    const progress = Math.min(1,Math.max(0,(now - started) / duration));
    const ease = progress * progress * (3 - 2 * progress);
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop);
    const end = window.scrollY + section.getBoundingClientRect().top - margin;
    window.scrollTo({top:start + (end - start) * ease,behavior:'instant'});
    if (progress < 1) rosterScrollFrame = requestAnimationFrame(step);
  }
  rosterScrollFrame = requestAnimationFrame(step);
}
window.addEventListener('wheel',stopRosterScroll,{passive:true});
window.addEventListener('touchstart',stopRosterScroll,{passive:true});

function goToRoster(smooth) {
  const route = currentRoster();
  const section = outlet.querySelector('.roster-section[data-route="'+route+'"]');
  markRoster(route);
  if (showLinkedMember()) return;
  if (smooth || route !== 'group/phd') {
    section.querySelector('h1').focus({preventScroll:true});
    if (smooth) scrollToRoster(section);
    else section.scrollIntoView({block:'start',behavior:'instant'});
  } else window.scrollTo(0,0);
}

window.addEventListener('scroll',()=>{
  if (currentPage !== 'group') return;
  const sections = [...outlet.querySelectorAll('.roster-section')];
  const navBottom = outlet.querySelector('.section-nav').getBoundingClientRect().bottom;
  const active = sections.filter(section=>section.getBoundingClientRect().top <= navBottom + 40).at(-1) || sections[0];
  markRoster(active.dataset.route);
},{passive:true});
document.addEventListener('click',event=>{
  const link = event.target.closest('a');
  if (currentPage === 'group' && link?.hash.startsWith('#group/') && link.hash === location.hash &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    goToRoster(true);
  }
});

function render(page) {
  const section = page.split('/')[0];
  const focusHeading = outlet.contains(document.activeElement);
  document.body.dataset.page = section;
  const content = document.getElementById('template-' + page).content.cloneNode(true);
  groupNavObserver?.disconnect();
  outlet.replaceChildren(content);
  if (section === 'group') fitGroupNavigation(outlet.querySelector('.section-nav'));
  enableDetails(outlet);
  for (const link of nav) {
    if (link.dataset.destination === section) link.setAttribute('aria-current',link.hash === '#' + page ? 'page' : 'location');
    else link.removeAttribute('aria-current');
  }
  for (const link of document.querySelectorAll('.branch-menu a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.title = outlet.querySelector('h1').textContent + ' | ERL';
  if (page === 'publication') showPublications();
  if (section === 'group') goToRoster(false);
  else {
    if (focusHeading) outlet.querySelector('h1[tabindex]')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  currentPage = page;
}

function transitionHomeRoute(page, id) {
  const outgoing = outlet.querySelector('main').animate([
    {opacity:1, transform:'translateY(0)'},
    {opacity:0.2, transform:'translateY(-6px)'}
  ], {id:'home-route-out', duration:65, easing:'ease-in', fill:'forwards'});
  homeRouteMotion = outgoing;
  outgoing.onfinish = () => {
    if (id !== navigationId) return;
    render(page);
    const incoming = outlet.querySelector('main').animate([
      {opacity:0.2, transform:'translateY(6px)'},
      {opacity:1, transform:'translateY(0)'}
    ], {id:'home-route-in', duration:120, easing:'ease-out'});
    homeRouteMotion = incoming;
    incoming.onfinish = () => {
      if (homeRouteMotion === incoming) homeRouteMotion = undefined;
    };
  };
}

function update() {
  stopRosterScroll();
  const route = location.hash.slice(1).replace(/^[AB]\//,'').split('?')[0];
  const migrated = ['group/phd','group/postgraduates-undergraduates'].includes(route) ? 'group' : ['contact/lab','contact/members'].includes(route) ? 'contact' : route;
  const page = /^publication\/\d{4}$/.test(migrated) ? 'publication' : document.getElementById('template-' + migrated) ? migrated : 'home';
  const id = ++navigationId;
  homeRouteMotion?.cancel();
  homeRouteMotion = undefined;
  if (transition) transition.skipTransition();
  delete document.documentElement.dataset.subpageSlide;
  if (currentPage === page) {
    if (page === 'publication') showPublications();
    if (page === 'group') goToRoster(true);
    return;
  }
  const animate = currentPage && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate && (page === 'home' || currentPage === 'home')) {
    transitionHomeRoute(page,id);
  } else if (animate && document.startViewTransition) {
    const tabs = [...outlet.querySelectorAll('.section-nav a')].map(link => link.hash.slice(1));
    if (tabs.includes(currentPage) && tabs.includes(page)) {
      document.documentElement.dataset.subpageSlide = tabs.indexOf(page) > tabs.indexOf(currentPage) ? 'forward' : 'backward';
    }
    const next = document.startViewTransition(() => { if (id === navigationId) render(page); });
    transition = next;
    next.finished.then(() => {
      if (transition === next) {
        transition = undefined;
        delete document.documentElement.dataset.subpageSlide;
      }
    });
  } else render(page);
}

window.addEventListener('hashchange',update);
document.querySelector('#theme-toggle').addEventListener('click', () => {
  preference = effectiveTheme() === 'dark' ? 'light' : 'dark';
  transitionTheme();
});
applyTheme();
update();
