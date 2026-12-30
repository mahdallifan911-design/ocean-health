{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const plain = h => new DOMParser().parseFromString(h, 'text/html').body.textContent;
const smooth = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const names = a => a.authors.map(x => x.name).join(', ').replace(/, ([^,]*)$/, ' & $1');
const label = i => `Volume ${i.vol}, No. ${i.no}`, year = i => i.date.slice(-4), esc = t => t.replace(/"/g, '&quot;');
const all = ISSUES.flatMap(i => i.articles.map(a => ({ i, a, id: `${i.id}-${a.n}` })));

/* Covers: photo, title band and issue details */
const cover = i => `<svg class="cov" viewBox="0 0 420 440" role="img" aria-label="Cover of ${label(i)}"><rect width="420" height="440" fill="#1d3f63"/><image href="img/${i.photo}.jpg" y="86" width="420" height="270" preserveAspectRatio="xMidYMid slice"/><g fill="#fff"><text x="22" y="59" font-family="Alegreya,serif" font-size="46">Ocean Health</text><image href="logo.png" x="24" y="378" width="42" height="42" style="filter:brightness(0) invert(1)"/><g font-family="Inter,sans-serif"><text x="78" y="396" font-size="12">Demo issue</text><text x="78" y="413" font-size="12">ISSN 0000-0000</text><g text-anchor="end"><text x="398" y="392" font-size="16" font-weight="600">Volume ${i.vol}, Issue ${i.no}</text><text x="398" y="414" font-size="14">${i.date}</text></g></g></g></svg>`;
/* Depth contours behind the latest issue */
const contours = () => { let o = ''; [[150, 60, 1], [430, 250, 4], [760, 90, 7], [960, 300, 2]].forEach(([x, y, s]) => { for (let k = 1; k < 9; k++) { const p = []; for (let d = 0; d <= 360; d += 6) { const t = d * Math.PI / 180, r = k * 21 * (1 + .17 * Math.sin(2 * t + s) + .12 * Math.sin(3 * t + s * 2) + .06 * Math.sin(5 * t + s + k * .2)); p.push(`${(x + r * 1.2 * Math.cos(t)).toFixed(0)},${(y + r * Math.sin(t)).toFixed(0)}`); } o += `<polyline points="${p.join(' ')}"/>`; } }); return `<svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-opacity=".17" aria-hidden="true">${o}</svg>`; };
{ const i = ISSUES[0]; $('#latest').innerHTML = `${contours()}<div><h1>Issue ${i.vol}(${i.no}) ${i.date}</h1><p><i>Ocean Health</i> Issue ${i.vol}(${i.no}) ${i.date} is <a href="#${i.id}">now available</a>.</p></div><a href="#${i.id}" aria-label="Open the current issue">${cover(i)}</a>`; }

/* Issues */
$('#pick').innerHTML = [...new Set(ISSUES.map(i => i.vol))].map(v => `<optgroup label="Volume ${v}">${ISSUES.filter(i => i.vol === v).map(i => `<option value="${i.id}">Vol. ${i.vol}, No. ${i.no}, ${i.date}</option>`).join('')}</optgroup>`).join('');
$('#track').innerHTML = ISSUES.map(i => `<button class="slide" data-id="${i.id}">${cover(i)}${label(i)}</button>`).join('');
$('#current').textContent = `Current Issue (${ISSUES[0].id})`;
let now = '', quiet = 0;
const slides = $$('.slide'), track = $('#track');
const center = (id, how) => { const e = slides.find(s => s.dataset.id === id); quiet = Date.now() + 700; track.scrollTo({ left: e.offsetLeft - track.offsetLeft - (track.clientWidth - e.offsetWidth) / 2, behavior: how }); };
const showIssue = id => {
  if (now === id) return; now = id;
  const n = ISSUES.findIndex(i => i.id === id), i = ISSUES[n];
  slides.forEach(s => s.classList.toggle('on', s.dataset.id === id));
  $('#pick').value = id; $('#prev').disabled = !n; $('#next').disabled = n === ISSUES.length - 1;
  $('#issue').innerHTML = `<h2 class="band" style="background-image:linear-gradient(90deg,#000a,transparent 60%),url(img/${i.photo}.jpg)">${i.id}, ${year(i)}</h2><ol class="list">` +
    i.articles.map(a => `<li><span>${a.n}.</span><div><h3><a href="#${i.id}-${a.n}">${a.title}</a></h3><p>${names(a)}</p><p class="doi">${a.doi}</p><div><button class="tab" data-pane="x${a.n}" aria-expanded="false">Abstract</button><button class="tab" data-pane="k${a.n}" aria-expanded="false">Keywords</button></div><div class="pane" id="x${a.n}" hidden>${a.abstract}</div><div class="pane" id="k${a.n}" hidden>${a.keywords.join(', ')}</div></div><button class="pdf" data-pdf="${i.id}-${a.n}" aria-label="Save PDF: ${esc(a.title)}"><svg viewBox="0 0 28 32"><path d="M2 0h17l7 7v25H2z" fill="#6b5f5f"/><path d="m19 0 7 7h-7z" fill="#aaa0a0"/><text x="14" y="22" text-anchor="middle" font-size="8.500" font-weight="700" fill="#fff" font-family="Inter,sans-serif">PDF</text></svg></button></li>`).join('') + '</ol><p class="note" id="pdfsay" aria-live="polite">Demo articles with invented authors and data.</p>';
};
const step = d => { const t = ISSUES[ISSUES.findIndex(i => i.id === now) + d]; if (t) location.hash = t.id; };
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#pick').onchange = e => location.hash = e.target.value;
track.onclick = e => { const s = e.target.closest('.slide'); if (s) location.hash = s.dataset.id; };
track.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d); } };
let wait; track.onscroll = () => { clearTimeout(wait); wait = setTimeout(() => {
  if (Date.now() < quiet || !track.clientWidth) return;
  const m = track.getBoundingClientRect(), c = m.left + m.width / 2;
  const near = slides.map(s => { const r = s.getBoundingClientRect(); return [Math.abs(r.left + r.width / 2 - c), s.dataset.id]; }).sort((a, b) => a[0] - b[0])[0][1];
  if (near !== now) { showIssue(near); try { history.replaceState(null, '', '#' + near); } catch {} }
}, 140); };

