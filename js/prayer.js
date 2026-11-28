import * as Native from './native.js';
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes } from './vendor/adhan.js';
let C;
export function init(ctx) { C = ctx; }
const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const METHODS = [['Egyptian', 'الهيئة المصرية العامة للمساحة'], ['MuslimWorldLeague', 'رابطة العالم الإسلامي'], ['UmmAlQura', 'أم القرى (مكة)'], ['Karachi', 'جامعة العلوم الإسلامية، كراتشي'], ['NorthAmerica', 'أمريكا الشمالية (ISNA)'], ['Dubai', 'دبي'], ['Kuwait', 'الكويت'], ['Qatar', 'قطر'], ['Turkey', 'تركيا (ديانت)'], ['Singapore', 'سنغافورة']];
const CITIES = [['القاهرة', 30.0444, 31.2357], ['الإسكندرية', 31.2001, 29.9187], ['الجيزة', 30.0131, 31.2089], ['كفر الشيخ', 31.1107, 30.9388], ['طنطا', 30.7865, 31.0004], ['المنصورة', 31.0409, 31.3785], ['دمياط', 31.4165, 31.8133], ['بورسعيد', 31.2653, 32.3019], ['السويس', 29.9668, 32.5498], ['الإسماعيلية', 30.5965, 32.2715], ['الزقازيق', 30.5877, 31.502], ['شبين الكوم', 30.5972, 30.9876], ['بنها', 30.4659, 31.1848], ['دمنهور', 31.0341, 30.4682], ['الفيوم', 29.3084, 30.8428], ['بني سويف', 29.0661, 31.0994], ['المنيا', 28.1099, 30.7503], ['أسيوط', 27.1809, 31.1837], ['سوهاج', 26.5591, 31.6948], ['قنا', 26.1551, 32.716], ['الأقصر', 25.6872, 32.6396], ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116], ['مرسى مطروح', 31.3543, 27.2373], ['مكة المكرمة', 21.3891, 39.8579], ['المدينة المنورة', 24.5247, 39.5692], ['الرياض', 24.7136, 46.6753], ['جدة', 21.4858, 39.1925], ['دبي', 25.2048, 55.2708], ['الكويت', 29.3759, 47.9774], ['الدوحة', 25.2854, 51.531], ['عمّان', 31.9454, 35.9284], ['بغداد', 33.3152, 44.3661], ['دمشق', 33.5138, 36.2765], ['بيروت', 33.8938, 35.5018], ['القدس', 31.7683, 35.2137], ['الدار البيضاء', 33.5731, -7.5898], ['الجزائر', 36.7538, 3.0588], ['تونس', 36.8065, 10.1815], ['الخرطوم', 15.5007, 32.5599], ['إسطنبول', 41.0082, 28.9784]];
export const cfg = () => ({ method: 'Egyptian', madhab: 'Shafi', adj: {}, h24: false, ...C.DB.get('p:cfg', {}) });
// Governorate from coordinates, fully offline: point-in-polygon on bundled boundaries (geoBoundaries / OpenStreetMap, ODbL).
let GOV = null;
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export async function govName(lat, lon) {
  try { GOV = GOV || await (await fetch('data/governorates.json')).json(); } catch { return null; }
  for (const g of GOV) for (const r of g.p) if (inRing(lon, lat, r)) return g.n;
  let best = null, bd = 0.14; // coast / border fixes: nearest boundary point within ~15 km
  for (const g of GOV) for (const r of g.p) for (const [x, y] of r) { const d = Math.hypot(x - lon, y - lat); if (d < bd) { bd = d; best = g.n; } }
  return best;
}
export async function upgradeLabel() { const c = cfg(); if (!hasLoc(c) || !(c.gps || c.label === 'موقعي الحالي')) return; const g = await govName(c.lat, c.lon); if (g && g !== c.label) { save({ ...cfg(), label: g, gps: true }); C.route(); } }
export const iqamaMin = () => { const v = cfg().iqama; return Number.isFinite(v) ? v : 15; };
export const fmtAt = (d) => fmt(d, cfg());
import { POOL } from './notifpool.js';
// Title + big-text body (a real dua/hadith from the verified data + its source), rotating by day and prayer.
export const notifText = (k, i, d) => { const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000), p = POOL[(day * 5 + i) % POOL.length], c = cfg();
  return { title: `حان الآن موعد صلاة ${NAMES[k]}`, body: `${p.t}\n${p.s}`, large: `${p.t}\n${p.s}`, summary: `${fmt(calc(c, d)[k], c)}${c.label ? ' · ' + c.label : ''}` }; };
