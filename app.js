{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const plain = h => new DOMParser().parseFromString(h, 'text/html').body.textContent;
const smooth = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const names = a => a.authors.map(x => x.name).join(', ');
const label = i => `Volume ${i.vol}, No. ${i.no}`;
const all = ISSUES.flatMap(i => i.articles.map(a => ({ i, a, id: `${i.id}-${a.n}` })));

/* Cover art: an invented island drawn as depth contours */
const sea = (i, w, h, cx, cy, R, keep) => {
  const s = i.seed, f = [[2, .16], [3, .13], [5, .06], [7, .035]];
  let out = `<rect width="${w}" height="${h}" fill="${i.pal[0]}"/>`;
  for (let k = 0; k < 14; k++) {
    const r = R * (1 - k / 14.5), p = [];
    for (let d = 0; d < 360; d += 4) {
      const t = d * Math.PI / 180, m = 1 + f.reduce((z, [n, a], j) => z + a * Math.sin(n * t + s * (j + 1.7) + k * .05), 0);
      p.push(`${(cx + r * m * Math.cos(t) * 1.15).toFixed(1)},${(cy + r * m * Math.sin(t)).toFixed(1)}`);
    }
    out += `<polygon points="${p.join(' ')}" fill="${i.pal[Math.min(7, Math.floor(k / 14 * 8))]}" stroke="#fff" stroke-opacity=".35"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" ${keep || ''}>${out}`;
};
const cover = i => sea(i, 340, 460, 205, 165, 300, `role="img" aria-label="Cover of ${label(i)}"`) +
  `<rect y="318" width="340" height="142" fill="${i.pal[0]}"/><g fill="#fff"><text x="22" y="366" font-family="Alegreya,serif" font-size="42">Ocean Health</text><g font-family="Inter,sans-serif" font-size="14"><text x="22" y="406">Volume ${i.vol}, Issue ${i.no}</text><text x="22" y="430">${i.date}</text><text x="318" y="430" text-anchor="end">Sample issue</text></g></g></svg>`;
const banner = i => sea(i, 1400, 130, 760, 60, 760, 'preserveAspectRatio="xMidYMid slice" aria-hidden="true"') + '</svg>';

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
  $('#issue').innerHTML = `<div class="band">${banner(i)}</div><h2>${label(i)}, ${i.date}</h2><p class="note">Sample issue. Titles and authors show how a real issue will look.</p>` +
    i.articles.map(a => `<article class="item"><h3><a href="#${i.id}-${a.n}">${a.title}</a></h3><p>${names(a)}</p><p class="meta">${a.type}, pages ${a.pages}</p><details><summary>Abstract</summary><p>${a.abstract}</p></details></article>`).join('');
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

/* Article page */
const chart = () => `<svg viewBox="0 0 640 250" role="img" aria-label="${FIG.bars.map(b => b.join(' ')).join(', ')}" font-family="Inter,sans-serif" font-size="16" fill="currentColor">${FIG.bars.map(([n, v], k) => `<text x="0" y="${42 + k * 56}">${n}</text><rect x="130" y="${20 + k * 56}" width="${v * 4.5}" height="34" fill="${v === 54 ? '#e8712a' : '#2f7fa8'}"/><text x="${140 + v * 4.5}" y="${42 + k * 56}">${v}</text>`).join('')}</svg>`;
let open;
const tag = () => $$('.stack').forEach(t => [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, k) => c.dataset.l = t.tHead.rows[0].cells[k].textContent)));
tag();
const showArticle = x => {
  open = x; const { i, a } = x, S = a.sections || G, refs = a.refs || [], notes = a.notes || [];
  const body = t => t.replace(/\[(\d+)\]/g, '<button class="cite" data-ref="$1">[$1]</button>').replace('{{FIG}}', () => `<figure><button id="fig" aria-label="Enlarge figure 1">${chart()}</button><figcaption>${FIG.caption}</figcaption></figure>`);
  const toc = [['s-title', 'Title'], ['s-abs', 'Abstract and keywords'], ...S.map((s, k) => ['s' + k, `${k + 1}. ${s.h}`]), ...(notes.length ? [['s-notes', 'Endnotes']] : []), ...(refs.length ? [['s-refs', 'References']] : [])];
  $('#article').innerHTML = `<p class="crumb"><a href="#journal">Home</a> / <a href="#issues">Issues</a> / <a href="#${i.id}">${i.id}</a> / ${a.authors.map(p => p.name.split(' ').pop()).join(' & ')}</p>
<div class="art"><aside class="toc"><b>Article outline</b>${toc.map(t => `<button class="go" data-go="${t[0]}">${t[1]}</button>`).join('')}<button class="btn" id="pdf">Save as PDF</button><p id="pdfmsg" aria-live="polite"></p></aside>
<div class="paper"><p class="note">${a.type}. Ocean Health ${i.vol}(${i.no}), ${a.pages}. DOI assigned at publication.</p><h1 id="s-title">${a.title}</h1>
${a.authors.map(p => `<p class="who"><b>${p.name}</b><br>${p.aff}${p.email ? `<br>${p.email}<br>${p.orcid}` : ''}</p>`).join('')}
<div class="abs" id="s-abs"><h2>Abstract</h2><p>${a.abstract}</p><p><b>Keywords:</b> ${a.keywords.join(', ')}</p></div>
${a.sections ? '' : '<p class="note">The sections below hold writing guidance until a real article replaces this sample.</p>'}
${S.map((s, k) => `<h2 id="s${k}">${k + 1}. ${s.h}</h2>${body(s.t)}`).join('')}
${notes.length ? `<h2 id="s-notes">Endnotes</h2><ol class="refs">${notes.map((n, k) => `<li id="n${k + 1}">${n}</li>`).join('')}</ol>` : ''}
${refs.length ? `<h2 id="s-refs">References</h2><ol class="refs">${refs.map((r, k) => `<li id="r${k + 1}">${r}</li>`).join('')}</ol>` : ''}</div></div>`;
  tag();
  if ($('.eq')) script('https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js').then(() => MathJax.startup.promise).then(() => MathJax.typesetPromise([$('.eq')])).catch(() => { $('.eq').textContent = 'H = Σ(wᵢ sᵢ) / Σ wᵢ'; });
};
const loaded = {}; const script = u => loaded[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete loaded[u]; no(Error('load')); }; document.head.append(s); });
const jump = id => { const e = document.getElementById(id); if (!e) return; e.scrollIntoView({ behavior: smooth }); return e; };
const src = e => e.dataset.ref ? 'r' + e.dataset.ref : 'n' + e.dataset.note;
const tip = $('#tip');
const tipOn = e => { const c = e.target.closest?.('.cite'); if (!c) return; tip.textContent = document.getElementById(src(c)).textContent; tip.hidden = false; const r = c.getBoundingClientRect(); tip.style.left = Math.max(12, Math.min(r.left, innerWidth - tip.offsetWidth - 12)) + 'px'; tip.style.top = (r.top > tip.offsetHeight + 80 ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px'; };
const tipOff = () => tip.hidden = true;
$('#article').addEventListener('mouseover', tipOn); $('#article').addEventListener('focusin', tipOn);
$('#article').addEventListener('mouseout', tipOff); $('#article').addEventListener('focusout', tipOff); addEventListener('scroll', tipOff, { passive: true });
$('#article').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) jump(t.dataset.go);
  if (t.classList.contains('cite')) { tipOff(); const r = jump(src(t)); r.classList.add('flash'); setTimeout(() => r.classList.remove('flash'), 1800); }
  if (t.id === 'fig') { $('#box div').innerHTML = chart() + `<p>${FIG.caption}</p>`; $('#box').showModal(); }
  if (t.id === 'pdf') savePDF(t);
});
$('#shut').onclick = () => $('#box').close(); $('#box').onclick = e => { if (e.target.id === 'box') e.target.close(); };

