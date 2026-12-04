const sidebarLayout = matchMedia('(width > 700px)');
const yearColumnLayout = matchMedia('(700px < width < 1536px)');
let previousFilterPosition;
let filterMotion;

function positionPublicationFilters() {
  const filters = document.querySelector('main .pub-filters');
  if (!filters) return;
  const layout = !sidebarLayout.matches ? 'toolbar' : yearColumnLayout.matches ? 'year' : 'side';
  const previous = previousFilterPosition;
  const changed = previous?.element === filters && previous.layout !== layout;
  // Measure the layout position without the offset from an unfinished slide.
  const transform = getComputedStyle(filters).transform;
  const offset = transform === 'none' ? {e:0,f:0} : new DOMMatrixReadOnly(transform);
  const box = filters.getBoundingClientRect();
  const x = box.left - offset.e;
  const y = box.top - offset.f;
  previousFilterPosition = {element:filters,layout,x,y};
  if (!changed) return;
  filterMotion?.cancel();
  if (layout === 'toolbar' || previous.layout === 'toolbar' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  filterMotion = filters.animate([
    {transform:'translate(' + (previous.x + offset.e - x) + 'px,' + (previous.y + offset.f - y) + 'px)',opacity:.85},
    {transform:'none',opacity:1}
  ],{duration:210,easing:'cubic-bezier(.22,.68,.25,1)'});
}
function updateRailYear() {
  if (!yearColumnLayout.matches || document.body.dataset.page !== 'publication') return;
  const rail = document.querySelector('.rail-year');
  const sections = [...document.querySelectorAll('.publication-year:not([hidden])')];
  const top = rail.getBoundingClientRect().top + 4;
  const current = sections.filter(section => section.getBoundingClientRect().top <= top).at(-1) || sections[0];
  const label = current?.dataset.year || '';
  if (rail.textContent !== label) rail.textContent = label;
}
function syncPublicationLayout() {
  if (document.body.dataset.page !== 'publication') return;
  updateRailYear();
  positionPublicationFilters();
}
window.addEventListener('resize',syncPublicationLayout);
window.addEventListener('scroll',syncPublicationLayout,{passive:true});
sidebarLayout.addEventListener('change', () => {
  const button = document.querySelector('.filter-toggle');
  if (button) {
    setFiltersOpen(button,sidebarLayout.matches);
    showPublications();
  }
});

function publicationURL(tab,topics,year) {
  const params = new URLSearchParams();
  for (const topic of topics) params.append('topic',topic);
  if (year && !tab) params.set('year',year);
  return '#publication' + (tab ? '/' + tab : '') + (params.size ? '?' + params : '');
}

function showPublications() {
  const main = document.querySelector('main');
  const [path,query] = location.hash.slice(1).replace(/^[AB]\//,'').split('?');
  const panels = [...main.querySelectorAll('.publication-year')];
  const years = panels.map(panel=>panel.dataset.year);
  const tab = years.find(y=>path==='publication/'+y) || '';
  const previousTab = main.querySelector('[data-year-tab][aria-current]')?.dataset.yearTab;
  const params = new URLSearchParams(query);
  const inputs = [...main.querySelectorAll('[name=topic]')];
  const requested = new Set(params.getAll('topic'));
  for (const input of inputs) input.checked = requested.has(input.value);
  const selected = inputs.filter(input => input.checked);
  const topics = selected.map(input => input.value);
  const yearFilter = !tab && years.includes(params.get('year')) ? params.get('year') : '';
  const year = tab || yearFilter;
  for (const radio of main.querySelectorAll('[name=year]')) radio.checked = radio.value === year;
  if (sidebarLayout.matches) setFiltersOpen(main.querySelector('.filter-toggle'),true);
  main.querySelector('[data-year-filter]').hidden = Boolean(tab) && !sidebarLayout.matches;
  for (const link of main.querySelectorAll('[data-year-tab]')) {
    link.href = publicationURL(link.dataset.yearTab,topics,'');
    if (link.dataset.yearTab === tab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const exact = [], related = [];
  for (const panel of panels) {
    for (const item of panel.querySelectorAll('[data-topics]')) {
      item.hidden = true;
      if (year && panel.dataset.year !== year) continue;
      const tags = item.dataset.topics.split(' ');
      const hits = topics.filter(topic => tags.includes(topic)).length;
      if (hits === topics.length) exact.push(item);
      else if (hits > 0) related.push(item);
    }
  }
  const recommendations = exact.length === 0 && related.length > 0;
  const results = recommendations ? related : exact;
  for (const item of results) item.hidden = false;
  for (const panel of panels) panel.hidden = !panel.querySelector('[data-topics]:not([hidden])');
  const count = results.length;
  const status = [count + (count === 1 ? ' publication' : ' publications')];
  if (topics.length === 1) status.push(selected[0].labels[0].textContent);
  if (topics.length > 1) status.push(topics.length + ' research areas');
  if (year) status.push(year);
  main.querySelector('.pub-status').textContent = recommendations
    ? 'No exact matches. We recommend the following publications (' + count + '):'
    : status.join(' · ');
  main.querySelector('.pub-scope').hidden = Boolean(tab);
  main.querySelector('.pub-empty').hidden = count > 0;
  syncPublicationLayout();
  if (previousTab !== undefined && previousTab !== tab && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const result of main.querySelectorAll('.publication-year:not([hidden]),.pub-empty:not([hidden])')) {
      result.getAnimations().filter(a=>a.id==='year-fade').forEach(a=>a.cancel());
      result.animate([{opacity:0.35},{opacity:1}],{id:'year-fade',duration:180,easing:'ease-out'});
    }
  }
  const resetURL = publicationURL(sidebarLayout.matches ? '' : tab,[],'');
  main.querySelector('.pub-reset').href = resetURL;
  main.querySelector('.filter-reset').onclick = () => { location.hash = resetURL; };
  const active = topics.length + Number(Boolean(yearFilter));
  main.querySelector('.filter-count').textContent = active ? ' (' + active + ')' : '';
  document.title = 'Publications' + (tab ? ' · ' + tab : '') + ' | ERL';
  main.querySelector('.filter-panel').onchange = event => {
    const selectedTopics = inputs.filter(input => input.checked).map(input => input.value);
    const chosenYear = main.querySelector('[name=year]:checked').value;
    location.hash = sidebarLayout.matches && event.target.name === 'year'
      ? publicationURL(chosenYear,selectedTopics,'')
      : publicationURL(tab,selectedTopics,chosenYear);
  };
}

function setFiltersOpen(button, open) {
  button.setAttribute('aria-expanded',String(open));
  document.getElementById(button.getAttribute('aria-controls')).inert = !open;
}
document.addEventListener('click',event=>{
  const button = document.querySelector('.filter-toggle');
  if (!button || sidebarLayout.matches) return;
  if (button.contains(event.target)) setFiltersOpen(button,button.getAttribute('aria-expanded')==='false');
  else if (!event.target.closest('.pub-filters')) setFiltersOpen(button,false);
});
document.addEventListener('keydown',event=>{
  const button = document.querySelector('.filter-toggle[aria-expanded=true]');
  if (event.key==='Escape' && button && !sidebarLayout.matches) {
    setFiltersOpen(button,false);
    button.focus();
  }
});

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
  if (open && !panel.style.backgroundImage) {
    const image = panel.parentElement.querySelector('img');
    panel.style.backgroundImage = 'linear-gradient(125deg,rgba(30,19,39,.86),rgba(30,19,39,.76)),url("'+image.src+'")';
  }
  button.setAttribute('aria-expanded',String(open));
  panel.inert = !open;
  panel.setAttribute('aria-hidden',String(!open));
  if (open) button.setAttribute('aria-describedby',panel.id);
  else button.removeAttribute('aria-describedby');
}
function enableDetails(root) {
  hideResearchTip();
  for (const button of root.querySelectorAll('.portrait-flip')) {
    button.addEventListener('click',()=>{
      for (const other of root.querySelectorAll('.portrait-flip[aria-expanded=true]')) {
        if (other!==button) setPortrait(other,false);
      }
      setPortrait(button,button.getAttribute('aria-expanded')!=='true');
    });
    const card = button.closest('.portrait-card');
    card.querySelector('.portrait-back').addEventListener('click',event=>{
      if (event.target.closest('a')) return;
      button.focus({preventScroll:true});
      setPortrait(button,false);
    });
    card.addEventListener('focusout',event=>{
      if (event.relatedTarget && !card.contains(event.relatedTarget)) setPortrait(button,false);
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
  if (section !== 'group' || !showLinkedMember()) {
    if (focusHeading) outlet.querySelector('h1[tabindex]')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  currentPage = page;
}

function update() {
  const route = location.hash.slice(1).replace(/^[AB]\//,'').split('?')[0];
  const migrated = route === 'group' ? 'group/phd' : route === 'contact' ? 'contact/lab' : route;
  const page = /^publication\/\d{4}$/.test(migrated) ? 'publication' : document.getElementById('template-' + migrated) ? migrated : 'home';
  const id = ++navigationId;
  if (transition) transition.skipTransition();
  delete document.documentElement.dataset.subpageSlide;
  if (currentPage === page) {
    if (page === 'publication') showPublications();
    if (page.startsWith('group/')) showLinkedMember();
    return;
  }
  if (currentPage && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
