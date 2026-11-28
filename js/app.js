import * as DB from './db.js';
import { icon } from './icons.js';
const $ = (s, r = document) => r.querySelector(s);
const nf = (n) => Number(n).toLocaleString('ar-EG');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = $('#view');
let DATA = null;
const today = () => DB.dayKey();

/* ---------- ui helpers ---------- */
function toast(msg, action) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span>${esc(msg)}</span>`;
  if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { action.fn(); t.remove(); }; t.append(b); }
  $('#toasts').append(t); setTimeout(() => t.remove(), action ? 12000 : 2600);
}
function confirmBox(title, text, okLabel = 'تأكيد') {
  return new Promise((res) => {
    const d = $('#dlg'); d.innerHTML = `<h2 style="margin:0 0 8px">${esc(title)}</h2><p class="sub">${esc(text)}</p><div class="acts"><button class="btn ghost sm" value="no">إلغاء</button><button class="btn sm" value="ok">${esc(okLabel)}</button></div>`;
    d.onclick = (e) => { const v = e.target.value; if (v) { d.close(); res(v === 'ok'); } };
    d.oncancel = () => res(false); d.showModal();
  });
}
const buzz = (ms = 15) => { if (DB.get('haptic', true)) navigator.vibrate?.(ms); };
let actx;
function click() { if (!DB.get('sound', false)) return; try { actx ||= new AudioContext(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 660; g.gain.value = .05; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + .05); } catch {} }

/* ---------- state helpers ---------- */
const cnt = (id) => DB.get(`c:${today()}:${id}`, 0);
const isDone = (it) => cnt(it.id) >= it.repeatCount;
const favs = () => DB.get('fav', []);
function markActive() { DB.set(`active:${today()}`, 1); }
function catItems(cid) { return DATA.items.filter((i) => i.categoryId === cid); }
function catDone(cid) { const l = catItems(cid); return [l.filter(isDone).length, l.length]; }
function pushRecent(cid) { DB.set('recent', [cid, ...DB.get('recent', []).filter((x) => x !== cid)].slice(0, 4)); }
function applyPrefs() {
  const t = DB.get('theme', 'system');
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#0f1714' : '#123D32';
  const r = document.documentElement.style;
  r.setProperty('--fs', DB.get('fs', 1.6) + 'rem'); r.setProperty('--lh', DB.get('lh', 2.2));
}

/* ---------- nav ---------- */
const NAV = [['/', 'الرئيسية', 'home'], ['/adhkar', 'الأذكار', 'book'], ['/tasbeeh', 'التسبيح', 'beads'], ['/quran', 'القرآن', 'quran'], ['/more', 'المزيد', 'more']];
function renderNav(path) {
  const base = '/' + (path.split('/')[1] || '');
  const moreSet = ['/favorites', '/stats', '/settings', '/about', '/privacy', '/terms', '/prayer', '/qibla', '/duas', '/calendar', '/more'];
  $('#nav').innerHTML = `<div class="brand">أذكاري</div>` + NAV.map(([h, l, i]) => {
    const cur = h === '/' ? path === '/' : h === '/more' ? moreSet.includes(base) : base === h;
    return `<a href="#${h}" ${cur ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`;
  }).join('');
}

/* ---------- views ---------- */
function hijri() { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'long' }).format(new Date()); } catch { return ''; } }
const greg = () => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full' }).format(new Date());

function ring(p, id = '') {
  const c = 2 * Math.PI * 34;
  return `<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="${Math.round(p * 100)}٪"><circle class="bg" cx="40" cy="40" r="34"/><circle class="fg" cx="40" cy="40" r="34" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 40 40)"/></svg>`;
}

