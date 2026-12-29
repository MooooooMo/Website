// Reads content.txt and draws the page. The first "# " block is you; the rest are projects.
const at = id => document.getElementById(id);
const parts = s => s.split('|').map(x => x.trim());
const file = name => /^https?:\/\//i.test(name) ? name : 'files/' + encodeURIComponent(name);

function parse(txt) {
  const blocks = [];
  for (const line of txt.replace(/\r/g, '').split('\n')) {
    if (line.startsWith('//')) continue;
    if (line.startsWith('# ')) { blocks.push({ title: line.slice(2).trim(), subtitle: '', card: '', type: '', tag: '', body: '', links: [], images: [], videos: [], spots: [], versions: [] }); continue; }
    const b = blocks.at(-1); if (!b) continue;
    const m = line.match(/^(subtitle|card|type|tag|featured|demo|image|video|pdf|link|spot|version)\s*:\s*(.*)$/i);
    if (!m) { b.body += line + '\n'; continue; }
    const key = m[1].toLowerCase(), [one, two = '', three = ''] = parts(m[2]);
    if (!one) continue;
    if (key === 'image' || key === 'video') b[key + 's'].push({ src: file(one), caption: two, blank: one.toLowerCase() === 'blank' });
    else if (key === 'pdf') b.links.push([two || 'PDF', file(one)]);
    else if (key === 'link') b.links.push([two ? one : one.replace(/^(https?:\/\/|mailto:)/i, ''), two || one]);
    else if (key === 'version') b.versions.push([one, two]);
    else if (key === 'spot') { const [x, y] = one.split(/[\s,]+/).map(Number); if (x >= 0 && y >= 0) b.spots.push({ x, y, name: two, text: three }); }
    else b[key] = m[2].trim();
  }
  const used = {};
  for (const b of blocks) { const s = b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'; used[s] = (used[s] || 0) + 1; b.id = used[s] > 1 ? s + '-' + used[s] : s; }
  return blocks;
}

// ==text== becomes a mark, which the "What I did" switch lights up
const words = s => s.split(/==(.+?)==/s).map((t, i) => i % 2 ? make('mark', { textContent: t }) : t);
const paras = b => b.body.trim().split(/\n\s*\n/).filter(s => s.trim()).map(s => make('p', {}, ...words(s.trim())));
const address = to => /^[^\s@/:]+@[^\s@/]+$/.test(to) ? 'mailto:' + to : /^(https?:|mailto:|files\/)/i.test(to) ? to : 'https://' + to.replace(/^[a-z]+:/i, '');
const links = b => b.links.length ? [make('div', { className: 'links' }, ...b.links.map(([label, to]) => make('a', { href: address(to), textContent: label })))] : [];
const picture = (m, title) => make('img', { src: m.src, alt: m.caption || title, onload() { this.classList.toggle('tall', this.naturalHeight > this.naturalWidth); }, onerror() { console.warn('Not found: ' + m.src); (this.closest('.shot') || this).remove(); } });
const slot = m => make('div', { className: 'slot', textContent: m.caption || 'Photo' });
const pick = (buttons, b) => buttons.forEach(x => x.setAttribute('aria-pressed', x === b));

function board(p) {
  const say = make('div', { className: 'say' }), tell = s => say.replaceChildren(make('b', { textContent: s.name }), s.text); say.setAttribute('aria-live', 'polite');
  const dots = p.spots.map(s => { const d = make('button', { className: 'dot', ariaLabel: s.name, title: s.name }); d.style.left = s.x + '%'; d.style.top = s.y + '%'; const go = () => { pick(dots, d); tell(s); }; d.addEventListener('click', go); d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(); }); return d; });
  const start = Math.min(3, dots.length - 1); pick(dots, dots[start]); tell(p.spots[start]);
  return [make('div', { className: 'board' }, picture(p.images[0], p.title), ...dots), say];
}

function versions(p) {
  const text = make('p'), row = make('div', { className: 'vers' }); text.setAttribute('aria-live', 'polite');
  const chips = p.versions.map(([name, t]) => { const c = make('button', { className: 'chip', textContent: name }); c.addEventListener('click', () => { pick(chips, c); text.textContent = t; }); return c; });
  chips.forEach((c, i) => { if (i) row.append('→'); row.append(c); }); row.append(text); chips[Math.min(1, chips.length - 1)].click(); return row;
}

function article(p) {
  const stage = make('div', { className: 'stage' }), shots = p.images.map((m, i) => { if (m.blank) return slot(m); const b = make('button', { className: 'shot', ariaLabel: 'Enlarge: ' + (m.caption || p.title) }, picture(m, p.title)); b.addEventListener('click', () => zoom(p, p.images.filter(m => !m.blank).indexOf(m))); return b; });
  let rest = shots;
  if (p.spots.length && p.images[0] && !p.images[0].blank) { stage.append(...board(p)); rest = shots.slice(1); }
  else if (demos[p.demo]) stage.append(demos[p.demo]());
  else if (shots.length) { stage.append(shots[0]); rest = shots.slice(1); }
  if (p.versions.length) stage.append(versions(p));
  stage.append(...p.videos.map(v => v.blank ? slot(v) : make('video', { src: v.src, controls: true, playsInline: true, preload: 'metadata', ariaLabel: v.caption || p.title })));
  if (rest.length) stage.append(make('div', { className: 'shots' }, ...rest));
  return make('article', {}, make('div', {}, make('h2', { textContent: p.title }), ...(p.subtitle ? [make('span', { className: 'pill', textContent: p.subtitle })] : []), ...paras(p), ...links(p)), ...(stage.children.length ? [stage] : []));
}