$('#issue').onclick = e => { const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.pane) { const p = document.getElementById(t.dataset.pane), on = p.hidden; t.closest('li').querySelectorAll('.pane').forEach(x => x.hidden = true); t.closest('li').querySelectorAll('.tab').forEach(x => x.setAttribute('aria-expanded', false)); p.hidden = !on; t.setAttribute('aria-expanded', on); }
  if (t.dataset.pdf) savePDF(t, all.find(x => x.id === t.dataset.pdf), $('#pdfsay')); };

/* Article page */
const chart = a => { const top = Math.max(...a.bars.map(b => b[1])); return `<svg viewBox="0 0 640 236" role="img" aria-label="${esc(a.bars.map(b => b.join(' ')).join(', '))}" font-family="Inter,sans-serif" font-size="15" fill="#222">${a.bars.map(([n, v], k) => `<text x="0" y="${36 + k * 56}">${n}</text><rect x="180" y="${14 + k * 56}" width="${v / top * 400}" height="34" fill="${v === top ? '#e8712a' : '#389dcc'}"/><text x="${190 + v / top * 400}" y="${36 + k * 56}">${v}</text>`).join('')}</svg>`; };
let open;
const tag = () => $$('.stack').forEach(t => [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, k) => c.dataset.l = t.tHead.rows[0].cells[k].textContent)));
tag();
const showArticle = x => {
  open = x; const { i, a } = x, S = a.sections;
  const month = i.date.split(' ')[0], prev = { April: 'January', August: 'May', December: 'September' }[month];
  let num = 0; const heads = S.map(s => s.plain ? s.h : `${++num}. ${s.h}`);
  const fig = (id, inner, cap) => `<figure><button data-fig="${id}" aria-label="Enlarge ${id === 'p' ? 'figure 1' : 'figure 2'}">${inner}</button><figcaption>${cap}</figcaption></figure>`;
  const body = t => t.replace(/\[(\d+)\]/g, '<button class="cite" data-ref="$1">[$1]</button>').replace('{{PHOTO}}', () => fig('p', `<img src="img/${a.photo}.jpg" width="1000" height="640" alt="${esc(a.photoCap)}">`, a.photoCap)).replace('{{FIG}}', () => fig('c', chart(a), a.cap));
  const toc = [['s-title', a.title], ['s-abs', 'Abstract/Keywords'], ...heads.map((h, k) => ['s' + k, h]), ['s-refs', 'References']];
  $('#article').innerHTML = `<aside class="toc" aria-label="Article outline"><div>${toc.map(t => `<button data-go="${t[0]}">${t[1]}</button>`).join('')}</div></aside>
<div class="right"><div class="crumb"><button id="side" aria-label="Show or hide the outline">&times;</button><span><a href="#journal">Home</a> &nbsp;&raquo;&nbsp; <a href="#issues">Issues</a> &nbsp;&raquo;&nbsp; <a href="#${i.id}">${i.id}</a> &nbsp;&raquo;&nbsp; ${a.authors.length > 2 ? a.authors[0].name.split(' ').pop() + ' et al.' : a.authors.map(p => p.name.split(' ').pop()).join(' & ')}</span></div>
<div class="paper"><h1 id="s-title">${a.title}</h1>
<div class="who">${a.authors.map(p => `<p><b>${p.name}</b>${p.lead ? '<small>(corresponding author)</small>' : ''}${p.aff}<br>${p.email}</p>`).join('')}</div>
<div class="pub"><p>Received 10 ${prev} ${year(i)}, Accepted 2 ${month} ${year(i)}, Available online 20 ${month} ${year(i)}</p><p>${a.type}. Pages ${a.pages}. DOI ${a.doi}. Demo article, not real research.</p><button id="citebtn" aria-expanded="false">Cite this article</button><button id="pdf">Save as PDF</button><p class="ref" id="citetext" hidden>${names(a)} (${year(i)}). ${a.title}. Ocean Health, ${i.vol}(${i.no}), ${a.pages}. [Demo article]</p><p id="pdfmsg" aria-live="polite"></p></div>
<div class="abs" id="s-abs"><h2>Abstract</h2><p>${a.abstract}</p><h2>Keywords</h2>${a.keywords.map(k => `<button class="kw">${k}</button>`).join('')}</div>
${S.map((s, k) => `<h2 id="s${k}">${heads[k]}</h2>${body(s.t)}`).join('')}
<h2 id="s-refs">References</h2><ol class="refs">${a.refs.map((r, k) => `<li id="r${k + 1}">${r}</li>`).join('')}</ol></div></div>`;
  spy();
  tag();
  if ($('.eq')) script('https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js').then(() => MathJax.startup.promise).then(() => MathJax.typesetPromise([$('.eq')])).catch(() => { $('.eq').textContent = 'H = Σ(wᵢ sᵢ) / Σ wᵢ'; });
};
const spy = () => { const b = $$('.toc button'); if (!b.length || $('#article').hidden) return; let on = b[0]; b.forEach(x => { if (document.getElementById(x.dataset.go).getBoundingClientRect().top < 140) on = x; }); b.forEach(x => x.classList.toggle('on', x === on)); };
addEventListener('scroll', spy, { passive: true });
const loaded = {}; const script = u => loaded[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete loaded[u]; no(Error('load')); }; document.head.append(s); });
const jump = id => { const e = document.getElementById(id); if (!e) return; e.scrollIntoView({ behavior: smooth }); return e; };
const src = e => 'r' + e.dataset.ref;
const tip = $('#tip');
const tipOn = e => { const c = e.target.closest?.('.cite'); if (!c) return; tip.textContent = document.getElementById(src(c)).textContent; tip.hidden = false; const r = c.getBoundingClientRect(); tip.style.left = Math.max(12, Math.min(r.left, innerWidth - tip.offsetWidth - 12)) + 'px'; tip.style.top = (r.top > tip.offsetHeight + 80 ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px'; };
const tipOff = () => tip.hidden = true;
$('#article').addEventListener('mouseover', tipOn); $('#article').addEventListener('focusin', tipOn);
$('#article').addEventListener('mouseout', tipOff); $('#article').addEventListener('focusout', tipOff); addEventListener('scroll', tipOff, { passive: true });
$('#article').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) jump(t.dataset.go);
  if (t.classList.contains('cite')) { tipOff(); const r = jump(src(t)); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1800); }
  if (t.dataset.fig) { const { a } = open, p = t.dataset.fig === 'p'; $('#box div').innerHTML = (p ? `<img src="img/${a.photo}.jpg" alt="">` : chart(a)) + `<p>${p ? a.photoCap : a.cap}</p>`; $('#box').showModal(); }
  if (t.id === 'pdf') savePDF(t, open, $('#pdfmsg'));
  if (t.id === 'side') $('#article').classList.toggle('wide');
  if (t.id === 'citebtn') { const c = $('#citetext'); c.hidden = !c.hidden; t.setAttribute('aria-expanded', !c.hidden); }
  if (t.className === 'kw') { $('#q').value = t.textContent; setSearch(true); search(); }
});
$('#shut').onclick = () => $('#box').close(); $('#box').onclick = e => { if (e.target.id === 'box') e.target.close(); };

