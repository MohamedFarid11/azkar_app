import * as DB from './db.js';
import { NAVIC } from './navicons.js';
import * as Native from './native.js';
import { icon } from './icons.js';
import * as Quran from './quran.js';
import * as Wird from './wird.js';
import * as Info from './info.js';
import * as Prayer from './prayer.js';
import * as Cal from './calendar.js';
import * as Health from './health.js';
import * as Extra from './extras.js';
import * as Learn from './learn.js';
import * as Account from './account.js';
import { BUILD } from './version.js';
const $ = (s, r = document) => r.querySelector(s);
const nowAdhkarId = (hr) => {
  const dt = Prayer.dayTimes(); if (!dt) return hr >= 4 && hr < 11 ? 'morning' : hr >= 15 && hr < 20 ? 'evening' : hr >= 21 || hr < 4 ? 'sleep' : 'after-prayer';
  const n = Date.now(), at = (k) => +dt.list.find((x) => x.k === k).at;
  if (n < at('fajr')) return 'sleep'; if (n < at('dhuhr')) return 'morning'; if (n < at('asr')) return 'after-prayer'; if (n < at('isha')) return 'evening'; return 'sleep';
};
const greeting = () => {
  const now = Date.now(), dt = Prayer.dayTimes(), h = new Date().getHours();
  if (!dt) return h < 12 ? 'صباح الخير' : 'مساء الخير';
  const at = (k) => +dt.list.find((x) => x.k === k).at;
  if (now < at('fajr')) return 'طابت ليلتك';
  if (now < at('sunrise')) return 'بارك الله في فجرك';
  if (now < at('dhuhr')) return 'صباح الخير';
  if (now < at('asr')) return 'طاب يومك';
  if (now < at('maghrib')) return 'عصرًا طيبًا';
  if (now < at('isha')) return 'مساء الخير';
  return 'طابت ليلتك';
};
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
const FR = { Amiri: ['أميري', '"Amiri",serif'], Naskh: ['نسخ', '"Naskh","Amiri",serif'], Schehe: ['شهرزاد', '"Schehe","Amiri",serif'], Kufi: ['كوفي', '"Kufi","Amiri",sans-serif'] };
const FU = { Plex: ['بلكس', '"Plex",system-ui,sans-serif'], Cairo: ['القاهرة', '"Cairo","Plex",system-ui,sans-serif'], Tajawal: ['تجوال', '"Tajawal","Plex",system-ui,sans-serif'], sys: ['خط الجهاز', 'system-ui,sans-serif'] };
function applyPrefs() {
  const t = DB.get('theme', 'system');
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#0b1310' : '#123D32';
  if ($('#bar')) renderBar();
  const r = document.documentElement.style;
  r.setProperty('--font-read', FR[DB.get('fr', 'Amiri')]?.[1] || FR.Amiri[1]); r.setProperty('--font-ui', FU[DB.get('fu', 'Plex')]?.[1] || FU.Plex[1]);
  r.setProperty('--fs', DB.get('fs', 1.6) + 'rem'); r.fontSize = DB.get('ts', 1) * 100 + '%'; r.setProperty('--qfs', (DB.get('qfs', 1.6)) + 'rem'); r.setProperty('--lh', DB.get('lh', 2.2));
}

const ctx = { shiftH: (d) => Cal.shiftH(d), today: () => today(), DB, icon, nf, esc, toast, confirmBox, today, route: () => route(), markActive, applyPrefs, norm: (s) => norm(s || ''), get DATA() { return DATA; }, state: {} };
[Quran, Wird, Info, Prayer, Cal, Extra, Health, Learn, Account].forEach((m) => m.init(ctx));
ctx.widget = () => { try { Native.saveWidget(Prayer.widgetData((d) => Cal.hijriLabel(d))); } catch {} };
function leaveAll() { Quran.leave(); Prayer.leave(); try { speechSynthesis.cancel(); } catch {} }
/* ---------- nav ---------- */
const NAV = [['/quran', 'القرآن الكريم', 'quran'], ['/prayer', 'الصلاة', 'prayer'], ['/', 'الرئيسية', 'home'], ['/adhkar', 'الأذكار', 'adhkar'], ['/more', 'المزيد', 'more']];
const nIcon = (k, on) => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${NAVIC[k][on ? 'f' : 'r']}</svg>`;
function renderNav(path) {
  const base = '/' + (path.split('/')[1] || '');
  const moreSet = ['/display', '/tasbeeh', '/favorites', '/stats', '/customize', '/feedback', '/downloads', '/sources', '/tour', '/wird', '/khatma', '/hifz', '/profile', '/account', '/settings', '/about', '/privacy', '/terms', '/duas', '/calendar', '/reminders', '/notifications', '/more'];
  $('#nav').innerHTML = `<div class="brand">سكينة</div>` + NAV.map(([h, l, i]) => {
    const cur = h === '/' ? path === '/' : h === '/more' ? moreSet.includes(base) : h === '/prayer' ? (base === '/prayer' || base === '/qibla') : base === h;
    return `<a href="#${h}" class="${h === '/' ? 'home-btn' : ''}" ${cur ? 'aria-current="page"' : ''}>${nIcon(i, cur || h === '/')}<span>${l}</span></a>`;
  }).join('');
}

/* ---------- views ---------- */
const ART = {
  sun: ['#e9c46a', '#2f6f5a', '<circle cx="60" cy="38" r="15" fill="#f8f2dc"/><g stroke="#f8f2dc" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M60 12v6M60 58v0M34 38h6M80 38h6M42 20l4 4M78 20l-4 4"/></g><path d="M0 62c20-10 40-10 60 0s40 10 60 0V80H0z" fill="#1c4d3f"/><path d="M0 70c25-8 45-8 70 0s35 6 50 0V80H0z" fill="#123d32"/>'],
  moon: ['#173a4a', '#0f2a35', '<path d="M72 22a18 18 0 1 0 10 32 15 15 0 0 1-10-32z" fill="#f4eed6"/><g fill="#f4eed6"><circle cx="30" cy="20" r="1.5"/><circle cx="45" cy="45" r="1.2"/><circle cx="96" cy="26" r="1.5"/><circle cx="20" cy="50" r="1"/></g><path d="M0 66c25-8 50-8 75 0s30 6 45 0V80H0z" fill="#0a1f28"/>'],
  dome: ['#2f6f5a', '#123d32', '<g fill="#f1e8cb"><rect x="22" y="26" width="9" height="44"/><rect x="89" y="26" width="9" height="44"/><path d="M38 70V50a22 22 0 0 1 44 0v20z"/><circle cx="60" cy="25" r="2"/></g><path d="M26 26l0-6M93 26l0-6" stroke="#f1e8cb" stroke-width="2"/>'],
  star: ['#6b5a2e', '#2f4a3c', '<g fill="none" stroke="#e8d59a" stroke-width="2"><rect x="38" y="16" width="44" height="44" transform="rotate(0 60 38)"/><rect x="38" y="16" width="44" height="44" transform="rotate(45 60 38)"/></g><circle cx="60" cy="38" r="8" fill="#e8d59a"/>'],
};
const ARTMAP = { morning: 'sun', wake: 'sun', evening: 'moon', sleep: 'moon', 'after-prayer': 'dome', mosque: 'dome' };
function illus(id, ic) {
  const a = ART[ARTMAP[id]] || ART.star, [c1, c2, svg] = a;
  const body = ARTMAP[id] ? svg : `<g fill="none" stroke="#e8d59a" stroke-width="1.2" opacity=".35"><rect x="36" y="14" width="48" height="48" rx="2"/><rect x="36" y="14" width="48" height="48" rx="2" transform="rotate(45 60 38)"/></g><g transform="translate(46 24) scale(1.2)" color="#f1e8cb">${icon(ic).replace('<svg', '<svg width="24" height="24" x="0" y="0"')}</g>`;
  return `<svg class="illus" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ARTMAP[id] ? c1 : '#2f6f5a'}"/><stop offset="1" stop-color="${ARTMAP[id] ? c2 : '#123d32'}"/></linearGradient></defs><rect width="120" height="80" fill="url(#g-${id})"/>${body}</svg>`;
}

function hijri() { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'long' }).format(Cal.shiftH(new Date())); } catch { return ''; } }
const greg = () => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full' }).format(new Date());

function ring(p, id = '') {
  const c = 2 * Math.PI * 34;
  return `<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="${Math.round(p * 100)}٪"><circle class="bg" cx="40" cy="40" r="34"/><circle class="fg" cx="40" cy="40" r="34" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 40 40)"/></svg>`;
}


