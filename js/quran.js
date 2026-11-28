// Quran: text from quran-json (Uthmani, quranenc.com), audio streamed from everyayah.com (Alafasy).
let C, Q = null, TR = null, NORM = null, juz = null, PG = null;
const pad = (n) => String(n).padStart(3, '0');
// [name, everyayah folder, style (m = murattal, j = mujawwad), country]
const RECS = [['مشاري راشد العفاسي','Alafasy_128kbps','m','الكويت'],['عبد الرحمن السديس','Abdurrahmaan_As-Sudais_192kbps','m','السعودية'],['سعود الشريم','Saood_ash-Shuraym_128kbps','m','السعودية'],['ماهر المعيقلي','MaherAlMuaiqly128kbps','m','السعودية'],['سعد الغامدي','Ghamadi_40kbps','m','السعودية'],['عبد الباسط عبد الصمد','Abdul_Basit_Murattal_192kbps','m','مصر'],['عبد الباسط عبد الصمد','Abdul_Basit_Mujawwad_128kbps','j','مصر'],['محمود خليل الحصري','Husary_128kbps','m','مصر'],['محمود خليل الحصري','Husary_128kbps_Mujawwad','j','مصر'],['محمد صديق المنشاوي','Minshawy_Murattal_128kbps','m','مصر'],['محمد صديق المنشاوي','Minshawy_Mujawwad_192kbps','j','مصر'],['مصطفى إسماعيل','Mustafa_Ismail_48kbps','j','مصر'],['محمد جبريل','Muhammad_Jibreel_128kbps','m','مصر'],['محمد عبد الكريم','Muhammad_AbdulKareem_128kbps','m','مصر'],['أحمد نعينع','Ahmed_Neana_128kbps','j','مصر'],['محمود علي البنا','mahmoud_ali_al_banna_32kbps','j','مصر'],['علي حجاج السويسي','Ali_Hajjaj_AlSuesy_128kbps','m','مصر'],['ياسر سلامة','Yaser_Salamah_128kbps','m',''],['هاني الرفاعي','Hani_Rifai_192kbps','m','السعودية'],['علي الحذيفي','Hudhaify_128kbps','m','السعودية'],['عبد الله بصفر','Abdullah_Basfar_192kbps','m','السعودية'],['إبراهيم الأخضر','Ibrahim_Akhdar_32kbps','m','السعودية'],['أبو بكر الشاطري','Abu_Bakr_Ash-Shaatree_128kbps','m','السعودية'],['أحمد بن علي العجمي','ahmed_ibn_ali_al_ajamy_128kbps','m','السعودية'],['صلاح بوخاطر','Salaah_AbdulRahman_Bukhatir_128kbps','m','الإمارات'],['خليفة الطنيجي','khalefa_al_tunaiji_64kbps','m','الإمارات'],['محسن القاسم','Muhsin_Al_Qasim_192kbps','m','السعودية'],['صلاح البدير','Salah_Al_Budair_128kbps','m','السعودية'],['عبد الله مطرود','Abdullah_Matroud_128kbps','m','السعودية'],['ياسر الدوسري','Yasser_Ad-Dussary_128kbps','m','السعودية'],['خالد القحطاني','Khaalid_Abdullaah_al-Qahtaanee_192kbps','m','السعودية'],['سهل ياسين','Sahl_Yassin_128kbps','m','السعودية'],['فارس عباد','Fares_Abbad_64kbps','m','السعودية'],['علي جابر','Ali_Jaber_64kbps','m','السعودية'],['أيمن سويد','Ayman_Sowaid_64kbps','m','سوريا'],['محمد أيوب','Muhammad_Ayyoub_128kbps','m','السعودية']];
const recIdx = () => { const i = C.DB.get('q:rec', 0); return RECS[i] ? i : 0; };
export const AUDIO_CACHE = 'sakina-audio';
export const recCur = () => ({ i: recIdx(), name: RECS[recIdx()][0], style: RECS[recIdx()][2] === 'j' ? 'مجوّد' : 'مرتّل', folder: RECS[recIdx()][1] });
export const ayahUrl = (folder, s, v) => `https://everyayah.com/data/${folder}/${pad(s)}${pad(v)}.mp3`;
let blobUrl = '';
async function playAyah(audio, s, v, fail) {
  const url = audioUrl(s, v); let src = url;
  try { const c = await caches.open(AUDIO_CACHE), hit = await c.match(url); if (hit) { if (blobUrl) URL.revokeObjectURL(blobUrl); src = blobUrl = URL.createObjectURL(await hit.blob()); } } catch {}
  audio.src = src; audio.play().catch(fail);
}
const audioUrl = (s, v) => `https://everyayah.com/data/${RECS[recIdx()][1]}/${pad(s)}${pad(v)}.mp3`;
const nz = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ۥ|ۦ/g, '');
export async function load() {
  if (!Q) { Q = await (await fetch('data/quran.json')).json(); juz = await (await fetch('data/juz.json')).json(); PG = await (await fetch('data/pages.json')).json(); }
}
async function loadTr() { if (!TR) TR = await (await fetch('data/quran_en.json')).json(); }
export const total = () => 6236;
export const slen = (n) => Q[n - 1].v.length;
export const pgStart = (p) => PG[p - 1];
export const verseText = (s, v) => Q[s - 1].v[v - 1];
export const verse = (s, v) => (Q ? Q[s - 1].v[v - 1] : null);
export const surahName = (n) => Q[n - 1].a;
export function searchSurahs(t) { const v = nz(t); return Q.filter((s) => nz(s.a).includes(v) || s.t.toLowerCase().includes(t.toLowerCase())).slice(0, 5); }
export const readCount = () => C.DB.keys().filter((k) => k.startsWith('qr:')).reduce((a, k) => a + C.DB.get(k).length, 0);
export const lastPos = () => C.DB.get('q:last', null);
export const todayRead = () => C.DB.get('qd:' + C.DB.dayKey(), []).length;
const markToday = (pairs) => { const k = 'qd:' + C.DB.dayKey(), a = C.DB.get(k, []), s = new Set(a); pairs.forEach(([x, y]) => s.add(x + ':' + y)); if (s.size !== a.length) C.DB.set(k, [...s]); };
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
  const tabs = [['surahs', 'السور'], ['juz', 'الأجزاء'], ['bookmarks', 'العلامات'], ['notes', 'ملاحظاتي']];
  return `<div class="top"><div><h1>القرآن الكريم</h1><p class="sub">١١٤ سورة · ٦٬٢٣٦ آية</p></div></div>
  <div class="grid" style="margin-bottom:14px"><a class="card tile q-read" href="#/quran/s/${last ? last.s : 1}${last ? '/' + last.v : ''}">${icon('quran')}<b>اقرأ</b><span class="meta">${last ? 'أكمل من حيث توقفت' : 'ابدأ من الفاتحة'}</span></a><a class="card tile q-listen" href="#/quran/listen">${icon('beads')}<b>استمع</b><span class="meta">تلاوة آية بآية</span></a></div>
  ${last ? (() => { const pn = pageOf(last.s, last.v), jj = juzOf(last.s, last.v); return `<a class="hero" style="display:block;margin-bottom:14px" href="#/quran/s/${last.s}/${last.v}"><div class="row" style="justify-content:space-between;align-items:center"><div><p class="sub">أنت الآن في</p><h1>سورة ${esc(Q[last.s - 1].a)}</h1><p class="sub">الجزء ${nf(jj)} · الآية ${nf(last.v)}</p></div><div class="chip-lite" style="text-align:center;padding:10px 14px"><b style="font-size:1.4rem">${nf(pn)}</b><br><small>صفحة</small></div></div><div class="bar" style="margin-top:12px"><i style="width:${pn / 604 * 100}%"></i></div></a>`; })() : ''}
  <div class="card"><div class="row"><div style="flex:1"><b>تقدّم الختمة</b><p class="sub">${nf(rc)} آية من ${nf(6236)} (تُحسب الآية بعد بقائها ظاهرة على الشاشة لثوانٍ)</p><div class="bar" style="margin-top:8px"><i style="width:${pc}%"></i></div></div><b class="stat" style="font-size:1.3rem">${nf(Math.round(pc * 10) / 10)}٪</b></div>${rc ? '<button class="btn ghost sm" id="khreset" style="margin-top:12px">بدء ختمة جديدة</button>' : ''}</div>
  <div id="qres"></div>
  <div class="chips" style="margin:14px 0" id="qtabs">${tabs.map(([k, l]) => `<a class="chip" href="#/quran${k === 'surahs' ? '' : '/' + k}" aria-pressed="${tab === k}">${l}</a>`).join('')}</div>
  <div id="qlist">${tab === 'juz' ? juzList() : tab === 'bookmarks' ? bmList() : tab === 'notes' ? notesList() : surahList()}</div>
  <div class="qsbar"><input type="search" id="qs" placeholder="سورة، كلمات من آية، جزء، أو رقم صفحة" aria-label="بحث في القرآن" value="${esc(q)}"></div>`;
}
function surahList() {
  const { nf, esc } = C;
  return `<div class="list">${Q.map((s) => `<a class="item" href="#/quran/s/${s.n}"><span class="chip" style="min-width:44px;text-align:center">${nf(s.n)}</span><span class="grow"><b style="font-family:Amiri,serif;font-size:1.25rem">${esc(s.a)}</b><br><small>${esc(s.t)} · ${s.y === 'meccan' ? 'مكية' : 'مدنية'} · ${nf(s.v.length)} آية</small></span><small class="sub">ص ${nf(pageOf(s.n, 1))}</small></a>`).join('')}</div>`;
}
function juzList() {
  const { nf } = C;
  return `<div class="list">${juz.map((j) => `<a class="item" href="#/quran/s/${j.m[0].s}/${+j.m[0].r.split('-')[0]}"><span class="chip" style="min-width:44px;text-align:center">${nf(j.j)}</span><span class="grow"><b>الجزء ${nf(j.j)}</b><br><small>يبدأ من سورة ${Q[j.m[0].s - 1].a}، الآية ${nf(j.m[0].r.split('-')[0])}</small></span><small class="sub">ص ${nf(pageOf(j.m[0].s, +j.m[0].r.split('-')[0]))}</small></a>`).join('')}</div>`;
}

