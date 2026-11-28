// Daily wird, khatma plan and memorization review.
// Everything here is kept on the device. Page counts come from real reading (a mushaf page counts once all of its ayat were read that day)
// plus pages the user adds by hand from a paper mushaf. Nothing is estimated or invented.
import * as Quran from './quran.js';
let C;
export function init(ctx) { C = ctx; }
const TOTAL = 604, L = (n) => String(n), PI = 2 * Math.PI * 44;
const diff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return C.DB.dayKey(d); };
const wdName = new Intl.DateTimeFormat('ar', { weekday: 'short' });
const back = (to, label) => `<a class="sub" href="#${to}">${C.icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} ${label}</a>`;
const ring = (v, max, big, small) => `<div class="wring" role="img" aria-label="${big} ${small}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" stroke-dasharray="${PI.toFixed(2)}" stroke-dashoffset="${(PI * (1 - Math.min(1, max ? v / max : 0))).toFixed(2)}" transform="rotate(-90 50 50)"/></svg><div><b>${big}</b><small>${small}</small></div></div>`;

/* ---------- daily wird ---------- */
export const goal = () => { const g = C.DB.get('wg', 4); return g >= 1 && g <= 60 ? g : 4; };
const paper = (k) => C.DB.get('wp:' + k, 0);
export function pagesOn(k) {
  const a = C.DB.get('qd:' + k, []); let n = 0;
  if (a.length) { const by = {}; for (const x of a) { const [s, v] = x.split(':').map(Number), p = Quran.pageOf(s, v); (by[p] ||= new Set()).add(x); } for (const p in by) if (by[p].size >= Quran.pageVerses(+p).length) n++; }
  return n + paper(k);
}
export const todayPages = () => pagesOn(C.today());
function wstats(g) {
  const today = C.today(), have = new Set(C.DB.keys().filter((k) => k.startsWith('qd:') || k.startsWith('wp:')).map((k) => k.slice(3))), P = {};
  for (const k of have) P[k] = pagesOn(k);
  const get = (k) => P[k] || 0; let st = 0, best = 0, run = 0, week = 0;
  const first = [...have].sort()[0]; const span = first ? Math.min(800, diff(first, today)) : 0;
  for (let i = span; i >= 0; i--) { const k = addDays(today, -i); if (get(k) >= g) { run++; best = Math.max(best, run); } else run = 0; }
  for (let i = 0; i <= span; i++) { const k = addDays(today, -i); if (get(k) >= g) st++; else if (i === 0) continue; else break; }
  const bars = []; for (let i = 6; i >= 0; i--) { const k = addDays(today, -i); bars.push({ k, v: get(k) }); week += get(k); }
  return { st, best, week, bars, get };
}
let wm = 0;
export function daily() {
  const day = C.today(), g = goal(), S = wstats(g), tp = S.get(day), left = Math.max(0, g - tp), last = Quran.lastPos(), cont = last ? `#/quran/p/${Quran.pageOf(last.s, last.v)}` : '#/quran/p/1';
  const k = JSON.parse(JSON.stringify(C.DB.get('kh', null) || null));
  const mx = Math.max(g, ...S.bars.map((b) => b.v), 1);
  const bars = S.bars.map((b, i) => `<div class="${i === 6 ? 'td' : ''}"><span class="wbar"><i class="${b.v >= g ? 'ok' : ''}" style="height:${Math.round(b.v / mx * 100)}%"></i></span><em>${b.v ? L(b.v) : ''}</em><small>${wdName.format(new Date(b.k + 'T12:00:00'))}</small></div>`).join('');
  const d0 = new Date(new Date().getFullYear(), new Date().getMonth() + wm, 1), nd = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), lead = (d0.getDay() + 1) % 7;
  const mn = new Intl.DateTimeFormat('ar', { month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(d0);
  let cells = '<span></span>'.repeat(lead), full = 0, part = 0;
  for (let n = 1; n <= nd; n++) { const kk = C.DB.dayKey(new Date(d0.getFullYear(), d0.getMonth(), n)), v = kk > day ? 0 : S.get(kk); if (v >= g) full++; else if (v > 0) part++; cells += `<div class="wcd${v >= g ? ' full' : v > 0 ? ' part' : ''}${kk === day ? ' td' : ''}${kk > day ? ' fut' : ''}"><span>${n}</span></div>`; }
  return `<div class="top"><div>${back('/more', 'المزيد')}<h1>الورد اليومي</h1></div></div>
  <section class="wh" aria-label="ورد اليوم"><div class="wh-t"><small>ورد اليوم</small><h2>${left ? 'باقي ' + L(left) + ' ' + (left === 1 ? 'صفحة' : left === 2 ? 'صفحتان' : left <= 10 ? 'صفحات' : 'صفحة') : 'أتممت ورد اليوم'}</h2><p>${tp ? 'قرأت اليوم ' + L(tp) + ' ' + (tp === 1 ? 'صفحة' : tp === 2 ? 'صفحتين' : tp <= 10 ? 'صفحات' : 'صفحة') : 'لم تقرأ شيئًا بعد اليوم'}</p></div>${ring(tp, g, L(tp), 'من ' + L(g))}
   <a class="wh-b" href="${cont}">${C.icon('book')}<span>${last ? 'متابعة القراءة' : 'ابدأ القراءة'}</span></a></section>
  <div class="wst"><div class="card"><span class="wi f">${C.icon('fire')}</span><b>${L(S.st)}</b><small>أيام متتالية</small></div><div class="card"><span class="wi t">${C.icon('star')}</span><b>${L(S.best)}</b><small>أطول مواظبة</small></div><div class="card"><span class="wi b">${C.icon('book')}</span><b>${L(S.week)}</b><small>صفحة في 7 أيام</small></div></div>
  <section class="card wch"><h3>${C.icon('chart')} آخر 7 أيام</h3><div class="wbars" style="--g:${Math.round(g / mx * 100)}%">${bars}</div><p class="sub" style="margin:10px 0 0"><span class="wgd"></span> هدفك ${L(g)} ${g === 1 ? 'صفحة' : g === 2 ? 'صفحتان' : g <= 10 ? 'صفحات' : 'صفحة'} يوميًا. يُحسب الأيام المتتالية حسب هدفك الحالي.</p></section>
  <section class="card wcal"><div class="ptk-ch"><button class="ptk-nv" id="wpn" aria-label="الشهر السابق">${C.icon('back')}</button><div><b>${mn}</b><small>${full + part ? L(full) + ' أيام أتممت فيها هدفك، و' + L(part) + ' بعضه' : 'لا قراءة مسجّلة في هذا الشهر'}</small></div><button class="ptk-nv" id="wpp" aria-label="الشهر التالي" ${wm >= 0 ? 'disabled' : ''}>${C.icon('fwd')}</button></div>
   <div class="ptk-dl">${['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((x) => `<small>${x}</small>`).join('')}</div><div class="ptk-dg wcg">${cells}</div>
   <div class="ptk-lg"><span><i style="background:var(--gold)"></i>أتممت الهدف</span><span><i style="background:var(--sage,#7fae9a)"></i>قرأت بعضه</span></div></section>
  <section class="card"><div class="row" style="gap:12px"><span class="wi p">${C.icon('book')}</span><div style="flex:1"><b>صفحات اليوم</b><p class="sub" style="margin:2px 0 0">${L(tp)} ${paper(day) ? '(منها ' + L(paper(day)) + ' من مصحف ورقي)' : ''}</p></div><b class="stat" style="font-size:1.6rem">${L(tp)}</b></div>
   <div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost" id="wpp1" style="flex:1">+ قرأت صفحة من مصحف ورقي</button>${paper(day) ? '<button class="btn ghost" id="wpm1" aria-label="تراجع عن صفحة">−</button>' : ''}</div>
   <p class="sub" style="margin:10px 0 0">تُحسب الصفحة في المصحف حين تُقرأ آياتها كلها في اليوم. ما تقرؤه من مصحف ورقي تضيفه أنت.</p></section>
  <section class="card"><div class="row"><span class="wi g">${C.icon('chart')}</span><div style="flex:1"><b>هدفك اليومي</b><p class="sub" style="margin:2px 0 0">${L(g)} ${g === 1 ? 'صفحة' : g === 2 ? 'صفحتان' : g <= 10 ? 'صفحات' : 'صفحة'} في اليوم</p></div>
   <div class="wstep"><button id="wgm" aria-label="أنقص الهدف">−</button><button id="wgp" aria-label="زد الهدف">+</button></div></div>
   <div class="chips" style="justify-content:flex-start;margin-top:12px">${[[2, '2'], [4, '4'], [10, '10'], [20, 'جزء']].map(([v, l]) => `<button class="chip" data-g="${v}" aria-pressed="${g === v}">${l}</button>`).join('')}</div></section>
  <a class="card wlink" href="#/khatma"><span class="wi k">${C.icon('book')}</span><span class="grow"><b>وضع الختمة</b><small>${k && k.days ? 'خطتك: ' + L(k.days) + ' يومًا، أتممت ' + L(k.done) + ' من ' + L(k.days) + ' ورد' : 'خطة ختمة بورد يومي لا يتقدّم إلا بتأكيدك'}</small></span>${C.icon('fwd')}</a>`;
}
export function bindDaily() {
  const day = C.today(), D = C.DB, set = (g) => { D.set('wg', Math.min(60, Math.max(1, g))); C.route(); };
  document.getElementById('wgm')?.addEventListener('click', () => set(goal() - 1));
  document.getElementById('wgp')?.addEventListener('click', () => set(goal() + 1));
  document.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => set(+b.dataset.g));
  document.getElementById('wpp1')?.addEventListener('click', () => { D.set('wp:' + day, paper(day) + 1); C.markActive(); C.route(); });
  document.getElementById('wpm1')?.addEventListener('click', () => { const n = paper(day) - 1; if (n > 0) D.set('wp:' + day, n); else D.del('wp:' + day); C.route(); });
  document.getElementById('wpn')?.addEventListener('click', () => { if (wm > -24) { wm--; C.route(); } });
  document.getElementById('wpp')?.addEventListener('click', () => { if (wm < 0) { wm++; C.route(); } });
}
export const resetView = () => { wm = 0; };

