// Quran: text from quran-json (Uthmani, quranenc.com), audio streamed from everyayah.com (Alafasy).
let C, Q = null, TR = null, NORM = null, juz = null;
const pad = (n) => String(n).padStart(3, '0');
const audioUrl = (s, v) => `https://everyayah.com/data/Alafasy_128kbps/${pad(s)}${pad(v)}.mp3`;
const nz = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ۥ|ۦ/g, '');
export async function load() {
  if (!Q) { Q = await (await fetch('data/quran.json')).json(); juz = await (await fetch('data/juz.json')).json(); }
}
async function loadTr() { if (!TR) TR = await (await fetch('data/quran_en.json')).json(); }
export const total = () => 6236;
export const surahName = (n) => Q[n - 1].a;
export function searchSurahs(t) { const v = nz(t); return Q.filter((s) => nz(s.a).includes(v) || s.t.toLowerCase().includes(t.toLowerCase())).slice(0, 5); }
export const readCount = () => C.DB.keys().filter((k) => k.startsWith('qr:')).reduce((a, k) => a + C.DB.get(k).length, 0);
export const lastPos = () => C.DB.get('q:last', null);
const bms = () => C.DB.get('q:bm', []);
const isBm = (s, v) => bms().some((b) => b.s === s && b.v === v);
const mark = (s, v) => `\u06DD${C.nf(v)}`;
const vtext = (s, v) => Q[s - 1].v[v - 1];

