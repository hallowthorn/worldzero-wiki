/* World//Zero Cosmetic Wiki — static, no build step. Data: data/items.json */
(() => {
'use strict';

const CATS = {
  'Mounts':       { ico: '🐉', c: '#53e3ff', blurb: 'Rideable creatures, vehicles and boards.' },
  'Auras':        { ico: '✨', c: '#9b7bff', blurb: 'Glowing particle effects around your character.' },
  'Weapon Skins': { ico: '⚔️', c: '#ff7a59', blurb: 'Skins for every weapon class.' },
  'Accessories':  { ico: '🎩', c: '#ffcc4d', blurb: 'Hats, wings, tails, masks and more.' },
  'Costumes':     { ico: '👘', c: '#ff5fd2', blurb: 'Full outfits and armor sets.' },
  'Titles':       { ico: '🏷️', c: '#7dffb0', blurb: 'Name tags shown above your head.' },
  'Emotes':       { ico: '💃', c: '#6ea8ff', blurb: 'Dances and animations.' },
  'Booths':       { ico: '🎪', c: '#ffa94d', blurb: 'Trading booth designs.' },
};
const CAT_ORDER = Object.keys(CATS);
const EVENT_COLORS = {
  'Halloween':'#ff8a3d','Holiday':'#4dd2ff','Summer':'#ffd54d','Spring / Valentines':'#ff7ab8','Valentines':'#ff5f8f','Valentine':'#ff5f8f',
  'Spring':'#8cff7a','Grand / Anime':'#c07bff','Guild Battlepass':'#5ee0b5','Guild':'#5ee0b5','Guild Event':'#5ee0b5','Guilds':'#5ee0b5',
  'Cash Shop':'#ffcc4d','Cash Shop (Limited)':'#ffcc4d','Cash Shop (Permanent)':'#ffcc4d','Black Market':'#a0a6c8',
  'Galactic / Alien':'#7b8cff','Alien / Galactic':'#7b8cff','Galactic':'#7b8cff','Superhero':'#ff5a5a','Superhero / Galactic':'#ff6a8a',
  'Special':'#ff5fd2','Exclusive':'#ff5fd2','Crystal Chest Shop':'#53e3ff','Crystal Chest / Nightmare Shop':'#53e3ff','PVP Arena':'#ff7a59','Promo Code':'#7dffb0',
};
const evColor = e => EVENT_COLORS[e] || '#8e95bd';
const catColor = c => (CATS[c] || {}).c || '#53e3ff';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w%#.]+/g, ' ').trim();
const fmt = n => n.toLocaleString('en-US');

let ITEMS = [], BY_KEY = new Map();
const app = $('#app');

/* ---------- data ---------- */
function prep(x) {
  const p = x.p || '';
  x.chance = /%/.test(p) ? parseFloat(p.replace(/[^\d.]/g, '')) : null;
  x.cost = x.chance == null && /\d/.test(p) ? parseFloat(p.replace(/[^\d.]/g, '')) : null;
  x.yr = x.y ? +x.y : 0;
  x._s = norm([x.n, x.id, x.e, x.s, x.h, x.t, x.no].join(' '));
  x._n = norm(x.n); x._id = norm(x.id);
  return x;
}
const thumbSrc = (x, size) => !x.i ? '' : x.i.includes('i.imgur.com') ? `${x.i}${size}.jpg` : x.i;

/* ---------- UI atoms ---------- */
function thumb(x, size = 'm') {
  const c = catColor(x.c);
  // Cards, rows, suggestions: the in-game icon. Item page ('l'): the equipped preview if there is one.
  const preview = size === 'l' ? thumbSrc(x, 'l') : '';
  const src = preview || (x.ic ? `icons/${x.ic}.webp` : thumbSrc(x, size));
  const isIcon = !preview && !!x.ic;
  return `<div class="thumb${src ? ' has-img' : ''}${isIcon ? ' is-icon' : ''}" style="--c:${c}">
    ${src ? `<img loading="lazy" decoding="async" alt="" src="${esc(src)}" onload="this.classList.add('ok')" onerror="this.remove()"><div class="shimmer"></div>` : ''}
    <span class="gly">${CATS[x.c]?.ico || '◆'}</span>
    ${preview && x.ic ? `<img class="mini-ic ok" alt="" src="icons/${x.ic}.webp">` : ''}</div>`;
}
function priceHtml(x) {
  if (x.chance != null) return `<span class="price ch" title="Drop chance">${esc(x.p)}</span>`;
  if (x.cost != null) return `<span class="price" title="Crystals">◆ ${esc(x.p)}</span>`;
  return '';
}
function card(x, i = 0) {
  return `<a class="card" href="#/item/${x.k}" data-k="${x.k}" style="--c:${catColor(x.c)};animation-delay:${Math.min(i, 24) * 22}ms">
    ${x.new ? '<span class="badge-new">NEW</span>' : ''}
    ${thumb(x)}
    <div class="card-body">
      <h3>${esc(x.n)}</h3>
      ${x.id ? `<div class="gid">${esc(x.id)}</div>` : ''}
      <div class="meta">${x.e ? `<span class="tag" style="--c:${evColor(x.e)}">${esc(x.e)}</span>` : `<span>${esc(x.t || x.c)}</span>`}${priceHtml(x)}</div>
    </div></a>`;
}
function row(x, i) {
  return `<a class="row" href="#/item/${x.k}" style="animation-delay:${Math.min(i, 20) * 15}ms">
    ${thumb(x, 's')}
    <div class="nm"><b>${esc(x.n)}</b>${x.id ? `<small>${esc(x.id)}</small>` : ''}</div>
    <div class="mut hide-m">${esc(x.t ? `${x.c} · ${x.t}` : x.c)}</div>
    <div class="mut hide-m">${x.e ? `<span class="tag" style="--c:${evColor(x.e)}">${esc(x.e)}</span>` : '—'}</div>
    <div class="mut hide-m">${esc(x.h || '—')}${x.y ? ` · ${x.y}` : ''}</div>
    <div style="text-align:right">${priceHtml(x) || '<span class="mut">—</span>'}</div></a>`;
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
}
function countUp(el) {
  const end = +el.dataset.n, t0 = performance.now(), dur = 1100;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(end * e)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- sidebar ---------- */
function counts(key, list = ITEMS) {
  const m = new Map(); list.forEach(x => { const v = x[key]; if (v) m.set(v, (m.get(v) || 0) + 1); });
  return [...m].sort((a, b) => b[1] - a[1]);
}
function buildNav() {
  $('#navCats').innerHTML =
    `<a class="nav-link" href="#/" data-r="/"><span class="ico">⌂</span>Home</a>
     <a class="nav-link" href="#/all" data-r="/all"><span class="ico">◈</span>All Items<span class="cnt">${fmt(ITEMS.length)}</span></a>
     <a class="nav-link" href="#/new" data-r="/new"><span class="ico">★</span>Newly Added<span class="cnt">${ITEMS.filter(x => x.new).length}</span></a>` +
    CAT_ORDER.map(c => `<a class="nav-link" href="#/c/${encodeURIComponent(c)}" data-r="/c/${encodeURIComponent(c)}"><span class="ico">${CATS[c].ico}</span>${c}<span class="cnt">${fmt(ITEMS.filter(x => x.c === c).length)}</span></a>`).join('');
  $('#navEvents').innerHTML = counts('e').slice(0, 14).map(([e, n]) =>
    `<a class="nav-link" href="#/event/${encodeURIComponent(e)}" data-r="/event/${encodeURIComponent(e)}"><span class="dot" style="background:${evColor(e)}"></span>${esc(e)}<span class="cnt">${n}</span></a>`).join('');
}
function markNav(path) {
  document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('on', a.dataset.r === path));
}

/* ---------- home ---------- */
function renderHome() {
  const events = counts('e'), years = counts('y');
  const withImg = ITEMS.filter(x => x.i);
  const newest = ITEMS.filter(x => x.new).slice(-12).reverse();
  const featured = shuffle(withImg.filter(x => x.c !== 'Titles')).slice(0, 12);
  app.innerHTML = `<div class="page">
    <section class="hero">
      <div class="eyebrow">World // Zero · Cosmetic Database</div>
      <h1>Every cosmetic,<br><span class="grad">one place.</span></h1>
      <p>Browse, search and filter the full World//Zero catalog: mounts, auras, weapon skins, accessories and more, with where each one comes from and what it costs.</p>
      <div class="stats">
        <div class="stat"><b data-n="${ITEMS.length}">0</b><span>Cosmetics</span></div>
        <div class="stat"><b data-n="${CAT_ORDER.length}">0</b><span>Categories</span></div>
        <div class="stat"><b data-n="${events.length}">0</b><span>Events &amp; groups</span></div>
        <div class="stat"><b data-n="${years.length}">0</b><span>Years covered</span></div>
      </div>
      <div class="hero-cta">
        <a class="btn pri" href="#/all">Browse everything →</a>
        <button class="btn" id="randomBtn">🎲 Random item</button>
      </div>
    </section>

    <section class="sec"><div class="sec-h"><h2>Categories</h2></div>
      <div class="cat-tiles">${CAT_ORDER.map(c => `<a class="tile" href="#/c/${encodeURIComponent(c)}" style="--c:${CATS[c].c}">
        <span class="ico">${CATS[c].ico}</span><b>${c}</b><span>${fmt(ITEMS.filter(x => x.c === c).length)} items · ${CATS[c].blurb}</span></a>`).join('')}</div>
    </section>

    ${newest.length ? `<section class="sec"><div class="sec-h"><h2>Newly added</h2><a href="#/new">See all →</a></div>
      <div class="cards">${newest.map(card).join('')}</div></section>` : ''}

    <section class="sec"><div class="sec-h"><h2>Browse by event</h2></div>
      <div class="chips">${events.map(([e, n]) => `<a class="chip" href="#/event/${encodeURIComponent(e)}" style="--c:${evColor(e)}"><i></i>${esc(e)} <small>${n}</small></a>`).join('')}</div>
    </section>

    <section class="sec"><div class="sec-h"><h2>Browse by source</h2></div>
      <div class="chips">${counts('h').map(([h, n]) => `<a class="chip" href="#/all?h=${encodeURIComponent(h)}"><i></i>${esc(h)} <small>${n}</small></a>`).join('')}</div>
    </section>

    <section class="sec"><div class="sec-h"><h2>Featured</h2><a href="#/all?img=1">Items with previews →</a></div>
      <div class="cards">${featured.map(card).join('')}</div></section>
  </div>`;
  app.querySelectorAll('.stat b').forEach(countUp);
  $('#randomBtn').onclick = () => { const x = ITEMS[Math.floor(Math.random() * ITEMS.length)]; location.hash = `#/item/${x.k}`; };
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- list ---------- */
const SORTS = {
  default: ['Catalog order', null],
  az: ['Name A → Z', (a, b) => a.n.localeCompare(b.n)],
  za: ['Name Z → A', (a, b) => b.n.localeCompare(a.n)],
  new: ['Newest first', (a, b) => b.yr - a.yr],
  old: ['Oldest first', (a, b) => (a.yr || 9999) - (b.yr || 9999)],
  pdesc: ['Price: high → low', (a, b) => (b.cost ?? -1) - (a.cost ?? -1)],
  pasc: ['Price: low → high', (a, b) => (a.cost ?? 1e12) - (b.cost ?? 1e12)],
  rare: ['Rarest drop first', (a, b) => (a.chance ?? 1e9) - (b.chance ?? 1e9)],
};
let listState = null, io = null;

function renderList(scope, params) {
  let base = ITEMS, title = 'All Items', sub = 'Every cosmetic in the catalog.', crumb = 'All Items', color = '#53e3ff';
  if (scope.type === 'cat') { base = ITEMS.filter(x => x.c === scope.v); title = scope.v; sub = CATS[scope.v]?.blurb || ''; crumb = scope.v; color = catColor(scope.v); }
  if (scope.type === 'event') { base = ITEMS.filter(x => x.e === scope.v); title = scope.v; sub = 'Cosmetics from this event or shop group.'; crumb = 'Event'; color = evColor(scope.v); }
  if (scope.type === 'new') { base = ITEMS.filter(x => x.new).reverse(); title = 'Newly Added'; sub = 'Recently added items flagged NEW in the catalog.'; crumb = 'New'; color = '#ff5fd2'; }

  const f = { q: params.get('q') || '', c: params.get('c') || '', t: params.get('t') || '', e: params.get('e') || '', h: params.get('h') || '',
              y: params.get('y') || '', img: params.get('img') === '1', sort: params.get('sort') || 'default', v: params.get('v') || localStorage.getItem('wz-view') || 'grid' };

  const opts = (key, label, list) => {
    const cs = counts(key, list); if (cs.length < 2 && !f[key]) return '';
    if (key === 'y') cs.sort((a, b) => b[0] - a[0]);
    return `<label class="sel${f[key] ? ' act' : ''}"><select data-f="${key}" aria-label="${label}"><option value="">${label}: All</option>
      ${cs.map(([v, n]) => `<option value="${esc(v)}"${v === f[key] ? ' selected' : ''}>${esc(v)} (${n})</option>`).join('')}</select></label>`;
  };

  app.innerHTML = `<div class="page">
    <div class="crumbs"><a href="#/">Home</a><span>›</span><span>${esc(crumb)}</span></div>
    <div class="page-h"><div><h1 style="color:${color}">${scope.type === 'cat' ? CATS[scope.v]?.ico + ' ' : ''}${esc(title)}</h1><p>${esc(sub)}</p></div></div>
    <div class="toolbar" id="tb">
      ${scope.type !== 'cat' ? opts('c', 'Category', base) : ''}
      ${opts('t', 'Type', f.c ? base.filter(x => x.c === f.c) : base)}
      ${scope.type !== 'event' ? opts('e', 'Event', base) : ''}
      ${opts('h', 'How to get', base)}
      ${opts('y', 'Year', base)}
      <label class="tog"><input type="checkbox" data-f="img"${f.img ? ' checked' : ''}> Has preview</label>
      <label class="sel"><select data-f="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}"${k === f.sort ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="tb-right">
        <span class="count" id="cnt"></span>
        <button class="linkbtn" id="clr" hidden>Clear</button>
        <div class="seg"><button data-v="grid" title="Grid" class="${f.v === 'grid' ? 'on' : ''}"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></button><button data-v="list" title="Table" class="${f.v === 'list' ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg></button></div>
      </div>
    </div>
    <div id="results"></div>
    <div class="sentinel" id="sent"></div>
  </div>`;

  const q = norm(f.q);
  let list = base.filter(x =>
    (!f.c || x.c === f.c) && (!f.t || x.t === f.t) && (!f.e || x.e === f.e) && (!f.h || x.h === f.h) &&
    (!f.y || x.y === f.y) && (!f.img || x.i) && (!q || q.split(' ').every(w => x._s.includes(w))));
  if (q && f.sort === 'default') list.sort((a, b) => score(b, q) - score(a, q));
  const cmp = SORTS[f.sort]?.[1]; if (cmp) list = list.slice().sort(cmp);

  $('#cnt').textContent = `${fmt(list.length)} item${list.length === 1 ? '' : 's'}${q ? ` for “${f.q}”` : ''}`;
  const active = ['q', 'c', 't', 'e', 'h', 'y'].some(k => f[k]) || f.img;
  $('#clr').hidden = !active;

  listState = { list, n: 0, view: f.v };
  const res = $('#results');
  if (!list.length) { res.appendChild($('#tplEmpty').content.cloneNode(true)); $('#sent').textContent = ''; }
  else { res.innerHTML = f.v === 'list' ? `<div class="rows"><div class="row head"><span></span><span>Name</span><span class="hide-m">Type</span><span class="hide-m">Event</span><span class="hide-m">How to get</span><span style="text-align:right">Price</span></div></div>` : '<div class="cards"></div>'; more(); }

  const set = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); if (k === 'c') p.delete('t'); go(scopePath(scope), p); };
  $('#tb').addEventListener('change', e => { const k = e.target.dataset.f; if (!k) return; set(k, k === 'img' ? (e.target.checked ? '1' : '') : e.target.value); });
  $('#tb').querySelectorAll('.seg button').forEach(b => b.onclick = () => { localStorage.setItem('wz-view', b.dataset.v); set('v', b.dataset.v); });
  const reset = () => { const p = new URLSearchParams(); if (params.get('v')) p.set('v', params.get('v')); $('#q').value = ''; go(scopePath(scope), p); };
  $('#clr').onclick = reset; res.querySelector('[data-reset]')?.addEventListener('click', reset);

  io?.disconnect();
  io = new IntersectionObserver(es => es[0].isIntersecting && more(), { rootMargin: '800px' });
  io.observe($('#sent'));
}
function more() {
  const s = listState; if (!s || s.n >= s.list.length) return;
  const chunk = s.list.slice(s.n, s.n + 72), host = $('#results').firstElementChild;
  host.insertAdjacentHTML('beforeend', chunk.map((x, i) => s.view === 'list' ? row(x, i) : card(x, i)).join(''));
  s.n += chunk.length;
  $('#sent').textContent = s.n < s.list.length ? 'Loading more…' : (s.list.length > 24 ? `That's all ${fmt(s.list.length)}.` : '');
}
const scopePath = s => s.type === 'cat' ? `/c/${encodeURIComponent(s.v)}` : s.type === 'event' ? `/event/${encodeURIComponent(s.v)}` : s.type === 'new' ? '/new' : '/all';
function go(path, params) { const qs = params && [...params].length ? `?${params}` : ''; location.hash = `#${path}${qs}`; }
function score(x, q) { return (x._n === q ? 100 : 0) + (x._n.startsWith(q) ? 50 : 0) + (x._n.includes(q) ? 25 : 0) + (x._id.includes(q.replace(/ /g, '')) ? 15 : 0); }

/* ---------- item modal ---------- */
const modal = $('#modal'), mcard = $('#modalCard');
let lastBg = '#/';
function openItem(k) {
  const x = BY_KEY.get(k);
  if (!x) { mcard.innerHTML = `<div class="m-info"><h2>Item not found</h2><p class="gid">No cosmetic with this link.</p></div>`; }
  else {
    const rel = ITEMS.filter(o => o !== x && o.c === x.c && ((x.s && o.s === x.s) || (!x.s && x.e && o.e === x.e && o.y === x.y))).slice(0, 10);
    const linkTxt = /imgur\.com\/a\//.test(x.l) ? 'Open preview album' : 'Open full preview';
    const fields = [
      ['Category', `<a href="#/c/${encodeURIComponent(x.c)}">${esc(x.c)}</a>${x.t && x.t !== 'Other' ? ` · ${esc(x.t)}` : ''}`],
      x.e && ['Event / Group', `<a href="#/event/${encodeURIComponent(x.e)}">${esc(x.e)}</a>`],
      x.s && ['Section / Chest', esc(x.s)],
      x.y && ['Year', esc(x.y)],
      x.h && ['How to get', `<a href="#/all?h=${encodeURIComponent(x.h)}">${esc(x.h)}</a>`],
      x.p && [x.chance != null ? 'Drop chance' : 'Price', x.cost != null ? `◆ ${esc(x.p)} Crystals` : esc(x.p)],
      x.no && ['Source / Notes', esc(x.no)],
    ].filter(Boolean);
    mcard.innerHTML = `<button class="icon-btn m-close" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <div class="m-grid">
        <div class="m-media">${thumb(x, 'l')}${x.new ? '<span class="badge-new">NEW</span>' : ''}</div>
        <div class="m-info">
          <div class="eyebrow" style="color:${catColor(x.c)}">${CATS[x.c]?.ico || ''} ${esc(x.c)}</div>
          <h2>${esc(x.n)}</h2>${x.id ? `<div class="gid">${esc(x.id)}</div>` : ''}
          <div class="m-tags">${x.e ? `<span class="tag" style="--c:${evColor(x.e)}">${esc(x.e)}</span>` : ''}${x.h ? `<span class="tag" style="--c:#53e3ff">${esc(x.h)}</span>` : ''}${x.y ? `<span class="tag" style="--c:#9b7bff">${esc(x.y)}</span>` : ''}</div>
          <dl class="infobox">${fields.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
          <div class="m-actions">
            ${x.l ? `<a class="btn pri" href="${esc(x.l)}" target="_blank" rel="noopener">${linkTxt} ↗</a>` : ''}
            <button class="btn" id="copyLink">🔗 Copy link</button>
          </div>
        </div>
      </div>
      ${rel.length ? `<div class="related"><h4>From the same ${x.s ? 'chest / section' : 'event'}</h4><div class="rel">${rel.map(card).join('')}</div></div>` : ''}`;
    $('#copyLink').onclick = () => navigator.clipboard?.writeText(location.href).then(() => toast('Link copied'));
    document.title = `${x.n} · World//Zero Cosmetic Wiki`;
  }
  modal.classList.add('on'); modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden'; mcard.scrollTop = 0;
}
function closeItem(nav = true) {
  if (!modal.classList.contains('on')) return;
  modal.classList.remove('on'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  document.title = 'World//Zero Cosmetic Wiki';
  if (nav) { skipRender = true; location.hash = lastBg; }
}
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeItem(); });