let momentIdx = null;
async function Home() {
  try { await Quran.load(); } catch {}
  const cats = Object.fromEntries(DATA.categories.map((c) => [c.id, c]));
  const hr = new Date().getHours(), name = DB.get('name', '');
  const nowId = nowAdhkarId(hr);
  const timed = nowId !== 'after-prayer';
  const goalCats = ['morning', 'evening', 'sleep']; let d = 0, t = 0; goalCats.forEach((c) => { const [a, b] = catDone(c); d += a; t += b; });
  const PIC = { fajr: 'sunrise', sunrise: 'sun', dhuhr: 'sun', asr: 'sun', maghrib: 'sunset', isha: 'moon' };
  const dt = Prayer.dayTimes(), nx = Prayer.nextPrayer(), ne = Cal.nextEvent(), tp = Cal.todayParts(), rm = Cal.ramadan();
  const ap = dt ? dt.list.filter((x) => x.k !== 'sunrise').find((x) => { const m = Date.now() - x.at.getTime(); return m >= 0 && m < 45 * 60000; }) : null;
  const cid = ap ? 'after-prayer' : nowId;
  const ia = dt ? dt.list.find((x) => x.k !== 'sunrise' && Prayer.iqamaMin(x.k) > 0 && Date.now() - x.at.getTime() >= 0 && Date.now() - x.at.getTime() < Prayer.iqamaMin(x.k) * 60000) : null, iq = ia ? Prayer.iqamaMin(ia.k) : 0, iat = ia ? new Date(ia.at.getTime() + iq * 60000) : null;
  let prayerCard;
  if (dt) { const five = dt.list; prayerCard = `<a class="hero pray" href="#/prayer"><div class="row" style="justify-content:space-between;align-items:flex-start"><div>${ia ? `<p class="sub plab">${icon('sun')}الصلاة قائمة بعد</p><div class="pnrow"><h1 class="pname">إقامة ${ia.label}</h1><span class="ptime">${Prayer.fmtAt(iat)}</span></div>` : `<p class="sub plab">${icon(PIC[dt.next.name] || 'sun')}الصلاة القادمة</p><div class="pnrow"><h1 class="pname">${dt.next.label}</h1><span class="ptime">${dt.nextStr}</span></div>`}</div><div class="chip-lite pcd">متبقٍّ <b id="pcd" data-at="${(ia ? iat : dt.next.at).getTime()}">${Prayer.countdown(ia ? iat : dt.next.at)}</b></div></div>${ia ? `<div class="bar bar-light" style="margin:16px 0 6px"><i style="width:${Math.min(100, (Date.now() - ia.at.getTime()) / (iq * 600))}%"></i></div><p class="sub" style="font-size:.74rem;margin:0 0 10px">الإقامة بعد الأذان بـ ${nf(iq)} دقيقة (حسب إعدادك)</p>` : `<div class="bar bar-light" style="margin:16px 0"><i style="width:${dt.frac * 100}%"></i></div>`}<div class="ptimes">${five.map((x) => `<div class="${x.k === (ia ? ia.k : dt.next.name) ? 'on' : ''}">${icon(PIC[x.k] || 'sun')}<small>${x.label}</small><b>${x.str}</b></div>`).join('')}</div></a>`; }
  else prayerCard = `<a class="hero pray" href="#/prayer"><p class="sub">مواقيت الصلاة</p><h1 style="font-size:1.4rem;margin:4px 0 8px">حدّد موقعك لعرض الصلاة القادمة</h1><span class="chip-lite">تحديد الموقع</span></a>`;
  const mp = Cal.moon();
  const moonCard = `<a class="card moon" href="#/calendar"><div class="grow"><b class="hd">${nf(tp.d)} ${tp.month} ${nf(tp.y).replace(/[٬,]/g, "")}</b><span class="meta gold">${rm.now ? 'اليوم ' + nf(rm.day) + ' من رمضان' : ne ? esc(ne.label) + ' بعد ' + nf(ne.days) + ' يوم (تقديري)' : ''}</span><span class="meta hnote">بتقويم أم القرى، وقد يختلف عن الرسمي في مصر بيوم</span></div><span class="mglyph" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="var(--mdark)"/><path d="${mp.path}" fill="var(--mlight)"/><circle cx="24" cy="24" r="20" fill="none" stroke="var(--gold)" stroke-width="1.5"/></svg></span><div class="mtxt"><b>${mp.name}</b><span class="meta">المضيء ${nf(Math.round(mp.illum * 100))}٪ (تقريبي)</span></div><span class="mchev" aria-hidden="true">${icon('back')}</span></a>`;
  const pool = DATA.items.filter((i) => ['morning', 'evening', 'after-prayer', 'sleep', 'istighfar', 'karb', 'distress'].includes(i.categoryId) && i.repeatCount <= 3 && i.arabicText.length < 260);
  if (momentIdx === null) momentIdx = Math.floor(Math.random() * pool.length);
  const mo = pool[momentIdx % pool.length], vod = Quran.verseOfDay();
  const last = Quran.lastPos(), rc = Quran.readCount();
  const qu = DB.get('qu', {}), qused = Object.values(qu).some((v) => v > 0);
  const sel = DB.get('hq', []).map((h) => QCAT.find((x) => x[0] === h)).filter(Boolean), quick = sel.length ? sel : QCAT.slice(0, 8), quickSorted = sel.length ? sel : quick.map((q, i) => [q, i]).sort((x, y) => (qu[y[0][0]] || 0) - (qu[x[0][0]] || 0) || x[1] - y[1]).map((x) => x[0]);
  return `<div class="home-head"><div><h1 id="greet" style="font-size:1.7rem">${greeting()}${name ? ' يا ' + esc(name) : ''}</h1><p class="sub">${esc(greg())}</p></div><div class="hh-act"><button class="round-btn" id="tg2" aria-label="تبديل الوضع الليلي والنهاري">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>${Prayer.placeLabel() ? `<a class="loc-chip" href="#/prayer">${icon('compass')}<span>${esc(Prayer.placeLabel())}</span></a>` : `<a class="loc-chip ask" href="#/prayer">${icon('compass')}<span>فعّل الموقع لعرض محافظتك</span></a>`}</div></div>
  <div id="hmain">${prayerCard}${homeSections({
    now: `<div class="grid fam2" style="margin-top:12px"><a class="card now" href="#/learn/family"><span class="nic">${icon('family')}</span><b>صلاة الأسرة</b><span class="meta">${(() => { const fd = DB.get('fam:' + DB.dayKey(), []), five = dt ? dt.list.filter((x) => x.k !== 'sunrise') : [], ci = five.reduce((m, x, i) => (x.at.getTime() <= Date.now() ? i : m), -1); return (ci >= 0 ? five[ci].label + ': ' + (fd.includes(ci) ? 'صلّيتم معًا' : 'لم تُسجَّل') : nf(fd.length) + ' من ٥'); })()}</span></a><a class="card now${ap ? ' lit' : ''}" href="#/adhkar/${cid}"><span class="nic">${icon(cats[cid].icon || 'star')}</span><b>${esc(cats[cid].title)}</b><span class="meta"><em class="go">${ap ? 'بعد صلاة ' + ap.label : timed ? 'حان وقتها' : 'اقتراح'} ▶</em> · ${nf(catDone(cid)[0])} / ${nf(cats[cid].count)}</span></a></div>`,
    moon: `<div style="margin-top:12px">${moonCard}</div>`,
    quick: `<div class="qcard"><div class="row qhead"><h2>وصول سريع</h2>${qused ? '<small class="sub">مرتبة حسب استخدامك</small>' : ''}</div><div class="qgrid">${quickSorted.map(([h, l, i], k) => `<a href="#${h}" data-q="${h}"><span class="qi q${k % 4}">${icon(i)}</span><small>${l}</small></a>`).join('')}</div></div>`,
    learn: `<div class="card lcard"><div class="row qhead"><h2>تعلّم وتعبّد</h2><a class="sub" href="#/learn">الكل</a></div><div class="lchips"><a href="#/adhkar/ruqyah">الرقية</a><a href="#/learn/salah">تعليم الصلاة</a><a href="#/learn/family">صلاة الأسرة</a><a href="#/learn/hajj">الحج والعمرة</a><a href="#/learn/widget">الويدجت</a></div></div>`,
    prog: `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>تقدّم اليوم</b><span class="sub">${t ? `${nf(d)} من ${nf(t)} ذكرًا (صباح ومساء ونوم)` : ''}</span></div><div class="bar" style="margin-top:10px"><i style="width:${t ? d / t * 100 : 0}%"></i></div>${DB.get('goal:tsb', 0) ? `<p class="sub" style="margin-top:10px">التسبيح: ${nf(tsbTotal(today()))} من ${nf(DB.get('goal:tsb'))}</p><div class="bar" style="margin-top:6px"><i style="width:${Math.min(tsbTotal(today()) / DB.get('goal:tsb'), 1) * 100}%"></i></div>` : ''}</div>`,
    wird: `<a class="card wirdc" style="margin-top:12px;display:block" href="#/wird"><div class="row" style="justify-content:space-between"><b>ورد اليوم</b><span class="sub">${nf(Wird.todayPages())} من ${nf(Wird.goal())} صفحة</span></div><div class="bar" style="margin-top:10px"><i style="width:${Math.min(100, Wird.todayPages() / Wird.goal() * 100)}%"></i></div></a>`,
    qprog: `<div class="grid" style="margin-top:12px;grid-template-columns:1fr"><a class="card tile" href="#/quran">${icon('book')}<b>الختمة</b><span class="meta">${nf(rc)} من ${nf(6236)} آية</span><span class="bar"><i style="width:${rc / 6236 * 100}%"></i></span></a></div>`,
    ayah: `<div class="card verse" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>آية اليوم</b><span class="chip-lite dim">${esc(vod.name)} · ${nf(vod.v)}</span></div><p class="zekr" style="margin:12px 0;font-size:1.5rem;line-height:2.1">${esc(vod.text)}</p><div class="reader-actions" style="margin:0"><a class="btn ghost sm" href="#/quran/s/${vod.s}/${vod.v}">في المصحف</a><a class="btn ghost sm" href="#/quran/s/${vod.s}/${vod.v}/play">استمع</a></div></div>`,
    moment: `<div class="card verse" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>ذكر اللحظة</b>${mo.repeatCount > 1 ? `<span class="chip-lite dim">${nf(mo.repeatCount)} مرات</span>` : ''}</div><p class="zekr" style="margin:12px 0;font-size:1.3rem;line-height:2.1">${esc(mo.arabicText)}</p>${mo.source ? `<p class="src" style="margin:0 0 10px">${esc(mo.source)}</p>` : ''}<div class="reader-actions" style="margin:0"><button class="btn ghost sm" id="another">ذكر آخر</button><a class="btn ghost sm" href="#/adhkar/${mo.categoryId}/${mo.order - 1}">افتحه</a></div></div>`
  })}</div>`;
}