function Home() {
  const goalCats = ['morning', 'evening', 'sleep'];
  let d = 0, t = 0; goalCats.forEach((c) => { const [a, b] = catDone(c); d += a; t += b; });
  const p = t ? d / t : 0, name = DB.get('name', '');
  const hr = new Date().getHours();
  const prompt = hr < 11 ? 'morning' : hr < 16 ? null : hr < 21 ? 'evening' : 'sleep';
  const cats = Object.fromEntries(DATA.categories.map((c) => [c.id, c]));
  const recent = DB.get('recent', []).map((id) => cats[id]).filter(Boolean);
  const fav = favs().map((id) => DATA.items.find((i) => i.id === id)).filter(Boolean).slice(0, 3);
  const pool = catItems('tasbeeh-list').concat(catItems('istighfar'), catItems('salawat'));
  const di = pool[Math.floor(Date.now() / 864e5) % pool.length];
  const tc = (id, ic) => `<a class="card tile" href="#/adhkar/${id}">${icon(ic)}<b>${cats[id].title}</b><span class="meta">${nf(catDone(id)[0])} / ${nf(cats[id].count)} اليوم</span><span class="bar"><i style="width:${cats[id].count ? catDone(id)[0] / cats[id].count * 100 : 0}%"></i></span></a>`;
  return `<section class="hero"><div class="row"><div style="flex:1"><h1>السلام عليكم${name ? '، ' + esc(name) : ''}</h1><p class="sub">${esc(hijri())}<br>${esc(greg())}</p></div>${ring(p)}</div>
  <p style="margin-top:14px">${t ? `أتممت ${nf(d)} من ${nf(t)} ذكرًا في أذكار الصباح والمساء والنوم اليوم.` : ''}</p></section>
  ${prompt ? `<a class="item" style="margin-top:14px" href="#/adhkar/${prompt}">${icon(prompt === 'morning' ? 'sun' : 'moon')}<span class="grow"><b>${cats[prompt].title}</b><br><small>حان وقتها، ابدأ الآن</small></span>${icon('back')}</a>` : ''}
  <h2>اختصارات</h2><div class="grid">${tc('morning', 'sun')}${tc('evening', 'moon')}<a class="card tile" href="#/tasbeeh">${icon('beads')}<b>المسبحة</b><span class="meta">${nf(tsbTotal(today()))} اليوم</span></a><a class="card tile" href="#/quran">${icon('quran')}<b>القرآن الكريم</b><span class="meta">قريبًا</span></a></div>
  ${di ? `<h2>ذكر اليوم</h2><div class="card"><p class="zekr" style="font-size:1.35rem;line-height:2">${esc(di.arabicText)}</p><p class="src">${esc(di.source || '')}</p></div>` : ''}
  ${fav.length ? `<h2>المفضلة</h2><div class="list">${fav.map((i) => `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${esc(i.arabicText.slice(0, 70))}…</span></a>`).join('')}</div>` : ''}
  ${recent.length ? `<h2>آخر ما فتحته</h2><div class="list">${recent.map((c) => `<a class="item" href="#/adhkar/${c.id}">${icon(c.icon)}<span class="grow">${c.title}</span></a>`).join('')}</div>` : ''}`;
}

function Adhkar(q = '') {
  const cats = DATA.categories.filter((c) => c.count);
  return `<div class="top"><div><h1>الأذكار</h1><p class="sub">${nf(DATA.items.length)} ذكرًا من حصن المسلم</p></div></div>
  <input type="search" id="q" placeholder="ابحث في الأذكار" aria-label="بحث" value="${esc(q)}"><div id="res"></div>
  <div class="grid" id="cats" style="margin-top:14px">${cats.map((c) => { const [d, t] = catDone(c.id); return `<a class="card tile" href="#/adhkar/${c.id}">${icon(c.icon)}<b>${c.title}</b><span class="meta">${c.description}</span><span class="meta">${nf(d)} / ${nf(t)}</span><span class="bar"><i style="width:${d / t * 100}%"></i></span></a>`; }).join('')}</div>`;
}
const norm = (s) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
function bindSearch() {
  const q = $('#q'); if (!q) return;
  q.oninput = () => {
    const v = norm(q.value.trim()), res = $('#res'), cats = $('#cats');
    if (v.length < 2) { res.innerHTML = ''; cats.hidden = false; return; }
    cats.hidden = true;
    const hits = DATA.items.filter((i) => norm(i.arabicText).includes(v) || norm(i.sub || '').includes(v) || norm(i.explanation || '').includes(v)).slice(0, 40);
    res.innerHTML = hits.length ? `<div class="list" style="margin-top:12px">${hits.map((i) => `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${esc(i.arabicText.slice(0, 90))}…<br><small>${esc(DATA.categories.find((c) => c.id === i.categoryId).title)}</small></span></a>`).join('')}</div>` : `<div class="empty">لا نتائج لـ "${esc(q.value)}"</div>`;
  };
}