/* PDF, built in the browser */
const savePDF = async b => {
  const say = t => $('#pdfmsg').textContent = t, { i, a, id } = open; b.disabled = true; say('Preparing the PDF.');
  try {
    await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const d = new jspdf.jsPDF({ unit: 'pt', format: 'a4' }), M = 62, W = 595 - M * 2; let y = 70;
    const clean = s => s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
    const put = (s, size = 11, style = 'normal', gap = 8, font = 'times') => { d.setFont(font, style).setFontSize(size); for (const l of d.splitTextToSize(clean(s), W)) { if (y > 770) { d.addPage(); y = 70; } d.text(l, M, y); y += size * 1.38; } y += gap; };
    const head = s => { if (y > 710) { d.addPage(); y = 70; } y += 8; put(s, 14, 'bold', 4); };
    put(`Ocean Health ${i.vol}(${i.no}), ${a.pages}. ${i.date}. Sample article.`, 9, 'normal', 10, 'helvetica');
    put(a.title, 21, 'bold', 8); a.authors.forEach(p => put(`${p.name}. ${p.aff}`, 10, 'normal', 2));
    head('Abstract'); put(a.abstract); put('Keywords: ' + a.keywords.join(', '), 10, 'italic');
    (a.sections || G).forEach((s, k) => {
      head(`${k + 1}. ${s.h}`);
      const box = new DOMParser().parseFromString(s.t.replace('{{FIG}}', '<figure></figure>'), 'text/html').body;
      for (const e of box.children) {
        if (e.className === 'eq') put('H = sum(w × s) / sum(w)', 11, 'italic');
        else if (e.tagName === 'H3') put(e.textContent, 12, 'bold', 3);
        else if (e.tagName === 'TABLE') { put(e.caption.textContent, 10, 'italic', 3); const n = e.rows[0].cells.length;
          for (const r of e.rows) { const cs = [...r.cells].map(c => d.setFont('times', r.rowIndex ? 'normal' : 'bold').setFontSize(10).splitTextToSize(c.textContent, W / n - 8)), h = Math.max(...cs.map(c => c.length)) * 13; if (y + h > 780) { d.addPage(); y = 70; } cs.forEach((c, j) => d.text(c, M + j * W / n, y)); y += h; d.setDrawColor(200).line(M, y - 8, M + W, y - 8); y += 5; } y += 10; }
        else if (e.tagName === 'FIGURE') { if (y > 620) { d.addPage(); y = 70; } FIG.bars.forEach(([n, v]) => { d.setFont('helvetica', 'normal').setFontSize(10).text(n, M, y + 12); d.setFillColor(47, 127, 168).rect(M + 90, y, v * 3.2, 17, 'F'); d.text(String(v), M + 96 + v * 3.2, y + 12); y += 25; }); y += 10; put(FIG.caption, 10, 'italic'); }
        else put(e.textContent);
      }
    });
    if (a.notes) { head('Endnotes'); a.notes.forEach((n, k) => put(`${k + 1}. ${n}`, 10, 'normal', 3)); }
    if (a.refs) { head('References'); a.refs.forEach((r, k) => put(`${k + 1}. ${plain(r)}`, 10, 'normal', 3)); }
    for (let p = 1, n = d.getNumberOfPages(); p <= n; p++) d.setPage(p).setFont('helvetica', 'normal').setFontSize(9).text(`${p} / ${n}`, 297, 815, { align: 'center' });
    const file = `ocean-health-${id}.pdf`;
    if (window.claude?.use) { const dl = await claude.use('downloads'); if (!dl) return say('Saving is not available in this preview.'); await dl.save({ filename: file, data: d.output('blob') }); }
    else d.save(file);
    say('PDF ready.');
  } catch { say('The PDF was not saved. Please try again.'); } finally { b.disabled = false; }
};