const QCAT = [['/tasbeeh', 'المسبحة', 'beads'], ['/prayer/qibla', 'القبلة', 'compass'], ['/duas', 'الأدعية', 'heart'], ['/favorites', 'المفضلة', 'fav'], ['/calendar', 'التقويم', 'cal'], ['/reminders', 'التذكيرات', 'clock'], ['/stats', 'الإحصاءات', 'chart'], ['/settings', 'الإعدادات', 'gear'], ['/wird', 'الورد اليومي', 'fire'], ['/khatma', 'الختمة', 'book'], ['/hifz', 'الحفظ', 'star'], ['/quran/bookmarks', 'العلامات', 'fav'], ['/quran/listen', 'استمع', 'beads'], ['/prayer', 'المواقيت', 'clock'], ['/prayer/track', 'متابعة الصلاة', 'chart'], ['/adhkar', 'الأذكار', 'book'], ['/learn', 'تعلّم', 'book'], ['/downloads', 'التنزيلات', 'expand']];
const HOME_KEYS = [['now', 'الذكر الحالي ومتابعة القراءة'], ['moon', 'التاريخ الهجري والقمر'], ['quick', 'وصول سريع'], ['wird', 'ورد اليوم'], ['prog', 'تقدّم اليوم'], ['qprog', 'تقدّم الختمة'], ['ayah', 'آية اليوم'], ['moment', 'ذكر اللحظة'], ['learn', 'تعلّم وتعبّد']];
const homeCfg = () => { const c = DB.get('hc', {}), all = HOME_KEYS.map((x) => x[0]), o = (c.o || []).filter((k) => all.includes(k)); return { o: [...o, ...all.filter((k) => !o.includes(k))], h: (c.h || []).filter((k) => all.includes(k)) }; };
function homeSections(S) { const c = homeCfg(); return c.o.filter((k) => !c.h.includes(k)).map((k) => S[k] || '').join(''); }
function bindHome() {
  { const g = $('#greet'); if (g) { const sfx = g.textContent.slice(greeting().length); clearInterval(window.__gt); window.__gt = setInterval(() => { const e = document.getElementById('greet'); if (!e) return clearInterval(window.__gt); const t = greeting() + sfx; if (e.textContent !== t) e.textContent = t; }, 30000); } }
  $('#tg2')?.addEventListener('click', () => { DB.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyPrefs(); route(); });
  document.querySelectorAll('[data-q]').forEach((el) => el.addEventListener('click', () => { const u = DB.get('qu', {}); u[el.dataset.q] = (u[el.dataset.q] || 0) + 1; DB.set('qu', u); }));
  const cd = $('#pcd'); if (cd) { const iv = setInterval(() => { const e = $('#pcd'); if (!e) return clearInterval(iv); if (Date.now() >= +e.dataset.at) { clearInterval(iv); return route(); } e.textContent = Prayer.countdown(new Date(+e.dataset.at)); }, 20000); }
  $('#another')?.addEventListener('click', () => { momentIdx = (momentIdx ?? 0) + 1 + Math.floor(Math.random() * 5); route(); });
  const q = $('#hq'); if (!q) return;
  q.oninput = async () => {
    const v = norm(q.value.trim()), res = $('#hres'), main = $('#hmain');
    if (v.length < 2) { res.innerHTML = ''; main.hidden = false; return; }
    main.hidden = true; try { await Quran.load(); } catch {}
    const sur = Quran.searchSurahs ? Quran.searchSurahs(q.value.trim()) : [];
    const hits = DATA.items.filter((i) => norm(i.arabicText).includes(v) || norm(i.sub || '').includes(v)).slice(0, 12);
    res.innerHTML = `<div class="list" style="margin-top:12px">${sur.map((x) => `<a class="item" href="#/quran/s/${x.n}">${icon('quran')}<span class="grow"><b>سورة ${esc(x.a)}</b></span>${icon('fwd')}</a>`).join('')}${hits.map((i) => `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${esc(i.arabicText.slice(0, 90))}…<br><small>${esc(DATA.categories.find((c) => c.id === i.categoryId).title)}</small></span>${icon('fwd')}</a>`).join('')}</div>${sur.length || hits.length ? '' : '<div class="empty">لا نتائج</div>'}`;
  };
}