// ayah notes: one key per verse (qn:S:V), kept on the device and synced only inside the user's own account
export const noteOf = (s, v) => C.DB.get(`qn:${s}:${v}`, null);
export const allNotes = () => C.DB.keys().filter((k) => k.startsWith('qn:')).map((k) => { const [, s, v] = k.split(':'); return { s: +s, v: +v, ...C.DB.get(k) }; }).sort((a, b) => b.at - a.at);
export function noteDlg(s, v) {
  const { esc, toast, DB, nf } = C, cur = noteOf(s, v), d = document.createElement('dialog'); d.className = 'phdlg';
  d.innerHTML = `<h2 style="margin:0 0 4px">ملاحظتي</h2><p class="sub" style="margin:0 0 10px">سورة ${esc(Q[s - 1].a)} · آية ${v}</p><p class="zekr nq" style="font-size:1.1rem;margin:0 0 12px">${esc(vtext(s, v))}</p><textarea id="nt" class="ninp" rows="5" maxlength="600" placeholder="اكتب ما خطر لك عند هذه الآية">${esc(cur?.t || '')}</textarea><p class="sub" style="margin:6px 0 0;text-align:end"><span id="nc">0</span>/600</p><div class="phacts" style="margin-top:10px"><button class="chip pri" data-a="ok">حفظ</button>${cur ? '<button class="chip danger" data-a="del">حذف الملاحظة</button>' : ''}<button class="chip ghost" data-a="x">إلغاء</button></div>`;
  document.body.appendChild(d); d.addEventListener('close', () => d.remove());
  const t = d.querySelector('#nt'), n = d.querySelector('#nc'); const cnt = () => { n.textContent = t.value.length; }; t.oninput = cnt; cnt();
  d.onclick = (e) => { const a = e.target.dataset.a; if (!a) return; if (a === 'ok') { const x = t.value.trim(); if (!x) { toast('اكتب ملاحظة أو اضغط إلغاء'); return; } DB.set(`qn:${s}:${v}`, { t: x, at: Date.now() }); toast('تم حفظ الملاحظة'); } else if (a === 'del') { DB.del(`qn:${s}:${v}`); toast('حُذفت الملاحظة'); } d.close(); C.route(); };
  d.showModal(); setTimeout(() => t.focus(), 50);
}
function notesList() {
  const { esc, nf } = C, l = allNotes();
  if (!l.length) return `<div class="card empty">لا ملاحظات بعد. اضغط على أي آية ثم "ملاحظة" لتدوّن ما خطر لك.</div>`;
  return `<div class="list">${l.map((b) => `<a class="item" href="#/quran/s/${b.s}/${b.v}"><span class="grow"><span class="nvt">${esc(vtext(b.s, b.v).slice(0, 90))}…</span><br><b class="nbody">${esc(b.t)}</b><br><small>سورة ${esc(Q[b.s - 1].a)} · ${b.v}</small></span></a>`).join('')}</div>`;
}
function bmList() {
  const { nf, esc } = C, l = bms();
  if (!l.length) return `<div class="card empty">لا علامات بعد. اضغط على أي آية ثم "علامة".</div>`;
  return `<div class="list">${l.map((b) => `<a class="item" href="#/quran/s/${b.s}/${b.v}"><span class="grow">${esc(vtext(b.s, b.v).slice(0, 80))}…<br><small>سورة ${esc(Q[b.s - 1].a)} · ${nf(b.v)}</small>${noteOf(b.s, b.v) ? `<br><b class="nbody">${esc(noteOf(b.s, b.v).t)}</b>` : ''}</span></a>`).join('')}</div>`;
}
export function bindHome() {
  const q = document.getElementById('qs'); const res = document.getElementById('qres'), list = document.getElementById('qlist');
  q.oninput = () => {
    const raw = q.value.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    if (/^\d{1,3}$/.test(raw)) { const n = +raw, { nf } = C; const hs = [];
      if (n >= 1 && n <= 604) hs.push(`<a class="item" href="#/quran/p/${n}"><span class="grow"><b>صفحة ${nf(n)}</b></span></a>`);
      if (n >= 1 && n <= 114) hs.push(`<a class="item" href="#/quran/s/${n}"><span class="grow"><b>سورة ${C.esc(Q[n - 1].a)}</b></span></a>`);
      if (n >= 1 && n <= 30) hs.push(`<a class="item" href="#/quran/s/${juz[n - 1].m[0].s}/${+juz[n - 1].m[0].r.split('-')[0]}"><span class="grow"><b>الجزء ${nf(n)}</b></span></a>`);
      list.hidden = true; res.innerHTML = `<div class="list" style="margin-top:12px">${hs.join('') || '<div class="empty">لا نتائج</div>'}</div>`; return; }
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
export function leave() { if (!/#\/quran\/[sp]\//.test(location.hash)) lastPg = 0; document.body.classList.remove('mushaf'); obs?.disconnect(); obs = null; Object.values(timers).forEach(clearTimeout); timers = {}; if (audio) { audio.pause(); audio = null; } cur = null; }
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
    if (e.isIntersecting && document.visibilityState === 'visible') { if (!seen.has(v) && !timers[v]) timers[v] = setTimeout(() => { seen.add(v); DB.set('qr:' + n, [...seen]); markToday([[n, v]]); DB.set('q:last', { s: n, v }); C.markActive(); delete timers[v]; }, 2500); }
    else if (timers[v]) { clearTimeout(timers[v]); delete timers[v]; }
  }), { threshold: .8 });
  root.querySelectorAll('.ayah').forEach((a) => obs.observe(a));
  if (location.hash.endsWith('/play')) setTimeout(() => play(n, startV || 1), 200);
  if (startV) setTimeout(() => { const el = document.getElementById('a' + startV); el?.scrollIntoView({ block: 'center' }); if (el) el.style.background = 'var(--bg)'; }, 60);
  // verse actions
  const act = (e) => { const a = e.target.closest('.ayah'); if (!a) return; const v = +a.dataset.v, d = document.getElementById('dlg'), bm = isBm(n, v);
    d.innerHTML = `<h2 style="margin:0 0 6px">${esc(s.a)} · ${nf(v)}</h2><div class="list"><button class="btn ghost" data-a="play">استمع</button><button class="btn ghost" data-a="bm">${bm ? 'إزالة العلامة' : 'علامة'}</button><button class="btn ghost" data-a="note">${noteOf(n, v) ? 'تعديل ملاحظتي' : 'ملاحظة'}</button><button class="btn ghost" data-a="copy">نسخ</button><button class="btn ghost" data-a="share">مشاركة</button><button class="btn ghost" data-a="last">اعتبرها آخر موضع قراءة</button><button class="btn ghost" data-a="x">إغلاق</button></div>`;
    d.onclick = async (ev) => { const k = ev.target.dataset.a; if (!k) return; d.close(); const text = `${vtext(n, v)}\n\n[${s.a}: ${v}]\nمن تطبيق سكينة`;
      if (k === 'note') noteDlg(n, v); else if (k === 'play') play(n, v); else if (k === 'bm') { DB.set('q:bm', bm ? bms().filter((b) => !(b.s === n && b.v === v)) : [...bms(), { s: n, v }]); toast(bm ? 'أُزيلت العلامة' : 'تمت إضافة العلامة'); C.route(); }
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
  playAyah(audio, s, v, () => toast('تعذّر تشغيل الصوت. التلاوة تحتاج اتصالًا بالإنترنت.'));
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


/* ---- mushaf page view (604 pages, boundaries from api.quran.com) ---- */
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
export const pageOf = (s, v) => { let lo = 0, hi = 603; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cmp(PG[m], [s, v]) <= 0) lo = m; else hi = m - 1; } return lo + 1; };
export const pageVerses = (p) => { const out = [], st = PG[p - 1], en = PG[p] || [115, 1]; let [s, v] = st; while (cmp([s, v], en) < 0) { out.push([s, v]); if (v < Q[s - 1].v.length) v++; else { s++; v = 1; } } return out; };
const juzOf = (s, v) => { for (const j of juz) for (const m of j.m) { const [a, b] = m.r.split('-').map(Number); if (m.s === s && v >= a && v <= b) return j.j; } return 0; };
let sel = null, mp = 1, lastPg = 0;
export function mushafRoute(c, d) { // /quran/s/N[/V] or /quran/p/N
  return { page: c === 'p' ? Math.min(604, Math.max(1, +d || 1)) : pageOf(+d || 1, +arguments[2] || 1) };
}
export function page(p) {
  const { nf, esc, icon } = C; const turn = lastPg && lastPg !== p ? (p > lastPg ? 'tn' : 'tp') : ''; lastPg = p; mp = p; sel = null; const vs = pageVerses(p), first = vs[0], hide = C.DB.get('q:hide', false);
  let body = '', curS = 0;
  for (const [s, v] of vs) {
    if (v === 1) { body += `<div class="msurah"><span>سورة ${esc(Q[s - 1].a)}</span></div>${s !== 1 && s !== 9 ? `<p class="mbas">${esc(Q[0].v[0])}</p>` : ''}`; }
    curS = s;
    body += `<span class="mv" data-k="${s}:${v}" tabindex="0" role="button">${esc(vtext(s, v))} <span class="vm" aria-label="آية ${v}">${nf(v)}</span>${isBm(s, v) ? '<span class="mstar">★</span>' : ''}</span> `;
  }
  const pg = `<section class="mpage${hide ? ' hide' : ''} ${turn}" id="mpage" data-p="${p}">
   <div class="mph"><span class="mpp">الجزء ${nf(juzOf(first[0], first[1]))}</span><i class="mor" aria-hidden="true"></i><span class="mpp">سورة ${esc(Q[first[0] - 1].a)}</span></div>
   <div class="mtext" dir="rtl">${body}</div>
   <div class="mfoot"><a class="mnav" aria-label="الصفحة التالية" href="#/quran/p/${Math.min(604, p + 1)}">‹</a><a class="mnav" aria-label="الصفحة السابقة" href="#/quran/p/${Math.max(1, p - 1)}">›</a><span class="mpn" id="pnum">${nf(p)}</span></div></section>
   <div class="mbar" id="mbar" role="toolbar" aria-label="أدوات المصحف">
     <a class="mb" href="#/quran/l/${first[0]}" aria-label="عرض القائمة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg></a>
     <button class="mb" id="mset" aria-label="الإعدادات">${icon('gear')}</button>
     <button class="mb" id="mbm" aria-label="علامة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>
     <button class="mb" id="mrep" aria-pressed="false" aria-label="تكرار الآية">↻</button>
     <button class="mb mplay" id="mplay" aria-label="تشغيل">▶</button>
     <button class="mb" id="mhide" aria-pressed="${hide}" aria-label="إخفاء النص للحفظ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg></button>
     <button class="mb" id="mrec" aria-label="اختيار القارئ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
     <a class="mb" href="#/quran" aria-label="فهرس السور">${icon('quran')}</a>
     <a class="mb home" href="#/" aria-label="الرئيسية">${icon('home')}</a></div>`;
  return pg;
}
export function bindPage(p) {
  document.body.classList.add('mushaf');
  const root = document.getElementById('mpage'), { toast, DB, nf, esc } = C, vs = pageVerses(p);
  const el = (k) => root.querySelector(`[data-k="${k}"]`);
  const choose = (k) => { sel = k; root.querySelectorAll('.mv').forEach((e) => e.classList.toggle('sel', e.dataset.k === k)); };
  const cur0 = () => sel || vs.map(([s, v]) => `${s}:${v}`)[0];
  root.querySelector('.mtext').onclick = (e) => { const m = e.target.closest('.mv'); if (!m) return; if (sel === m.dataset.k) dlg(m.dataset.k); else choose(m.dataset.k); };
  root.querySelector('.mtext').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.click(); } };
  function dlg(k) { const [s, v] = k.split(':').map(Number), d = document.getElementById('dlg'), bm = isBm(s, v);
    d.innerHTML = `<h2 style="margin:0 0 6px">${esc(Q[s - 1].a)} · ${nf(v)}</h2><p class="sub" id="trl" dir="ltr" style="text-align:left" hidden></p><div class="list"><button class="btn ghost" data-a="tr">الترجمة الإنجليزية</button><button class="btn ghost" data-a="note">${noteOf(s, v) ? 'تعديل ملاحظتي' : 'ملاحظة'}</button><button class="btn ghost" data-a="copy">نسخ</button><button class="btn ghost" data-a="share">مشاركة</button><button class="btn ghost" data-a="last">اعتبرها آخر موضع قراءة</button><button class="btn ghost" data-a="x">إغلاق</button></div>`;
    d.onclick = async (ev) => { const a = ev.target.dataset.a; if (!a) return; const text = `${vtext(s, v)}\n\n[${Q[s - 1].a}: ${v}]\nمن تطبيق سكينة`;
      if (a === 'note') { d.close(); noteDlg(s, v); return; }
      if (a === 'tr') { try { await loadTr(); const t = document.getElementById('trl'); t.textContent = TR[s - 1][v - 1]; t.hidden = false; } catch { toast('الترجمة تحتاج اتصالًا في أول مرة'); } return; }
      d.close();
      if (a === 'copy') { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } }
      else if (a === 'share') { if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch {} } }
      else if (a === 'last') { DB.set('q:last', { s, v }); toast('تم الحفظ'); } };
    d.showModal(); }
  document.getElementById('mrec').onclick = () => reciters();
  document.getElementById('mbm').onclick = () => { const [s, v] = cur0().split(':').map(Number); DB.set('q:bm', isBm(s, v) ? bms().filter((b) => !(b.s === s && b.v === v)) : [...bms(), { s, v }]); toast(isBm(s, v) ? 'أُزيلت العلامة' : 'تمت إضافة العلامة'); C.route(); };
  document.getElementById('mhide').onclick = (e) => { const h = !DB.get('q:hide', false); DB.set('q:hide', h); root.classList.toggle('hide', h); e.currentTarget.setAttribute('aria-pressed', h); toast(h ? 'النص مخفي. اضغط على الآية لإظهارها' : 'النص ظاهر'); };
  root.addEventListener('click', (e) => { const m = e.target.closest('.mv'); if (m && root.classList.contains('hide')) m.classList.toggle('peek'); });
  document.getElementById('mset').onclick = () => { const d = document.getElementById('dlg'), f = DB.get('fs', 1.6), rc = DB.get('q:rc', 1), pr = DB.get('q:pr', 1), pc = DB.get('q:pg', 'def'), wk = DB.get('q:wake', false);
    const seg = (k, cur, opts) => `<div class="seg" role="group" style="flex-wrap:wrap">${opts.map(([v, l]) => `<button data-s="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
    d.innerHTML = `<h2 style="margin:0 0 10px">إعدادات المصحف</h2>
    <b>حجم الخط</b><div class="row" style="gap:8px;justify-content:center;margin:6px 0 12px"><button class="btn ghost" data-a="m">أصغر</button><b>${nf(Math.round(f * 100 / 1.6))}٪</b><button class="btn ghost" data-a="p">أكبر</button></div>
    <b>لون الصفحة</b><div class="pgc">${[['def', 'الافتراضي'], ['cream', 'كريمي'], ['sepia', 'ورقي'], ['night', 'ليلي']].map(([v, l]) => `<button data-s="pg" data-v="${v}" class="pgc-${v}" aria-pressed="${pc === v}"><i></i>${l}</button>`).join('')}</div>
    <b>تكرار كل آية</b>${seg('rc', rc, [[1, '١'], [2, '٢'], [3, '٣'], [5, '٥'], [10, '١٠']])}
    <b>تكرار الصفحة</b>${seg('pr', pr, [[1, '١'], [2, '٢'], [3, '٣'], [5, '٥'], [0, '∞']])}
    <div class="row" style="justify-content:space-between;margin-top:12px"><b>إبقاء الشاشة مضاءة أثناء التلاوة</b><button class="tgl" id="wkt" role="switch" aria-checked="${wk}" aria-label="إبقاء الشاشة مضاءة"><i></i></button></div>
    <div class="list" style="margin-top:12px"><button class="btn ghost" data-a="th">تبديل الوضع الفاتح/الداكن</button><a class="btn ghost" href="#/settings" data-a="x">كل الإعدادات</a><button class="btn ghost" data-a="x">إغلاق</button></div>`;
    d.onclick = (ev) => { const t = ev.target.closest('button,a'); if (!t) return; const sg = t.dataset.s;
      if (sg) { const v = sg === 'pg' ? t.dataset.v : +t.dataset.v; DB.set(sg === 'pg' ? 'q:pg' : 'q:' + sg, v); d.querySelectorAll(`[data-s="${sg}"]`).forEach((x) => x.setAttribute('aria-pressed', x === t)); if (sg === 'pg') root.dataset.pc = v; if (sg === 'rc') cnt = 0; if (sg === 'pr') pcnt = 0; return; }
      if (t.id === 'wkt') { const on = !DB.get('q:wake', false); DB.set('q:wake', on); t.setAttribute('aria-checked', on); if (on && !('wakeLock' in navigator)) toast('جهازك لا يدعم هذه الميزة'); else if (!on) relWake(); else if (audio && !audio.paused) getWake(); return; }
      const a = t.dataset.a; if (!a) return; if (a === 'm' || a === 'p') { const n = Math.min(2.4, Math.max(1.1, +(f + (a === 'p' ? .15 : -.15)).toFixed(2))); DB.set('fs', n); C.applyPrefs(); d.close(); document.getElementById('mset').click(); } else if (a === 'th') { document.querySelector('#bar [data-theme-toggle], #bar .icon-btn')?.click(); d.close(); } else d.close(); };
    d.showModal(); };
  // swipe between pages (RTL: swipe right = next)
  let x0 = null; root.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 80) location.hash = '#/quran/p/' + Math.min(604, Math.max(1, p + (dx > 0 ? 1 : -1))); });
  // audio, page by page
  const hl = (k) => { root.querySelectorAll('.mv').forEach((e) => e.classList.toggle('playing', e.dataset.k === k)); };
  let rep = false, cnt = 0, pcnt = 0, wl = null; const playBtn = document.getElementById('mplay');
  const getWake = async () => { if (!DB.get('q:wake', false) || !('wakeLock' in navigator)) return; try { wl = await navigator.wakeLock.request('screen'); } catch {} };
  const relWake = () => { try { wl?.release(); } catch {} wl = null; };
  root.dataset.pc = DB.get('q:pg', 'def');
  const tx = root.querySelector('.mtext');
  const fit = () => { if (!tx.isConnected) return; tx.style.removeProperty('font-size'); if (DB.get('qfs', 1.6) > 1.65) return;
    const hi0 = parseFloat(getComputedStyle(tx).fontSize) || 21, min = 14.5; let lo = min, hi = hi0, ok = min;
    if (tx.scrollHeight <= tx.clientHeight + 1) return;
    for (let i = 0; i < 9 && hi - lo > .25; i++) { const m = (lo + hi) / 2; tx.style.setProperty('font-size', m + 'px', 'important'); if (tx.scrollHeight <= tx.clientHeight + 1) { ok = m; lo = m; } else hi = m; }
    tx.style.setProperty('font-size', ok + 'px', 'important'); };
  fit(); document.fonts?.ready.then(fit); setTimeout(fit, 300);
  const rz = () => fit(); window.addEventListener('resize', rz); (window.__mfit ||= []).forEach((f) => window.removeEventListener('resize', f)); window.__mfit = [rz];
  const run = (k) => { const [s, v] = k.split(':').map(Number); cur = { s, v }; hl(k); choose(k);
    if (!audio) { audio = new Audio(); audio.preload = 'auto'; }
    playAyah(audio, s, v, () => toast('التلاوة تحتاج اتصالًا بالإنترنت'));
    audio.onplay = () => { playBtn.textContent = '❚❚'; getWake(); }; audio.onpause = () => { playBtn.textContent = '▶'; relWake(); };
    audio.onerror = () => toast('تعذّر تحميل التلاوة. تحقق من الاتصال.');
    audio.onended = () => { if (rep) return run(k); if (++cnt < DB.get('q:rc', 1)) return run(k); cnt = 0; const i = vs.findIndex(([a, b]) => a === s && b === v); if (i < vs.length - 1) run(vs[i + 1].join(':')); else { const pr = DB.get('q:pr', 1); if (pr !== 1 && (pr === 0 || ++pcnt < pr)) return run(vs[0].join(':')); pcnt = 0; playBtn.textContent = '▶'; hl(''); if (p < 604) { location.hash = '#/quran/p/' + (p + 1) + '/play'; } } }; };
  playBtn.onclick = () => { if (audio && !audio.paused) audio.pause(); else if (audio && audio.src && cur && el(cur.s + ':' + cur.v)) audio.play(); else run(cur0()); };
  document.getElementById('mrep').onclick = (e) => { rep = !rep; e.currentTarget.setAttribute('aria-pressed', rep); toast(rep ? 'تكرار الآية مفعّل' : 'تكرار الآية متوقف'); };
  if (location.hash.endsWith('/play')) setTimeout(() => run(cur0()), 200);
  { const l0 = vs[vs.length - 1]; if (l0) DB.set('q:last', { s: l0[0], v: l0[1], p }); } // reading position is saved the moment a page opens
  // read tracking: page open and visible for 8s
  timers.page = setTimeout(() => { if (document.visibilityState !== 'visible') return; const by = {}; vs.forEach(([s, v]) => (by[s] ||= []).push(v)); for (const s in by) DB.set('qr:' + s, [...new Set([...DB.get('qr:' + s, []), ...by[s]])]); markToday(vs); const l = vs[vs.length - 1]; DB.set('q:last', { s: l[0], v: l[1], p }); C.markActive(); }, 8000);
  if (location.hash.split('/')[4] && /^\d+$/.test(location.hash.split('/')[4]) && location.hash.split('/')[3] !== 'p') {}
}
export function init(ctx) { C = ctx; }