/* ---------- khatma plan ---------- */
const PLANS = [[30, 'شهر', 'جزء كل يوم'], [60, 'شهران', 'نصف جزء يوميًا'], [20, '20 يومًا', 'جزء ونصف يوميًا'], [15, '15 يومًا', 'جزءان يوميًا'], [10, '10 أيام', '3 أجزاء يوميًا'], [7, 'أسبوع', 'قراءة مكثّفة'], [90, '3 أشهر', 'بهدوء']];
const rng = (i, n) => [Math.floor(TOTAL * i / n) + 1, Math.floor(TOTAL * (i + 1) / n)];
const perDay = (n) => Math.round(TOTAL / n);
let sel = 30;
const surahAt = (p) => Quran.surahName(Quran.pgStart(p)[0]);
const when = (k, day) => { const d = diff(day, k); return d === 0 ? 'اليوم' : d === 1 ? 'غدًا' : d === -1 ? 'أمس' : new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' }).format(new Date(k + 'T12:00:00')); };
export function khatma() {
  const day = C.today(), k = C.DB.get('kh', null), hist = C.DB.get('khh', []);
  const head = `<div class="top"><div>${back('/more', 'المزيد')}<h1>الختمة</h1></div></div>`;
  if (!k) {
    const custom = !PLANS.some((p) => p[0] === sel);
    return `${head}<section class="wh kh0"><span class="wh-ic">${C.icon('book')}</span><h2>ابدأ ختمة جديدة</h2><p>اختر المدة وسنقسم المصحف (${L(TOTAL)} صفحة) على الأيام. يبقى الورد في مكانه حتى تؤكد إتمامه، فلا يضيع إن فاتك يوم.</p></section>
    <div class="card wplans" role="radiogroup" aria-label="مدة الختمة">${PLANS.map(([n, t, s]) => `<button class="wopt" role="radio" aria-checked="${sel === n}" data-n="${n}"><span class="grow"><b>${t}، ${s}</b><small>حوالي ${L(perDay(n))} صفحة يوميًا</small></span><i></i></button>`).join('')}
    <button class="wopt" role="radio" aria-checked="${custom}" data-n="custom"><span class="grow"><b>مدة أخرى</b><small>${custom ? L(sel) + ' يومًا، حوالي ' + L(perDay(sel)) + ' صفحة يوميًا' : 'اختر عدد الأيام'}</small></span><i></i></button></div>
    <button class="btn" id="khgo" style="width:100%;margin-top:14px;min-height:52px">ابدأ الختمة</button>
    ${hist.length ? `<p class="sub" style="text-align:center;margin-top:12px">أتممت ${L(hist.length)} ${hist.length === 1 ? 'ختمة' : hist.length === 2 ? 'ختمتين' : hist.length <= 10 ? 'ختمات' : 'ختمة'} بهذه الخطط</p>` : ''}`;
  }
  const { days, done } = k, idx = Math.min(days - 1, Math.max(0, diff(k.start, day)));
  if (done >= days) return `${head}<section class="wh kh0"><span class="wh-ic">${C.icon('star')}</span><h2>أتممت الختمة</h2><p>أتممت ${L(days)} ورد في ${L(diff(k.start, k.end || day) + 1)} يومًا. تقبّل الله منك.</p></section><button class="btn" id="khnew" style="width:100%;margin-top:14px;min-height:52px">ختمة جديدة</button>`;
  const [a, b] = rng(done, days), pend = done <= idx, ahead = done - (idx + 1), late = idx - done;
  const state = pend ? (late > 0 ? { t: 'متأخر ' + L(late) + (late === 1 ? ' يوم' : late === 2 ? ' يومان' : late <= 10 ? ' أيام' : ' يومًا'), c: 'late' } : { t: 'في موعدك', c: 'ok' }) : { t: ahead > 0 ? 'متقدّم ' + L(ahead) + (ahead === 1 ? ' يوم' : ahead === 2 ? ' يومان' : ahead <= 10 ? ' أيام' : ' يومًا') : 'أتممت ورد اليوم', c: 'ok' };
  const up = []; for (let i = done; i < Math.min(days, done + 6); i++) { const [x, y] = rng(i, days); up.push(`<div class="wup${i === done ? ' cur' : ''}"><span class="wn">${L(i + 1)}</span><span class="grow"><b>صفحة ${L(x)} إلى ${L(y)}</b><small>من سورة ${Quran.surahName(Quran.pgStart(x)[0])} · ${when(addDays(k.start, i), day)}</small></span></div>`); }
  return `${head}<section class="wh"><div class="wh-t"><small>اليوم ${L(idx + 1)} من ${L(days)} <span class="wst-c ${state.c}">${state.t}</span></small><h2>ورد اليوم: صفحة ${L(a)} إلى ${L(b)}</h2><p>من سورة ${Quran.surahName(Quran.pgStart(a)[0])} · ${L(b - a + 1)} صفحة</p></div>${ring(done, days, L(done), 'من ' + L(days))}
   <div class="wh-2"><a class="wh-b" href="#/quran/p/${a}">${C.icon('book')}<span>ابدأ قراءة الورد</span></a><button class="wh-b ok" id="khdone">أتممت الورد</button></div></section>
  <section class="card"><div class="row" style="justify-content:space-between"><b>تقدّم الختمة</b><b class="stat" style="font-size:1.3rem">${L(Math.round(done / days * 100))}%</b></div><div class="bar" style="margin-top:10px"><i style="width:${done / days * 100}%"></i></div><p class="sub" style="margin:8px 0 0">بدأت ${when(k.start, day)}${k.start !== day ? '' : ''}. المتبقي ${L(days - done)} ورد.</p></section>
  <section class="card wupl"><h3>الأيام القادمة</h3>${up.join('')}</section>
  <button class="btn ghost" id="khx" style="width:100%;margin-top:12px">إلغاء الخطة</button>
  <p class="sub" style="text-align:center;margin:10px 4px">الورد لا يتقدّم إلا حين تضغط "أتممت الورد". تُحفظ الخطة على جهازك وتُزامَن مع حسابك إن سجّلت الدخول.</p>`;
}
export function bindKhatma() {
  const D = C.DB, day = C.today();
  document.querySelectorAll('.wopt').forEach((b) => b.onclick = async () => {
    if (b.dataset.n === 'custom') { const v = await ask(); if (v) { sel = v; C.route(); } return; }
    sel = +b.dataset.n; C.route();
  });
  document.getElementById('khgo')?.addEventListener('click', () => { D.set('kh', { start: day, days: sel, done: 0 }); C.markActive(); C.route(); });
  document.getElementById('khdone')?.addEventListener('click', async () => { const k = D.get('kh'); if (!(await C.confirmBox('أتممت الورد؟', 'سننتقل إلى الورد التالي. تأكد أنك أتممت قراءة هذا الورد.', 'أتممته'))) return; const n = { ...k, done: k.done + 1 }; if (n.done >= k.days) { n.end = day; const h = D.get('khh', []); D.set('khh', [...h, { start: k.start, end: day, days: k.days }]); } D.set('kh', n); C.markActive(); C.route(); });
  document.getElementById('khx')?.addEventListener('click', async () => { if (await C.confirmBox('إلغاء الخطة', 'ستُحذف هذه الخطة وتقدّمها. لن يتأثر تقدّم قراءتك في المصحف.', 'إلغاء الخطة')) { D.del('kh'); C.route(); } });
  document.getElementById('khnew')?.addEventListener('click', () => { D.del('kh'); C.route(); });
}
function ask() {
  return new Promise((res) => {
    const d = document.createElement('dialog'); d.className = 'phdlg';
    d.innerHTML = `<h2 style="margin:0 0 6px">مدة الختمة</h2><p class="sub" style="margin:0 0 10px">اكتب عدد الأيام من 2 إلى 365.</p><input id="kdn" class="ninp" inputmode="numeric" maxlength="3" placeholder="مثال: 45" aria-label="عدد الأيام"><div class="phacts" style="margin-top:12px"><button class="chip pri" data-a="ok">تم</button><button class="chip ghost" data-a="x">إلغاء</button></div>`;
    document.body.appendChild(d); let v = 0; d.addEventListener('close', () => { d.remove(); res(v); });
    d.onclick = (e) => { const a = e.target.dataset.a; if (!a) return; if (a === 'ok') { const n = parseInt(d.querySelector('#kdn').value.replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)), 10); if (!(n >= 2 && n <= 365)) { C.toast('أدخل رقمًا من 2 إلى 365'); return; } v = n; } d.close(); };
    d.showModal();
  });
}