function Adhkar(q = '') {
  const cats = DATA.categories.filter((c) => c.count), hr = new Date().getHours();
  const nowId = nowAdhkarId(hr), nc = DATA.categories.find((c) => c.id === nowId), [nd, nt] = catDone(nowId);
  const chips = [['/tasbeeh', 'المسبحة', 'beads'], ['/favorites', 'المفضلة', 'fav'], ['/reminders', 'التذكيرات', 'clock'], ['/duas', 'الأدعية', 'heart']];
  return `<div class="top"><div><h1>الأذكار</h1><p class="sub">${nf(DATA.items.length)} ذكرًا من حصن المسلم</p></div></div>
  <a class="hero now-hero" href="#/adhkar/${nowId}"><span class="play">${icon('play')}</span><div style="flex:1"><small>${nowId === 'after-prayer' ? 'اقتراح' : 'الآن وقت'}</small><h1 style="font-size:1.35rem">${nc.title}</h1><p class="sub">${nf(nd)} من ${nf(nt)} اليوم</p></div></a>
  <div class="qrow">${chips.map(([h, l, i]) => `<a class="chip" href="#${h}">${icon(i)} ${l}</a>`).join('')}</div>
  <input type="search" id="q" placeholder="ابحث في الأذكار" aria-label="بحث" value="${esc(q)}"><div id="res"></div>
  <div class="grid" id="cats" style="margin-top:14px">${cats.map((c) => { const [d, t] = catDone(c.id); return `<a class="card cat" href="#/adhkar/${c.id}">${illus(c.id, c.icon)}<div class="cb"><b>${c.title}</b><div class="row" style="justify-content:space-between"><span class="meta">${nf(d)} / ${nf(t)}</span><span class="play sm">${icon('play')}</span></div><span class="bar"><i style="width:${d / t * 100}%"></i></span></div></a>`; }).join('')}</div>`;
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

const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const RI = { minus: SV('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>'), plus: SV('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6M11 8v6"/>'), speed: SV('<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4M9 3h6"/>'), auto: SV('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'), listen: SV('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>'), play: SV('<path d="M7 4l13 8-13 8z"/>'), stop: SV('<rect x="6" y="6" width="12" height="12" rx="2"/>'), more: SV('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'), star: SV('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'), medal: SV('<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>'), list: SV('<path d="M4 6h16M4 12h16M4 18h10"/>') };
let ttsVoice = null, ttsTok = 0, playAll = false;
const ttsOk = () => { if (!('speechSynthesis' in window)) return false; const v = speechSynthesis.getVoices(); ttsVoice = v.find((x) => /^ar/i.test(x.lang)) || null; return !!ttsVoice; };
function Reader(cid, idx) {
  const cat = DATA.categories.find((c) => c.id === cid); if (!cat) return NotFound();
  const list = catItems(cid); idx = Math.min(Math.max(+idx || 0, 0), list.length - 1);
  const it = list[idx], c = cnt(it.id), done = c >= it.repeatCount, auto = DB.get('rauto', true), tts = ttsOk();
  pushRecent(cid);
  const rep = it.repeatCount > 1 ? `${nf(it.repeatCount)} مرات` : 'مرة';
  return `<div class="rhead"><a class="icon-btn" href="#/adhkar" aria-label="رجوع">${icon('fwd').replace('<svg', '<svg style="transform:scaleX(-1)"')}</a><h1>${esc(cat.title)}</h1><button class="icon-btn" id="more" aria-label="المزيد">${RI.more}</button></div>
  <div class="rprog"><button class="rjump" id="jump" aria-label="الانتقال إلى ذكر">${RI.list}<b>${nf(idx + 1)} من ${nf(list.length)}</b></button>${tts ? `<button class="chip rplay" id="pall" aria-pressed="${playAll}">${playAll ? RI.stop : RI.play} <span>${playAll ? 'إيقاف' : 'تشغيل الكل'}</span></button>` : ''}<div class="rbar"><i style="width:${(idx + 1) / list.length * 100}%"></i></div></div>
  <div class="rtool" role="toolbar" aria-label="أدوات الذكر"><button id="fdn" aria-label="تصغير الخط">${RI.minus}<small>تصغير</small></button><button id="fup" aria-label="تكبير الخط">${RI.plus}<small>تكبير</small></button>${tts ? `<button id="rate" aria-label="سرعة القراءة">${RI.speed}<small id="ratel">${nf(DB.get('trate', 1))}×</small></button>` : ''}<button id="auto" aria-pressed="${auto}" aria-label="الانتقال التلقائي">${RI.auto}<small>تلقائي</small></button></div>
  <article class="card rcard"><div class="rtags"><span class="rtag">${RI.auto.replace('<svg', '<svg width="14" height="14"')} ${rep}</span>${it.explanation ? `<button class="rtag fadl" id="fadl">${RI.star.replace('<svg', '<svg width="14" height="14"')} فضله</button>` : ''}<span class="grow"></span>${tts ? `<button class="icon-btn sm" id="listen" aria-label="استمع بصوت الجهاز">${RI.listen}</button>` : ''}<button class="icon-btn sm" id="share" aria-label="مشاركة">${icon('share')}</button></div>
  <div class="rbody" id="rbody">${it.sub ? `<p class="rsub">${esc(it.sub)}</p>` : ''}<p class="zekr" id="ztxt">${esc(it.arabicText)}</p>${it.source ? `<p class="src">المصدر: ${esc(it.source)}</p>` : ''}${Extra.note(it.id) ? `<div class="virtue"><b>مذكرتي:</b> ${esc(Extra.note(it.id))}</div>` : ''}</div>
  ${it.explanation ? `<div class="rfadl"><span class="rmed">${RI.medal}</span><div><b>فضل الذكر</b><p>${esc(it.explanation)}</p></div></div>` : ''}</article>
  <div class="mbar rbar2" role="toolbar"><a class="mb" ${idx ? `href="#/adhkar/${cid}/${idx - 1}"` : 'aria-disabled="true" style="opacity:.3;pointer-events:none"'} aria-label="السابق">${icon('fwd')}</a><button class="mb" id="fav" aria-pressed="${favs().includes(it.id)}" aria-label="مفضلة">${icon('fav')}</button>
   <button class="counter ${done ? 'done' : ''}" id="cnt" aria-label="عدّاد، اضغط للعد"><b>${nf(c)}</b><small>من ${nf(it.repeatCount)}</small></button>
   <button class="mb" id="reset" aria-label="إعادة العدّاد">${icon('reset')}</button><a class="mb" ${idx < list.length - 1 ? `href="#/adhkar/${cid}/${idx + 1}"` : 'href="#/adhkar"'} aria-label="${idx < list.length - 1 ? 'التالي' : 'إنهاء'}">${icon('fwd').replace('<svg', '<svg style="transform:scaleX(-1)"')}</a><a class="mb home" href="#/" aria-label="الرئيسية">${icon('home')}</a></div>`;
}
function bindReader(cid, idx) {
  const list = catItems(cid); idx = Math.min(Math.max(+idx || 0, 0), list.length - 1); const it = list[idx]; if (!it) return;
  document.body.classList.add('mushaf');
  const b = $('#cnt'), set = (n) => { DB.set(`c:${today()}:${it.id}`, n); };
  const go = (n) => { if (location.hash.startsWith(`#/adhkar/${cid}`)) location.hash = `#/adhkar/${cid}/${n}`; };
  // fixed card: shrink the text until it fits, scroll as a fallback
  const fit = () => { const body = $('#rbody'), z = $('#ztxt'); if (!body || !z) return; const base = DB.get('fs', 1.6); let f = base; z.style.fontSize = f + 'rem'; while (body.scrollHeight > body.clientHeight + 2 && f > 1.05) { f = +(f - .05).toFixed(2); z.style.fontSize = f + 'rem'; } body.classList.toggle('scrolls', body.scrollHeight > body.clientHeight + 2); };
  requestAnimationFrame(fit); document.fonts?.ready.then(fit);
  b.onclick = () => {
    const c = cnt(it.id); if (c >= it.repeatCount) { buzz(); return; }
    set(c + 1); markActive(); DB.set(`tot:${today()}`, DB.get(`tot:${today()}`, 0) + 1); buzz(); click();
    b.querySelector('b').textContent = nf(c + 1); b.classList.add('pulse'); setTimeout(() => b.classList.remove('pulse'), 500);
    if (c + 1 >= it.repeatCount) {
      b.classList.add('done'); DB.logEvent('dhikr_done', { id: it.id, cat: cid }); buzz(40);
      if (idx < list.length - 1) { if (DB.get('rauto', true)) setTimeout(() => go(idx + 1), 900); }
      else toast('أتممت هذا القسم، تقبّل الله');
    }
  };
  $('#fav').onclick = (e) => { const f = favs(); const on = !f.includes(it.id); DB.set('fav', on ? [...f, it.id] : f.filter((x) => x !== it.id)); e.currentTarget.setAttribute('aria-pressed', on); toast(on ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة'); };
  const text = `${it.arabicText}\n\n${it.source ? 'المصدر: ' + it.source + '\n' : ''}من تطبيق سكينة`;
  $('#share').onclick = async () => { if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { try { await navigator.clipboard.writeText(text); toast('المشاركة غير مدعومة هنا، تم النسخ'); } catch {} } };
  $('#reset').onclick = async () => { if (await confirmBox('إعادة العدّاد', 'سيعود عدّاد هذا الذكر إلى صفر لليوم.', 'إعادة')) { set(0); route(); } };
  const fs = (d) => { const s = DB.get('fs', 1.6); DB.set('fs', Math.min(2.4, Math.max(1.2, +(s + d).toFixed(2)))); applyPrefs(); fit(); };
  $('#fdn').onclick = () => fs(-.1); $('#fup').onclick = () => fs(.1);
  $('#auto').onclick = (e) => { const v = !DB.get('rauto', true); DB.set('rauto', v); e.currentTarget.setAttribute('aria-pressed', v); toast(v ? 'الانتقال التلقائي مفعّل' : 'الانتقال التلقائي متوقف'); };
  $('#fadl')?.addEventListener('click', () => { const d = $('#dlg'); d.innerHTML = `<h2 style="margin:0 0 8px">فضل الذكر</h2><p>${esc(it.explanation)}</p>${it.source ? `<p class="sub">المصدر: ${esc(it.source)}</p>` : '<p class="sub">المصدر غير مذكور في بيانات الكتاب المضمّنة.</p>'}<div class="acts"><button class="btn" id="dx">إغلاق</button></div>`; d.showModal(); $('#dx').onclick = () => d.close(); });
  $('#jump').onclick = () => { const d = $('#dlg'); d.innerHTML = `<h2 style="margin:0 0 8px">الانتقال إلى ذكر</h2><div class="list" style="max-height:55vh;overflow:auto">${list.map((x, k) => `<a class="item" href="#/adhkar/${cid}/${k}" data-close><span class="chip" style="min-width:36px;text-align:center">${nf(k + 1)}</span><span class="grow">${esc(x.arabicText.slice(0, 60))}…</span></a>`).join('')}</div>`; d.onclick = (e) => { if (e.target.closest('[data-close]')) d.close(); }; d.showModal(); };
  $('#more').onclick = () => { const d = $('#dlg'); d.innerHTML = `<h2 style="margin:0 0 8px">خيارات الذكر</h2><div class="list"><button class="btn ghost" data-a="copy">نسخ</button><button class="btn ghost" data-a="note">مذكرة</button><button class="btn ghost" data-a="col">إضافة إلى مجموعة</button><button class="btn ghost" data-a="x">إغلاق</button></div>`;
    d.onclick = async (e) => { const k = e.target.dataset.a; if (!k) return; d.close(); if (k === 'copy') { try { await navigator.clipboard.writeText(text); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } } else if (k === 'note') Extra.openNote(it.id, route); else if (k === 'col') Extra.openCollections(it.id, route); }; d.showModal(); };
  // device voice (speech synthesis, not a reciter). Only shown when the device has an Arabic voice.
  const speak = (done) => { if (!ttsVoice) return; speechSynthesis.cancel(); const my = ++ttsTok, u = new SpeechSynthesisUtterance(it.arabicText); u.voice = ttsVoice; u.lang = ttsVoice.lang; u.rate = DB.get('trate', 1); u.onend = () => { if (my === ttsTok) done?.(); }; u.onerror = () => {}; speechSynthesis.speak(u); };
  $('#listen')?.addEventListener('click', () => { if (speechSynthesis.speaking) { ttsTok++; speechSynthesis.cancel(); toast('تم الإيقاف'); } else { toast('القراءة بصوت الجهاز وليست تلاوة مسجّلة'); speak(); } });
  $('#rate')?.addEventListener('click', (e) => { const rs = [.7, .85, 1, 1.2], n = rs[(rs.indexOf(DB.get('trate', 1)) + 1) % rs.length]; DB.set('trate', n); $('#ratel').textContent = nf(n) + '×'; });
  $('#pall')?.addEventListener('click', () => { playAll = !playAll; if (!playAll) { ttsTok++; speechSynthesis.cancel(); } route(); });
  if (playAll && ttsVoice) setTimeout(() => speak(() => { const c = cnt(it.id); if (idx < list.length - 1) go(idx + 1); else { playAll = false; route(); } }), 400);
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

const DEV = { name: 'Eng Mohamed Farid', fb: 'https://www.facebook.com/share/1BJRSXU8S2/?mibextid=wwXIfr', tel: '01023226761', intl: '201023226761' };
const VERSION = BUILD === 'dev' ? 'تجريبي' : BUILD;
function devCredit() {
  return `<footer class="mfoot2"><div class="orn" aria-hidden="true"><i></i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l2.4 3.3 4-.6.6 4 3.3 2.4-2.3 3.3.6 4-4-.1L12 22l-2.6-3.7-4 .1.6-4L3.7 11.3 7 8.9l.6-4 4 .6z"/></svg><i></i></div>
  <p class="mf-app"><b>سكينة</b> · الإصدار <span dir="ltr">${VERSION}</span></p>
  <p class="mf-sub">مجاني بالكامل، صدقة جارية. لا تنسونا من صالح دعائكم</p>
  <a class="dev" href="${DEV.fb}" target="_blank" rel="noopener noreferrer" aria-label="صفحة المطوّر على فيسبوك"><span class="dev-t">من تطوير <b dir="ltr">${DEV.name}</b></span><span class="dev-av" aria-hidden="true">M</span></a>
  <p class="mf-contact"><a class="dev-tel" dir="ltr" href="tel:+${DEV.intl}">${DEV.tel}</a> · <a class="dev-tel" href="https://wa.me/${DEV.intl}" target="_blank" rel="noopener noreferrer">واتساب</a></p></footer>`;
}
const MORE_KEYS = [['s-green', 'القرآن'], ['s-blue', 'العبادات والدعاء'], ['s-gold', 'الوقت والمكان'], ['s-plum', 'العلم وإنجازك'], ['s-slate', 'التطبيق'], ['s-help', 'المساعدة والمصادر']];
const moreCfg = () => { const c = DB.get('mc', {}), all = MORE_KEYS.map((x) => x[0]), o = (c.o || []).filter((k) => all.includes(k)); return { o: [...o, ...all.filter((k) => !o.includes(k))], h: (c.h || []).filter((k) => all.includes(k) && !['s-slate', 's-help'].includes(k)) }; };
function moreGroups(G) { const c = moreCfg(); return c.o.filter((k) => !c.h.includes(k)).map((k) => G[k] || '').join(''); }
function More() {
  const R = (h, t, i, d) => `<a class="mrow" href="#${h}" data-s="${esc(t + ' ' + d)}"><span class="mi">${icon(i)}</span><span><b>${t}</b><small>${d}</small></span></a>`;
  const G = {};
  const S = (cls, t, d, ic, rows, open) => (G[cls] = `<details class="msec ${cls}" ${open ? 'open' : ''}><summary><span class="mi">${icon(ic)}</span><span class="grow"><b>${t}</b><small>${d}</small></span><span class="chev">${icon('fwd')}</span></summary><div class="mgrid">${rows.join('')}</div></details>`, '');
  const nm = (DB.get('name', '') || '').trim();
  return `<section class="mhead"><span class="mh-av">${Account.avatar(64)}</span><div class="grow"><h1>${nm ? 'أهلًا، ' + esc(nm) : 'أهلًا بك'}</h1><div class="mh-c"><span class="mh-d">${icon('moon')}${Cal.hijriLabel(new Date())}</span><a class="mh-j" href="#/profile">رحلتك ${icon('fwd')}</a></div></div></section>
  <label class="msrch">${icon('search')}<input id="msq" type="search" placeholder="ابحث في الأقسام" aria-label="ابحث في الأقسام" autocomplete="off" enterkeyhint="search"></label>
  <p class="msnone card" id="msn" hidden>لا قسم بهذا الاسم</p>
  ${S('s-green', 'القرآن', 'القراءة والختمة والورد والحفظ', 'quran', [R('/quran', 'المصحف', 'quran', '114 سورة'), R('/quran/listen', 'استمع', 'beads', 'تلاوة آية بآية'), R('/quran/bookmarks', 'العلامات', 'fav', 'آياتك المحفوظة'), R('/quran/notes', 'ملاحظاتي', 'copy', 'على الآيات'), R('/wird', 'الورد اليومي', 'fire', 'هدف صفحاتك كل يوم'), R('/khatma', 'الختمة', 'book', 'خطة بمدة تختارها'), R('/hifz', 'الحفظ والمراجعة', 'star', 'سورك وجدول المراجعة')], false)}
  ${S('s-blue', 'العبادات والدعاء', 'الأذكار والتسبيح والتذكير', 'heart', [R('/adhkar', 'الأذكار', 'book', nf(DATA.items.length) + ' ذكرًا'), R('/duas', 'الأدعية', 'heart', 'مرتبة بالمواضيع'), R('/tasbeeh', 'المسبحة', 'beads', 'عدّاد وأهداف'), R('/reminders', 'التذكيرات', 'clock', 'صباح ومساء ونوم')], false)}
  ${S('s-gold', 'الوقت والمكان', 'المواقيت والقبلة والتقويم', 'clock', [R('/prayer', 'مواقيت الصلاة', 'clock', 'حسب موقعك'), R('/prayer/qibla', 'القبلة', 'compass', 'بوصلة وخريطة'), R('/prayer/track', 'متابعة الصلاة', 'chart', 'سجّل صلواتك'), R('/calendar', 'التقويم الهجري', 'cal', 'مناسبات وتحويل')], false)}
  ${S('s-plum', 'العلم وإنجازك', 'دروس ومفضلة وإحصاءات', 'book', [R('/learn', 'تعلّم وتعبّد', 'book', 'دروس مبسّطة'), R('/favorites', 'المفضلة', 'fav', nf(favs().length) + ' محفوظ'), R('/stats', 'الإحصاءات', 'chart', 'تقدّمك الفعلي'), R('/profile', 'رحلتك', 'user', 'ملفك وإنجازك')], false)}
  ${S('s-slate', 'التطبيق', 'الإعدادات والحساب والتنزيلات', 'gear', [R('/settings', 'الإعدادات', 'gear', 'الأذان والمصحف والإشعارات'), R('/customize', 'تخصيص الصفحات', 'chev', 'رتّب الرئيسية والمزيد'), R('/downloads', 'التنزيلات', 'expand', 'للاستماع دون إنترنت'), R('/account', 'الحساب والنسخ الاحتياطي', 'user', 'بياناتك معك'), R('/tour', 'جولة في التطبيق', 'play', 'تعرّف على سكينة')], false)}
  ${S('s-help', 'المساعدة والمصادر', 'تواصل معنا والخصوصية والمصادر', 'shield', [R('/feedback', 'الإبلاغ عن مشكلة', 'reset', 'نصلحها في أقرب تحديث'), R('/feedback/idea', 'اقتراح فكرة', 'star', 'شاركنا ما تحتاجه'), R('/privacy', 'سياسة الخصوصية', 'shield', 'بياناتك تبقى معك'), R('/sources', 'المصادر والحقوق', 'book', 'من أين أخذنا المحتوى')], false)}
  ${moreGroups(G)}
  ${devCredit()}`;
}

function Customize() {
  const hc = homeCfg(), mc = moreCfg(), tab = DB.get('ctab', 'home') === 'more' ? 'more' : 'home', isH = tab === 'home';
  const keys = isH ? HOME_KEYS : MORE_KEYS, cfg = isH ? hc : mc, lock = isH ? [] : ['s-slate', 's-help'];
  const nm = Object.fromEntries(keys);
  return `<div class="top"><div><a class="sub" href="#/more">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} المزيد</a><h1>تخصيص الصفحات</h1></div></div>
  <div class="seg cseg" role="tablist"><button role="tab" data-ct="home" aria-pressed="${isH}">الرئيسية</button><button role="tab" data-ct="more" aria-pressed="${!isH}">المزيد</button></div>
  ${isH ? `<div class="cfix card"><span class="cl">${icon('clock')}</span><span class="grow"><b>الصلاة القادمة وأوقات اليوم</b><small>ثابتة في أعلى الرئيسية</small></span><span class="cs">${icon('shield')}</span></div>` : ''}
  <div class="cprev" aria-label="معاينة مباشرة"><div class="cph"><div class="cpn" aria-hidden="true"></div><div class="cpb" id="cprev"></div></div><div class="grow"><b>معاينة مباشرة</b><p class="sub">شكل تقريبي لصفحة ${isH ? 'الرئيسية' : 'المزيد'} بترتيبك الحالي. تتغير فور أي تعديل.</p></div></div>
  <div class="clist" id="clist">${cfg.o.map((k) => `<div class="citem" data-k="${k}"><button class="cdrag" aria-label="اسحب لإعادة الترتيب: ${nm[k]}">${icon('more')}</button><span class="grow"><b>${nm[k]}</b></span>${lock.includes(k) ? `<span class="cs">${icon('shield')}</span>` : `<button class="tgl" role="switch" aria-checked="${!cfg.h.includes(k)}" aria-label="إظهار ${nm[k]}"><i></i></button>`}</div>`).join('')}</div>
  ${isH ? `<h3 style="margin:20px 4px 4px">الوصول السريع</h3><p class="sub" style="margin:0 4px 10px">اختر حتى 8 اختصارات بالترتيب الذي تضغطها به. إن لم تختر، تُرتّب الاختصارات حسب استخدامك.</p><div class="qpick" id="qpick">${QCAT.map(([h, l, i]) => { const n = DB.get('hq', []).indexOf(h); return `<button data-h="${h}" aria-pressed="${n >= 0}"><span class="qi">${icon(i)}</span><small>${l}</small>${n >= 0 ? `<em>${n + 1}</em>` : ''}</button>`; }).join('')}</div>` : ''}
  <p class="sub" style="margin:10px 4px">اسحب المقبض لتغيير الترتيب، وأوقف المفتاح لإخفاء القسم. يُحفظ اختيارك على جهازك.</p>
  <button class="btn ghost" id="crs" style="width:100%;margin-top:6px">استعادة الترتيب الافتراضي</button>`;
}
function bindCustomize() {
  const isH = DB.get('ctab', 'home') !== 'more', key = isH ? 'hc' : 'mc', get = () => (isH ? homeCfg() : moreCfg()), list = $('#clist');
  const names = Object.fromEntries((isH ? HOME_KEYS : MORE_KEYS)), pv = $('#cprev');
  const draw = () => { const c = get(), vis = c.o.filter((k) => !c.h.includes(k)), nq = Math.min(8, (DB.get('hq', []).length || 8)); pv.innerHTML = (isH ? `<i class="cpf"></i>` : '') + vis.map((k) => `<i class="cpk ${k === 'quick' || k === 'qa' ? 'cpq' : ''}"><em>${names[k]}</em></i>`).join('') || '<i class="cpk"><em>لا أقسام ظاهرة</em></i>'; };
  const save = (c) => { DB.set(key, c); draw(); };
  draw();
  document.querySelectorAll('[data-ct]').forEach((b) => b.onclick = () => { DB.set('ctab', b.dataset.ct); route(); });
  list.querySelectorAll('.tgl').forEach((b) => b.onclick = () => { const k = b.closest('.citem').dataset.k, c = get(); c.h = c.h.includes(k) ? c.h.filter((x) => x !== k) : [...c.h, k]; save(c); b.setAttribute('aria-checked', String(!c.h.includes(k))); });
  document.querySelectorAll('#qpick [data-h]').forEach((b) => b.onclick = () => { const h = b.dataset.h, q = DB.get('hq', []); if (q.includes(h)) DB.set('hq', q.filter((x) => x !== h)); else if (q.length >= 8) { toast('الحد الأقصى 8 اختصارات'); return; } else DB.set('hq', [...q, h]); if (!DB.get('hq', []).length) DB.del('hq'); route(); });
  $('#crs').onclick = async () => { if (await confirmBox('استعادة الافتراضي', 'سيعود ترتيب هذه الصفحة وظهور أقسامها كما كان.', 'استعادة')) { DB.del(key); if (isH) DB.del('hq'); route(); } };
  list.querySelectorAll('.cdrag').forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const it = h.closest('.citem'); it.classList.add('drag'); h.setPointerCapture(e.pointerId);
      const move = (ev) => { const items = [...list.children].filter((x) => x !== it); for (const o of items) { const r = o.getBoundingClientRect(); if (ev.clientY > r.top && ev.clientY < r.bottom) { list.insertBefore(it, ev.clientY < r.top + r.height / 2 ? o : o.nextSibling); break; } } };
      const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); it.classList.remove('drag'); const c = get(); c.o = [...list.children].map((x) => x.dataset.k); save(c); };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    h.addEventListener('keydown', (e) => { const it = h.closest('.citem'); if (e.key === 'ArrowUp' && it.previousElementSibling) it.parentNode.insertBefore(it, it.previousElementSibling); else if (e.key === 'ArrowDown' && it.nextElementSibling) it.parentNode.insertBefore(it.nextElementSibling, it); else return; e.preventDefault(); const c = get(); c.o = [...list.children].map((x) => x.dataset.k); save(c); h.focus(); });
  });
}
function bindMore() {
  const q = $('#msq'); if (!q) return;
  q.addEventListener('input', () => {
    const t = norm(q.value.trim()); let any = false;
    document.querySelectorAll('.msec').forEach((d) => {
      if (!t) { d.hidden = false; d.querySelectorAll('.mrow').forEach((r) => r.hidden = false); return; }
      let n = 0; d.querySelectorAll('.mrow').forEach((r) => { const h = norm(r.dataset.s).includes(t); r.hidden = !h; if (h) n++; });
      const gh = norm(d.querySelector('summary').textContent).includes(t); if (gh) d.querySelectorAll('.mrow').forEach((r) => r.hidden = false);
      d.hidden = !(n || gh); d.open = !d.hidden; if (!d.hidden) any = true;
    });
    $('#msn').hidden = !t || any;
  });
}
function Favorites() {
  const l = favs().map((id) => DATA.items.find((i) => i.id === id)).filter(Boolean);
  return `<div class="top"><h1>المفضلة</h1></div>${l.length ? `<div class="list">${l.map((i) => `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${esc(i.arabicText.slice(0, 100))}…<br><small>${esc(DATA.categories.find((c) => c.id === i.categoryId).title)}</small></span></a>`).join('')}</div>` : `<div class="card empty">${icon('fav').replace('<svg', '<svg style="width:40px;height:40px;color:var(--gold)"')}<p style="margin-top:8px">لم تحفظ شيئًا بعد. اضغط على النجمة في أي ذكر لحفظه هنا.</p></div>`}`;
}
async function Stats() {
  const ev = await DB.allEvents(); const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = DB.dayKey(d); days.push({ k, w: new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d), n: ev.filter((e) => e.type === 'dhikr_done' && e.day === k).length + tsbTotal(k) / 33 | 0, t: tsbTotal(k), a: ev.filter((e) => e.type === 'dhikr_done' && e.day === k).length }); }
  const mx = Math.max(1, ...days.map((d) => d.a + d.t / 33));
  const month = []; for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = DB.dayKey(d); month.push({ t: tsbTotal(k), a: ev.filter((e) => e.type === 'dhikr_done' && e.day === k).length }); }
  const mxm = Math.max(1, ...month.map((d) => d.a + d.t / 33)); const qr = DB.keys().filter((k) => k.startsWith('qr:')).reduce((x, k) => x + DB.get(k).length, 0);
  let streak = 0; for (let i = 0; i < 400; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (DB.get(`active:${DB.dayKey(d)}`)) streak++; else if (i > 0) break; }
  const tot = DB.keys().filter((k) => k.startsWith('tsb:2')).reduce((a, k) => a + Object.values(DB.get(k)).reduce((x, y) => x + y, 0), 0);
  const done = ev.filter((e) => e.type === 'dhikr_done');
  return `<div class="top"><div><h1>الإحصاءات</h1><p class="sub">كل الأرقام من نشاطك الفعلي على هذا الجهاز</p></div></div>
  <div class="grid"><div class="card"><div class="stat">${nf(tot)}</div><span class="sub">إجمالي التسبيح</span></div><div class="card"><div class="stat">${nf(done.length)}</div><span class="sub">أذكار مُكتملة</span></div><div class="card"><div class="stat">${nf(done.filter((e) => e.day === today()).length)}</div><span class="sub">مُكتملة اليوم</span></div><div class="card"><div class="stat">${nf(streak)}</div><span class="sub">أيام متتالية</span></div></div>
  <h2>آخر ٧ أيام</h2><div class="card"><div class="week">${days.map((d, i) => `<div class="${i === 6 ? 'today' : ''}"><i style="height:${(d.a + d.t / 33) / mx * 100}%"></i>${d.w}</div>`).join('')}</div><p class="sub" style="margin-top:8px">الأعمدة تجمع الأذكار المُكتملة وكل ٣٣ تسبيحة.</p></div>
  <h2>آخر ٣٠ يومًا</h2><div class="card"><div class="week" style="height:90px;gap:3px">${month.map((d, i) => `<div class="${i === 29 ? 'today' : ''}"><i style="height:${(d.a + d.t / 33) / mxm * 100}%"></i></div>`).join('')}</div><p class="sub" style="margin-top:8px">أيام نشطة: ${nf(month.filter((d) => d.a || d.t).length)} من ٣٠</p></div>
  <div class="card" style="margin-top:12px"><b>القرآن</b><p class="sub">تقدّم الختمة: ${nf(qr)} آية من ${nf(6236)} (${nf(Math.round(qr / 6236 * 1000) / 10)}٪)</p><div class="bar" style="margin-top:8px"><i style="width:${qr / 6236 * 100}%"></i></div></div>`;
}
function Settings() {
  const th = DB.get('theme', 'system'), seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  return `<div class="top"><h1>الإعدادات</h1></div><a class="item" href="#/display" style="margin-bottom:12px"><span class="grow"><b>المظهر والحجم</b><br><small>حجم الواجهة والخط ونص القرآن</small></span></a><div class="card">
  <div class="set"><span>اسمك (للتحية فقط)</span><input type="text" id="nm" value="${esc(DB.get('name', ''))}" maxlength="30" style="max-width:160px"></div>
  <div class="set"><span>المظهر</span>${seg('theme', [['system', 'النظام'], ['light', 'فاتح'], ['dark', 'داكن']], th)}</div>
  <div class="set" style="flex-wrap:wrap"><span>خط القرآن والأذكار</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(FR).map(([k, [l, f]]) => `<button data-set="fr" data-v="${k}" style="font-family:${f}" aria-pressed="${DB.get('fr', 'Amiri') === k}">${l}</button>`).join('')}</div><p class="zekr" style="flex-basis:100%;margin:8px 0 0;font-size:1.4rem">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p></div>
  <div class="set" style="flex-wrap:wrap"><span>خط واجهة التطبيق</span><div class="seg" role="group" style="flex-wrap:wrap">${Object.entries(FU).map(([k, [l, f]]) => `<button data-set="fu" data-v="${k}" style="font-family:${f}" aria-pressed="${DB.get('fu', 'Plex') === k}">${l}</button>`).join('')}</div></div>
  <div class="set"><span>حجم خط الأذكار</span>${seg('fs', [[1.3, 'صغير'], [1.6, 'متوسط'], [2, 'كبير']], DB.get('fs', 1.6))}</div>
  <div class="set"><span>تباعد الأسطر</span>${seg('lh', [[1.9, 'ضيّق'], [2.2, 'عادي'], [2.6, 'واسع']], DB.get('lh', 2.2))}</div>
  <div class="set"><span>هدف التسبيح اليومي</span>${seg('goal:tsb', [[0, 'بدون'], [100, '١٠٠'], [300, '٣٠٠'], [1000, '١٠٠٠']], DB.get('goal:tsb', 0))}</div>
  <div class="set" style="flex-wrap:wrap"><span>التاريخ الهجري</span>${seg('hoff', [[-1, 'يوم أقل'], [0, 'أم القرى'], [1, 'يوم أكثر']], DB.get('hoff', 0))}<p class="sub" style="flex-basis:100%;margin:6px 0 0">التقويم محسوب (أم القرى). إن أعلنت دار الإفتاء المصرية بداية شهر بالرؤية تختلف عنه يومًا، عدّله من هنا.</p></div>
  <div class="set"><span>المنطقة الزمنية للجهاز</span><b dir="ltr">${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || '')}</b></div>${(() => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone, cf = DB.get('p:cfg', {}); return cf.lat > 22 && cf.lat < 31.7 && cf.lon > 25 && cf.lon < 36 && z !== 'Africa/Cairo' ? '<p class="sub" style="color:var(--warn,#b45309)">تنبيه: موقعك في مصر لكن منطقة جهازك ليست توقيت القاهرة، فقد تظهر المواقيت والتاريخ بفارق. فعّل الوقت التلقائي في إعدادات الجهاز.</p>' : ''; })()}
  <div class="set"><span>صحة الإشعارات والتجربة</span><a class="btn sm" href="#/notifications">فتح</a></div>
  <div class="set"><span>الاهتزاز</span>${seg('haptic', [[true, 'تشغيل'], [false, 'إيقاف']], DB.get('haptic', true))}</div>
  <div class="set"><span>الصوت</span>${seg('sound', [[true, 'تشغيل'], [false, 'إيقاف']], DB.get('sound', false))}</div></div>
  <h2>بياناتك</h2><div class="card"><p class="sub" style="margin-bottom:12px">كل بياناتك محفوظة على جهازك فقط. لا حسابات ولا تتبّع. موضع القراءة والإعدادات والمفضلة والتقدّم لا تُصفَّر من تلقاء نفسها، ما عدا عدّادات الأذكار فتبدأ من جديد كل يوم وسجلّها يبقى في الإحصاءات. ${DB.persisted ? 'حماية التخزين من حذف المتصفح: مفعّلة.' : 'حماية التخزين من حذف المتصفح: لم يمنحها المتصفح، فاحتفظ بنسخة احتياطية.'}</p><div class="row" style="flex-wrap:wrap"><button class="btn ghost sm" id="exp">تصدير نسخة احتياطية</button><button class="btn ghost sm" id="imp">استعادة نسخة</button><button class="btn ghost sm" id="clr" style="color:#b3402f">مسح كل البيانات</button></div><input type="file" id="file" accept="application/json" hidden></div>
  <div id="inst"></div>`;
}
const DSP = { ts: [0.85, 1.3, 0.05, 1, 'حجم الواجهة والخط'], qfs: [1.2, 2.6, 0.1, 1.6, 'حجم نص القرآن'] };
const Display = () => `<div class="top"><div><a class="sub" href="#/settings">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} الإعدادات</a><h1>المظهر والحجم</h1><p class="sub">يُحفظ على جهازك ويظهر أثره فورًا</p></div></div>
  <div class="card" id="dprev"><small class="sub">معاينة</small><p class="zekr" style="font-size:var(--qfs);margin:6px 0 10px">قُلْ هُوَ ٱللَّهُ أَحَدٌ</p><b>مثال على نص الواجهة</b><p class="sub" style="margin:4px 0 10px">هذا نص تجريبي لترى حجم الخط الحالي في التطبيق.</p><button class="btn sm" type="button">زر تجريبي</button></div>
  <div class="card">${Object.entries(DSP).map(([k, [mn, mx, st, df, l]]) => `<div class="set" style="flex-wrap:wrap"><label for="d-${k}">${l}</label><b id="dv-${k}">${k === 'qfs' ? nf(Math.round(DB.get(k, df) / df * 100)) : nf(Math.round(DB.get(k, df) * 100))}٪</b><input type="range" id="d-${k}" data-k="${k}" min="${mn}" max="${mx}" step="${st}" value="${DB.get(k, df)}" style="width:100%"></div>`).join('')}
  <button class="btn ghost" id="dreset" style="margin-top:12px">استعادة الافتراضي</button></div>`;