function Reader(cid, idx) {
  const cat = DATA.categories.find((c) => c.id === cid); if (!cat) return NotFound();
  const list = catItems(cid); idx = Math.min(Math.max(+idx || 0, 0), list.length - 1);
  const it = list[idx], c = cnt(it.id), done = c >= it.repeatCount;
  pushRecent(cid);
  const [dd, tt] = catDone(cid);
  return `<div class="top"><div><a class="sub" href="#/adhkar">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} الأذكار</a><h1>${cat.title}</h1><p class="sub">${nf(idx + 1)} من ${nf(list.length)} · أُنجز ${nf(dd)} من ${nf(tt)} اليوم</p></div>
  <div class="row" style="gap:6px"><button class="icon-btn" id="fsm" aria-label="حجم الخط">أ</button></div></div>
  <article class="card">${it.sub ? `<p class="sub" style="text-align:center;margin-bottom:8px">${esc(it.sub)}</p>` : ''}<p class="zekr">${esc(it.arabicText)}</p>
  ${it.source ? `<p class="src">المصدر: ${esc(it.source)}</p>` : ''}
  ${it.explanation ? `<div class="virtue"><b>الفضل:</b> ${esc(it.explanation)}</div>` : ''}
  <div style="display:flex;justify-content:center"><button class="counter ${done ? 'done' : ''}" id="cnt" aria-label="عدّاد، اضغط للعد"><b>${nf(c)}</b><small>من ${nf(it.repeatCount)}</small></button></div>
  <div class="reader-actions">
   <button class="icon-btn" id="fav" aria-pressed="${favs().includes(it.id)}" aria-label="مفضلة">${icon('fav')}</button>
   <button class="icon-btn" id="copy" aria-label="نسخ">${icon('copy')}</button>
   <button class="icon-btn" id="share" aria-label="مشاركة">${icon('share')}</button>
   <button class="icon-btn" id="reset" aria-label="إعادة العدّاد">${icon('reset')}</button></div></article>
  <div class="pager"><a class="btn ghost sm" ${idx ? `href="#/adhkar/${cid}/${idx - 1}"` : 'aria-disabled="true" style="opacity:.4;pointer-events:none"'}>السابق</a><a class="btn sm" ${idx < list.length - 1 ? `href="#/adhkar/${cid}/${idx + 1}"` : `href="#/adhkar"`}>${idx < list.length - 1 ? 'التالي' : 'إنهاء'}</a></div>`;
}
function bindReader(cid, idx) {
  const list = catItems(cid); idx = Math.min(Math.max(+idx || 0, 0), list.length - 1); const it = list[idx]; if (!it) return;
  const b = $('#cnt'), set = (n) => { DB.set(`c:${today()}:${it.id}`, n); };
  b.onclick = () => {
    const c = cnt(it.id); if (c >= it.repeatCount) { buzz(); return; }
    set(c + 1); markActive(); DB.set(`tot:${today()}`, DB.get(`tot:${today()}`, 0) + 1); buzz(); click();
    b.querySelector('b').textContent = nf(c + 1); b.classList.add('pulse'); setTimeout(() => b.classList.remove('pulse'), 500);
    if (c + 1 >= it.repeatCount) {
      b.classList.add('done'); DB.logEvent('dhikr_done', { id: it.id, cat: cid }); buzz(40);
      if (idx < list.length - 1) setTimeout(() => { if (location.hash.startsWith(`#/adhkar/${cid}`)) location.hash = `#/adhkar/${cid}/${idx + 1}`; }, 900);
      else toast('أتممت هذا القسم، تقبّل الله');
    }
  };
  $('#fav').onclick = (e) => { const f = favs(); const on = !f.includes(it.id); DB.set('fav', on ? [...f, it.id] : f.filter((x) => x !== it.id)); e.currentTarget.setAttribute('aria-pressed', on); toast(on ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة'); };
  const text = `${it.arabicText}\n\n${it.source ? 'المصدر: ' + it.source + '\n' : ''}من تطبيق أذكاري`;
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } };
  $('#share').onclick = async () => { if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { try { await navigator.clipboard.writeText(text); toast('المشاركة غير مدعومة هنا، تم النسخ'); } catch {} } };
  $('#reset').onclick = async () => { if (await confirmBox('إعادة العدّاد', 'سيعود عدّاد هذا الذكر إلى صفر لليوم.', 'إعادة')) { set(0); route(); } };
  $('#fsm').onclick = () => { const s = DB.get('fs', 1.6); DB.set('fs', s >= 2.4 ? 1.2 : +(s + .2).toFixed(1)); applyPrefs(); };
}