export function verseOfDay() {
  const day = Math.floor(Date.now() / 864e5); let i = (day * 2654435761) % 6236, n = 0;
  for (;;) { let a = i, s = 0; while (a >= Q[s].v.length) { a -= Q[s].v.length; s++; } const t = Q[s].v[a]; if ((t.length > 40 && t.length < 170 && !(s === 0 && a === 0)) || n > 200) return { s: s + 1, v: a + 1, text: t, name: Q[s].a }; i = (i + 7919) % 6236; n++; }
}
export function listen() {
  const { nf, esc, icon } = C;
  return `<div class="top"><div><a class="sub" href="#/quran">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} القرآن</a><h1>استمع</h1><p class="sub">تلاوة مشاري العفاسي، آية بآية. تحتاج اتصالًا بالإنترنت.</p></div></div><div class="list">${Q.map((s) => `<a class="item" href="#/quran/s/${s.n}/1/play"><span class="chip" style="min-width:44px;text-align:center">${nf(s.n)}</span><span class="grow"><b style="font-family:Amiri,serif;font-size:1.25rem">${esc(s.a)}</b><br><small>${nf(s.v.length)} آية</small></span><span class="icon-btn" aria-hidden="true">▶</span></a>`).join('')}</div>`;
}
export function home(tab = 'surahs', q = '') {
  const { nf, esc, icon } = C, last = lastPos(), rc = readCount(), pc = rc / 6236 * 100;
  const tabs = [['surahs', 'السور'], ['juz', 'الأجزاء'], ['bookmarks', 'العلامات']];
  return `<div class="top"><div><h1>القرآن الكريم</h1><p class="sub">١١٤ سورة · ٦٬٢٣٦ آية</p></div></div>
  <div class="grid" style="margin-bottom:14px"><a class="card tile q-read" href="#/quran/s/${last ? last.s : 1}${last ? '/' + last.v : ''}">${icon('quran')}<b>اقرأ</b><span class="meta">${last ? 'أكمل من حيث توقفت' : 'ابدأ من الفاتحة'}</span></a><a class="card tile q-listen" href="#/quran/listen">${icon('beads')}<b>استمع</b><span class="meta">تلاوة آية بآية</span></a></div>
  ${last ? `<a class="hero" style="display:block;margin-bottom:14px" href="#/quran/s/${last.s}/${last.v}"><p class="sub">أكمل القراءة</p><h1>سورة ${esc(Q[last.s - 1].a)}</h1><p class="sub">الآية ${nf(last.v)}</p></a>` : ''}
  <div class="card"><div class="row"><div style="flex:1"><b>تقدّم الختمة</b><p class="sub">${nf(rc)} آية من ${nf(6236)} (تُحسب الآية بعد بقائها ظاهرة على الشاشة لثوانٍ)</p><div class="bar" style="margin-top:8px"><i style="width:${pc}%"></i></div></div><b class="stat" style="font-size:1.3rem">${nf(Math.round(pc * 10) / 10)}٪</b></div>${rc ? '<button class="btn ghost sm" id="khreset" style="margin-top:12px">بدء ختمة جديدة</button>' : ''}</div>
  <input type="search" id="qs" placeholder="ابحث باسم السورة أو بنص الآية" aria-label="بحث في القرآن" style="margin-top:14px" value="${esc(q)}"><div id="qres"></div>
  <div class="chips" style="margin:14px 0" id="qtabs">${tabs.map(([k, l]) => `<a class="chip" href="#/quran${k === 'surahs' ? '' : '/' + k}" aria-pressed="${tab === k}">${l}</a>`).join('')}</div>
  <div id="qlist">${tab === 'juz' ? juzList() : tab === 'bookmarks' ? bmList() : surahList()}</div>`;
}
function surahList() {
  const { nf, esc } = C;
  return `<div class="list">${Q.map((s) => `<a class="item" href="#/quran/s/${s.n}"><span class="chip" style="min-width:44px;text-align:center">${nf(s.n)}</span><span class="grow"><b style="font-family:Amiri,serif;font-size:1.25rem">${esc(s.a)}</b><br><small>${esc(s.t)} · ${s.y === 'meccan' ? 'مكية' : 'مدنية'} · ${nf(s.v.length)} آية</small></span></a>`).join('')}</div>`;
}
function juzList() {
  const { nf } = C;
  return `<div class="list">${juz.map((j) => `<a class="item" href="#/quran/s/${j.m[0].s}/${+j.m[0].r.split('-')[0]}"><span class="chip" style="min-width:44px;text-align:center">${nf(j.j)}</span><span class="grow"><b>الجزء ${nf(j.j)}</b><br><small>يبدأ من سورة ${Q[j.m[0].s - 1].a}، الآية ${nf(j.m[0].r.split('-')[0])}</small></span></a>`).join('')}</div>`;
}
function bmList() {
  const { nf, esc } = C, l = bms();
  if (!l.length) return `<div class="card empty">لا علامات بعد. اضغط على أي آية ثم "علامة".</div>`;
  return `<div class="list">${l.map((b) => `<a class="item" href="#/quran/s/${b.s}/${b.v}"><span class="grow">${esc(vtext(b.s, b.v).slice(0, 80))}…<br><small>سورة ${esc(Q[b.s - 1].a)} · ${nf(b.v)}</small></span></a>`).join('')}</div>`;
}
export function bindHome() {
  const q = document.getElementById('qs'); const res = document.getElementById('qres'), list = document.getElementById('qlist');
  q.oninput = () => {
    const v = nz(q.value.trim()); if (v.length < 2) { res.innerHTML = ''; list.hidden = false; return; }
    list.hidden = true; NORM ||= Q.map((s) => s.v.map(nz));
    const sh = Q.filter((s) => nz(s.a).includes(v) || s.t.toLowerCase().includes(q.value.trim().toLowerCase()));
    const hits = []; for (let i = 0; i < Q.length && hits.length < 40; i++) NORM[i].forEach((t, j) => { if (hits.length < 40 && t.includes(v)) hits.push([i + 1, j + 1]); });
    const { nf, esc } = C;
    res.innerHTML = `<div class="list" style="margin-top:12px">${sh.map((s) => `<a class="item" href="#/quran/s/${s.n}"><span class="grow"><b>سورة ${esc(s.a)}</b></span></a>`).join('')}${hits.map(([s, a]) => `<a class="item" href="#/quran/s/${s}/${a}"><span class="grow">${esc(vtext(s, a).slice(0, 90))}…<br><small>${esc(Q[s - 1].a)} · ${nf(a)}</small></span></a>`).join('')}</div>${sh.length || hits.length ? '' : `<div class="empty">لا نتائج</div>`}`;
  };
  document.getElementById('khreset')?.addEventListener('click', async () => { if (await C.confirmBox('ختمة جديدة', 'سيُصفَّر تقدّم القراءة الحالي. العلامات لن تتأثر.', 'ابدأ')) { C.DB.keys().filter((k) => k.startsWith('qr:')).forEach(C.DB.del); C.DB.del('q:last'); C.route(); } });
}