function bindDisplay() {
  document.querySelectorAll('input[data-k]').forEach((i) => i.oninput = () => { const k = i.dataset.k; DB.set(k, +i.value); document.getElementById('dv-' + k).textContent = nf(Math.round(k === 'qfs' ? +i.value / DSP.qfs[3] * 100 : +i.value * 100)) + '٪'; applyPrefs(); });
  $('#dreset').onclick = () => { Object.keys(DSP).forEach((k) => DB.set(k, DSP[k][3])); applyPrefs(); route(); };
}
function bindSettings() {
  $('#nm').onchange = (e) => { DB.set('name', e.target.value.trim().slice(0, 30)); toast('تم الحفظ'); };
  document.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => { const k = b.dataset.set; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : (['theme', 'fr', 'fu'].includes(k) ? v : +v); DB.set(k, v); applyPrefs(); route(); });
  $('#exp').onclick = async () => { const blob = new Blob([JSON.stringify(await DB.exportAll())], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `azkari-backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href); };
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = async (e) => { try { await DB.importAll(JSON.parse(await e.target.files[0].text())); applyPrefs(); toast('تمت الاستعادة'); route(); } catch { toast('الملف غير صالح'); } };
  $('#clr').onclick = async () => { if (await confirmBox('مسح كل البيانات', 'سيتم حذف التقدّم والمفضلة والإعدادات نهائيًا من هذا الجهاز.', 'مسح')) { await DB.clearAll(); applyPrefs(); toast('تم المسح'); location.hash = '#/'; route(); } };
  if (deferredInstall) $('#inst').innerHTML = `<h2>التثبيت</h2><button class="btn" id="ib">ثبّت التطبيق</button>`;
  else if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) $('#inst').innerHTML = `<h2>التثبيت على آيفون</h2><div class="card sub">من متصفح Safari اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية". ملاحظة: التنبيهات الخلفية على iOS محدودة.</div>`;
  $('#ib')?.addEventListener('click', async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; route(); });
}
const About = () => `<div class="top"><div><h1>عن سكينة</h1><p class="sub">رفيقك اليومي لذكر الله</p></div></div><div class="card"><p>سكينة تطبيق مجاني بلا إعلانات وبلا تتبّع. يعمل بدون إنترنت، ويحفظ تقدّمك على جهازك فقط.</p><p class="sub" style="margin-top:10px">مصدر الأذكار: حصن المسلم، كما وردت في بيانات المشروع الأصلية. ما لم يُذكر فيه حكم الحديث نتركه فارغًا ولا نخمّنه.</p><p class="sub" style="margin-top:10px">حدود المحافظات المصرية المستخدمة لمعرفة محافظتك دون إنترنت: geoBoundaries، من بيانات © مساهمي OpenStreetMap، برخصة ODbL.</p></div><div class="list" style="margin-top:14px"><a class="item" href="#/privacy"><span class="grow">سياسة الخصوصية</span></a><a class="item" href="#/terms"><span class="grow">شروط الاستخدام</span></a></div>`;
const Profile = () => {
  const nm = (DB.get('name', '') || '').trim(), u = Account.getUser();
  let streak = 0; for (let i = 0; i < 400; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (DB.get(`active:${DB.dayKey(d)}`)) streak++; else if (i > 0) break; }
  const last = Quran.lastPos(), bm = DB.get('q:bm', []).length, L = (n) => String(n);
  const T = (n, l, ic, c) => `<div class="ptile"><span class="pti ${c}">${icon(ic)}</span><b>${L(n)}</b><small>${l}</small></div>`;
  return `<div class="pf">
  <div class="top pftop"><h1>رحلتك</h1></div>
  <div class="pfhero"><i class="spk s1"></i><i class="spk s2"></i>
    <button class="pfav" id="ph-pick" aria-label="صورة الملف الشخصي">${Account.avatar(128)}<span class="cam" aria-hidden="true">${icon('camera')}</span></button>
    <h2>${nm ? `رحلة ${esc(nm)} مع سكينة` : 'رحلتك مع سكينة'}</h2>
    <p class="hdth">«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ»</p>
    <small class="hsrc">متفق عليه</small>
    <button class="pfedit" id="nm-edit">${nm ? 'تعديل الاسم' : 'أضف اسمك'}</button>
  </div>
  <div class="pgrid">${T(streak, 'يوم متتالٍ من الاستخدام', 'fire', 'c-or')}${T(Quran.todayRead(), 'آية قرأتها اليوم', 'quran', 'c-gr')}${T(bm, 'آية محفوظة', 'fav', 'c-go')}${T(tsbTotal(today()), 'تسبيحة اليوم', 'beads', 'c-pl')}</div>
  <a class="pfrow" href="#/quran/s/${last ? last.s : 1}${last ? '/' + last.v : ''}"><span class="pti c-tl">${icon('book')}</span><span class="pft"><b>${last ? 'أكمل من حيث توقفت' : 'ابدأ القراءة'}</b><small>${last ? 'سورة ' + esc(Quran.surahName(last.s)) + ' · آية ' + nf(last.v) : 'سورة الفاتحة من البداية'}</small></span><span class="chev">${icon('chev')}</span></a>
  <a class="pfrow" href="#/account"><span class="pti c-bl">${icon('user')}</span><span class="pft"><b>الحساب والمزامنة</b><small>${u ? 'مسجّل الدخول، المزامنة تعمل' : 'اختياري، بياناتك على جهازك'}</small></span><span class="chev">${icon('chev')}</span></a>
  <div class="pfnote"><h3><span class="pti c-gr s">${icon('heart')}</span> نيّتنا</h3><p>سكينة مجاني بالكامل، بلا إعلانات ولا تتبّع. بياناتك تبقى على جهازك، ولا تنتقل إلى السحابة إلا إذا أنشأت حسابًا بنفسك. نسأل الله أن ينفعك به.</p></div>
  </div>`;
};
const Privacy = () => `<div class="top"><h1>سياسة الخصوصية</h1></div><div class="card"><p>${Account.enabled ? 'لا نجمع أي بيانات إلا إذا أنشأت حسابًا بنفسك. بدون حساب، كل ما تفعله في سكينة يُحفظ على جهازك فقط ولا يُرسل إلى أي خادم.' : 'لا نجمع أي بيانات شخصية. كل ما تفعله في سكينة (العدّادات، المفضلة، الإعدادات، الإحصاءات) يُحفظ في متصفحك على جهازك فقط، ولا يُرسل إلى أي خادم.'}</p><p style="margin-top:10px">لا نستخدم أدوات تحليلات أو إعلانات أو ملفات تعريف ارتباط للتتبّع. الأذونات (كالموقع والإشعارات) ستُطلب فقط عند إضافة ميزات تحتاجها، مع شرح السبب.</p><p style="margin-top:10px">يمكنك تصدير بياناتك أو مسحها كلها من الإعدادات في أي وقت. مسح بيانات المتصفح يحذفها أيضًا، فاحتفظ بنسخة احتياطية.</p>${Account.enabled ? '<p style="margin-top:10px">عند إنشاء حساب (اختياري) نخزّن إيميلك وبيانات المزامنة على خوادم Google (Firebase) مربوطة بحسابك: المفضلة، العلامات، العدّادات، الملاحظات، الإعدادات ومكان القراءة. سجل الصلاة والموقع وسجل صلاة الأسرة لا تُرسل أبدًا. لا نستخدم التحليلات أو الإعلانات. يمكنك حذف حسابك وكل بياناتك السحابية من الإعدادات في أي وقت.</p>' : ''}</div>`;
const Terms = () => `<div class="top"><h1>شروط الاستخدام</h1></div><div class="card"><p>سكينة مقدَّم كما هو، مجانًا، لأغراض العبادة والتذكير. نبذل جهدنا في دقة المحتوى، وإن وجدت خطأً فنرجو التنبيه عليه لنصحّحه.</p><p style="margin-top:10px">التطبيق ليس مرجعًا للفتوى. للمسائل الشرعية ارجع لأهل العلم.</p></div>`;
const NotFound = () => `<div class="card empty"><p>الصفحة غير موجودة.</p><a class="btn" href="#/" style="margin-top:12px">الرئيسية</a></div>`;