/* PDF, built in the browser */
const savePDF = async (b, x, out) => {
  const say = t => out.textContent = t, { i, a, id } = x; b.disabled = true; say('Preparing the PDF.');
  try {
    await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const d = new jspdf.jsPDF({ unit: 'pt', format: 'a4' }), M = 62, W = 595 - M * 2; let y = 70;
    const clean = s => s.replace(/[\u2018\u2019]/g, "'").replace(/µ/g, 'u').replace(/\s+/g, ' ').trim();
    const put = (s, size = 11, style = 'normal', gap = 8, font = 'times') => { d.setFont(font, style).setFontSize(size); for (const l of d.splitTextToSize(clean(s), W)) { if (y > 770) { d.addPage(); y = 70; } d.text(l, M, y); y += size * 1.38; } y += gap; };
    const head = s => { if (y > 710) { d.addPage(); y = 70; } y += 8; put(s, 14, 'bold', 4); };
    put(`Ocean Health ${i.vol}(${i.no}), ${a.pages}. ${i.date}. Demo article, not real research.`, 9, 'normal', 10, 'helvetica');
    put(a.title, 21, 'bold', 8); a.authors.forEach(p => put(`${p.name}. ${p.aff}`, 10, 'normal', 2));
    head('Abstract'); put(a.abstract); put('Keywords: ' + a.keywords.join(', '), 10, 'italic');
    let pic; try { const im = new Image(); im.src = `img/${a.photo}.jpg`; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); pic = c.toDataURL('image/jpeg', .8); } catch {}
    let num = 0;
    a.sections.forEach(s => {
      head(s.plain ? s.h : `${++num}. ${s.h}`);
      const box = new DOMParser().parseFromString(s.t.replace('{{FIG}}', '<figure></figure>').replace('{{PHOTO}}', '<figure class="p"></figure>'), 'text/html').body;
      for (const e of box.children) {
        if (e.className === 'eq') put('H = sum(w × s) / sum(w)', 11, 'italic');
        else if (e.tagName === 'H3') put(e.textContent, 12, 'bold', 3);
        else if (e.tagName === 'TABLE') { put(e.caption.textContent, 10, 'italic', 3); const n = e.rows[0].cells.length;
          for (const r of e.rows) { const cs = [...r.cells].map(c => d.setFont('times', r.rowIndex ? 'normal' : 'bold').setFontSize(10).splitTextToSize(c.textContent, W / n - 8)), h = Math.max(...cs.map(c => c.length)) * 13; if (y + h > 780) { d.addPage(); y = 70; } cs.forEach((c, j) => d.text(c, M + j * W / n, y)); y += h; d.setDrawColor(200).line(M, y - 8, M + W, y - 8); y += 5; } y += 10; }
        else if (e.className === 'p') { if (pic) { if (y > 440) { d.addPage(); y = 70; } d.addImage(pic, 'JPEG', M, y, W, W * .64); y += W * .64 + 16; } put(a.photoCap, 10, 'italic'); }
        else if (e.tagName === 'FIGURE') { const top = Math.max(...a.bars.map(b => b[1])); if (y > 620) { d.addPage(); y = 70; } a.bars.forEach(([n, v]) => { d.setFont('helvetica', 'normal').setFontSize(10).text(n, M, y + 12); d.setFillColor(47, 127, 168).rect(M + 130, y, v / top * 290, 17, 'F'); d.text(String(v), M + 136 + v / top * 290, y + 12); y += 25; }); y += 10; put(a.cap, 10, 'italic'); }
        else put(e.textContent);
      }
    });
    if (a.refs) { head('References'); a.refs.forEach((r, k) => put(`${k + 1}. ${plain(r)}`, 10, 'normal', 3)); }
    for (let p = 1, n = d.getNumberOfPages(); p <= n; p++) d.setPage(p).setFont('helvetica', 'normal').setFontSize(9).text(`${p} / ${n}`, 297, 815, { align: 'center' });
    const file = `ocean-health-${id}.pdf`;
    if (window.claude?.use) { const dl = await claude.use('downloads'); if (!dl) return say('Saving is not available in this preview.'); await dl.save({ filename: file, data: d.output('blob') }); }
    else d.save(file);
    say('PDF ready.');
  } catch { say('The PDF was not saved. Please try again.'); } finally { b.disabled = false; }
};

