// The interactive bits: the radio at the top, the filter slider and the processor race.
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
// draw(ctx, width, height) runs now and again whenever the canvas changes size or theme
function paint(canvas, draw) {
  const go = () => { const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; canvas.width = w * k; canvas.height = h * k; const c = canvas.getContext('2d'); c.scale(k, k); c.ink = getComputedStyle(canvas).color; draw(c, w, h); };
  new ResizeObserver(go).observe(canvas);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', go);
  new MutationObserver(go).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return go;
}
// a colour that follows light and dark mode, readable by canvas
const probe = {};
function colour(name) { const p = probe[name] ??= document.body.appendChild(make('i', { hidden: true, style: `color:var(${name})` })); return getComputedStyle(p).color; }

// On-off keying: the carrier is on for a 1 and off for a 0.
function radio() {
  const box = make('div', { className: 'demo' }), input = make('input', { id: 'message', value: 'hello', maxLength: 8, autocomplete: 'off', ariaLabel: 'Message to send, up to 8 characters' });
  const form = make('form', { className: 'send' }, input, make('button', { className: 'btn', textContent: 'Send' }));
  const canvas = make('canvas'), noise = make('input', { id: 'noise', type: 'range', min: 0, max: 100, value: 12 });
  const got = make('b'), slide = make('label', { className: 'slide', htmlFor: 'noise' }, 'Noise', noise, make('output', { textContent: '' }));
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'The message as bursts of a radio signal');
  box.append(make('h3', { textContent: 'Send me a message by radio' }), form, canvas, slide, make('div', { className: 'got' }, 'I heard:', got),
    make('small', { textContent: 'This is on-off keying, the way our chip talks: signal on is a 1, off is a 0. Turn up the noise and I start mishearing you.' }));
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  let text = '', bits = [], err = [], fuzz = [], start = 0, at = 1, raf = 0;
  const level = () => noise.value / 100;
  const heard = () => { const out = []; for (let i = 0; i < text.length; i++) { let n = 0; for (let b = 0; b < 8; b++) n = n * 2 + (bits[i * 8 + b] + err[i * 8 + b] * level() * .75 > .5 ? 1 : 0); out.push(n > 32 && n < 127 ? String.fromCharCode(n) : n === 32 ? ' ' : '?'); } return out; };
  const draw = paint(canvas, (c, w, h) => {
    const n = bits.length || 1, bw = w / n, mid = h / 2 + 8, A = h / 2 - 32, end = w * at, acc = colour('--acc'), line = colour('--line');
    c.font = '600 14px Inter,system-ui,sans-serif'; c.textAlign = 'center';
    for (let i = 0; i < text.length; i++) { const x = i * 8 * bw; if (i) { c.fillStyle = line; c.fillRect(x, 0, 1, h); } c.fillStyle = c.ink; c.fillText(text[i], x + 4 * bw, 14); }
    c.beginPath(); c.strokeStyle = acc; c.lineWidth = 1.4;
    for (let x = 0; x <= end; x += .5) { const b = Math.min(n - 1, Math.floor(x / bw)), y = (bits[b] || 0) * Math.sin(x * 1.5) * .8 + fuzz[Math.floor(x * 2) % fuzz.length] * level() * .42; c.lineTo(x, mid - Math.max(-1.15, Math.min(1.15, y)) * A); } c.stroke();
    if (bw >= 9) { c.font = '13px Inter,system-ui,sans-serif'; c.fillStyle = c.ink; for (let b = 0; b < n && (b + .5) * bw < end; b++) c.fillText(bits[b], (b + .5) * bw, h - 3); }
    if (at < 1) { c.fillStyle = c.ink; c.fillRect(end, 20, 2, h - 38); }
  });
  const tell = () => { const all = heard(), n = Math.floor(at * text.length + 1e-6); got.replaceChildren(...all.slice(0, n).map((ch, i) => ch === text[i] ? ch : make('i', { textContent: ch }))); };
  const tick = t => { start ||= t; at = Math.min(1, (t - start) / (500 + text.length * 260)); draw(); tell(); if (at < 1) raf = requestAnimationFrame(tick); };
  const send = () => { text = [...input.value].map(ch => ch.charCodeAt(0) < 127 ? ch : '?').join('') || 'hi'; bits = [...text].flatMap(ch => [...ch.charCodeAt(0).toString(2).padStart(8, '0')].map(Number)); err = bits.map(gauss); fuzz = Array.from({ length: 4001 }, gauss); cancelAnimationFrame(raf); start = 0; if (calm) { at = 1; draw(); tell(); } else { at = 0; raf = requestAnimationFrame(tick); } };
  form.addEventListener('submit', e => { e.preventDefault(); send(); });
  noise.addEventListener('input', () => { draw(); tell(); });
  setTimeout(send);
  return box;
}