function card(p) {
  const pic = make('div', { className: 'pic' });
  const m = p.images.find(m => !m.blank);
  pic.append(m ? picture(m, p.title) : slot(p.images[0] || { caption: 'Photo' }));
  return make('a', { className: 'card', href: '#p-' + p.id }, pic, make('h3', { textContent: p.title }), make('p', { textContent: p.card }));
}

function zoom(p, i) {
  const all = p.images.filter(m => !m.blank), box = at('zoom'), n = all.length, m = all[i = (i + n) % n], btn = (t, f) => { const b = make('button', { className: 'chip', textContent: t }); b.addEventListener('click', f); return b; };
  box.replaceChildren(make('figure', {}, make('img', { src: m.src, alt: m.caption || p.title }), make('figcaption', {}, ...(n > 1 ? [btn('Previous', () => zoom(p, i - 1))] : []), m.caption, ...(n > 1 ? [btn('Next', () => zoom(p, i + 1))] : []), btn('Close', () => box.close()))));
  box.onkeydown = e => { if (n > 1 && /^Arrow(Left|Right)$/.test(e.key)) zoom(p, i + (e.key === 'ArrowLeft' ? -1 : 1)); };
  box.onclick = e => { if (/^(IMG|FIGURE)$/.test(e.target.tagName)) box.close(); };
  if (!box.open) box.showModal();
}

let projects = [];
const sheet = at('sheet');
function route() {
  const i = projects.findIndex(p => '#p-' + p.id === location.hash);
  if (i < 0) { if (sheet.open) sheet.close(); return; }
  const go = (t, k) => make('a', { className: 'chip', textContent: t, href: '#p-' + projects[(i + k + projects.length) % projects.length].id, style: 'text-decoration:none' });
  const close = make('button', { className: 'chip', textContent: 'Close' }); close.addEventListener('click', () => sheet.close());
  sheet.replaceChildren(make('div', { className: 'tools' }, close, go('Previous', -1), go('Next', 1)), article(projects[i]));
  if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0;
}
sheet.addEventListener('close', () => { sheet.replaceChildren(); if (location.hash.startsWith('#p-')) try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = 'projects'; } });
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
addEventListener('hashchange', route);
at('mine').addEventListener('click', e => { const on = document.body.classList.toggle('mine'); e.currentTarget.setAttribute('aria-pressed', on); });
at('radio').append(radio());

function grid() {
  const box = make('div', { className: 'grid' }), tags = [...new Set(projects.map(p => p.tag).filter(Boolean))], row = make('div', { className: 'fil', role: 'group', ariaLabel: 'Filter projects' });
  const chips = ['All', ...tags].map(t => { const c = make('button', { className: 'chip', textContent: t }); c.addEventListener('click', () => { pick(chips, c); box.replaceChildren(...projects.filter(p => t === 'All' || p.tag === t).map(card)); }); return c; });
  row.append(...chips); chips[0].click(); return [make('h2', { textContent: 'All projects' }), ...(tags.length > 1 ? [row] : []), box];
}
const list = b => make('div', {}, make('h2', { textContent: b.title }), make('ul', {}, ...b.body.split('\n').filter(l => l.trim()).map(l => { const [when, what = '', where = ''] = parts(l); return make('li', {}, make('span', { textContent: when }), make('span', {}, make('b', { textContent: what }), where)); })));

fetch('content.txt', { cache: 'no-cache' }).then(r => { if (!r.ok) throw r; return r.text(); }).then(t => {
  const [me, ...rest] = parse(t), lists = rest.filter(b => b.type === 'list'), mail = me.links.find(l => l[1].includes('@') && !l[1].includes('/'));
  projects = rest.filter(b => b.type !== 'list');
  at('hello').replaceChildren(make('h1', { textContent: me.title }), ...paras(me), ...links(me));
  at('featured').append(...projects.filter(p => p.featured).map(article));
  at('projects').append(...grid());
  if (lists.length) at('more').append(...lists.map(list)); else at('more').remove();
  at('contact').append(make('h2', { textContent: 'Say hi' }));
  if (mail) { const to = mail[1].replace(/^mailto:/, ''), copy = make('button', { className: 'btn', textContent: 'Copy' }); copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(to); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select it to copy'; } setTimeout(() => copy.textContent = 'Copy', 2500); }); at('contact').append(make('div', { className: 'mail' }, make('a', { href: 'mailto:' + to, textContent: to }), copy)); }
  at('contact').append(...links({ links: me.links.filter(l => l !== mail) }));
  if (location.hash.startsWith('#p-')) route(); else if (location.hash.length > 1) at(location.hash.slice(1))?.scrollIntoView();
}).catch(e => { console.error(e); at('projects').append(make('p', { textContent: 'The projects did not load. Please refresh the page.' })); });