/* ---------- router ---------- */
let skipRender = false, rendered = null;
function route() {
  const raw = location.hash.slice(1) || '/';
  const [path, qs] = raw.split('?'); const params = new URLSearchParams(qs || '');
  const seg = path.split('/').filter(Boolean).map(decodeURIComponent);

  if (seg[0] === 'item') { if (!rendered) { renderHome(); rendered = '#/'; markNav('/'); } openItem(seg[1]); return; }
  const wasOpen = modal.classList.contains('on');
  closeItem(false);
  lastBg = '#' + raw;
  if ((skipRender || wasOpen) && rendered === lastBg) { skipRender = false; return; }
  skipRender = false; rendered = lastBg;

  $('#q').value = params.get('q') || '';
  if (!seg.length) { renderHome(); markNav('/'); }
  else if (seg[0] === 'all') { renderList({ type: 'all' }, params); markNav('/all'); }
  else if (seg[0] === 'new') { renderList({ type: 'new' }, params); markNav('/new'); }
  else if (seg[0] === 'c' && CATS[seg[1]]) { renderList({ type: 'cat', v: seg[1] }, params); markNav(path); }
  else if (seg[0] === 'event') { renderList({ type: 'event', v: seg[1] }, params); markNav('/' + seg.map(encodeURIComponent).join('/')); }
  else { renderHome(); markNav('/'); }
  window.scrollTo({ top: 0, behavior: 'instant' });
  closeMenu();
}