/* ---------- memorization and review ---------- */
const STEPS = [1, 3, 7, 14, 30, 60];
const mz = () => C.DB.get('mz', {});
const dueIn = (r, day) => (r && r.st === 'd' ? diff(r.rv || r.since, day) - STEPS[Math.min(r.c || 0, STEPS.length - 1)] : null);
let hf = 'all';
export function hifz() {
  const day = C.today(), M = mz(), d = [], m = [];
  for (let n = 1; n <= 114; n++) { const r = M[n]; if (r?.st === 'd') d.push(n); else if (r?.st === 'm') m.push(n); }
  const ay = d.reduce((a, n) => a + Quran.slen(n), 0), due = d.filter((n) => dueIn(M[n], day) >= 0).sort((a, b) => dueIn(M[b], day) - dueIn(M[a], day));
  const rows = []; for (let n = 1; n <= 114; n++) { const st = M[n]?.st || 'n'; if (hf === 'd' && st !== 'd' || hf === 'm' && st !== 'm' || hf === 'n' && st !== 'n') continue;
    const dd = dueIn(M[n], day), lab = { n: 'لم أبدأ', m: 'أحفظها', d: 'محفوظة' }[st];
    rows.push(`<div class="hrow"><span class="hn">${L(n)}</span><span class="grow"><b class="amiri">سورة ${Quran.surahName(n)}</b><small>${L(Quran.slen(n))} آية${st === 'd' && dd !== null ? (dd >= 0 ? ' · تحتاج مراجعة' : ' · مراجعتها بعد ' + L(-dd) + (-dd === 1 ? ' يوم' : -dd === 2 ? ' يومين' : -dd <= 10 ? ' أيام' : ' يومًا')) : ''}</small></span><button class="hst ${st}" data-n="${n}" aria-label="حالة سورة ${Quran.surahName(n)}: ${lab}">${lab}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button></div>`); }
  return `<div class="top"><div>${back('/more', 'المزيد')}<h1>الحفظ والمراجعة</h1></div></div>
  <section class="wh"><div class="wh-t"><small>حفظك من القرآن</small><h2>${L(d.length)} سورة، ${L(ay)} آية</h2><p>${due.length ? L(due.length) + (due.length === 1 ? ' سورة تنتظر' : due.length === 2 ? ' سورتان تنتظران' : due.length <= 10 ? ' سور تنتظر' : ' سورة تنتظر') + ' المراجعة اليوم' : 'لا مراجعة مستحقة اليوم'}</p></div>${ring(ay, 6236, L(Math.floor(ay / 6236 * 1000) / 10) + '%', 'من المصحف')}
   <p class="wh-q"><span class="ar">«تَعَاهَدُوا الْقُرْآنَ، فَوَالَّذِي نَفْسِي بِيَدِهِ لَهُوَ أَشَدُّ تَفَصِّيًا مِنَ الإِبِلِ فِي عُقُلِهَا»</span><small>رواه البخاري (5033)</small></p></section>
  ${due.length ? `<section class="card"><h3 style="margin:0 0 6px">مراجعة اليوم</h3><p class="sub" style="margin:0 0 6px">جدول مقترح: تراجع السورة بعد يوم، ثم 3، ثم 7، ثم 14، ثم 30، ثم كل 60 يومًا.</p>${due.map((n) => `<div class="hrow"><span class="hn">${L(n)}</span><span class="grow"><b class="amiri">سورة ${Quran.surahName(n)}</b><small>راجعتها ${M[n].c || 0} ${(M[n].c || 0) === 1 ? 'مرة' : 'مرات'}${dueIn(M[n], day) > 0 ? ' · تأخرت ' + L(dueIn(M[n], day)) + (dueIn(M[n], day) === 1 ? ' يومًا' : ' أيام') : ''}</small></span><a class="hop" href="#/quran/s/${n}">افتح</a><button class="hrv" data-rv="${n}">راجعتها</button></div>`).join('')}</section>` : ''}
  <h3 style="margin:18px 4px 4px">السور</h3><p class="sub" style="margin:0 4px 10px">اختر حال كل سورة: أحفظها، أو محفوظة.</p>
  <div class="seg hseg" role="tablist">${[['all', 'الكل'], ['d', 'محفوظة'], ['m', 'أحفظها'], ['n', 'لم أبدأ']].map(([k, l]) => `<button role="tab" data-f="${k}" aria-pressed="${hf === k}">${l}</button>`).join('')}</div>
  <section class="card hlist">${rows.join('') || '<p class="sub" style="text-align:center;margin:12px 0">لا سور في هذا القسم.</p>'}</section>`;
}
export function bindHifz() {
  const D = C.DB, day = C.today();
  document.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { hf = b.dataset.f; C.route(); });
  document.querySelectorAll('[data-rv]').forEach((b) => b.onclick = () => { const n = b.dataset.rv, M = { ...mz() }; M[n] = { ...M[n], rv: day, c: (M[n].c || 0) + 1 }; D.set('mz', M); C.markActive(); C.toast('تقبّل الله، سُجّلت المراجعة'); C.route(); });
  document.querySelectorAll('.hst').forEach((b) => b.onclick = () => {
    const n = +b.dataset.n, M = mz(), cur = M[n]?.st || 'n', d = document.createElement('dialog'); d.className = 'phdlg';
    d.innerHTML = `<h2 style="margin:0 0 4px">سورة ${Quran.surahName(n)}</h2><p class="sub" style="margin:0 0 12px">${L(Quran.slen(n))} آية</p><div class="phacts">${[['n', 'لم أبدأ'], ['m', 'أحفظها'], ['d', 'محفوظة']].map(([k, l]) => `<button class="chip ${cur === k ? 'pri' : ''}" data-s="${k}">${l}</button>`).join('')}<a class="chip" href="#/quran/s/${n}" data-s="open">افتح السورة</a><button class="chip ghost" data-s="x">إغلاق</button></div>`;
    document.body.appendChild(d); d.addEventListener('close', () => d.remove());
    d.onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; if (s === 'open') { d.close(); return; } if (s !== 'x' && s !== cur) { const N = { ...mz() }; if (s === 'n') delete N[n]; else if (s === 'm') N[n] = { st: 'm', since: day }; else N[n] = { st: 'd', since: day, rv: null, c: 0 }; D.set('mz', N); C.markActive(); } d.close(); if (s !== 'open') C.route(); };
    d.showModal();
  });
}