/* ---------- router ---------- */
async function route() {
  const path = location.hash.slice(1) || '/'; const [, a, b, c] = path.split('/');
  document.body.classList.toggle('on-home', path === '/'); document.body.classList.toggle('welcome', a === 'welcome');
  leaveAll(); renderNav(path); if (!path.startsWith('/calendar')) ctx.state.cal = null;
  if (!DATA) { view.innerHTML = '<div class="list"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; return; }
  if (path === '/' && !localStorage.getItem('azsetup') && !Account.firstRun()) { location.hash = '#/setup'; return; }
  let html = '', after = () => {};
  if (a === 'setup') { html = await Info.setup(); after = Info.bindSetup; }
  else if (path === '/') { html = await Home(); after = bindHome; }
  else if (a === 'adhkar' && b) { html = Reader(b, c); after = () => bindReader(b, c); }
  else if (a === 'adhkar') { html = Adhkar(); after = bindSearch; }
  else if (a === 'tasbeeh') { html = Tasbeeh(); after = bindTasbeeh; }
  else if (a === 'quran') {
    try { await Quran.load(); } catch { view.innerHTML = '<div class="card empty">تعذّر تحميل المصحف. تحقق من الاتصال وأعد المحاولة.</div>'; return; }
    if (b === 's') { const pn = Quran.pageOf(+c || 1, +path.split('/')[4] || 1); html = Quran.page(pn); after = () => Quran.bindPage(pn); }
    else if (b === 'p') { const pn = Math.min(604, Math.max(1, +c || 1)); html = Quran.page(pn); after = () => Quran.bindPage(pn); }
    else if (b === 'l') { html = Quran.surah(+c, +path.split('/')[4] || 0); after = () => Quran.bindSurah(+c, +path.split('/')[4] || 0); }
    else if (b === 'listen') html = Quran.listen();
    else { html = Quran.home(b || 'surahs'); after = Quran.bindHome; }
  }
  else if (a === 'wird' || a === 'khatma' || a === 'hifz') {
    try { await Quran.load(); } catch { view.innerHTML = '<div class="card empty">تعذّر تحميل المصحف. تحقق من الاتصال وأعد المحاولة.</div>'; return; }
    if (a === 'wird') { html = Wird.daily(); after = Wird.bindDaily; } else if (a === 'khatma') { html = Wird.khatma(); after = Wird.bindKhatma; } else { html = Wird.hifz(); after = Wird.bindHifz; }
  }
  else if (a === 'display') { html = Display(); after = bindDisplay; }
  else if (a === 'customize') { html = Customize(); after = bindCustomize; }
  else if (a === 'feedback') { html = Info.feedback(b); after = Info.bindFeedback; }
  else if (a === 'downloads') { try { await Quran.load(); } catch {} html = await Info.downloads(); after = Info.bindDownloads; }
  else if (a === 'sources') html = Info.sources();
  else if (a === 'tour') html = Info.tour();
  else if (a === 'prayer' && b === 'qibla') { html = Prayer.qibla(); after = Prayer.bindQibla; }
  else if (a === 'prayer' && b === 'adhan') { html = Prayer.adhan(); after = Prayer.bindAdhan; }
  else if (a === 'prayer' && b === 'track') { try { await Quran.load(); } catch {} html = Prayer.track(Quran.verse); after = Prayer.bindTrack; }
  else if (a === 'prayer') { html = Prayer.prayer(); after = Prayer.bindPrayer; }
  else if (a === 'qibla') { html = Prayer.qibla(); after = Prayer.bindQibla; }
  else if (a === 'learn') { html = b ? await Learn.page(b) : await Learn.hub(); after = () => Learn.bind(b); }
  else if (a === 'profile') { html = Profile(); after = Account.bindPhotoOnly; }
  else if (a === 'account') { html = Account.enabled ? Account.page() : ''; after = Account.bind; }
  else if (a === 'welcome') { html = Account.enabled ? Account.screen() : ''; after = Account.bind; }
  else if (a === 'duas') html = Extra.duas();
  else if (a === 'notifications') { html = Health.view(); after = Health.bind; }
  else if (a === 'reminders') { html = Extra.reminders(); after = Extra.bindReminders; }
  else if (a === 'calendar' && b === 'e') { html = Cal.occasion(c); }
  else if (a === 'calendar') { html = Cal.calendar(ctx.state.cal); after = Cal.bindCalendar;  }
  else if (a === 'more') { html = More(); after = bindMore; }
  else if (a === 'favorites') { const f = b ? decodeURIComponent(b) : ''; html = Extra.favorites(f, ctx.state.fq || ''); after = () => Extra.bindFavorites(f); ctx.state.fq = ''; }
  else if (a === 'stats') html = await Stats();
  else if (a === 'settings') { html = Settings() + Account.card(); after = () => { bindSettings(); Account.bind(); }; }
  else if (a === 'about') html = About();
  else if (a === 'privacy') html = Info.privacy();
  else if (a === 'terms') html = Terms();
  else html = NotFound();
  view.innerHTML = html; view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); after(); if (!(a === 'quran' && b === 's' && path.split('/')[4])) window.scrollTo(0, 0);
}
let deferredInstall = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
addEventListener('hashchange', route);
function renderBar() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#bar').innerHTML = `<a class="bar-brand" href="#/">سكينة</a><button class="icon-btn" id="tg" aria-label="${dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}">${icon(dark ? 'sun' : 'moon')}</button>`;
  $('#tg').onclick = () => { DB.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyPrefs(); };
}
const net = () => { $('#offline-bar').hidden = navigator.onLine; };
addEventListener('online', net); addEventListener('offline', net); net();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyPrefs);