/* ---------- search box ---------- */
const qi = $('#q'), sug = $('#suggest'); let sugIdx = -1, sugList = [];
function suggest() {
  const q = norm(qi.value);
  if (q.length < 2) { sug.classList.remove('on'); return; }
  sugList = ITEMS.filter(x => q.split(' ').every(w => x._s.includes(w))).sort((a, b) => score(b, q) - score(a, q));
  const total = sugList.length; sugList = sugList.slice(0, 7); sugIdx = -1;
  sug.innerHTML = sugList.map((x, i) => `<div class="sug" data-i="${i}">${thumb(x, 's')}<div><b>${esc(x.n)}</b><small>${esc(x.c)}${x.e ? ' · ' + esc(x.e) : ''}${x.id ? ' · ' + esc(x.id) : ''}</small></div></div>`).join('')
    + `<div class="sug-all" data-all>${total ? `See all ${fmt(total)} results →` : 'No matches'}</div>`;
  sug.classList.add('on');
}
function searchAll() { const p = new URLSearchParams(); if (qi.value.trim()) p.set('q', qi.value.trim()); sug.classList.remove('on'); qi.blur(); go('/all', p); }
qi.addEventListener('input', suggest);
qi.addEventListener('focus', suggest);
qi.addEventListener('keydown', e => {
  const items = sug.querySelectorAll('.sug');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((el, i) => el.classList.toggle('act', i === sugIdx)); }
  else if (e.key === 'Enter') { if (sugIdx >= 0 && sugList[sugIdx]) { location.hash = `#/item/${sugList[sugIdx].k}`; sug.classList.remove('on'); qi.blur(); } else searchAll(); }
  else if (e.key === 'Escape') { sug.classList.remove('on'); qi.blur(); }
});
sug.addEventListener('mousedown', e => {
  e.preventDefault();
  const s = e.target.closest('.sug'); if (s) { location.hash = `#/item/${sugList[+s.dataset.i].k}`; sug.classList.remove('on'); qi.blur(); }
  else if (e.target.closest('[data-all]')) searchAll();
});
qi.addEventListener('blur', () => setTimeout(() => sug.classList.remove('on'), 120));
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== qi) { e.preventDefault(); qi.focus(); }
  if (e.key === 'Escape' && modal.classList.contains('on')) closeItem();
});