/* tasbeeh */
const TS = [['سبحان الله', 'sub'], ['الحمد لله', 'hmd'], ['الله أكبر', 'akb'], ['أستغفر الله', 'ist'], ['لا إله إلا الله', 'hlh'], ['اللهم صل وسلم على نبينا محمد', 'sal']];
const tsbDay = (d) => DB.get(`tsb:${d}`, {});
const tsbTotal = (d) => Object.values(tsbDay(d)).reduce((a, b) => a + b, 0);
function Tasbeeh() {
  const s = DB.get('tsb:cur', { k: 0, n: 0, target: 33 }), tg = s.target, p = tg ? Math.min(s.n / tg, 1) : 0, c = 2 * Math.PI * 46;
  const ses = DB.get('tsb:sessions', []).slice(-5).reverse();
  const allTime = DB.get('tsb:all', 0);
  return `<div class="top t-extra"><div><h1>التسبيح</h1><p class="sub">يُحفظ العدّ تلقائيًا بعد كل ضغطة</p></div><button class="icon-btn" id="focus" aria-label="وضع التركيز">${icon('expand')}</button></div>
  <div class="tasbeeh"><div class="dhikr-name" id="dn">${TS[s.k][0]}</div>
  <button class="tap" id="tap" aria-label="اضغط للتسبيح"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="46"/><circle class="fg" id="fg" cx="50" cy="50" r="46" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg><span class="n" id="n">${nf(s.n)}</span><span class="t" id="tt">${tg ? 'الهدف ' + nf(tg) : 'بدون هدف'}</span></button>
  <div class="chips t-extra" role="group" aria-label="الهدف">${[33, 100, 500, 1000, 0].map((t) => `<button class="chip" data-t="${t}" aria-pressed="${tg === t}">${t ? nf(t) : 'مفتوح'}</button>`).join('')}<button class="chip" id="ct">مخصّص</button></div>
  <div class="chips t-extra" role="group" aria-label="الذكر">${TS.map((d, i) => `<button class="chip" data-k="${i}" aria-pressed="${s.k === i}">${d[0]}</button>`).join('')}</div>
  <div class="row t-extra"><button class="btn ghost sm" id="trs">${icon('reset').replace('<svg', '<svg style="width:18px"')} تصفير</button><button class="btn ghost sm" id="snd" aria-pressed="${DB.get('sound', false)}">${DB.get('sound', false) ? 'الصوت: يعمل' : 'الصوت: متوقف'}</button></div></div>
  <div class="t-extra"><h2>إحصاءات</h2><div class="grid"><div class="card"><div class="stat">${nf(tsbTotal(today()))}</div><span class="sub">اليوم</span></div><div class="card"><div class="stat">${nf(allTime)}</div><span class="sub">الإجمالي</span></div></div>
  ${ses.length ? `<h2>آخر الجلسات</h2><div class="list">${ses.map((x) => `<div class="item"><span class="grow">${esc(x.dhikr)}</span><b>${nf(x.n)}</b></div>`).join('')}</div>` : ''}</div>`;
}
function bindTasbeeh() {
  const get = () => DB.get('tsb:cur', { k: 0, n: 0, target: 33 });
  const saveSession = (s) => { if (s.n > 0) DB.set('tsb:sessions', [...DB.get('tsb:sessions', []), { ts: Date.now(), dhikr: TS[s.k][0], n: s.n }].slice(-100)); };
  $('#tap').onclick = () => {
    const s = get(); s.n++; DB.set('tsb:cur', s);
    const d = tsbDay(today()); d[TS[s.k][1]] = (d[TS[s.k][1]] || 0) + 1; DB.set(`tsb:${today()}`, d); DB.set('tsb:all', DB.get('tsb:all', 0) + 1); markActive();
    const c = 2 * Math.PI * 46; $('#n').textContent = nf(s.n); if (s.target) $('#fg').style.strokeDashoffset = c * (1 - Math.min(s.n / s.target, 1));
    buzz(); click();
    if (s.target && s.n === s.target) { buzz(60); toast('بلغت هدفك، تقبّل الله'); }
  };
  document.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { const s = get(); s.target = +b.dataset.t; DB.set('tsb:cur', s); route(); });
  document.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { const s = get(); if (s.k === +b.dataset.k) return; saveSession(s); DB.set('tsb:cur', { ...s, k: +b.dataset.k, n: 0 }); route(); });
  $('#ct').onclick = () => {
    const d = $('#dlg'); d.innerHTML = `<h2 style="margin:0 0 10px">هدف مخصّص</h2><input id="tv" type="text" inputmode="numeric" placeholder="مثال: 250"><div class="acts"><button class="btn ghost sm" value="x">إلغاء</button><button class="btn sm" value="ok">حفظ</button></div>`;
    d.onclick = (e) => { const v = e.target.value; if (!v) return; if (v === 'ok') { const n = parseInt($('#tv').value.replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)), 10); if (!(n > 0 && n <= 100000)) { toast('أدخل رقمًا بين 1 و 100000'); return; } const s = get(); s.target = n; DB.set('tsb:cur', s); } d.close(); route(); };
    d.showModal();
  };
  $('#trs').onclick = async () => { const s = get(); if (!s.n) return; if (await confirmBox('تصفير العدّاد', 'سيُسجَّل هذا العدد في الجلسات ثم يبدأ عدّ جديد. إجماليك لن يتأثر.', 'تصفير')) { saveSession(s); DB.set('tsb:cur', { ...s, n: 0 }); route(); } };
  $('#snd').onclick = () => { DB.set('sound', !DB.get('sound', false)); route(); };
  $('#focus').onclick = () => { document.body.classList.add('focus-mode'); document.documentElement.requestFullscreen?.().catch(() => {}); const x = document.createElement('button'); x.className = 'icon-btn'; x.style.cssText = 'position:fixed;top:12px;inset-inline-start:12px;z-index:30'; x.setAttribute('aria-label', 'خروج'); x.textContent = '✕'; x.onclick = () => { document.body.classList.remove('focus-mode'); x.remove(); document.fullscreenElement && document.exitFullscreen(); }; document.body.append(x); };
}