const save = (c) => { C.DB.set('p:cfg', c); setTimeout(() => C.widget?.(), 0); };
const hasLoc = (c) => typeof c.lat === 'number' && typeof c.lon === 'number';
function calc(c, date = new Date()) {
  const p = CalculationMethod[c.method](); if (c.method === 'Egyptian') p.adjustments = { ...p.adjustments, dhuhr: (p.adjustments?.dhuhr || 0) - 1 }; /* matches Dar al-Ifta / Egyptian Survey Authority tables (Cairo, Nov 2026: 22 of 30 days exact, rest +1 min) */ p.madhab = c.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  p.adjustments = { ...p.adjustments, ...Object.fromEntries(Object.entries(c.adj || {}).map(([k, v]) => [k, (p.adjustments?.[k] || 0) + v])) };
  return new PrayerTimes(new Coordinates(c.lat, c.lon), date, p);
}
const fmt = (d, c) => new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: !c.h24 }).format(d);
export function nextPrayer() {
  const c = cfg(); if (!hasLoc(c)) return null;
  const now = new Date(); let t = calc(c, now), n = t.nextPrayer(now);
  if (n === 'none') { const tm = new Date(now); tm.setDate(tm.getDate() + 1); t = calc(c, tm); n = 'fajr'; }
  return { name: n === 'sunrise' ? 'sunrise' : n, label: NAMES[n], at: t[n] };
}
export const countdown = (at) => { let s = Math.max(0, Math.floor((at - Date.now()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${C.nf(h)} س ${C.nf(m)} د` : s < 60 ? 'أقل من دقيقة' : m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتان' : `${C.nf(m)} ${m <= 10 ? 'دقائق' : 'دقيقة'}`; };
let tick, off = 0;
const bell = (on) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>${on ? '' : '<path d="M3 3l18 18"/>'}</svg>`;
const dayDate = () => { const d = new Date(); d.setDate(d.getDate() + off); return d; };
const ALK = 'p:alerts';
export const alerts = () => ({ on: false, m: { fajr: 'notify', dhuhr: 'notify', asr: 'notify', maghrib: 'notify', isha: 'notify' }, ...C.DB.get(ALK, {}) });
export function leave() { clearInterval(tick); stopCompass(); }
export function prayer() {
  const c = cfg(), { esc, nf, icon } = C; if (!/prayer$/.test(location.hash)) off = 0;
  const head = `<div class="top"><div><h1>الصلاة</h1><p class="sub">${hasLoc(c) ? esc(c.label || 'موقع مخصّص') : 'حدّد موقعك لعرض المواقيت'}</p></div></div>${tabs('')}`;
  const locBox = `<div class="card" style="margin-top:14px"><b>الموقع</b><p class="sub" style="margin:4px 0 10px">لا نرسل موقعك لأي جهة. يُحفظ على جهازك فقط ويُستخدم لحساب المواقيت والقبلة.</p>
   <button class="btn sm" id="gps">استخدم موقعي الحالي</button><p class="sub" id="gerr" style="color:#b3402f;margin-top:8px"></p>
   <label class="sub" style="display:block;margin:12px 0 6px" for="city">أو اختر مدينة</label><select id="city"><option value="">اختر</option>${CITIES.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select>
   <details style="margin-top:10px"><summary class="sub">إدخال إحداثيات يدويًا</summary><div class="row" style="margin-top:8px"><input type="text" id="mla" inputmode="decimal" placeholder="خط العرض" aria-label="خط العرض"><input type="text" id="mlo" inputmode="decimal" placeholder="خط الطول" aria-label="خط الطول"><button class="btn sm" id="mset">حفظ</button></div></details></div>`;
  if (!hasLoc(c)) return head + locBox;
  const dt = dayTimes(), t = calc(c, dayDate()), np = dt.next, al = alerts(), hij = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }), greg = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const title = off === 0 ? 'اليوم' : off === 1 ? 'غدًا' : off === -1 ? 'أمس' : greg.format(dayDate());
  const IC = { fajr: 'sun', sunrise: 'sun', dhuhr: 'sun', asr: 'sun', maghrib: 'moon', isha: 'moon' };
  return head + `<section class="hero"><div class="row" style="justify-content:space-between"><p class="sub">الصلاة القادمة</p><small class="sub">${esc(hij.format(C.shiftH(new Date())))}</small></div><div class="row" style="justify-content:space-between;align-items:flex-end;margin-top:6px"><div><h1 style="font-size:2.2rem">${np.label}</h1><p class="sub">${dt.nextStr}</p></div><div style="text-align:end"><small class="sub">متبقٍّ</small><br><b id="cd" style="font-size:1.5rem;font-variant-numeric:tabular-nums"></b></div></div><div class="bar bar-light" style="margin:14px 0 6px"><i style="width:${dt.frac * 100}%"></i></div><small class="sub">مضى ${nf(Math.round(dt.frac * 100))}٪ من الوقت بين الصلاتين</small></section>
  <div class="card" style="margin-top:14px;padding:6px 0"><div class="row" style="justify-content:space-between;padding:8px 12px"><button class="icon-btn" id="dprev" aria-label="اليوم السابق">›</button><div style="text-align:center"><b>${title}</b><br><small class="sub">${esc(greg.format(dayDate()))} · ${esc(hij.format(dayDate()))}</small></div><button class="icon-btn" id="dnext" aria-label="اليوم التالي">‹</button></div>
  ${ORDER.map((k) => { const on = off === 0 && np.name === k; return `<div class="prow${on ? ' on' : ''}"><span class="pic">${icon(IC[k])}</span><span class="grow"><b>${NAMES[k]}</b>${on ? '<br><small style="color:var(--primary)">القادمة</small>' : ''}</span><span style="font-variant-numeric:tabular-nums;font-size:1.15rem;font-weight:600">${fmt(t[k], c)}</span>${k !== 'sunrise' ? `<button class="icon-btn" data-bell="${k}" aria-pressed="${al.on && al.m[k] !== 'off'}" aria-label="تنبيه ${NAMES[k]}">${bell(al.on && al.m[k] !== 'off')}</button>` : '<span style="width:44px"></span>'}</div>`; }).join('')}</div>
  <div class="grid" style="margin-top:12px"><div class="card"><small class="sub">منتصف الليل</small><br><b>${dayTimes().mid}</b></div><div class="card"><small class="sub">الثلث الأخير</small><br><b>${dayTimes().third}</b></div></div>
  <p class="sub" style="margin-top:10px">محسوبة بمكتبة Adhan حسب الإحداثيات والطريقة المختارة. قد تختلف دقائق عن تقويم مسجدك المحلي، فاضبطها بالتعديل اليدوي إن لزم.</p>
  ${locBox}
  <h2>إعدادات الحساب</h2><div class="card">
   <div class="set"><span>طريقة الحساب</span><select id="meth" style="max-width:210px">${METHODS.map(([k, l]) => `<option value="${k}" ${c.method === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div class="set"><span>حساب العصر</span><div class="seg">${[['Shafi', 'الجمهور'], ['Hanafi', 'الحنفي']].map(([v, l]) => `<button data-mad="${v}" aria-pressed="${c.madhab === v}">${l}</button>`).join('')}</div></div>
   <div class="set"><span>صيغة الوقت</span><div class="seg">${[[false, '١٢ ساعة'], [true, '٢٤ ساعة']].map(([v, l]) => `<button data-h24="${v}" aria-pressed="${c.h24 === v}">${l}</button>`).join('')}</div></div>
   <p class="sub" style="margin:10px 0 0">الإقامة بعد الأذان (بالدقائق، ٠ = إيقاف)</p><div class="set"><span>مدة ما بين الأذان والإقامة</span><div class="row" style="gap:8px"><button class="icon-btn" data-iq="-1" aria-label="تقليل">−</button><b style="min-width:32px;text-align:center">${nf(iqamaMin())}</b><button class="icon-btn" data-iq="1" aria-label="زيادة">+</button></div></div><p class="sub" style="font-size:.78rem;margin:4px 0 0">تختلف الإقامة من مسجد لآخر، فاضبطها على مسجدك. تظهر في الرئيسية بعد الأذان.</p>
   <p class="sub" style="margin:10px 0 0">تعديل بالدقائق</p>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => `<div class="set"><span>${NAMES[k]}</span><div class="row" style="gap:8px"><button class="icon-btn" data-adj="${k}" data-d="-1" aria-label="تقليل">−</button><b style="min-width:32px;text-align:center">${nf(c.adj?.[k] || 0)}</b><button class="icon-btn" data-adj="${k}" data-d="1" aria-label="زيادة">+</button></div></div>`).join('')}</div>`;
}
export function bindPrayer() {
  const c = cfg(), setLoc = (lat, lon, label, gps) => { save({ ...cfg(), lat, lon, label, gps: !!gps }); C.route(); };
  const err = document.getElementById('gerr');
  document.getElementById('gps').onclick = () => {
    if (!navigator.geolocation) { err.textContent = 'متصفحك لا يدعم تحديد الموقع. اختر مدينة.'; return; }
    err.textContent = 'جارٍ تحديد الموقع…';
    navigator.geolocation.getCurrentPosition(async (p) => { const la = +p.coords.latitude.toFixed(4), lo = +p.coords.longitude.toFixed(4); setLoc(la, lo, (await govName(la, lo)) || 'موقعي الحالي', true); }, (e) => { err.textContent = e.code === 1 ? 'تم رفض إذن الموقع. فعّله من إعدادات المتصفح أو اختر مدينة.' : e.code === 3 ? 'انتهت مهلة تحديد الموقع. حاول مجددًا أو اختر مدينة.' : 'تعذّر تحديد الموقع. اختر مدينة.'; }, { timeout: 15000, maximumAge: 600000 });
  };
  document.getElementById('city').onchange = (e) => { const x = CITIES[e.target.value]; if (x) setLoc(x[1], x[2], x[0]); };
  document.getElementById('mset').onclick = () => { const la = parseFloat(document.getElementById('mla').value.replace(',', '.')), lo = parseFloat(document.getElementById('mlo').value.replace(',', '.')); if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) { err.textContent = 'إحداثيات غير صالحة.'; return; } setLoc(la, lo, 'موقع مخصّص'); };
  if (!hasLoc(c)) return;
  const cd = document.getElementById('cd'), np = nextPrayer(); const u = () => { cd.textContent = countdown(np.at); if (np.at - Date.now() <= 0) C.route(); }; u(); tick = setInterval(u, 20000);
  document.getElementById('dprev').onclick = () => { off--; C.route(); };
  document.getElementById('dnext').onclick = () => { off++; C.route(); };
  document.querySelectorAll('[data-bell]').forEach((b) => b.onclick = async () => { const a = alerts(), k = b.dataset.bell; const on = !(a.on && a.m[k] !== 'off'); a.m = { ...a.m, [k]: on ? 'notify' : 'off' }; if (on) a.on = true; if (on && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); C.DB.set(ALK, a); schedule(); C.route(); });
  document.getElementById('meth').onchange = (e) => { save({ ...cfg(), method: e.target.value }); C.route(); };
  document.querySelectorAll('[data-mad]').forEach((b) => b.onclick = () => { save({ ...cfg(), madhab: b.dataset.mad }); C.route(); });
  document.querySelectorAll('[data-h24]').forEach((b) => b.onclick = () => { save({ ...cfg(), h24: b.dataset.h24 === 'true' }); C.route(); });
  document.querySelectorAll('[data-iq]').forEach((b) => b.onclick = () => { const x = cfg(); x.iqama = Math.max(0, Math.min(60, iqamaMin() + +b.dataset.iq)); save(x); C.route(); });
  document.querySelectorAll('[data-adj]').forEach((b) => b.onclick = () => { const x = cfg(); x.adj = { ...x.adj, [b.dataset.adj]: Math.max(-30, Math.min(30, (x.adj?.[b.dataset.adj] || 0) + +b.dataset.d)) }; save(x); C.route(); });
}
/* ---- Qibla ---- */
let compassOn = false, handler;
function stopCompass() { if (handler) { removeEventListener('deviceorientationabsolute', handler, true); removeEventListener('deviceorientation', handler, true); handler = null; } compassOn = false; }
export function qibla() {
  const c = cfg(), { nf, esc } = C;
  if (!hasLoc(c)) return `<div class="top"><div><h1>القبلة</h1></div></div>${tabs('qibla')}<div class="card empty"><p>نحتاج موقعك لحساب اتجاه القبلة.</p><a class="btn" href="#/prayer" style="margin-top:12px">تحديد الموقع</a></div>`;
  const q = Qibla(new Coordinates(c.lat, c.lon)), km = dist(c.lat, c.lon, 21.4225, 39.8262), src = c.gps || c.label === 'موقعي الحالي' ? 'من GPS' : c.label === 'موقع مخصّص' ? 'إحداثيات يدوية' : 'مدينة محددة';
  const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'], dn = dirs[Math.round(q / 45) % 8];
  return `<div class="top"><div><h1>القبلة</h1><p class="sub">${esc(c.label || 'موقع مخصّص')}</p></div></div>${tabs('qibla')}
  <div class="card" style="text-align:center"><p id="st" class="sub">${nf(Math.round(q))}° ${dn} من الشمال الحقيقي</p>
  <div id="cmp" class="cdial"><span class="cmark" aria-hidden="true">▼</span><div id="dial" style="position:absolute;inset:0;transition:transform .15s linear"><span class="cd n">ش</span><span class="cd e">ق</span><span class="cd s">ج</span><span class="cd w">غ</span><div id="needle" style="position:absolute;inset:0;transform:rotate(${q}deg)"><div class="kaaba" aria-label="الكعبة"></div><div style="position:absolute;left:50%;top:15%;width:3px;height:35%;margin-left:-1.5px;background:linear-gradient(var(--gold),transparent);border-radius:3px"></div></div></div><div class="cmid"><b>${nf(Math.round(q))}°</b><small>${dn}</small></div></div>
  <p id="hd" class="sub"></p><button class="btn" id="cstart">تفعيل البوصلة</button><p class="sub" style="margin-top:8px">ضع الهاتف مستويًا على كفّك بعيدًا عن المعادن، وأدِره حتى تصير الكعبة تحت العلامة في الأعلى. بدون تفعيل البوصلة اتجاه القبلة الرقمي صحيح.</p></div>
  <div class="grid" style="margin-top:12px"><div class="card"><small class="sub">اتجاه القبلة</small><br><b>${nf(Math.round(q))}°</b><br><small class="sub">${dn}</small></div><div class="card"><small class="sub">المسافة إلى الكعبة</small><br><b>${nf(Math.round(km).toLocaleString('en'))} كم</b><br><small class="sub">بخط مستقيم</small></div><div class="card"><small class="sub">موقعك</small><br><b>${esc(c.label || 'موقع مخصّص')}</b><br><small class="sub">${src}</small></div><div class="card"><small class="sub">دقة البوصلة</small><br><b id="acc">غير مفعّلة</b><br><small class="sub">تظهر بعد التفعيل</small></div></div>
  <div class="card" style="margin-top:14px"><b>معايرة البوصلة</b><p class="sub">حرّك الهاتف على شكل رقم ٨ في الهواء عدة مرات، وابتعد عن المعادن والمغناطيس. الحساسات غير دقيقة داخل المباني أحيانًا، فتحقق من اتجاه المسجد القريب إن لزم.</p></div>`;
}
const dist = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(x)); };
export function bindQibla() {
  const c = cfg(); if (!hasLoc(c)) return;
  const q = Qibla(new Coordinates(c.lat, c.lon)), st = document.getElementById('st'), hd = document.getElementById('hd'), dial = document.getElementById('dial');
  document.getElementById('cstart').onclick = async () => {
    if (typeof DeviceOrientationEvent === 'undefined') { st.textContent = 'جهازك لا يدعم حساسات الاتجاه. استخدم الزاوية الرقمية أعلاه مع بوصلة خارجية.'; return; }
    if (DeviceOrientationEvent.requestPermission) { try { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') { st.textContent = 'تم رفض إذن الحساسات. فعّله من إعدادات المتصفح.'; return; } } catch { st.textContent = 'تعذّر طلب إذن الحساسات.'; return; } }
    let got = false; setTimeout(() => { if (!got) st.textContent = 'لا نستقبل بيانات من الحساسات. قد لا يدعم جهازك البوصلة.'; }, 2500);
    handler = (e) => {
      let h, warn = false;
      if (typeof e.webkitCompassHeading === 'number') { h = e.webkitCompassHeading; if (e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25) warn = true; }
      else if (e.absolute && e.alpha != null) h = (360 - e.alpha) % 360;
      else if (e.alpha != null) { h = (360 - e.alpha) % 360; warn = true; } else return;
      got = true; dial.style.transform = `rotate(${-h}deg)`;
      const diff = Math.abs(((q - h + 540) % 360) - 180);
      hd.textContent = `اتجاه هاتفك: ${C.nf(Math.round(h))}°`;
      document.getElementById('acc').textContent = warn ? 'ضعيفة' : 'جيدة'; st.textContent = warn ? 'تحذير: دقة الحساس ضعيفة، عايِر البوصلة قبل الاعتماد عليها.' : diff < 5 ? 'أنت متجه نحو القبلة ✓' : 'أدر الهاتف حتى تصير الكعبة تحت العلامة';
      if (diff < 5 && !warn) navigator.vibrate?.(8);
    };
    addEventListener('deviceorientationabsolute', handler, true); addEventListener('deviceorientation', handler, true); document.getElementById('cstart').hidden = true;
  };
}

export function dayTimes() {
  const c = cfg(); if (!hasLoc(c)) return null;
  const now = new Date(), t = calc(c, now), n = nextPrayer(), sun = new SunnahTimes(t);
  const list = ORDER.map((k) => ({ k, label: NAMES[k], at: t[k], str: fmt(t[k], c) }));
  const idx = list.findIndex((x) => x.k === n.name);
  let prev = idx > 0 ? list[idx - 1].at : (() => { const y = calc(c, new Date(now.getTime() - 864e5)); return y.isha; })();
  const frac = Math.min(1, Math.max(0, (now - prev) / (n.at - prev)));
  return { list, next: n, nextStr: fmt(n.at, c), frac, label: c.label, mid: fmt(sun.middleOfTheNight, c), third: fmt(sun.lastThirdOfTheNight, c) };
}
export function widgetData(hijriOf) {
  const c = cfg(); if (!hasLoc(c)) return null; const days = [];
  for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); const t = calc(c, d), pad = (n) => String(n).padStart(2, '0');
    days.push({ date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, h: hijriOf(d), t: Object.fromEntries(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => [k, t[k].getTime()])) }); }
  return { days, loc: c.label || '', h24: !!c.h24 };
}
export const placeLabel = () => cfg().label || '';
export function tabs(cur) {
  return `<div class="chips" style="margin-bottom:14px;justify-content:flex-start">${[['', 'المواقيت'], ['adhan', 'التنبيهات'], ['qibla', 'القبلة'], ['track', 'المتابعة']].map(([k, l]) => `<a class="chip" href="#/prayer${k ? '/' + k : ''}" aria-pressed="${cur === k}">${l}</a>`).join('')}</div>`;
}
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const jam = (d) => C.DB.get('pjam:' + d, []);
function stats() {
  const { DB } = C; let cur = 0, best = 0, run = 0, tot = 0, days = 0;
  for (let i = 0; i < 365; i++) { const d = new Date(); d.setDate(d.getDate() - i); const n = DB.get('ptrack:' + DB.dayKey(d), []).length; if (n === 5) { run++; best = Math.max(best, run); if (i === cur) cur++; } else { run = 0; if (i === 0 && n < 5) cur = 0; } if (i < 30) { tot += n; days++; } }
  // current streak: consecutive full days ending today or yesterday
  let st = 0; for (let i = 0; i < 365; i++) { const d = new Date(); d.setDate(d.getDate() - i); const n = DB.get('ptrack:' + DB.dayKey(d), []).length; if (n === 5) st++; else if (i === 0) continue; else break; }
  return { st, best, pct: Math.round(tot / (days * 5) * 100) };
}
export function track() {
  const { nf, DB, icon } = C, day = C.today(), cur = DB.get('ptrack:' + day, []), jm = jam(day), c = cfg(), now = new Date(), t = hasLoc(c) ? calc(c, now) : null;
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([DB.dayKey(d), new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d)]); }
  const due = FIVE.find((k) => !cur.includes(k) && (!t || t[k] <= now)) || FIVE.find((k) => !cur.includes(k)), S = stats();
  return `<div class="top"><div><h1>متابعة الصلاة</h1><p class="sub">سجّل ما صلّيته اليوم. يُحفظ على جهازك فقط.</p></div></div>${tabs('track')}
  <div class="card hero-lite"><p class="sub">يومك مع الصلاة</p><h1 style="font-size:1.8rem">${nf(cur.length)} من ${nf(5)} صلوات</h1>
  <div class="pcircles">${FIVE.map((k) => `<button data-p="${k}" class="pc${cur.includes(k) ? ' done' : ''}${jm.includes(k) ? ' jam' : ''}" aria-pressed="${cur.includes(k)}" aria-label="${NAMES[k]}">${cur.includes(k) ? '✓' : ''}<small>${NAMES[k]}</small>${t ? `<em>${fmt(t[k], c)}</em>` : ''}</button>`).join('')}</div>
  ${due ? `<div class="row" style="gap:8px;margin-top:14px"><button class="btn" id="pdone" data-k="${due}" style="flex:1">صلّيت ${NAMES[due]}</button><button class="btn ghost" id="pjam" data-k="${due}">في جماعة</button></div>` : '<p style="margin-top:12px"><b>أتممت صلوات اليوم. تقبّل الله منك.</b></p>'}
  <div class="week" style="height:90px;margin-top:16px">${days.map(([k, w], i) => { const n = DB.get('ptrack:' + k, []).length; return `<div class="${i === 6 ? 'today' : ''}"><span class="pdots">${[1, 2, 3, 4, 5].map((x) => `<b class="${x <= n ? 'on' : ''}"></b>`).join('')}</span>${w}</div>`; }).join('')}</div></div>
  <div class="grid" style="margin-top:12px"><div class="card"><small class="sub">السلسلة الحالية</small><br><b style="font-size:1.4rem">${nf(S.st)} يوم</b></div><div class="card"><small class="sub">أطول سلسلة</small><br><b style="font-size:1.4rem">${nf(S.best)} يوم</b></div></div>
  <div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><div><small class="sub">المحافظة آخر ٣٠ يومًا</small><br><b style="font-size:1.4rem">${nf(S.pct)}٪</b></div><small class="sub">نسبة الصلوات المسجّلة</small></div><div class="bar" style="margin-top:8px"><i style="width:${S.pct}%"></i></div></div>`;
}
export function bindTrack() {
  const day = C.today(), DB = C.DB, mark = (k, j) => { const cur = DB.get('ptrack:' + day, []); if (!cur.includes(k)) DB.set('ptrack:' + day, [...cur, k]); if (j) { const x = jam(day); if (!x.includes(k)) DB.set('pjam:' + day, [...x, k]); } C.markActive(); C.route(); };
  document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const cur = DB.get('ptrack:' + day, []), k = b.dataset.p; DB.set('ptrack:' + day, cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]); if (cur.includes(k)) DB.set('pjam:' + day, jam(day).filter((x) => x !== k)); C.markActive(); C.route(); });
  document.getElementById('pdone')?.addEventListener('click', (e) => mark(e.currentTarget.dataset.k, false));
  document.getElementById('pjam')?.addEventListener('click', (e) => mark(e.currentTarget.dataset.k, true));
}

/* ---- alerts tab and scheduler (notifications only fire while the app is open or running) ---- */
export function adhan() {
  const c = cfg(), { esc } = C, a = alerts(), perm = 'Notification' in window ? Notification.permission : 'unsupported';
  if (!hasLoc(c)) return `<div class="top"><div><h1>التنبيهات</h1></div></div>${tabs('adhan')}<div class="card empty"><p>حدّد موقعك أولًا لضبط تنبيهات الصلاة.</p><a class="btn" href="#/prayer" style="margin-top:12px">تحديد الموقع</a></div>`;
  return `<div class="top"><div><h1>تنبيهات الصلاة</h1><p class="sub">${esc(c.label || 'موقع مخصّص')}</p></div></div>${tabs('adhan')}
  <div class="hero"><div class="row" style="justify-content:space-between"><div><h1 style="font-size:1.6rem">تنبيه وقت الصلاة</h1><p class="sub">${a.on ? 'مفعّل لكل صلاة اخترتها' : 'متوقف'}</p></div><button class="icon-btn" id="amaster" role="switch" aria-checked="${a.on}" aria-label="تفعيل التنبيهات" style="font-size:1.4rem">${bell(a.on)}</button></div></div>
  ${perm === 'denied' ? '<div class="card" style="margin-top:12px">إذن الإشعارات مرفوض من إعدادات المتصفح. فعّله ليصلك التنبيه، وإلا ستظهر رسالة داخل التطبيق فقط.</div>' : perm === 'unsupported' ? '<div class="card" style="margin-top:12px">متصفحك لا يدعم الإشعارات. ستظهر رسالة داخل التطبيق وهو مفتوح.</div>' : ''}
  <h2>كيف يصلك التنبيه</h2><div class="list">${FIVE.map((k) => `<div class="item" style="flex-wrap:wrap"><span class="grow"><b>${NAMES[k]}</b></span><div class="seg" role="group">${[['notify', 'إشعار'], ['off', 'بدون']].map(([v, l]) => `<button data-am="${k}" data-v="${v}" aria-pressed="${a.m[k] === v}">${l}</button>`).join('')}</div></div>`).join('')}</div>
  <h2>صوت الأذان</h2><div class="list">${SOUNDS.map(([k, l, m]) => `<div class="item" style="flex-wrap:wrap"><span class="grow"><b>${l}</b>${m ? `<br><small class="sub">المدة <bdi>${C.nf(Math.floor(m.len / 60))}:${String(m.len % 60).padStart(2, '0').replace(/\d/g, (d) => C.nf(d))}</bdi></small><br><small class="sub" dir="ltr" style="display:inline-block">${m.author} · ${m.lic}</small>` : ''}</span>${m ? `<button class="icon-btn" data-ply="${k}" aria-label="استماع">▶</button>` : ''}<button class="btn ${soundId() === k ? '' : 'ghost'}" data-snd="${k}" aria-pressed="${soundId() === k}">${soundId() === k ? 'مختار' : 'اختيار'}</button></div>`).join('')}</div>
  <p class="sub" style="margin-top:10px">${Native.on ? 'في تطبيق الأندرويد يُشغَّل الصوت المختار مع إشعار وقت الصلاة. غيّر الصوت يعيد جدولة التنبيهات.' : 'في المتصفح لا يمكن تخصيص صوت الإشعار نفسه. الصوت المختار يُشغَّل داخل التطبيق إن كانت الصفحة مفتوحة وقت الصلاة، وللتنبيه بالأذان وهو مغلق استخدم تطبيق الأندرويد.'} التسجيلات من ويكيميديا كومنز برخص حرة، وروابطها في <a href="sounds/CREDITS.md">ملف المصادر</a>.</p>
  ${Native.on ? `<p class="sub" style="margin-top:12px">تنبيهات النظام الأصلية: تُجدول لأربعة عشر يومًا قادمة وتعمل والتطبيق مغلق وبعد إعادة تشغيل الجهاز. افتح التطبيق مرة كل أسبوعين على الأقل لتتجدد. الصوت المختار أعلاه.</p>${Native.exactOk ? '' : '<div class="card" style="margin-top:12px">صلاحية "المنبّهات والتذكيرات" غير مفعّلة، وقد يتأخر التنبيه. <button class="btn sm" id="aexact" style="margin-top:8px">فتح الإعداد</button></div>'}` : `<p class="sub" style="margin-top:12px">صدق في الوصف: الإشعار في المتصفح يعمل وقت الصلاة طالما التطبيق مفتوح أو يعمل في الخلفية، ولا يمكن للمتصفح تنبيهك والتطبيق مغلق تمامًا. على آيفون يلزم إضافة الموقع إلى الشاشة الرئيسية (iOS 16.4 فأحدث) وتبقى التنبيهات محدودة. تنبيهات النظام الكاملة تعمل في نسخة الأندرويد (APK). صوت الأذان الكامل لم نضفه لعدم توفر مصدر صوتي موثوق ومجاني.</p>`}
  <a class="btn ghost" href="#/notifications" style="margin-top:12px;display:inline-block">صحة الإشعارات وتجربة التنبيه</a>
  ${perm === 'default' ? '<button class="btn" id="aperm" style="margin-top:12px">السماح بالإشعارات</button>' : ''}`;
}
export const SOUNDS = [
  ['default', 'نغمة الإشعار الافتراضية', null],
  ['adhan1', 'أذان ١', { len: 87, author: 'Atcovi', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3' }],
  ['adhan2', 'أذان ٢', { len: 187, author: 'ejaz215', lic: 'CC BY 3.0', url: 'https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg' }],
  ['adhan3', 'أذان ٣', { len: 65, author: 'Isaacayodele32', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer.ogg' }]];
export const soundId = () => { const s = C.DB.get('p:alerts', {}).sound; return SOUNDS.some((x) => x[0] === s) ? s : 'default'; };
let prev = null;
export function stopPreview() { if (prev) { prev.pause(); prev = null; } }
export function playSound(id) { stopPreview(); if (id === 'default') return null; const a = new Audio(`sounds/${id}.mp3`); prev = a; a.play().catch(() => C.toast('تعذّر تشغيل الصوت')); return a; }
export function bindAdhan() {
  const set = (fn) => { const a = alerts(); fn(a); C.DB.set(ALK, a); schedule(); C.route(); };
  document.getElementById('amaster')?.addEventListener('click', async () => { if (!alerts().on && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); set((a) => { a.on = !a.on; }); });
  document.querySelectorAll('[data-am]').forEach((b) => b.onclick = () => set((a) => { a.m = { ...a.m, [b.dataset.am]: b.dataset.v }; if (b.dataset.v === 'notify') a.on = true; }));
  document.querySelectorAll('[data-snd]').forEach((b) => b.onclick = () => { stopPreview(); set((a) => { a.sound = b.dataset.snd; }); });
  document.querySelectorAll('[data-ply]').forEach((b) => b.onclick = () => { if (b.dataset.on) { stopPreview(); b.textContent = '▶'; delete b.dataset.on; return; } document.querySelectorAll('[data-ply]').forEach((x) => { x.textContent = '▶'; delete x.dataset.on; }); const au = playSound(b.dataset.ply); if (au) { b.textContent = '■'; b.dataset.on = 1; au.onended = () => { b.textContent = '▶'; delete b.dataset.on; }; } });
  document.getElementById('aperm')?.addEventListener('click', async () => { await Notification.requestPermission(); schedule(); C.route(); });
  document.getElementById('aexact')?.addEventListener('click', () => Native.openExactSetting());
}
let ptimers = [];
export function schedule() {
  ptimers.forEach(clearTimeout); ptimers = [];
  const c = cfg(), a = alerts();
  if (Native.on) { C.widget?.(); // real system alarms for the next 14 days, work with the app closed
    const items = []; if (hasLoc(c) && a.on) for (let dOff = 0; dOff < 14; dOff++) { const d = new Date(); d.setDate(d.getDate() + dOff); const t = calc(c, d);
      FIVE.forEach((k, i) => { if (a.m[k] === 'off' || t[k] <= new Date()) return; items.push({ id: 1000 + dOff * 10 + i, ...notifText(k, i, d), at: t[k], link: '/prayer', sound: soundId() }); }); }
    Native.replace('prayer', items); return;
  }
  if (!hasLoc(c) || !a.on) return;
  for (const dOff of [0, 1]) { const d = new Date(); d.setDate(d.getDate() + dOff); const t = calc(c, d);
    FIVE.forEach((k) => { if (a.m[k] === 'off') return; const ms = t[k] - Date.now(); if (ms < 0 || ms > 2147000000) return;
      ptimers.push(setTimeout(async () => { const nt = notifText(k, FIVE.indexOf(k), new Date()), label = nt.title;
        if ('Notification' in window && Notification.permission === 'granted') { const reg = await navigator.serviceWorker?.getRegistration(); const o = { body: nt.body, icon: 'icons/icon-192.png', tag: 'pr-' + k, lang: 'ar', dir: 'rtl', data: { link: '/prayer' } }; reg ? reg.showNotification(label, o) : new Notification(label, o); } else C.toast(label); if (document.visibilityState === 'visible') playSound(soundId()); schedule(); }, ms)); }); }
}