// First-order low-pass filter, drawn from the three cutoffs in the report.
function filter() {
  const cut = [['On paper', 100], ['With real parts', 89.5], ['After layout', 81.0]], box = make('div', { className: 'demo' }), canvas = make('canvas'), out = make('output');
  const range = make('input', { type: 'range', min: 0, max: 100, value: 64, ariaLabel: 'Signal frequency' }), rows = cut.map(([name], i) => { const o = make('output'), b = make('i'); return { o, b, el: make('div', { className: 'bar' + (i < 2 ? ' dim' : '') }, make('span', { textContent: name + ', ' + cut[i][1].toFixed(i ? 1 : 0) + ' MHz cutoff' }), o, make('div', {}, b)) }; });
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Signal going in and the smaller signal coming out');
  const f = () => 10 ** (range.value / 100 * 3), gain = fc => 1 / Math.hypot(1, f() / fc);
  const draw = paint(canvas, (c, w, h) => {
    const g = gain(81), lag = Math.atan(f() / 81), k = 2 * Math.PI * (1.5 + range.value / 100 * 9) / w, A = h / 2 - 14;
    for (const [amp, ph, col, lw] of [[1, 0, colour('--text'), 1.5], [g, lag, colour('--acc'), 3.5]]) { c.beginPath(); c.strokeStyle = col; c.lineWidth = lw; for (let x = 0; x <= w; x++) c.lineTo(x, h / 2 - amp * A * Math.sin(k * x - ph)); c.stroke(); }
  });
  const go = () => { const v = f(); out.textContent = (v < 10 ? v.toFixed(1) : Math.round(v)) + ' MHz'; rows.forEach((r, i) => { const p = Math.round(gain(cut[i][1]) * 100); r.o.textContent = p + '% gets through'; r.b.style.width = p + '%'; }); draw(); };
  range.addEventListener('input', go);
  box.append(make('h3', { textContent: 'Turn up the frequency' }), canvas, make('label', { className: 'slide' }, 'Signal', range, out), ...rows.map(r => r.el), make('small', { textContent: 'Thin line: signal in. Thick line: what comes out after layout. Ideal first-order curves drawn from my simulated cutoffs.' }));
  go(); return box;
}

// 31 numbers: 155 cycles for the processor's loop, 41 for the accelerator.
function race() {
  const box = make('div', { className: 'demo' }), lanes = [['Processor', 155], ['Accelerator', 41]].map(([name, n], i) => { const o = make('output'), b = make('i'); return { n, o, b, el: make('div', { className: 'bar' + (i ? '' : ' dim') }, make('span', { textContent: name }), o, make('div', {}, b)) }; });
  const btn = make('button', { className: 'btn', textContent: 'Add 31 numbers', style: 'margin-top:18px' }), end = make('small', { role: 'status', textContent: 'The accelerator finished in 3.78 times fewer cycles. Counts are from my report: the processor loop and the accelerator simulation.' });
  const show = c => lanes.forEach(l => { const d = Math.min(c, l.n); l.b.style.width = d / l.n * 100 + '%'; l.o.textContent = d < l.n ? 'cycle ' + d : 'done in ' + l.n + ' cycles'; });
  let raf = 0; btn.addEventListener('click', () => { cancelAnimationFrame(raf); if (calm) return show(155); let t0 = 0; const step = t => { t0 ||= t; const c = Math.min(155, Math.floor((t - t0) / 24)); show(c); if (c < 155) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); });
  show(155); box.append(make('h3', { textContent: 'Race them' }), ...lanes.map(l => l.el), btn, end); return box;
}
const demos = { filter, race };

// Drawings for projects that have no photo yet.
const art = {
  waves: '<svg viewBox="0 0 400 300" aria-hidden="true"><g fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"><path d="M92 112q34 38 0 76M122 86q56 64 0 128M152 60q78 90 0 180"/><path opacity=".45" d="M252 112q-26 38 0 76M226 90q-42 60 0 120"/></g><rect x="44" y="124" width="26" height="52" rx="6" fill="var(--ink)"/><g stroke="var(--ink)" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M318 118v58l-24 62M318 176l28 60M318 126l-32 30M318 126l38-20"/></g><circle cx="318" cy="78" r="20" fill="var(--ink)"/></svg>',
  glove: '<svg viewBox="0 0 400 300" aria-hidden="true"><g stroke="var(--ink)" stroke-width="32" stroke-linecap="round" fill="none"><path d="M150 180V96M188 170V62M226 170V70M264 182V104M136 226l-46-44"/></g><rect x="132" y="150" width="150" height="112" rx="34" fill="var(--ink)"/><g stroke="var(--acc)" stroke-width="7" stroke-linecap="round" fill="none"><path d="M150 188V98M188 184V64M226 184V72M264 188V106M142 226l-50-46"/></g><rect x="172" y="198" width="66" height="40" rx="5" fill="var(--acc)"/></svg>'
};