const Soon = (t, d) => `<div class="top"><div><h1>${t}</h1></div></div><div class="card empty">${icon('clock').replace('<svg', '<svg style="width:40px;height:40px;color:var(--gold)"')}<p style="margin-top:10px"><b>قريبًا</b></p><p class="sub">${d}</p></div>`;
function More() {
  const L = (h, t, i, d) => `<a class="item" href="#${h}">${icon(i)}<span class="grow"><b>${t}</b><br><small>${d}</small></span>${icon('back')}</a>`;
  return `<div class="top"><h1>المزيد</h1></div><div class="list">
  ${L('/prayer', 'مواقيت الصلاة', 'clock', 'قريبًا')}${L('/qibla', 'القبلة', 'compass', 'قريبًا')}${L('/duas', 'الأدعية', 'heart', 'قريبًا')}${L('/calendar', 'التقويم الهجري', 'cal', 'قريبًا')}
  ${L('/favorites', 'المفضلة', 'fav', nf(favs().length) + ' محفوظ')}${L('/stats', 'الإحصاءات', 'chart', 'تقدّمك الفعلي')}${L('/settings', 'الإعدادات', 'gear', 'المظهر والبيانات')}${L('/about', 'عن أذكاري', 'star', 'الخصوصية والشروط')}</div>`;
}
function Favorites() {
  const l = favs().map((id) => DATA.items.find((i) => i.id === id)).filter(Boolean);
  return `<div class="top"><h1>المفضلة</h1></div>${l.length ? `<div class="list">${l.map((i) => `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${esc(i.arabicText.slice(0, 100))}…<br><small>${esc(DATA.categories.find((c) => c.id === i.categoryId).title)}</small></span></a>`).join('')}</div>` : `<div class="card empty">${icon('fav').replace('<svg', '<svg style="width:40px;height:40px;color:var(--gold)"')}<p style="margin-top:8px">لم تحفظ شيئًا بعد. اضغط على النجمة في أي ذكر لحفظه هنا.</p></div>`}`;
}
async function Stats() {
  const ev = await DB.allEvents(); const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = DB.dayKey(d); days.push({ k, w: new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d), n: ev.filter((e) => e.type === 'dhikr_done' && e.day === k).length + tsbTotal(k) / 33 | 0, t: tsbTotal(k), a: ev.filter((e) => e.type === 'dhikr_done' && e.day === k).length }); }
  const mx = Math.max(1, ...days.map((d) => d.a + d.t / 33));
  let streak = 0; for (let i = 0; i < 400; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (DB.get(`active:${DB.dayKey(d)}`)) streak++; else if (i > 0) break; }
  const tot = DB.keys().filter((k) => k.startsWith('tsb:2')).reduce((a, k) => a + Object.values(DB.get(k)).reduce((x, y) => x + y, 0), 0);
  const done = ev.filter((e) => e.type === 'dhikr_done');
  return `<div class="top"><div><h1>الإحصاءات</h1><p class="sub">كل الأرقام من نشاطك الفعلي على هذا الجهاز</p></div></div>
  <div class="grid"><div class="card"><div class="stat">${nf(tot)}</div><span class="sub">إجمالي التسبيح</span></div><div class="card"><div class="stat">${nf(done.length)}</div><span class="sub">أذكار مُكتملة</span></div><div class="card"><div class="stat">${nf(done.filter((e) => e.day === today()).length)}</div><span class="sub">مُكتملة اليوم</span></div><div class="card"><div class="stat">${nf(streak)}</div><span class="sub">أيام متتالية</span></div></div>
  <h2>آخر ٧ أيام</h2><div class="card"><div class="week">${days.map((d, i) => `<div class="${i === 6 ? 'today' : ''}"><i style="height:${(d.a + d.t / 33) / mx * 100}%"></i>${d.w}</div>`).join('')}</div><p class="sub" style="margin-top:8px">الأعمدة تجمع الأذكار المُكتملة وكل ٣٣ تسبيحة.</p></div>`;
}
function Settings() {
  const th = DB.get('theme', 'system'), seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  return `<div class="top"><h1>الإعدادات</h1></div><div class="card">
  <div class="set"><span>اسمك (للتحية فقط)</span><input type="text" id="nm" value="${esc(DB.get('name', ''))}" maxlength="30" style="max-width:160px"></div>
  <div class="set"><span>المظهر</span>${seg('theme', [['system', 'النظام'], ['light', 'فاتح'], ['dark', 'داكن']], th)}</div>
  <div class="set"><span>حجم خط الأذكار</span>${seg('fs', [[1.3, 'صغير'], [1.6, 'متوسط'], [2, 'كبير']], DB.get('fs', 1.6))}</div>
  <div class="set"><span>تباعد الأسطر</span>${seg('lh', [[1.9, 'ضيّق'], [2.2, 'عادي'], [2.6, 'واسع']], DB.get('lh', 2.2))}</div>
  <div class="set"><span>الاهتزاز</span>${seg('haptic', [[true, 'تشغيل'], [false, 'إيقاف']], DB.get('haptic', true))}</div>
  <div class="set"><span>الصوت</span>${seg('sound', [[true, 'تشغيل'], [false, 'إيقاف']], DB.get('sound', false))}</div></div>
  <h2>بياناتك</h2><div class="card"><p class="sub" style="margin-bottom:12px">كل بياناتك محفوظة على جهازك فقط. لا حسابات ولا تتبّع.</p><div class="row" style="flex-wrap:wrap"><button class="btn ghost sm" id="exp">تصدير نسخة احتياطية</button><button class="btn ghost sm" id="imp">استعادة نسخة</button><button class="btn ghost sm" id="clr" style="color:#b3402f">مسح كل البيانات</button></div><input type="file" id="file" accept="application/json" hidden></div>
  <div id="inst"></div>`;
}
function bindSettings() {
  $('#nm').onchange = (e) => { DB.set('name', e.target.value.trim().slice(0, 30)); toast('تم الحفظ'); };
  document.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => { const k = b.dataset.set; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : (k === 'theme' ? v : +v); DB.set(k, v); applyPrefs(); route(); });
  $('#exp').onclick = async () => { const blob = new Blob([JSON.stringify(await DB.exportAll())], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `azkari-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href); };
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = async (e) => { try { await DB.importAll(JSON.parse(await e.target.files[0].text())); applyPrefs(); toast('تمت الاستعادة'); route(); } catch { toast('الملف غير صالح'); } };
  $('#clr').onclick = async () => { if (await confirmBox('مسح كل البيانات', 'سيتم حذف التقدّم والمفضلة والإعدادات نهائيًا من هذا الجهاز.', 'مسح')) { await DB.clearAll(); applyPrefs(); toast('تم المسح'); location.hash = '#/'; route(); } };
  if (deferredInstall) $('#inst').innerHTML = `<h2>التثبيت</h2><button class="btn" id="ib">ثبّت التطبيق</button>`;
  else if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) $('#inst').innerHTML = `<h2>التثبيت على آيفون</h2><div class="card sub">من متصفح Safari اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية". ملاحظة: التنبيهات الخلفية على iOS محدودة.</div>`;
  $('#ib')?.addEventListener('click', async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; route(); });
}
const About = () => `<div class="top"><div><h1>عن أذكاري</h1><p class="sub">رفيقك اليومي لذكر الله</p></div></div><div class="card"><p>أذكاري تطبيق مجاني بلا إعلانات وبلا تتبّع. يعمل بدون إنترنت، ويحفظ تقدّمك على جهازك فقط.</p><p class="sub" style="margin-top:10px">مصدر الأذكار: حصن المسلم، كما وردت في بيانات المشروع الأصلية. ما لم يُذكر فيه حكم الحديث نتركه فارغًا ولا نخمّنه.</p></div><div class="list" style="margin-top:14px"><a class="item" href="#/privacy"><span class="grow">سياسة الخصوصية</span></a><a class="item" href="#/terms"><span class="grow">شروط الاستخدام</span></a></div>`;
const Privacy = () => `<div class="top"><h1>سياسة الخصوصية</h1></div><div class="card"><p>لا نجمع أي بيانات شخصية. كل ما تفعله في أذكاري (العدّادات، المفضلة، الإعدادات، الإحصاءات) يُحفظ في متصفحك على جهازك فقط، ولا يُرسل إلى أي خادم.</p><p style="margin-top:10px">لا نستخدم أدوات تحليلات أو إعلانات أو ملفات تعريف ارتباط للتتبّع. الأذونات (كالموقع والإشعارات) ستُطلب فقط عند إضافة ميزات تحتاجها، مع شرح السبب.</p><p style="margin-top:10px">يمكنك تصدير بياناتك أو مسحها كلها من الإعدادات في أي وقت. مسح بيانات المتصفح يحذفها أيضًا، فاحتفظ بنسخة احتياطية.</p></div>`;
const Terms = () => `<div class="top"><h1>شروط الاستخدام</h1></div><div class="card"><p>أذكاري مقدَّم كما هو، مجانًا، لأغراض العبادة والتذكير. نبذل جهدنا في دقة المحتوى، وإن وجدت خطأً فنرجو التنبيه عليه لنصحّحه.</p><p style="margin-top:10px">التطبيق ليس مرجعًا للفتوى. للمسائل الشرعية ارجع لأهل العلم.</p></div>`;
const NotFound = () => `<div class="card empty"><p>الصفحة غير موجودة.</p><a class="btn" href="#/" style="margin-top:12px">الرئيسية</a></div>`;