(async () => {
  if (!sessionStorage.getItem('azk-s')) { sessionStorage.setItem('azk-s', '1'); if (location.hash && location.hash !== '#/') history.replaceState(null, '', location.pathname + location.search + '#/'); }
  if (Account.firstRun()) history.replaceState(null, '', location.pathname + location.search + '#/welcome');
  route();
  await DB.init(); applyPrefs();
  try { DATA = await (await fetch('data/adhkar.json')).json(); } catch { view.innerHTML = '<div class="card empty">تعذّر تحميل الأذكار. تحقق من الاتصال وأعد المحاولة.</div>'; return; }
  route(); Extra.schedule(); Prayer.schedule(); Prayer.upgradeLabel(); (window.requestIdleCallback || setTimeout)(() => { Quran.load().catch(() => {}); ['400 1em Naskh', '400 1em Schehe', '700 1em Kufi', '400 1em Cairo'].forEach((f) => document.fonts?.load(f, 'سكينة').catch(() => {})); }, { timeout: 5000 });
  { let ld = today(); const chk = () => { const t = today(); if (t !== ld) { ld = t; route(); Prayer.schedule(); Extra.schedule(); } }; setInterval(chk, 15000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { chk(); Prayer.schedule(); } }); }
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null);
    if (reg) {
      let r; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !r) { r = 1; location.reload(); } });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    }
  }
})();