function reciters() {
  const { nf, esc, DB } = C, d = document.getElementById('dlg'); let tab = 'all', q = '', pv = null;
  const draw = () => { const cur = recIdx(), c = RECS[cur];
    const rows = RECS.map((r, i) => [r, i]).filter(([r]) => (tab === 'all' || r[2] === tab) && (!q || nz(r[0]).includes(nz(q))));
    d.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">اختر القارئ</h2><button class="btn sm" data-a="done">تم</button></div>
    <input type="search" id="rq" placeholder="ابحث عن قارئ" value="${esc(q)}" aria-label="بحث عن قارئ">
    <div class="rcur"><span class="av">${esc(c[0][0])}</span><div><small>القارئ الحالي</small><br><b>${esc(c[0])}</b><br><small>${c[3] ? esc(c[3]) + ' · ' : ''}${c[2] === 'j' ? 'مجوّد' : 'مرتّل'}</small></div></div>
    <div class="chips" style="margin:10px 0">${[['all', 'الكل'], ['m', 'مرتّل'], ['j', 'مجوّد']].map(([k, l]) => `<button class="chip" data-t="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
    <div class="rlist">${rows.map(([r, i]) => `<div class="rrow${i === cur ? ' on' : ''}" data-i="${i}" role="radio" aria-checked="${i === cur}" tabindex="0"><span class="rdot">${i === cur ? '✓' : ''}</span><button class="mb rpv" data-p="${i}" aria-label="معاينة">${pv === i ? '❚❚' : '▶'}</button><span class="grow"><b>${esc(r[0])}</b><br><small>${r[3] ? esc(r[3]) + ' · ' : ''}${r[2] === 'j' ? 'مجوّد' : 'مرتّل'}</small></span><span class="av">${esc(r[0][0])}</span></div>`).join('') || '<div class="empty">لا نتائج</div>'}</div><p class="sub" style="margin-top:10px">المصدر: everyayah.com. التلاوة تحتاج اتصالًا بالإنترنت.</p>`;
    const rq = d.querySelector('#rq'); rq.oninput = () => { q = rq.value; const pos = rq.selectionStart; draw(); const n = d.querySelector('#rq'); n.focus(); n.setSelectionRange(pos, pos); };
  };
  d.onclick = (e) => { const t = e.target.closest('[data-t]'), pbt = e.target.closest('[data-p]'), row = e.target.closest('[data-i]'), a = e.target.dataset.a;
    if (a === 'done') { prev?.pause(); d.close(); return; }
    if (t) { tab = t.dataset.t; draw(); return; }
    if (pbt) { const i = +pbt.dataset.p; if (pv === i) { prev.pause(); pv = null; } else { prev?.pause(); prev = new Audio(`https://everyayah.com/data/${RECS[i][1]}/001001.mp3`); prev.play().catch(() => C.toast('المعاينة تحتاج اتصالًا بالإنترنت')); prev.onended = () => { pv = null; draw(); }; pv = i; } draw(); return; }
    if (row) { DB.set('q:rec', +row.dataset.i); if (audio) { audio.pause(); audio = null; } draw(); } };
  d.onclose = () => { prev?.pause(); };
  draw(); d.showModal();
}
let prev = null;