/* Template: a normal download on the website; the preview needs its own save */
$$('[data-file]').forEach(l => l.onclick = async e => {
  if (!window.claude?.use) return;
  e.preventDefault(); const say = l.closest('.tpl').nextElementSibling;
  try { const dl = await claude.use('downloads'); if (!dl) throw 0; const f = await fetch(l.getAttribute('href')); if (!f.ok) throw 0; await dl.save({ filename: 'Ocean-Health-Article-Template.docx', data: await f.blob() }); say.textContent = 'Template saved.'; }
  catch { say.textContent = 'The template was not saved here. Please download it from the public website.'; }
});

/* Board and checklist */
$('#people').innerHTML = BOARD.map(([r, l]) => `<h1>${r}</h1><div class="role">${l.map(p => `<p><b>${p[0]} ${p[1]}</b>${p[2]}<br>${p[3]}<br>${p[0].toLowerCase()}@example.org</p>`).join('')}</div>`).join('');
$('#creds').innerHTML = [...new Map(CREDITS.map(c => [c[0], c])).values()].map(c => `<li>${c[0]}: ${CREDITS.filter(x => x[0] === c[0]).map((x, k) => `<a href="${x[1]}">photo ${k + 1}</a>`).join(', ')}</li>`).join('');
let ticks = []; try { ticks = JSON.parse(localStorage.getItem('oh-checks')) || []; } catch {}
$('#checks').innerHTML = CHECKS.map((c, k) => `<label class="chk"><input type="checkbox" id="c${k}" ${ticks.includes(k) ? 'checked' : ''}>${c}</label>`).join('');
const count = () => { const on = CHECKS.map((_, k) => k).filter(k => $('#c' + k).checked); $('#ready').textContent = on.length === CHECKS.length ? 'Your manuscript is ready to submit when the system opens.' : `${on.length} of ${CHECKS.length} items ready`; try { localStorage.setItem('oh-checks', JSON.stringify(on)); } catch {} };
$('#checks').onchange = count; count();

