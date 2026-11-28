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
export const iqamaMin = (k) => { const c = cfg(), v = c.iqamaBy?.[k]; return Number.isFinite(v) ? v : k === 'maghrib' ? 5 : 15; };
export const fmtAt = (d) => fmt(d, cfg());
import { POOL } from './notifpool.js';
import { AYAT } from './ayatpool.js';
// Title + big-text body (a real dua/hadith from the verified data + its source), rotating by day and prayer.
export const notifText = (k, i, d) => { const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000), v = AYAT[(day * 5 + i) % AYAT.length], c = cfg(), body = `﴿${v.t}﴾\nسورة ${v.s.replace(' ', '، الآية ')}`;
  return { title: `حان الآن موعد صلاة ${NAMES[k]}`, body, large: body, summary: `${fmt(calc(c, d)[k], c)}${c.label ? ' · ' + c.label : ''}` }; };
export const preText = (k, d, mins) => { const c = cfg(); return { title: `اقتربت صلاة ${NAMES[k]}`, body: `بعد ${mins} دقائق · ${fmt(calc(c, d)[k], c)}`, large: `بعد ${mins} دقائق · ${fmt(calc(c, d)[k], c)}${c.label ? '\n' + c.label : ''}`, summary: c.label || '' }; };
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
export function leave() { clearInterval(tick); clearInterval(trTick); stopCompass(); }
export function prayer() {
  const c = cfg(), { esc, nf, icon } = C; if (!/prayer$/.test(location.hash)) off = 0;
  const head = `<div class="top"><div><h1>الصلاة</h1><p class="sub">${hasLoc(c) ? esc(c.label || 'موقع مخصّص') : 'حدّد موقعك لعرض المواقيت'}</p></div></div>${tabs('')}`;
  const locBox = `<div class="card" style="margin-top:14px"><b>الموقع</b><p class="sub" style="margin:4px 0 10px">الموقع يبقى على جهازك.</p>
   <button class="btn sm" id="gps">استخدم موقعي الحالي</button><p class="sub" id="gerr" style="color:#b3402f;margin-top:8px"></p>
   <label class="sub" style="display:block;margin:12px 0 6px" for="city">أو اختر مدينة</label><select id="city"><option value="">اختر</option>${CITIES.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select>
   <details style="margin-top:10px"><summary class="sub">إدخال إحداثيات يدويًا</summary><div class="row" style="margin-top:8px"><input type="text" id="mla" inputmode="decimal" placeholder="خط العرض" aria-label="خط العرض"><input type="text" id="mlo" inputmode="decimal" placeholder="خط الطول" aria-label="خط الطول"><button class="btn sm" id="mset">حفظ</button></div></details></div>`;
  if (!hasLoc(c)) return head + locBox;
  const dt = dayTimes(), t = calc(c, dayDate()), np = dt.next, al = alerts(), hij = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }), greg = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const title = off === 0 ? 'اليوم' : off === 1 ? 'غدًا' : off === -1 ? 'أمس' : greg.format(dayDate());
  const IC = { fajr: 'sun', sunrise: 'sun', dhuhr: 'sun', asr: 'sun', maghrib: 'moon', isha: 'moon' };
  return head + `<section class="hero ptw"><div class="row" style="justify-content:space-between"><p class="sub">الصلاة القادمة</p><small class="sub">${esc(hij.format(C.shiftH(new Date())))}</small></div><div class="row" style="justify-content:space-between;align-items:flex-end;margin-top:6px"><div><h1 style="font-size:2.2rem">${np.label}</h1><p class="sub">${dt.nextStr}</p></div><div style="text-align:end"><small class="sub">متبقٍّ</small><br><b id="cd" style="display:inline-block;unicode-bidi:isolate;font-size:2rem;font-variant-numeric:tabular-nums;letter-spacing:.02em"></b></div></div><div class="bar bar-light" style="margin:14px 0 6px"><i style="width:${dt.frac * 100}%"></i></div><small class="sub">مضى ${nf(Math.round(dt.frac * 100))}٪ من الوقت بين الصلاتين</small></section>
  <div class="card" style="margin-top:14px;padding:6px 0"><div class="row" style="justify-content:space-between;padding:8px 12px"><button class="icon-btn" id="dprev" aria-label="اليوم السابق">›</button><div style="text-align:center"><b>${title}</b><br><small class="sub">${esc(greg.format(dayDate()))} · ${esc(hij.format(dayDate()))}</small></div><button class="icon-btn" id="dnext" aria-label="اليوم التالي">‹</button></div>
  ${ORDER.map((k) => { const on = off === 0 && np.name === k; return `<div class="prow${on ? ' on' : ''}${k === 'sunrise' ? ' dim' : ''}"><span class="pic">${icon(IC[k])}</span><span class="grow"><b>${NAMES[k]}</b>${on ? '<br><small style="color:var(--primary)">القادمة</small>' : ''}</span><span style="font-variant-numeric:tabular-nums;font-size:1.15rem;font-weight:600">${fmt(t[k], c)}</span>${k !== 'sunrise' ? `<button class="icon-btn" data-bell="${k}" aria-pressed="${al.on && al.m[k] !== 'off'}" aria-label="تنبيه ${NAMES[k]}">${bell(al.on && al.m[k] !== 'off')}</button>` : '<span style="width:44px"></span>'}</div>`; }).join('')}</div>
  <div class="card vt" style="margin-top:12px"><b>أوقات فاضلة</b><div class="vtg"><span><small>الضحى</small><b>${fmt(new Date(t.sunrise.getTime() + 15 * 6e4), c)}</b></span><span><small>منتصف الليل</small><b>${dayTimes().mid}</b></span><span><small>الثلث الأخير</small><b>${dayTimes().third}</b></span></div></div>
  
  ${locBox}
  <h2>إعدادات الحساب</h2><div class="card">
   <div class="set"><span>طريقة الحساب</span><select id="meth" style="max-width:210px">${METHODS.map(([k, l]) => `<option value="${k}" ${c.method === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div class="set"><span>حساب العصر</span><div class="seg">${[['Shafi', 'الجمهور'], ['Hanafi', 'الحنفي']].map(([v, l]) => `<button data-mad="${v}" aria-pressed="${c.madhab === v}">${l}</button>`).join('')}</div></div>
   <div class="set"><span>صيغة الوقت</span><div class="seg">${[[false, '١٢ ساعة'], [true, '٢٤ ساعة']].map(([v, l]) => `<button data-h24="${v}" aria-pressed="${c.h24 === v}">${l}</button>`).join('')}</div></div>
   <p class="sub" style="margin:10px 0 0">الإقامة بعد الأذان (دقائق، ٠ = إيقاف)</p>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => `<div class="set"><span>${NAMES[k]}</span><div class="row" style="gap:8px"><button class="icon-btn" data-iq="-1" data-k="${k}" aria-label="تقليل">−</button><b style="min-width:32px;text-align:center">${nf(iqamaMin(k))}</b><button class="icon-btn" data-iq="1" data-k="${k}" aria-label="زيادة">+</button></div></div>`).join('')}<p class="sub" style="font-size:.78rem;margin:4px 0 0">تختلف الإقامة من مسجد لآخر.</p>
   <p class="sub" style="margin:10px 0 0">تعديل بالدقائق</p>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => `<div class="set"><span>${NAMES[k]}</span><div class="row" style="gap:8px"><button class="icon-btn" data-adj="${k}" data-d="-1" aria-label="تقليل">−</button><b style="min-width:32px;text-align:center">${nf(c.adj?.[k] || 0)}</b><button class="icon-btn" data-adj="${k}" data-d="1" aria-label="زيادة">+</button></div></div>`).join('')}</div>`;
}
export function bindPrayer() {
  const c = cfg(), setLoc = (lat, lon, label, gps) => { save({ ...cfg(), lat, lon, label, gps: !!gps }); C.route(); };
  const err = document.getElementById('gerr');
  document.getElementById('gps').onclick = () => {
    const gb = document.getElementById('gps'); if (gb.disabled) return;
    err.style.color = 'var(--muted)'; err.textContent = 'جارٍ تحديد الموقع…'; gb.disabled = true;
    Native.locate().then(async ({ lat, lon }) => { setLoc(lat, lon, (await govName(lat, lon)) || 'موقعي الحالي', true); }, (e) => { gb.disabled = false; err.style.color = '#b3402f'; err.textContent = Native.locMsg(e.code); });
  };
  document.getElementById('city').onchange = (e) => { const x = CITIES[e.target.value]; if (x) setLoc(x[1], x[2], x[0]); };
  document.getElementById('mset').onclick = () => { const la = parseFloat(document.getElementById('mla').value.replace(',', '.')), lo = parseFloat(document.getElementById('mlo').value.replace(',', '.')); if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) { err.textContent = 'إحداثيات غير صالحة.'; return; } setLoc(la, lo, 'موقع مخصّص'); };
  if (!hasLoc(c)) return;
  const cd = document.getElementById('cd'), np = nextPrayer(); const clk = (at) => { const t = Math.max(0, Math.floor((at - Date.now()) / 1000)), p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(t / 3600))}:${p(Math.floor(t % 3600 / 60))}:${p(t % 60)}`.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]); }; cd.setAttribute('dir', 'ltr'); const u = () => { cd.textContent = clk(np.at); if (np.at - Date.now() <= 0) C.route(); }; u(); tick = setInterval(u, 1000);
  document.getElementById('dprev').onclick = () => { off--; C.route(); };
  document.getElementById('dnext').onclick = () => { off++; C.route(); };
  document.querySelectorAll('[data-bell]').forEach((b) => b.onclick = async () => { const a = alerts(), k = b.dataset.bell; const on = !(a.on && a.m[k] !== 'off'); a.m = { ...a.m, [k]: on ? 'notify' : 'off' }; if (on) a.on = true; if (on && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); C.DB.set(ALK, a); schedule(); C.route(); });
  document.getElementById('meth').onchange = (e) => { save({ ...cfg(), method: e.target.value }); C.route(); };
  document.querySelectorAll('[data-mad]').forEach((b) => b.onclick = () => { save({ ...cfg(), madhab: b.dataset.mad }); C.route(); });
  document.querySelectorAll('[data-h24]').forEach((b) => b.onclick = () => { save({ ...cfg(), h24: b.dataset.h24 === 'true' }); C.route(); });
  document.querySelectorAll('[data-iq]').forEach((b) => b.onclick = () => { const x = cfg(); x.iqamaBy = { ...(x.iqamaBy || {}), [b.dataset.k]: Math.max(0, Math.min(60, iqamaMin(b.dataset.k) + +b.dataset.iq)) }; save(x); C.route(); });
  document.querySelectorAll('[data-adj]').forEach((b) => b.onclick = () => { const x = cfg(); x.adj = { ...x.adj, [b.dataset.adj]: Math.max(-30, Math.min(30, (x.adj?.[b.dataset.adj] || 0) + +b.dataset.d)) }; save(x); C.route(); });
}
/* ---- Qibla ---- */
let compassOn = false, handler;
function stopCompass() { if (handler) { removeEventListener('deviceorientationabsolute', handler, true); removeEventListener('deviceorientation', handler, true); handler = null; } compassOn = false; }
const routeSvg = (q, km) => {
  const C0 = 150, R = 118, r = q * Math.PI / 180, x = C0 + R * Math.sin(r), y = C0 - R * Math.cos(r), nf = C.nf;
  const rings = [1, 2, 3].map((i) => `<circle cx="${C0}" cy="${C0}" r="${R * i / 3}" fill="none" stroke="currentColor" opacity=".13"/><text x="${C0 + 4}" y="${C0 - R * i / 3 - 3}" font-size="9" fill="currentColor" opacity=".55">${Math.round(km * i / 3).toLocaleString('ar-EG')} كم</text>`).join('');
  return `<svg viewBox="0 0 300 300" role="img" aria-label="مسار القبلة، ${Math.round(q)} درجة، ${Math.round(km)} كم" style="width:100%;max-width:340px;display:block;margin:0 auto;color:var(--text)">${rings}
  <line x1="${C0}" y1="${C0 - R - 6}" x2="${C0}" y2="${C0 + R + 6}" stroke="currentColor" opacity=".18"/><line x1="${C0 - R - 6}" y1="${C0}" x2="${C0 + R + 6}" y2="${C0}" stroke="currentColor" opacity=".18"/>
  <text x="${C0}" y="12" text-anchor="middle" font-size="12" fill="var(--gold)">ش</text><text x="${C0}" y="296" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">ج</text><text x="292" y="${C0 + 4}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">ق</text><text x="8" y="${C0 + 4}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">غ</text>
  <line x1="${C0}" y1="${C0}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--gold)" stroke-width="2.5" stroke-dasharray="7 5" stroke-linecap="round"/>
  <circle cx="${C0}" cy="${C0}" r="6" fill="var(--primary)"/><text x="${C0}" y="${C0 + 20}" text-anchor="middle" font-size="10" fill="currentColor">موقعك</text>
  <rect x="${(x - 9).toFixed(1)}" y="${(y - 9).toFixed(1)}" width="18" height="18" rx="3" fill="#1b1b1b" stroke="var(--gold)" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + (y < 40 ? 24 : -14)).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--gold)">الكعبة</text></svg>`;
};
export function qibla() {
  const c = cfg(), { nf, esc } = C;
  if (!hasLoc(c)) return `<div class="top"><div><h1>القبلة</h1></div></div>${tabs('qibla')}<div class="card empty"><p>نحتاج موقعك لحساب اتجاه القبلة.</p><a class="btn" href="#/prayer" style="margin-top:12px">تحديد الموقع</a></div>`;
  const q = Qibla(new Coordinates(c.lat, c.lon)), km = dist(c.lat, c.lon, 21.4225, 39.8262), src = c.gps || c.label === 'موقعي الحالي' ? 'من GPS' : c.label === 'موقع مخصّص' ? 'إحداثيات يدوية' : 'مدينة محددة';
  const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'], dn = dirs[Math.round(q / 45) % 8];
  return `<div class="top"><div><h1>القبلة</h1><p class="sub">${esc(c.label || 'موقع مخصّص')}</p></div></div>${tabs('qibla')}
  <div class="card qmap"><div id="qmap" class="qmapb"><button class="btn" id="qmapb">عرض الخريطة</button><small class="sub">تُحمَّل الخريطة من الإنترنت</small></div></div>
  <div class="card" style="text-align:center;margin-top:12px"><p id="st" class="sub">${nf(Math.round(q))}° ${dn} من الشمال الحقيقي</p>
  <div id="cmp" class="cdial"><span class="cmark" aria-hidden="true">▼</span><div id="dial" style="position:absolute;inset:0;transition:transform .15s linear"><span class="cd n">ش</span><span class="cd e">ق</span><span class="cd s">ج</span><span class="cd w">غ</span><div id="needle" style="position:absolute;inset:0;transform:rotate(${q}deg)"><div class="kaaba" aria-label="الكعبة"></div><div style="position:absolute;left:50%;top:15%;width:3px;height:35%;margin-left:-1.5px;background:linear-gradient(var(--gold),transparent);border-radius:3px"></div></div></div><div class="cmid"><b>${nf(Math.round(q))}°</b><small>${dn}</small></div></div>
  <p id="hd" class="sub"></p><button class="btn" id="cstart">تفعيل البوصلة</button><p class="sub" style="margin-top:8px">ضع الهاتف مستويًا وأدِره حتى تحاذي الكعبة العلامة.</p></div>
  <div class="card" style="margin-top:12px"><b>مسار القبلة</b>${routeSvg(q, km)}<small class="sub">مخطط اتجاهي، وليس خريطة.</small></div>
  <div class="grid" style="margin-top:12px"><div class="card"><small class="sub">اتجاه القبلة</small><br><b>${nf(Math.round(q))}°</b><br><small class="sub">${dn}</small></div><div class="card"><small class="sub">المسافة إلى الكعبة</small><br><b>${Math.round(km).toLocaleString('ar-EG')} كم</b><br><small class="sub">بخط مستقيم</small></div><div class="card"><small class="sub">موقعك</small><br><b>${esc(c.label || 'موقع مخصّص')}</b><br><small class="sub">${src}</small></div><div class="card"><small class="sub">دقة البوصلة</small><br><b id="acc">غير مفعّلة</b><br><small class="sub">تظهر بعد التفعيل</small></div></div>
  <div class="card" style="margin-top:14px"><b>معايرة البوصلة</b><p class="sub">حرّك الهاتف على شكل ٨ بعيدًا عن المعادن.</p></div>`;
}
const dist = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 6371 * 2 * Math.asin(Math.sqrt(x)); };
const loadScript = (s) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
async function showMap(c) {
  const box = document.getElementById('qmap'), K = [21.4225, 39.8262];
  try {
    if (!window.L) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'js/vendor/leaflet/leaflet.css'; document.head.appendChild(l); await loadScript('js/vendor/leaflet/leaflet.js'); }
    box.innerHTML = ''; box.classList.add('on');
    const L = window.L, map = L.map(box, { zoomControl: true, attributionControl: true, worldCopyJump: false }), me = [c.lat, c.lon];
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    const f1 = c.lat * Math.PI / 180, l1 = c.lon * Math.PI / 180, f2 = K[0] * Math.PI / 180, l2 = K[1] * Math.PI / 180, d = 2 * Math.asin(Math.sqrt(Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin((l2 - l1) / 2) ** 2)), pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60, A = Math.sin((1 - t) * d) / Math.sin(d), B = Math.sin(t * d) / Math.sin(d), x = A * Math.cos(f1) * Math.cos(l1) + B * Math.cos(f2) * Math.cos(l2), y = A * Math.cos(f1) * Math.sin(l1) + B * Math.cos(f2) * Math.sin(l2), z = A * Math.sin(f1) + B * Math.sin(f2); pts.push([Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI, Math.atan2(y, x) * 180 / Math.PI]); }
    L.polyline(pts, { color: '#d2b072', weight: 4, dashArray: '8 8' }).addTo(map);
    L.marker(me, { icon: L.divIcon({ className: '', html: '<span class="qpin me"></span>', iconSize: [18, 18] }) }).addTo(map);
    L.marker(K, { icon: L.divIcon({ className: '', html: '<span class="qpin kb"><i></i></span>', iconSize: [34, 34] }) }).addTo(map);
    map.fitBounds(L.latLngBounds([me, K]), { padding: [30, 30] }); setTimeout(() => map.invalidateSize(), 200);
  } catch { box.innerHTML = '<small class="sub">تعذّر تحميل الخريطة. تحقق من الاتصال، أو استخدم المخطط أدناه.</small>'; }
}
export function bindQibla() {
  const c = cfg(); if (!hasLoc(c)) return;
  document.getElementById('qmapb').onclick = () => showMap(c);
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
  return { list, next: n, nextStr: fmt(n.at, c), frac, label: c.label, mid: fmt(sun.middleOfTheNight, c), third: fmt(sun.lastThirdOfTheNight, c), duha: fmt(new Date(t.sunrise.getTime() + 15 * 6e4), c) };
}
export function widgetData(hijriOf) {
  const c = cfg(); if (!hasLoc(c)) return null; const days = [];
  for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); const t = calc(c, d), pad = (n) => String(n).padStart(2, '0');
    days.push({ date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, h: hijriOf(d), t: Object.fromEntries(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => [k, t[k].getTime()])) }); }
  return { days, loc: c.label || '', h24: !!c.h24 };
}
export const placeLabel = () => cfg().label || '';
export function tabs(cur) {
  const I = { '': C.icon('clock'), adhan: bell(true), qibla: C.icon('compass'), track: CHK };
  return `<nav class="ptabs" aria-label="أقسام الصلاة">${[['', 'المواقيت'], ['adhan', 'الأذان'], ['qibla', 'القبلة'], ['track', 'المتابعة']].map(([k, l]) => `<a href="#/prayer${k ? '/' + k : ''}" aria-current="${cur === k ? 'page' : 'false'}">${I[k].replace('<svg', '<svg width="18" height="18"')}<span>${l}</span></a>`).join('')}</nav>`;
}