/* Board and checklist */
$('#people').innerHTML = BOARD.map(([r, l]) => `<h2>${r}</h2><div class="role">${l.map(x => `<p><b>Name to be confirmed</b><br>${x}<br><span>Affiliation, Country</span></p>`).join('')}</div>`).join('');
let ticks = []; try { ticks = JSON.parse(localStorage.getItem('oh-checks')) || []; } catch {}
$('#checks').innerHTML = CHECKS.map((c, k) => `<label class="chk"><input type="checkbox" id="c${k}" ${ticks.includes(k) ? 'checked' : ''}>${c}</label>`).join('');
const count = () => { const on = CHECKS.map((_, k) => k).filter(k => $('#c' + k).checked); $('#ready').textContent = on.length === CHECKS.length ? 'Your manuscript is ready to submit when the system opens.' : `${on.length} of ${CHECKS.length} items ready`; try { localStorage.setItem('oh-checks', JSON.stringify(on)); } catch {} };
$('#checks').onchange = count; count();

/* Search */
const pages = [['journal', 'The Journal'], ['board', 'Editorial Board'], ['information', 'Information for Authors'], ['contact', 'Contact'], ['submissions', 'Submissions']].map(([id, t]) => ({ id, t, s: 'Page', x: $(`[data-view=${id}]`).textContent }));
const index = [...all.map(({ i, a, id }) => ({ id, t: a.title, s: `${names(a)}. ${label(i)}`, x: [a.title, names(a), a.abstract, a.keywords, a.type, ...(a.sections || []).map(s => plain(s.t))].join(' ') })), ...pages];
const search = () => { const w = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean), h = w.length ? index.filter(r => w.every(k => r.x.toLowerCase().includes(k))) : []; $('#hits').innerHTML = !w.length ? '' : h.length ? h.map(r => `<a href="#${r.id}">${r.t}<small>${r.s}</small></a>`).join('') : '<p>No matches. Try a shorter or more general word.</p>'; };
const setSearch = on => { $('#search').hidden = !on; $('#find').setAttribute('aria-expanded', on); if (on) { menu(false); scrollTo(0, 0); $('#q').focus({ preventScroll: true }); $('#search').scrollIntoView({ block: 'center' }); } };
const menu = on => { $('#links').classList.toggle('open', on); $('#menu').setAttribute('aria-expanded', on); };
$('#q').oninput = search; $('#find').onclick = () => setSearch($('#search').hidden); $('#menu').onclick = () => menu(!$('#links').classList.contains('open'));
$('#hits').onclick = e => { if (e.target.closest('a')) setSearch(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') { setSearch(false); menu(false); tipOff(); } });

/* Every page has its own #address */
const inInfo = ['guidelines', 'publication-fees', 'publication-policies'];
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