/* Search */
const pages = [['journal', 'The Journal'], ['board', 'Editorial Board'], ['information', 'Information for Authors'], ['contact', 'Contact'], ['submissions', 'Submissions']].map(([id, t]) => ({ id, t, s: 'Page', x: $(`[data-view=${id}]`).textContent }));
const index = [...all.map(({ i, a, id }) => ({ id, t: a.title, s: `${names(a)}. ${label(i)}`, x: [a.title, names(a), a.abstract, a.keywords, a.type, ...a.sections.map(s => plain(s.t))].join(' ') })), ...pages];
const search = () => { const w = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean), h = w.length ? index.filter(r => w.every(k => r.x.toLowerCase().includes(k))) : []; $('#hits').innerHTML = !w.length ? '' : h.length ? h.map(r => `<a href="#${r.id}">${r.t}<small>${r.s}</small></a>`).join('') : '<p>No matches. Try a shorter or more general word.</p>'; };
const setSearch = on => { $('#search').hidden = !on; $('#find').setAttribute('aria-expanded', on); if (on) { menu(false); $('#search').scrollIntoView({ block: 'center' }); $('#q').focus({ preventScroll: true }); } };
const menu = on => { $('#links').classList.toggle('open', on); $('#menu').setAttribute('aria-expanded', on); };
$('#q').oninput = search; $('#find').onclick = () => setSearch($('#search').hidden); $('#menu').onclick = () => menu(!$('#links').classList.contains('open'));
$('#hits').onclick = e => { if (e.target.closest('a')) setSearch(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') { setSearch(false); menu(false); tipOff(); } });

/* Every page has its own #address */
const inInfo = ['guidelines', 'template', 'publication-fees', 'publication-policies'];
let first = true;
const route = () => {
  const h = location.hash.slice(1), art = all.find(x => x.id === h), iss = ISSUES.find(i => i.id === h);
  const view = art ? 'article' : iss ? 'issues' : inInfo.includes(h) ? 'information' : $(`[data-view="${/^[a-z]+$/.test(h) ? h : 'journal'}"]`) && h !== 'article' && h ? h : 'journal';
  const same = !$(`[data-view="${view}"]`).hidden && !first; first = false;
  $$('[data-view]').forEach(s => s.hidden = s.dataset.view !== view);
  $$('nav [data-v]').forEach(a => a.classList.toggle('on', a.dataset.v === ({ article: 'issues', contact: 'information' }[view] || view)));
  menu(false); document.activeElement?.closest?.('nav li ul') && document.activeElement.blur();
  if (art) showArticle(art);
  if (view === 'issues') { const id = (iss || ISSUES[0]).id; showIssue(id); center(id, same ? smooth : 'auto'); if (same) return; }
  if (inInfo.includes(h)) document.getElementById(h).scrollIntoView();
  else if (scrollY > $('#top').offsetHeight || !same) scrollTo(0, Math.min(scrollY, $('#top').offsetHeight));
};
addEventListener('hashchange', route); addEventListener('resize', () => { if (now && !$('[data-view=issues]').hidden) center(now, 'auto'); });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) route(); }));
route();
}