/* ---------- mobile menu ---------- */
const sb = $('#sidebar'), scrim = $('#scrim');
const closeMenu = () => { sb.classList.remove('on'); scrim.classList.remove('on'); };
$('#menuBtn').onclick = () => { sb.classList.add('on'); scrim.classList.add('on'); };
scrim.onclick = closeMenu;

/* ---------- hover effects: tile glow + card tilt ---------- */
const fine = matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('pointermove', e => {
  if (!fine) return;
  const t = e.target.closest?.('.tile');
  if (t) { const r = t.getBoundingClientRect(); t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`); }
  const c = e.target.closest?.('.cards > .card');
  if (c) { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = `perspective(700px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg) translateY(-4px)`; }
}, { passive: true });
document.addEventListener('pointerout', e => { const c = e.target.closest?.('.cards > .card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });

/* ---------- boot ---------- */
app.innerHTML = `<div class="empty"><div class="empty-glyph">◈</div><p>Loading catalog…</p></div>`;
fetch('data/items.json?t=' + Math.floor(Date.now() / 300000)).then(r => r.json()).then(data => {
  ITEMS = data.map(prep); ITEMS.forEach(x => BY_KEY.set(x.k, x));
  buildNav(); route(); addEventListener('hashchange', route);
}).catch(err => { app.innerHTML = `<div class="empty"><div class="empty-glyph">!</div><p>Couldn't load data/items.json. If you opened index.html directly from disk, run a local server (see README) or view it on GitHub Pages.</p></div>`; console.error(err); });
})();
