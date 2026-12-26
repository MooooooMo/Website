// Reads content.txt and draws the page. The first "# " block is you; each one after it is a project.
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const split = s => { const [a, ...b] = s.split('|'); return [a.trim(), b.join('|').trim()]; };
const file = name => /^https?:\/\//i.test(name) ? name : 'files/' + encodeURIComponent(name);

function parse(txt) {
  const blocks = [];
  for (const line of txt.replace(/\r/g, '').split('\n')) {
    if (line.startsWith('//')) continue;
    if (line.startsWith('# ')) { blocks.push({ title: line.slice(2).trim(), subtitle: '', body: '', links: [], media: [] }); continue; }
    const b = blocks.at(-1); if (!b) continue;
    const m = line.match(/^(subtitle|image|video|pdf|link)\s*:\s*(.*)$/i);
    if (!m) { b.body += line + '\n'; continue; }
    const key = m[1].toLowerCase(), [one, two] = split(m[2]);
    if (!one) continue;
    if (key === 'subtitle') b.subtitle = m[2].trim();
    else if (key === 'pdf') b.links.push([two || 'PDF', file(one)]);
    else if (key === 'link') b.links.push([two ? one : one.replace(/^(https?:\/\/|mailto:)/i, ''), two || one]);
    else b.media.push({ key, name: one, caption: two });
  }
  return blocks;
}

function text(b, tag) {
  const d = make('div', { className: 'text' }, make(tag, { textContent: b.title }));
  if (b.subtitle) d.append(make('p', { className: 'sub', textContent: b.subtitle }));
  for (const p of b.body.trim().split(/\n\s*\n/)) if (p.trim()) d.append(make('p', { textContent: p.trim() }));
  const links = b.links.map(([label, to]) => {
    if (/^[^\s@/:]+@[^\s@/]+$/.test(to)) to = 'mailto:' + to;
    else if (!/^(https?:|mailto:|files\/)/i.test(to)) to = 'https://' + to.replace(/^[a-z]+:/i, '');
    return make('a', { href: to, textContent: label });
  });
  if (links.length) d.append(make('div', { className: 'links' }, ...links));
  return d;
}

function media(b) {
  return make('div', { className: 'media' }, ...b.media.map(m => {
    const f = make('figure', { className: m.key === 'video' ? 'wide' : '' });
    const missing = () => { console.warn('Not found in the files folder: ' + m.name); f.remove(); };
    if (m.key === 'video') f.append(make('video', { src: file(m.name), controls: true, playsInline: true, preload: 'metadata', onerror: missing }));
    else f.append(make('img', { src: file(m.name), alt: m.caption || b.title, onerror: missing }));
    if (m.caption) f.append(make('figcaption', { textContent: m.caption }));
    return f;
  }));
}

fetch('content.txt', { cache: 'no-cache' }).then(r => { if (!r.ok) throw r; return r.text(); }).then(t => {
  const [me, ...projects] = parse(t), top = document.getElementById('me'), list = document.getElementById('projects');
  if (me) {
    top.replaceChildren(text(me, 'h1'));
    if (me.media[0]) top.prepend(make('img', { src: file(me.media[0].name), alt: 'Mohamed Elmi', onerror() { this.remove(); } }));
  }
  list.replaceChildren(...projects.map(p => {
    const a = make('article', { className: p.media.length ? '' : 'plain' }, text(p, 'h2'));
    if (p.media.length) a.append(media(p));
    return a;
  }));
  if (!projects.length) list.append(make('p', { className: 'soon', textContent: 'Projects coming soon.' }));
}).catch(() => document.getElementById('projects').append(make('p', { className: 'soon', textContent: 'The projects did not load. Please refresh the page.' })));