const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const jam = (d) => C.DB.get('pjam:' + d, []);
const pst = (k) => C.DB.get('pst:' + k, {});
const ICO = { fajr: 'sunrise', dhuhr: 'sun', asr: 'clock', maghrib: 'sunset', isha: 'moon' };
const LATN = (n) => String(n);
// status of one prayer on one day: j congregation, o in time, q late (qada), d logged without timing, '' none
function status(k, p) { const D = C.DB; if (!D.get('ptrack:' + k, []).includes(p)) return ''; if (jam(k).includes(p)) return 'j'; return pst(k)[p] || 'd'; }
function setStatus(k, p, s) {
  const D = C.DB; let tr = D.get('ptrack:' + k, []).filter((x) => x !== p), jm = jam(k).filter((x) => x !== p); const st = { ...pst(k) }; delete st[p];
  if (s) { tr = [...tr, p]; if (s === 'j') { jm = [...jm, p]; st[p] = 'o'; } else st[p] = s; }
  D.set('ptrack:' + k, tr); D.set('pjam:' + k, jm); D.set('pst:' + k, st);
}
function endOf(p, now) {
  const c = cfg(); if (!hasLoc(c)) return null; const t = calc(c, now);
  if (p === 'fajr') return t.sunrise; if (p === 'dhuhr') return t.asr; if (p === 'asr') return t.maghrib; if (p === 'maghrib') return t.isha;
  const n = new Date(now); n.setDate(n.getDate() + 1); return calc(c, n).fajr;
}
// timing of a prayer marked right now: 'o' inside its time, 'q' after it ended, '' unknown (no location)
function timingNow(p) { const c = cfg(); if (!hasLoc(c)) return ''; const now = new Date(), e = endOf(p, now); return e && now > e ? 'q' : 'o'; }
function firstDay() { let f = null; for (const k of C.DB.keys()) if (k.startsWith('ptrack:') && (C.DB.get(k, []).length)) { const d = k.slice(7); if (!f || d < f) f = d; } return f; }
function metrics(n = 30) {
  const D = C.DB, fd = firstDay(), c = cfg(), now = new Date(), t = hasLoc(c) ? calc(c, now) : null, per = {}; FIVE.forEach((p) => per[p] = { done: 0, exp: 0, jam: 0 });
  let days = 0;
  for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(d.getDate() - i); const k = D.dayKey(d); if (!fd || k < fd) continue; days++;
    for (const p of FIVE) { const st = status(k, p); const expected = i > 0 || (t ? t[p] <= now : !!st); if (expected) per[p].exp++; if (st) { per[p].done++; if (!expected) per[p].exp++; } if (st === 'j') per[p].jam++; } }
  const tot = FIVE.reduce((a, p) => ({ done: a.done + per[p].done, exp: a.exp + per[p].exp, jam: a.jam + per[p].jam }), { done: 0, exp: 0, jam: 0 });
  return { per, tot, days };
}
function streaks() {
  const D = C.DB; let best = 0, run = 0, st = 0, inRun = true;
  for (let i = 0; i < 730; i++) { const d = new Date(); d.setDate(d.getDate() - i); const full = D.get('ptrack:' + D.dayKey(d), []).length === 5;
    if (full) { run++; best = Math.max(best, run); if (inRun) st++; } else { run = 0; if (i > 0) inRun = false; } }
  return { st, best };
}
function lifetime() { const D = C.DB; let jamN = 0, fajrOn = 0; for (const k of D.keys()) { if (k.startsWith('pjam:')) jamN += D.get(k, []).length; else if (k.startsWith('pst:')) { const d = k.slice(4); if (D.get('ptrack:' + d, []).includes('fajr') && D.get(k, {}).fajr === 'o') fajrOn++; } } return { jamN, fajrOn }; }
const BADGES = [
  ['streak', 'المحافظة على الخمس', 'fire', 'ptk-b-fire', [[1, 'يوم كامل'], [3, 'ثلاثة أيام'], [7, 'أسبوع'], [14, 'أسبوعان'], [30, 'شهر'], [100, 'مئة يوم']], (S) => S.best, 'يوم'],
  ['jam', 'الصلاة في جماعة', 'grp', 'ptk-b-jam', [[1, 'أول جماعة'], [10, 'عشر جماعات'], [27, 'سبع وعشرون'], [100, 'مئة جماعة'], [500, 'خمسمئة']], (S, L) => L.jamN, 'صلاة'],
  ['fajr', 'الفجر في وقته', 'sunrise', 'ptk-b-fajr', [[3, 'ثلاثة أفجار'], [7, 'أسبوع الفجر'], [14, 'أسبوعان'], [30, 'شهر الفجر'], [100, 'مئة فجر']], (S, L) => L.fajrOn, 'فجر']
];
const QUOTES = [
  { t: 'أَقْرَبُ مَا يَكُونُ الْعَبْدُ مِنْ رَبِّهِ وَهُوَ سَاجِدٌ، فَأَكْثِرُوا الدُّعَاءَ', s: 'رواه مسلم (482)' },
  { t: 'مَثَلُ الصَّلَوَاتِ الْخَمْسِ كَمَثَلِ نَهَرٍ جَارٍ غَمْرٍ عَلَى بَابِ أَحَدِكُمْ يَغْتَسِلُ مِنْهُ كُلَّ يَوْمٍ خَمْسَ مَرَّاتٍ', s: 'رواه مسلم (668)' },
  { t: 'صَلَاةُ الْجَمَاعَةِ تَفْضُلُ صَلَاةَ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً', s: 'رواه البخاري (645)' },
  { t: 'مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ', s: 'رواه البخاري (574)' },
  { t: 'لَنْ يَلِجَ النَّارَ أَحَدٌ صَلَّى قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ غُرُوبِهَا', s: 'رواه مسلم (634)' },
  { a: [23, 2], s: 'سورة المؤمنون، آية 2' }, { a: [20, 14], s: 'سورة طه، آية 14' }, { a: [2, 45], s: 'سورة البقرة، آية 45' }
];
let ptm = 0, qoff = 0, trTick = null;
const GRP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 14.8c3 0 5.5 1.8 5.5 5"/></svg>';
const CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const STLAB = { j: 'في جماعة', o: 'في وقتها', q: 'قضاء', d: 'صلّيت' };
export function track(verse) {
  const { nf, DB, icon, esc } = C, day = C.today(), cur = DB.get('ptrack:' + day, []), c = cfg(), now = new Date(), t = hasLoc(c) ? calc(c, now) : null;
  const wd = new Intl.DateTimeFormat('ar', { weekday: 'short' }), days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([DB.dayKey(d), wd.format(d), d.getDate()]); }
  const passed = (k) => !t || t[k] <= now;
  const due = FIVE.find((k) => !cur.includes(k) && passed(k));
  const nxt = t ? FIVE.find((k) => t[k] > now) : null; let nxAt = null, nxK = nxt; if (t && !nxt) { const tm = new Date(now); tm.setDate(tm.getDate() + 1); nxAt = calc(c, tm).fajr; nxK = 'fajr'; } else if (nxt) nxAt = t[nxt];
  const S = streaks(), L = lifetime(), M = metrics(30), pct = M.tot.exp ? Math.round(M.tot.done / M.tot.exp * 100) : null, miss = Math.max(0, M.tot.exp - M.tot.done);
  const q = QUOTES[(Math.floor(Date.now() / 864e5) + qoff) % QUOTES.length], qt = q.t || (verse ? verse(...q.a) : null);
  const row = FIVE.map((k) => { const st = status(day, k), fut = !passed(k) && !st; return `<button data-p="${k}" class="ptk-p${st ? ' done' : ''}${st === 'j' ? ' jam' : ''}${k === due ? ' due' : ''}${fut ? ' fut' : ''}" aria-pressed="${!!st}" aria-label="${NAMES[k]}"><i>${st ? CHK : ''}</i><b>${NAMES[k]}</b><em class="${st ? 'on' : ''}">${st ? STLAB[st] : t ? fmt(t[k], c) : ''}</em></button>`; }).join('');
  return `<div class="top"><div><h1>متابعة الصلاة</h1></div></div>${tabs('track')}
  <section class="ptk" aria-label="متابعة الصلاة">
   <div class="ptk-head"><div class="ptk-t"><small>يومك مع الصلاة</small><h2>${LATN(cur.length)} من 5 صلوات</h2></div>
    <div class="ptk-st" role="img" aria-label="${S.st ? 'سلسلتك ' + S.st + ' يوم' : 'لا سلسلة بعد'}"><span class="ptk-fl">${icon('fire')}<b>${LATN(S.st)}</b></span><small>${S.st ? 'أيام متتالية' : 'ابدأ سلسلتك'}</small></div></div>
   <div class="ptk-row">${row}</div>
   ${due ? `<div class="ptk-act"><button class="ptk-main" id="pdone" data-k="${due}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16 9.5"/></svg><span>صلّيت ${NAMES[due]}</span></button><button class="ptk-jam" id="pjam" data-k="${due}" aria-label="في جماعة">${GRP}<span>في جماعة</span></button></div>` : ''}
   ${nxAt ? `<div class="ptk-next"><span class="ptk-nl">${icon('clock')}<span>${cur.length === 5 && !due ? 'أتممت اليوم. ' : ''}التالية: ${NAMES[nxK]} <span id="ptn" data-at="${+nxAt}">بعد ${countdown(nxAt)}</span></span></span><b>${fmt(nxAt, c)}</b></div>` : (cur.length === 5 ? '<p class="ptk-fin">أتممت صلوات اليوم. تقبّل الله منك.</p>' : '')}
   ${!t ? '<p class="ptk-fin" style="font-weight:500;font-size:.85rem"><a href="#/prayer" style="color:#e9cf93">حدّد موقعك</a> لتظهر المواقيت وتُسجَّل الصلاة في وقتها.</p>' : ''}
   <div class="ptk-week">${days.map(([k, w, n], i) => { const m = DB.get('ptrack:' + k, []).length; return `<div class="${i === 6 ? 'today' : ''}"><small>${w}</small><span class="pdots">${[1, 2, 3, 4, 5].map((x) => `<b class="${x <= m ? 'on' : ''}"></b>`).join('')}</span><em>${LATN(n)}</em></div>`; }).join('')}</div>
  </section>
  ${qt ? `<button class="ptk-q" id="ptq" aria-label="اقتباس آخر"><span class="ptk-qm" aria-hidden="true">”</span><span class="ptk-qt"><span class="ar">${q.a ? '﴿ ' : '«'}${esc(qt)}${q.a ? ' ﴾' : '»'}</span><small>${q.s}</small></span></button>` : ''}
  <div class="ptk-stats">
   <div class="card"><span class="ptk-ic">${icon('chart')}</span><small>المحافظة آخر 30 يومًا</small><b>${pct === null ? '—' : LATN(pct) + '%'}</b><u>${M.tot.exp ? LATN(M.tot.done) + ' من ' + LATN(M.tot.exp) + ' صلاة' : 'تبدأ مع أول صلاة تسجّلها'}</u></div>
   <div class="card"><span class="ptk-ic">${icon('fire')}</span><small>أطول سلسلة</small><b>${LATN(S.best)}</b><u>يوم كامل</u></div>
   <div class="card"><span class="ptk-ic ptk-blue">${GRP}</span><small>في جماعة</small><b>${LATN(M.tot.jam)}</b><u>آخر 30 يومًا</u></div>
   <div class="card"><span class="ptk-ic ptk-grey">${icon('reset')}</span><small>فاتتك</small><b>${M.tot.exp ? LATN(miss) : '—'}</b><u>${!M.tot.exp ? 'لا بيانات بعد' : miss ? 'صلاة، يمكنك تسجيلها من التقويم' : 'لم تفتك صلاة'}</u></div>
  </div>
  ${calendar(now)}
  ${perPrayer(M)}
  ${badges(S, L)}
  `;
}
function calendar(now) {
  const { DB } = C, d0 = new Date(now.getFullYear(), now.getMonth() + ptm, 1), days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), lead = (d0.getDay() + 1) % 7, tk = DB.dayKey(now);
  const mn = new Intl.DateTimeFormat('ar', { month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(d0), lab = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  let cells = '', monthDone = 0;
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  const COL = { j: '#4a7df0', o: '#3fb37f', q: '#e0a93b', d: '#6fae96', '': 'var(--line)' };
  for (let n = 1; n <= days; n++) {
    const d = new Date(d0.getFullYear(), d0.getMonth(), n), k = DB.dayKey(d), fut = k > tk, ss = FIVE.map((p) => status(k, p)); monthDone += ss.filter(Boolean).length;
    const arcs = ss.map((s, i) => { const a0 = i * 72 + 6, a1 = (i + 1) * 72 - 6, r = 17, P = (a) => [20 + r * Math.sin(a * Math.PI / 180), 20 - r * Math.cos(a * Math.PI / 180)].map((v) => v.toFixed(2)); const [x0, y0] = P(a0), [x1, y1] = P(a1); return `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" stroke="${COL[s]}" fill="none" stroke-width="3" stroke-linecap="round"/>`; }).join('');
    cells += `<button class="ptk-d${k === tk ? ' td' : ''}${fut ? ' fut' : ''}" data-day="${k}" ${fut ? 'disabled' : ''} aria-label="${n} ${mn}"><svg viewBox="0 0 40 40" aria-hidden="true">${arcs}</svg><span>${n}</span></button>`;
  }
  return `<section class="card ptk-cal"><div class="ptk-ch"><button class="ptk-nv" id="pcn" aria-label="الشهر السابق">${C.icon('back')}</button><div><b>${mn}</b><small>${monthDone ? 'سجّلت ' + monthDone + ' صلاة في هذا الشهر' : 'لا صلوات مسجّلة في هذا الشهر'}</small></div><button class="ptk-nv" id="pcp" aria-label="الشهر التالي" ${ptm >= 0 ? 'disabled' : ''}>${C.icon('fwd')}</button></div>
   <div class="ptk-dl">${lab.map((x) => `<small>${x}</small>`).join('')}</div><div class="ptk-dg">${cells}</div>
   <div class="ptk-lg"><span><i style="background:#4a7df0"></i>في جماعة</span><span><i style="background:#3fb37f"></i>في وقتها</span><span><i style="background:#e0a93b"></i>قضاء</span><span><i style="background:#6fae96"></i>مسجّلة</span></div></section>`;
}
function perPrayer(M) {
  const { icon } = C; if (!M.days) return '';
  const rows = FIVE.map((p) => { const r = M.per[p], pc = r.exp ? Math.round(r.done / r.exp * 100) : 0, jp = r.exp ? Math.round(r.jam / r.exp * 100) : 0; return `<div class="ptk-pr"><span class="ptk-pi">${icon(ICO[p])}</span><b>${NAMES[p]}</b><span class="ptk-bar"><i class="j" style="width:${jp}%"></i><i style="width:${Math.max(0, pc - jp)}%"></i></span><em>${LATN(pc)}%</em></div>`; }).join('');
  let tip = '';
  const rated = FIVE.filter((p) => M.per[p].exp > 0).map((p) => [p, M.per[p].done / M.per[p].exp]).sort((a, b) => b[1] - a[1]);
  if (M.days >= 3 && rated.length > 1 && rated[0][1] > 0) { const best = rated[0], low = rated[rated.length - 1];
    tip = `<div class="ptk-tip"><span class="ptk-tg">${icon('star')}</span><span>أكثر ما تحافظ عليه: صلاة ${NAMES[best[0]]}</span></div>${low[1] < best[1] ? `<div class="ptk-tip"><span class="ptk-tg r">${icon('heart')}</span><span>تحتاج اهتمامًا: صلاة ${NAMES[low[0]]}. فعّل لها تنبيهًا من <a href="#/prayer/adhan">تبويب الأذان</a>.</span></div>` : ''}`; }
  return `<section class="card ptk-per"><h3>كل صلاة، آخر 30 يومًا</h3>${rows}<div class="ptk-lg"><span><i style="background:var(--primary)"></i>صلّيت</span><span><i style="background:#4a7df0"></i>في جماعة</span></div>${tip}</section>`;
}
function badges(S, L) {
  const { icon, nf } = C;
  return `<section class="card ptk-bd"><h3>${icon('star')} الأوسمة</h3>${BADGES.map(([id, title, ic, cls, tiers, val, unit]) => { const v = val(S, L), nx = tiers.find(([n]) => v < n), got = tiers.filter(([n]) => v >= n).length;
    const prev = tiers[got - 1]?.[0] || 0, pc = nx ? Math.round((v - prev) / (nx[0] - prev) * 100) : 100;
    return `<div class="ptk-bg ${cls}"><div class="ptk-bh"><span class="ptk-bi">${ic === 'grp' ? GRP : icon(ic)}</span><div><b>${title}</b><small>${nx ? `التالي: «${nx[1]}» ${LATN(v)} من ${LATN(nx[0])}` : 'اكتملت كل الأوسمة'}</small></div></div><div class="ptk-bp"><i style="width:${pc}%"></i></div>
    <div class="ptk-bs">${tiers.map(([n, nm]) => `<div class="${v >= n ? 'on' : ''}"><span>${LATN(n)}</span><small>${nm}</small></div>`).join('')}</div></div>`; }).join('')}</section>`;
}
function dayEditor(k) {
  const { DB } = C, d = document.createElement('dialog'), dt = new Date(k + 'T12:00:00'), now = new Date(), c = cfg(), t = k === C.today() && hasLoc(c) ? calc(c, now) : null;
  const title = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' }).format(dt);
  const opts = [['', 'لم أصلِّ'], ['q', 'قضاء'], ['o', 'في وقتها'], ['j', 'في جماعة']];
  const draw = () => { d.innerHTML = `<h2 style="margin:0 0 4px">${title}</h2><p class="sub" style="margin:0 0 12px">اختر حال كل صلاة.</p><div class="ptk-ed">${FIVE.map((p) => { const cs = status(k, p), cur = cs === 'd' ? 'o' : cs, lock = t && t[p] > now; return `<div class="ptk-er"><b>${NAMES[p]}</b><div class="ptk-os">${opts.map(([v, l]) => `<button data-p="${p}" data-v="${v}" aria-pressed="${cur === v}" ${lock ? 'disabled' : ''}>${l}</button>`).join('')}</div></div>`; }).join('')}</div><div class="acts"><button class="btn" data-x="1">تم</button></div>`; };
  d.className = 'phdlg'; document.body.appendChild(d); d.addEventListener('close', () => d.remove()); draw(); d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { d.close(); C.route(); return; } if (b.dataset.p) { setStatus(k, b.dataset.p, b.dataset.v); C.markActive(); draw(); } };
  d.showModal();
}
export function bindTrack() {
  const day = C.today(), DB = C.DB, now = () => new Date(), c = cfg();
  const mark = (p, j) => { const c0 = cfg(), t = hasLoc(c0) ? calc(c0, now()) : null; if (t && t[p] > now()) { C.toast('لم يحن وقت ' + NAMES[p] + ' بعد'); return; } const tm = timingNow(p); setStatus(day, p, j ? 'j' : (tm || 'd')); if (j && tm === 'q') { const st = pst(day); st[p] = 'q'; DB.set('pst:' + day, st); } else if (!j && !tm) { const st = { ...pst(day) }; delete st[p]; DB.set('pst:' + day, st); } C.markActive(); C.route(); };
  document.querySelectorAll('.ptk-p').forEach((b) => b.onclick = () => { const p = b.dataset.p; if (status(day, p)) { setStatus(day, p, ''); C.route(); } else mark(p, false); });
  document.getElementById('pdone')?.addEventListener('click', (e) => mark(e.currentTarget.dataset.k, false));
  document.getElementById('pjam')?.addEventListener('click', (e) => mark(e.currentTarget.dataset.k, true));
  document.getElementById('pcn')?.addEventListener('click', () => { if (ptm > -24) { ptm--; C.route(); } });
  document.getElementById('pcp')?.addEventListener('click', () => { if (ptm < 0) { ptm++; C.route(); } });
  document.querySelectorAll('.ptk-d:not([disabled])').forEach((b) => b.onclick = () => dayEditor(b.dataset.day));
  document.getElementById('ptq')?.addEventListener('click', () => { qoff++; C.route(); });
  const tn = document.getElementById('ptn'); if (tn) { clearInterval(trTick); trTick = setInterval(() => { const e = document.getElementById('ptn'); if (!e) return clearInterval(trTick); if (Date.now() >= +e.dataset.at) { clearInterval(trTick); return C.route(); } e.textContent = 'بعد ' + countdown(new Date(+e.dataset.at)); }, 20000); }
}
export const resetTrackView = () => { ptm = 0; };

