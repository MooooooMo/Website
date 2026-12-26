// Reads content.txt and draws the page. The first "# " block is you, "type: list" blocks
// go in the two columns near the end, and every other block is a project.
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const at = id => document.getElementById(id);
const split = s => { const [a, ...b] = s.split('|'); return [a.trim(), b.join('|').trim()]; };
const file = name => /^https?:\/\//i.test(name) ? name : 'files/' + encodeURIComponent(name);

function parse(txt) {
  const blocks = [];
  for (const line of txt.replace(/\r/g, '').split('\n')) {
    if (line.startsWith('//')) continue;
    if (line.startsWith('# ')) { blocks.push({ title: line.slice(2).trim(), subtitle: '', card: '', type: '', body: '', links: [], media: [] }); continue; }
    const b = blocks.at(-1); if (!b) continue;
    const m = line.match(/^(subtitle|card|type|image|video|pdf|link)\s*:\s*(.*)$/i);
    if (!m) { b.body += line + '\n'; continue; }
    const key = m[1].toLowerCase(), [one, two] = split(m[2]);
    if (!one) continue;
    if (key === 'image' || key === 'video') b.media.push({ key, name: one, caption: two });
    else if (key === 'pdf') b.links.push([two || 'PDF', file(one)]);
    else if (key === 'link') b.links.push([two ? one : one.replace(/^(https?:\/\/|mailto:)/i, ''), two || one]);
    else b[key] = m[2].trim();
  }
  const used = {};
  for (const b of blocks) { const s = 'p-' + (b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'); used[s] = (used[s] || 0) + 1; b.id = used[s] > 1 ? s + '-' + used[s] : s; }
  return blocks;
}

// a line starting with > is a blank prompt
const para = s => s.startsWith('>') ? make('p', { className: 'ask', textContent: s.replace(/^>\s*/gm, '') }) : make('p', { textContent: s });
const paras = b => b.body.trim().split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).map(para);

const links = b => b.links.length ? [make('div', { className: 'links' }, ...b.links.map(([label, to]) => {
  if (/^[^\s@/:]+@[^\s@/]+$/.test(to)) to = 'mailto:' + to;
  else if (!/^(https?:|mailto:|files\/)/i.test(to)) to = 'https://' + to.replace(/^[a-z]+:/i, '');
  return make('a', { href: to, textContent: label });
}))] : [];

function shot(m, alt) {
  if (m.name.toLowerCase() === 'blank') return make('div', { className: 'slot', textContent: m.caption || 'Photo' });
  if (m.key === 'video') return make('video', { src: file(m.name), controls: true, playsInline: true, preload: 'metadata' });
  return make('img', { src: file(m.name), alt: m.caption || alt, onerror() { this.replaceWith(make('div', { className: 'slot', textContent: 'Not found in files: ' + m.name })); } });
}

const card = p => make('a', { className: 'card', href: '#' + p.id },
  shot(p.media.find(m => m.key === 'image') || { name: 'blank', caption: p.title }, p.title),
  make('h3', { textContent: p.title }), ...(p.card ? [para(p.card)] : []));

function project(p) {
  const a = make('article', { id: p.id, className: p.media.length ? '' : 'plain' }, make('div', {},
    make('h2', { textContent: p.title }), ...(p.subtitle ? [make('span', { className: 'pill', textContent: p.subtitle })] : []), ...paras(p), ...links(p)));
  if (p.media.length) a.append(make('div', { className: 'media' + ((p.media.length - 1) % 3 === 2 ? ' two' : '') }, ...p.media.map(m =>
    make('figure', { className: m.key === 'video' ? 'wide' : '' }, shot(m, p.title), ...(m.caption && m.name.toLowerCase() !== 'blank' ? [make('figcaption', { textContent: m.caption })] : [])))));
  return a;
}

function list(b) {
  return make('div', {}, make('h2', { textContent: b.title }), make('ul', {}, ...b.body.split('\n').filter(l => l.trim()).map(l => {
    const ask = l.trim().startsWith('>'), [when, what = '', where = ''] = l.replace(/^\s*>\s*/, '').split('|').map(x => x.trim());
    return make('li', { className: ask ? 'ask' : '' }, make('span', { textContent: when }), make('span', {}, make('b', { textContent: what }), where));
  })));
}

fetch('content.txt', { cache: 'no-cache' }).then(r => { if (!r.ok) throw r; return r.text(); }).then(t => {
  const [me, ...rest] = parse(t), lists = rest.filter(b => b.type === 'list'), projects = rest.filter(b => b.type !== 'list');
  at('top').replaceChildren(...(me.media[0] ? [shot(me.media[0], 'Mohamed Elmi')] : []), make('div', { className: 'hi' }, make('h1', { textContent: me.title }), ...paras(me), ...links(me)));
  if (projects.length) at('projects').append(make('h2', { textContent: 'Projects' }), make('div', { className: 'grid' }, ...projects.map(card)));
  at('work').append(...projects.map(project));
  at('more').append(...lists.map(list));
  if (!lists.length) { at('more').remove(); document.querySelector('nav [href="#more"]').remove(); }
  at('contact').append(make('span', { textContent: 'Mohamed Elmi' }), ...links(me));
  if (location.hash.length > 1) at(location.hash.slice(1))?.scrollIntoView();
}).catch(() => at('projects').append(make('p', { textContent: 'The page did not load fully. Please refresh.' })));