/* ---------- router ---------- */
async function route() {
  const path = location.hash.slice(1) || '/'; const [, a, b, c] = path.split('/');
  renderNav(path);
  if (!DATA) { view.innerHTML = '<div class="list"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
  let html = '', after = () => {};
  if (path === '/') html = Home();
  else if (a === 'adhkar' && b) { html = Reader(b, c); after = () => bindReader(b, c); }
  else if (a === 'adhkar') { html = Adhkar(); after = bindSearch; }
  else if (a === 'tasbeeh') { html = Tasbeeh(); after = bindTasbeeh; }
  else if (a === 'quran') html = Soon('القرآن الكريم', 'المصحف الكامل بنص عثماني موثّق وتلاوة صوتية يأتي في المرحلة التالية.');
  else if (a === 'prayer') html = Soon('مواقيت الصلاة', 'قيد التنفيذ. سنعرض المواقيت فقط عند توفر مصدر حساب موثوق.');
  else if (a === 'qibla') html = Soon('القبلة', 'قيد التنفيذ، يعتمد على حساسات جهازك.');
  else if (a === 'duas') html = Soon('الأدعية', 'قيد التنفيذ.');
  else if (a === 'calendar') html = Soon('التقويم الهجري', 'قيد التنفيذ. التاريخ الهجري الحالي ظاهر في الصفحة الرئيسية.');
  else if (a === 'more') html = More();
  else if (a === 'favorites') html = Favorites();
  else if (a === 'stats') html = await Stats();
  else if (a === 'settings') { html = Settings(); after = bindSettings; }
  else if (a === 'about') html = About();
  else if (a === 'privacy') html = Privacy();
  else if (a === 'terms') html = Terms();
  else html = NotFound();
  view.innerHTML = html; after(); window.scrollTo(0, 0);
}
let deferredInstall = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
addEventListener('hashchange', route);
const net = () => { $('#offline-bar').hidden = navigator.onLine; };
addEventListener('online', net); addEventListener('offline', net); net();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyPrefs);

(async () => {
  route();
  await DB.init(); applyPrefs();
  try { DATA = await (await fetch('data/adhkar.json')).json(); } catch { view.innerHTML = '<div class="card empty">تعذّر تحميل الأذكار. تحقق من الاتصال وأعد المحاولة.</div>'; return; }
  route();
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.register('sw.js').catch(() => null);
    if (reg) {
      const ask = (w) => toast('يتوفر إصدار جديد', { label: 'تحديث', fn: () => w.postMessage('SKIP') });
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
      let r; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!r) { r = 1; location.reload(); } });
    }
  }
})();