/* ---- alerts tab and scheduler (notifications only fire while the app is open or running) ---- */
export function adhan() {
  const c = cfg(), { esc } = C, a = alerts(), perm = 'Notification' in window ? Notification.permission : 'unsupported';
  if (!hasLoc(c)) return `<div class="top"><div><h1>التنبيهات</h1></div></div>${tabs('adhan')}<div class="card empty"><p>حدّد موقعك أولًا لضبط تنبيهات الصلاة.</p><a class="btn" href="#/prayer" style="margin-top:12px">تحديد الموقع</a></div>`;
  return `<div class="top"><div><h1>تنبيهات الصلاة</h1><p class="sub">${esc(c.label || 'موقع مخصّص')}</p></div></div>${tabs('adhan')}
  <div class="hero"><div class="row" style="justify-content:space-between"><div><h1 style="font-size:1.6rem">تنبيه وقت الصلاة</h1><p class="sub">${a.on ? 'مفعّل لكل صلاة اخترتها' : 'متوقف'}</p></div><button class="icon-btn" id="amaster" role="switch" aria-checked="${a.on}" aria-label="تفعيل التنبيهات" style="font-size:1.4rem">${bell(a.on)}</button></div></div>
  ${perm === 'denied' ? '<div class="card" style="margin-top:12px">إذن الإشعارات مرفوض من إعدادات المتصفح. فعّله ليصلك التنبيه، وإلا ستظهر رسالة داخل التطبيق فقط.</div>' : perm === 'unsupported' ? '<div class="card" style="margin-top:12px">متصفحك لا يدعم الإشعارات. ستظهر رسالة داخل التطبيق وهو مفتوح.</div>' : ''}
  <h2>كيف يصلك التنبيه</h2><div class="list">${FIVE.map((k) => `<div class="item" style="flex-wrap:wrap"><span class="grow"><b>${NAMES[k]}</b></span><div class="seg" role="group">${[['notify', 'إشعار'], ['off', 'بدون']].map(([v, l]) => `<button data-am="${k}" data-v="${v}" aria-pressed="${a.m[k] === v}">${l}</button>`).join('')}</div></div>`).join('')}</div>
  <h2>تذكير قبل الأذان</h2><div class="card"><div class="seg" role="group" style="flex-wrap:wrap">${[[0, 'بدون'], [5, '٥ دقائق'], [10, '١٠ دقائق'], [15, '١٥ دقيقة'], [30, '٣٠ دقيقة']].map(([v, l]) => `<button data-pre="${v}" aria-pressed="${(a.pre || 0) === v}">${l}</button>`).join('')}</div><small class="sub">${Native.on ? 'قبل دخول الوقت' : 'التذكير المسبق في تطبيق أندرويد'}</small></div>
  <h2>صوت الأذان</h2><div class="list sndl" role="radiogroup" aria-label="صوت الأذان">${SOUNDS.map(([k, l, m]) => { const on = soundId() === k; return `<div class="snd ${on ? 'on' : ''}">${m ? `<button class="snd-p" data-ply="${k}" aria-label="استماع إلى ${l}">▶</button>` : `<span class="snd-p dis" aria-hidden="true">${bell(true)}</span>`}<button class="snd-b" data-snd="${k}" role="radio" aria-checked="${on}" aria-pressed="${on}"><b>${l}</b>${m ? `<small class="sub">المدة <bdi>${C.nf(Math.floor(m.len / 60))}:${String(m.len % 60).padStart(2, '0').replace(/\d/g, (d) => C.nf(d))}</bdi> · <span dir="ltr">${m.author} · ${m.lic}</span></small>` : '<small class="sub">صوت النظام</small>'}</button><span class="snd-r" aria-hidden="true">${on ? '✓' : ''}</span></div>`; }).join('')}</div>
  <h2>اسمع الأذان من مصدره</h2><div class="list">${OFFICIAL.map(([l, who, u]) => `<a class="item offl" href="${u}" target="_blank" rel="noopener noreferrer"><span class="grow"><b>${l}</b><small class="sub">${who}</small></span><span aria-hidden="true">↗</span></a>`).join('')}</div>
  <p class="sub" style="margin-top:10px"><a href="#/sources">المصادر والرخص</a></p>
  ${Native.on ? `<p class="sub" style="margin-top:12px">تُجدول التنبيهات لـ ١٤ يومًا، افتح التطبيق كل أسبوعين.</p>${Native.exactOk ? '' : '<div class="card" style="margin-top:12px">صلاحية "المنبّهات والتذكيرات" غير مفعّلة، وقد يتأخر التنبيه. <button class="btn sm" id="aexact" style="margin-top:8px">فتح الإعداد</button></div>'}` : `<p class="sub" style="margin-top:12px">التنبيه في المتصفح يعمل والتطبيق مفتوح فقط. الكامل في نسخة أندرويد.</p>`}
  <a class="btn ghost" href="#/notifications" style="margin-top:12px;display:inline-block">صحة الإشعارات وتجربة التنبيه</a>
  ${perm === 'default' ? '<button class="btn" id="aperm" style="margin-top:12px">السماح بالإشعارات</button>' : ''}`;
}
export const OFFICIAL = [['أذان مكة المكرمة', 'قناة القرآن الكريم · هيئة الإذاعة والتلفزيون السعودية', 'https://youtube.com/channel/UCos52azQNBgW63_9uDJoPDA'], ['أذان المدينة المنورة', 'قناة السنة النبوية · هيئة الإذاعة والتلفزيون السعودية', 'https://youtube.com/channel/UCROKYPep-UuODNwyipe6JMw'], ['أذان مصر', 'إذاعة القرآن الكريم · مصر', 'https://misrquran.gov.eg/']];
export const SOUNDS = [
  ['default', 'نغمة الإشعار الافتراضية', null],
  ['adhan1', 'أذان ١', { len: 87, author: 'Atcovi', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3' }],
  ['adhan2', 'أذان ٢', { len: 187, author: 'ejaz215', lic: 'CC BY 3.0', url: 'https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg' }],
  ['adhan3', 'أذان ٣', { len: 65, author: 'Isaacayodele32', lic: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer.ogg' }],
  ['adhan4', 'أذان الحرم المكي', { len: 204, author: 'الحقوق لأصحابها', lic: 'الحرم', url: '' }],
  ['adhan5', 'الشيخ مشاري راشد العفاسي', { len: 241, author: 'الحقوق لأصحابها', lic: 'العفاسي' }],
  ['adhan6', 'الشيخ أحمد · مسجد عمر مكرم، القاهرة', { len: 126, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237169' }],
  ['adhan7', 'الشيخ سعيد · مسجد السلطان حسن، القاهرة', { len: 165, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237239' }],
  ['adhan8', 'الشيخ محمد · مسجد الشيخ عبدالله، القاهرة', { len: 122, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237235' }],
  ['adhan9', 'الشيخ عنتر · مسجد قانصوه الغوري، القاهرة', { len: 135, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237174' }],
  ['adhan10', 'الشيخ حامد · أذان الفجر، مسجد المحمودية', { len: 195, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237237' }],
  ['adhan11', 'الشيخ شعبان · مسجد أبو العلا، بولاق', { len: 151, author: 'جامعة كامبريدج', lic: 'CC BY-NC-ND 3.0', url: 'https://repository.cam.ac.uk/handle/1810/237238' }]];
export const soundId = () => { const s = C.DB.get('p:alerts', {}).sound; return SOUNDS.some((x) => x[0] === s) ? s : 'default'; };
let prev = null;
export function stopPreview() { if (prev) { prev.pause(); prev = null; } }
export function playSound(id) { stopPreview(); if (id === 'default') return null; const a = new Audio(`sounds/${id}.mp3`); prev = a; a.play().catch(() => C.toast('تعذّر تشغيل الصوت')); return a; }
export function bindAdhan() {
  const set = (fn) => { const a = alerts(); fn(a); C.DB.set(ALK, a); schedule(); C.route(); };
  document.getElementById('amaster')?.addEventListener('click', async () => { if (!alerts().on && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); set((a) => { a.on = !a.on; }); });
  document.querySelectorAll('[data-am]').forEach((b) => b.onclick = () => set((a) => { a.m = { ...a.m, [b.dataset.am]: b.dataset.v }; if (b.dataset.v === 'notify') a.on = true; }));
  document.querySelectorAll('[data-pre]').forEach((b) => b.onclick = () => set((a) => { a.pre = +b.dataset.pre; if (a.pre) a.on = true; }));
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
    if (a.on && a.pre > 0 && hasLoc(c)) for (let dOff = 0; dOff < 14; dOff++) { const d = new Date(); d.setDate(d.getDate() + dOff); const t = calc(c, d); FIVE.forEach((k, i) => { const at = new Date(t[k].getTime() - a.pre * 6e4); if (a.m[k] === 'off' || at <= new Date()) return; items.push({ id: 1500 + dOff * 10 + i, ...preText(k, d, a.pre), at, link: '/prayer' }); }); }
    Native.replace('prayer', items);
    const fr = C.DB.get('famr', []), fi = []; if (hasLoc(c) && fr.length) for (let dOff = 0; dOff < 14; dOff++) { const d = new Date(); d.setDate(d.getDate() + dOff); const t = calc(c, d); fr.forEach((i) => { const k = FIVE[i]; if (!k || t[k] <= new Date()) return; fi.push({ id: 3000 + dOff * 10 + i, title: 'صلاة الأسرة', body: `حان وقت ${NAMES[k]}. اجمعوا أهل البيت وصلّوا معًا.`, at: t[k], link: '/learn/family', sound: soundId() }); }); }
    Native.replace('family', fi); return;
  }
  if (!hasLoc(c) || !a.on) return;
  for (const dOff of [0, 1]) { const d = new Date(); d.setDate(d.getDate() + dOff); const t = calc(c, d);
    FIVE.forEach((k) => { if (a.m[k] === 'off') return; const ms = t[k] - Date.now(); if (ms < 0 || ms > 2147000000) return;
      ptimers.push(setTimeout(async () => { const nt = notifText(k, FIVE.indexOf(k), new Date()), label = nt.title;
        if ('Notification' in window && Notification.permission === 'granted') { const reg = await navigator.serviceWorker?.getRegistration(); const o = { body: nt.body, icon: 'icons/icon-192.png', badge: 'icons/ic_stat.png', tag: 'pr-' + k, lang: 'ar', dir: 'rtl', data: { link: '/prayer' } }; reg ? reg.showNotification(label, o) : new Notification(label, o); } else C.toast(label); if (document.visibilityState === 'visible') playSound(soundId()); schedule(); }, ms)); }); }
}