/* ---- surah reader ---- */
let audio, cur = null, obs, timers = {};
export function leave() { obs?.disconnect(); obs = null; Object.values(timers).forEach(clearTimeout); timers = {}; if (audio) { audio.pause(); audio = null; } cur = null; }
export function surah(n, startV) {
  const s = Q[n - 1]; if (!s) return `<div class="card empty">السورة غير موجودة.</div>`;
  const { nf, esc, icon } = C, tr = C.DB.get('q:tr', false);
  const bas = n !== 1 && n !== 9 ? `<p class="zekr" style="margin:6px 0 18px">${esc(Q[0].v[0])}</p>` : '';
  return `<div class="top"><div><a class="sub" href="#/quran">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} القرآن</a><h1>سورة ${esc(s.a)}</h1><p class="sub">${esc(s.t)} · ${s.y === 'meccan' ? 'مكية' : 'مدنية'} · ${nf(s.v.length)} آية</p></div>
  <div class="row" style="gap:6px"><button class="icon-btn" id="trb" aria-pressed="${tr}" aria-label="الترجمة الإنجليزية">En</button><button class="icon-btn" id="fsm" aria-label="حجم الخط">أ</button></div></div>
  <article class="card" id="surah" data-s="${n}">${bas}${s.v.map((t, i) => `<div class="ayah" id="a${i + 1}" data-v="${i + 1}" tabindex="0" role="button" style="padding:6px 8px;border-radius:12px;cursor:pointer"><span class="zekr" style="text-align:start;display:inline;font-size:var(--fs)">${esc(t)} <span style="color:var(--gold)">${mark(n, i + 1)}</span>${isBm(n, i + 1) ? ' <span style="color:var(--gold)">★</span>' : ''}</span><p class="sub tr" dir="ltr" style="text-align:left;margin-top:4px" hidden></p></div>`).join('')}</article>
  <div class="pager"><a class="btn ghost sm" ${n > 1 ? `href="#/quran/s/${n - 1}"` : 'style="opacity:.4;pointer-events:none"'}>السورة السابقة</a><a class="btn sm" ${n < 114 ? `href="#/quran/s/${n + 1}"` : 'style="opacity:.4;pointer-events:none"'}>السورة التالية</a></div>
  <div id="abar" class="card" style="position:sticky;bottom:calc(var(--nav-h) + 8px + env(safe-area-inset-bottom));margin-top:14px" hidden></div>`;
}
export async function bindSurah(n, startV) {
  const s = Q[n - 1]; if (!s) return;
  const root = document.getElementById('surah'), { nf, esc, toast, DB } = C;
  const showTr = async () => { if (!DB.get('q:tr', false)) { root.querySelectorAll('.tr').forEach((p) => p.hidden = true); return; } try { await loadTr(); root.querySelectorAll('.ayah').forEach((a) => { const p = a.querySelector('.tr'); p.textContent = TR[n - 1][a.dataset.v - 1]; p.hidden = false; }); } catch { toast('الترجمة تحتاج اتصالًا في أول مرة'); } };
  showTr();
  document.getElementById('trb').onclick = () => { DB.set('q:tr', !DB.get('q:tr', false)); document.getElementById('trb').setAttribute('aria-pressed', DB.get('q:tr')); showTr(); };
  document.getElementById('fsm').onclick = () => { const f = DB.get('fs', 1.6); DB.set('fs', f >= 2.4 ? 1.2 : +(f + .2).toFixed(1)); C.applyPrefs(); };
  // read tracking
  const seen = new Set(DB.get('qr:' + n, []));
  obs = new IntersectionObserver((es) => es.forEach((e) => {
    const v = +e.target.dataset.v;
    if (e.isIntersecting && document.visibilityState === 'visible') { if (!seen.has(v) && !timers[v]) timers[v] = setTimeout(() => { seen.add(v); DB.set('qr:' + n, [...seen]); DB.set('q:last', { s: n, v }); C.markActive(); delete timers[v]; }, 2500); }
    else if (timers[v]) { clearTimeout(timers[v]); delete timers[v]; }
  }), { threshold: .8 });
  root.querySelectorAll('.ayah').forEach((a) => obs.observe(a));
  if (location.hash.endsWith('/play')) setTimeout(() => play(n, startV || 1), 200);
  if (startV) setTimeout(() => { const el = document.getElementById('a' + startV); el?.scrollIntoView({ block: 'center' }); if (el) el.style.background = 'var(--bg)'; }, 60);
  // verse actions
  const act = (e) => { const a = e.target.closest('.ayah'); if (!a) return; const v = +a.dataset.v, d = document.getElementById('dlg'), bm = isBm(n, v);
    d.innerHTML = `<h2 style="margin:0 0 6px">${esc(s.a)} · ${nf(v)}</h2><div class="list"><button class="btn ghost" data-a="play">استمع</button><button class="btn ghost" data-a="bm">${bm ? 'إزالة العلامة' : 'علامة'}</button><button class="btn ghost" data-a="copy">نسخ</button><button class="btn ghost" data-a="share">مشاركة</button><button class="btn ghost" data-a="last">اعتبرها آخر موضع قراءة</button><button class="btn ghost" data-a="x">إغلاق</button></div>`;
    d.onclick = async (ev) => { const k = ev.target.dataset.a; if (!k) return; d.close(); const text = `${vtext(n, v)}\n\n[${s.a}: ${v}]\nمن تطبيق أذكاري`;
      if (k === 'play') play(n, v); else if (k === 'bm') { DB.set('q:bm', bm ? bms().filter((b) => !(b.s === n && b.v === v)) : [...bms(), { s: n, v }]); toast(bm ? 'أُزيلت العلامة' : 'تمت إضافة العلامة'); C.route(); }
      else if (k === 'copy') { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } }
      else if (k === 'share') { if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch {} } }
      else if (k === 'last') { DB.set('q:last', { s: n, v }); toast('تم الحفظ'); } };
    d.showModal(); };
  root.onclick = act; root.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } };
}
function play(s, v) {
  const bar = document.getElementById('abar'), { nf, toast, icon } = C;
  if (!audio) { audio = new Audio(); audio.preload = 'auto'; }
  cur = { s, v, rep: cur?.rep || false };
  document.querySelectorAll('.ayah').forEach((a) => a.style.background = +a.dataset.v === v ? 'var(--bg)' : '');
  document.getElementById('a' + v)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  audio.src = audioUrl(s, v); audio.play().catch(() => toast('تعذّر تشغيل الصوت. التلاوة تحتاج اتصالًا بالإنترنت.'));
  bar.hidden = false;
  bar.innerHTML = `<div class="row" style="gap:10px"><button class="icon-btn" id="pp" aria-label="إيقاف مؤقت">❚❚</button><div style="flex:1"><b>آية ${nf(v)}</b> <small class="sub">· مشاري العفاسي</small><input type="range" id="seek" min="0" max="1000" value="0" aria-label="موضع التلاوة" style="width:100%"></div><button class="icon-btn" id="rep" aria-pressed="${cur.rep}" aria-label="تكرار الآية">↻</button><button class="icon-btn" id="stop" aria-label="إغلاق">✕</button></div>`;
  const pp = document.getElementById('pp'), seek = document.getElementById('seek');
  pp.onclick = () => { if (audio.paused) audio.play(); else audio.pause(); };
  audio.onplay = () => pp.textContent = '❚❚'; audio.onpause = () => pp.textContent = '▶';
  audio.ontimeupdate = () => { if (audio.duration) seek.value = audio.currentTime / audio.duration * 1000; };
  seek.oninput = () => { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; };
  document.getElementById('rep').onclick = (e) => { cur.rep = !cur.rep; e.currentTarget.setAttribute('aria-pressed', cur.rep); };
  document.getElementById('stop').onclick = () => { audio.pause(); bar.hidden = true; document.querySelectorAll('.ayah').forEach((a) => a.style.background = ''); };
  audio.onerror = () => toast('تعذّر تحميل التلاوة. تحقق من الاتصال.');
  audio.onended = () => { if (cur.rep) play(s, v); else if (v < Q[s - 1].v.length) play(s, v + 1); else bar.hidden = true; };
}
export function init(ctx) { C = ctx; }
