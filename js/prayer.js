import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla, SunnahTimes } from './vendor/adhan.js';
let C;
export function init(ctx) { C = ctx; }
const NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const METHODS = [['Egyptian', 'الهيئة المصرية العامة للمساحة'], ['MuslimWorldLeague', 'رابطة العالم الإسلامي'], ['UmmAlQura', 'أم القرى (مكة)'], ['Karachi', 'جامعة العلوم الإسلامية، كراتشي'], ['NorthAmerica', 'أمريكا الشمالية (ISNA)'], ['Dubai', 'دبي'], ['Kuwait', 'الكويت'], ['Qatar', 'قطر'], ['Turkey', 'تركيا (ديانت)'], ['Singapore', 'سنغافورة']];
const CITIES = [['القاهرة', 30.0444, 31.2357], ['الإسكندرية', 31.2001, 29.9187], ['الجيزة', 30.0131, 31.2089], ['مكة المكرمة', 21.3891, 39.8579], ['المدينة المنورة', 24.5247, 39.5692], ['الرياض', 24.7136, 46.6753], ['جدة', 21.4858, 39.1925], ['دبي', 25.2048, 55.2708], ['الكويت', 29.3759, 47.9774], ['الدوحة', 25.2854, 51.531], ['عمّان', 31.9454, 35.9284], ['بغداد', 33.3152, 44.3661], ['دمشق', 33.5138, 36.2765], ['بيروت', 33.8938, 35.5018], ['القدس', 31.7683, 35.2137], ['الدار البيضاء', 33.5731, -7.5898], ['الجزائر', 36.7538, 3.0588], ['تونس', 36.8065, 10.1815], ['الخرطوم', 15.5007, 32.5599], ['إسطنبول', 41.0082, 28.9784]];
export const cfg = () => ({ method: 'Egyptian', madhab: 'Shafi', adj: {}, h24: false, ...C.DB.get('p:cfg', {}) });
const save = (c) => C.DB.set('p:cfg', c);
const hasLoc = (c) => typeof c.lat === 'number' && typeof c.lon === 'number';
function calc(c, date = new Date()) {
  const p = CalculationMethod[c.method](); p.madhab = c.madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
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
export const countdown = (at) => { let s = Math.max(0, Math.floor((at - Date.now()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${C.nf(h)} س ${C.nf(m)} د`; };
let tick;
export function leave() { clearInterval(tick); stopCompass(); }
export function prayer() {
  const c = cfg(), { esc, nf, icon } = C;
  const head = `<div class="top"><div><h1>الصلاة</h1><p class="sub">${hasLoc(c) ? esc(c.label || 'موقع مخصّص') : 'حدّد موقعك لعرض المواقيت'}</p></div></div>${tabs('')}`;
  const locBox = `<div class="card" style="margin-top:14px"><b>الموقع</b><p class="sub" style="margin:4px 0 10px">لا نرسل موقعك لأي جهة. يُحفظ على جهازك فقط ويُستخدم لحساب المواقيت والقبلة.</p>
   <button class="btn sm" id="gps">استخدم موقعي الحالي</button><p class="sub" id="gerr" style="color:#b3402f;margin-top:8px"></p>
   <label class="sub" style="display:block;margin:12px 0 6px" for="city">أو اختر مدينة</label><select id="city"><option value="">اختر</option>${CITIES.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select>
   <details style="margin-top:10px"><summary class="sub">إدخال إحداثيات يدويًا</summary><div class="row" style="margin-top:8px"><input type="text" id="mla" inputmode="decimal" placeholder="خط العرض" aria-label="خط العرض"><input type="text" id="mlo" inputmode="decimal" placeholder="خط الطول" aria-label="خط الطول"><button class="btn sm" id="mset">حفظ</button></div></details></div>`;
  if (!hasLoc(c)) return head + locBox;
  const t = calc(c), np = nextPrayer();
  return head + `<section class="hero"><p class="sub">الصلاة القادمة</p><h1 style="font-size:2rem">${np.label} <span id="cd" style="font-size:1.1rem;font-weight:400"></span></h1><p class="sub">${fmt(np.at, c)}</p></section>
  <div class="grid" style="margin-top:12px"><div class="card"><small class="sub">منتصف الليل</small><br><b>${dayTimes().mid}</b></div><div class="card"><small class="sub">الثلث الأخير</small><br><b>${dayTimes().third}</b></div></div>
  <div class="list" style="margin-top:14px">${ORDER.map((k) => `<div class="item" ${np.name === k ? 'style="border-color:var(--gold)"' : ''}><span class="grow"><b>${NAMES[k]}</b></span><span style="font-variant-numeric:tabular-nums">${fmt(t[k], c)}</span></div>`).join('')}</div>
  <p class="sub" style="margin-top:10px">محسوبة بمكتبة Adhan حسب الإحداثيات والطريقة المختارة. قد تختلف دقائق عن تقويم مسجدك المحلي، فاضبطها بالتعديل اليدوي إن لزم.</p>
  ${locBox}
  <h2>إعدادات الحساب</h2><div class="card">
   <div class="set"><span>طريقة الحساب</span><select id="meth" style="max-width:210px">${METHODS.map(([k, l]) => `<option value="${k}" ${c.method === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div class="set"><span>حساب العصر</span><div class="seg">${[['Shafi', 'الجمهور'], ['Hanafi', 'الحنفي']].map(([v, l]) => `<button data-mad="${v}" aria-pressed="${c.madhab === v}">${l}</button>`).join('')}</div></div>
   <div class="set"><span>صيغة الوقت</span><div class="seg">${[[false, '١٢ ساعة'], [true, '٢٤ ساعة']].map(([v, l]) => `<button data-h24="${v}" aria-pressed="${c.h24 === v}">${l}</button>`).join('')}</div></div>
   <p class="sub" style="margin:10px 0 0">تعديل بالدقائق</p>${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => `<div class="set"><span>${NAMES[k]}</span><div class="row" style="gap:8px"><button class="icon-btn" data-adj="${k}" data-d="-1" aria-label="تقليل">−</button><b style="min-width:32px;text-align:center">${nf(c.adj?.[k] || 0)}</b><button class="icon-btn" data-adj="${k}" data-d="1" aria-label="زيادة">+</button></div></div>`).join('')}</div>`;
}
export function bindPrayer() {
  const c = cfg(), setLoc = (lat, lon, label) => { save({ ...cfg(), lat, lon, label }); C.route(); };
  const err = document.getElementById('gerr');
  document.getElementById('gps').onclick = () => {
    if (!navigator.geolocation) { err.textContent = 'متصفحك لا يدعم تحديد الموقع. اختر مدينة.'; return; }
    err.textContent = 'جارٍ تحديد الموقع…';
    navigator.geolocation.getCurrentPosition((p) => setLoc(+p.coords.latitude.toFixed(4), +p.coords.longitude.toFixed(4), 'موقعي الحالي'), (e) => { err.textContent = e.code === 1 ? 'تم رفض إذن الموقع. فعّله من إعدادات المتصفح أو اختر مدينة.' : e.code === 3 ? 'انتهت مهلة تحديد الموقع. حاول مجددًا أو اختر مدينة.' : 'تعذّر تحديد الموقع. اختر مدينة.'; }, { timeout: 15000, maximumAge: 600000 });
  };
  document.getElementById('city').onchange = (e) => { const x = CITIES[e.target.value]; if (x) setLoc(x[1], x[2], x[0]); };
  document.getElementById('mset').onclick = () => { const la = parseFloat(document.getElementById('mla').value.replace(',', '.')), lo = parseFloat(document.getElementById('mlo').value.replace(',', '.')); if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) { err.textContent = 'إحداثيات غير صالحة.'; return; } setLoc(la, lo, 'موقع مخصّص'); };
  if (!hasLoc(c)) return;
  const cd = document.getElementById('cd'), np = nextPrayer(); const u = () => { cd.textContent = '· بعد ' + countdown(np.at); if (np.at - Date.now() <= 0) C.route(); }; u(); tick = setInterval(u, 20000);
  document.getElementById('meth').onchange = (e) => { save({ ...cfg(), method: e.target.value }); C.route(); };
  document.querySelectorAll('[data-mad]').forEach((b) => b.onclick = () => { save({ ...cfg(), madhab: b.dataset.mad }); C.route(); });
  document.querySelectorAll('[data-h24]').forEach((b) => b.onclick = () => { save({ ...cfg(), h24: b.dataset.h24 === 'true' }); C.route(); });
  document.querySelectorAll('[data-adj]').forEach((b) => b.onclick = () => { const x = cfg(); x.adj = { ...x.adj, [b.dataset.adj]: Math.max(-30, Math.min(30, (x.adj?.[b.dataset.adj] || 0) + +b.dataset.d)) }; save(x); C.route(); });
}
/* ---- Qibla ---- */
let compassOn = false, handler;
function stopCompass() { if (handler) { removeEventListener('deviceorientationabsolute', handler, true); removeEventListener('deviceorientation', handler, true); handler = null; } compassOn = false; }
export function qibla() {
  const c = cfg(), { nf, esc } = C;
  if (!hasLoc(c)) return `<div class="top"><div><h1>القبلة</h1></div></div>${tabs('qibla')}<div class="card empty"><p>نحتاج موقعك لحساب اتجاه القبلة.</p><a class="btn" href="#/prayer" style="margin-top:12px">تحديد الموقع</a></div>`;
  const q = Qibla(new Coordinates(c.lat, c.lon));
  return `<div class="top"><div><h1>القبلة</h1><p class="sub">${esc(c.label || 'موقع مخصّص')}</p></div></div>${tabs('qibla')}
  <div class="card" style="text-align:center"><p class="sub">اتجاه القبلة من الشمال الحقيقي</p><div class="stat">${nf(Math.round(q))}°</div>
  <div id="cmp" style="position:relative;width:min(70vw,280px);aspect-ratio:1;margin:18px auto;border-radius:50%;border:2px solid var(--line);background:var(--bg)"><span style="position:absolute;top:6px;inset-inline:0;font-size:.8rem;color:var(--muted)">ش</span><div id="dial" style="position:absolute;inset:0;transition:transform .15s linear"><div id="needle" style="position:absolute;inset:0;transform:rotate(${q}deg)"><div style="position:absolute;left:50%;top:10%;width:4px;height:40%;margin-left:-2px;background:var(--gold);border-radius:4px"></div><div style="position:absolute;left:50%;top:6%;margin-left:-9px;width:0;height:0;border-inline:9px solid transparent;border-bottom:14px solid var(--gold)"></div></div></div></div>
  <p id="hd" class="sub"></p><p id="st" class="sub" style="margin-top:6px">البوصلة غير مفعّلة. الاتجاه الرقمي أعلاه صحيح حتى بدون حساسات.</p>
  <button class="btn" id="cstart">تفعيل البوصلة</button></div>
  <div class="card" style="margin-top:14px"><b>معايرة البوصلة</b><p class="sub">حرّك الهاتف على شكل رقم ٨ في الهواء عدة مرات، وابتعد عن المعادن والمغناطيس. ضع الهاتف أفقيًا. الحساسات غير دقيقة داخل المباني أحيانًا، فتحقق من اتجاه المسجد القريب إن لزم.</p></div>`;
}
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
      st.textContent = warn ? 'تحذير: دقة الحساس ضعيفة، عايِر البوصلة قبل الاعتماد عليها.' : diff < 5 ? 'أنت متجه نحو القبلة ✓' : 'أدر الهاتف حتى تتجه السهم الذهبي لأعلى';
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
export const placeLabel = () => cfg().label || '';
export function tabs(cur) {
  return `<div class="chips" style="margin-bottom:14px;justify-content:flex-start">${[['', 'المواقيت'], ['qibla', 'القبلة'], ['track', 'المتابعة']].map(([k, l]) => `<a class="chip" href="#/prayer${k ? '/' + k : ''}" aria-pressed="${cur === k}">${l}</a>`).join('')}</div>`;
}
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export function track() {
  const { nf, DB } = C, day = C.today(), cur = DB.get('ptrack:' + day, []);
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([DB.dayKey(d), new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d)]); }
  return `<div class="top"><div><h1>متابعة الصلاة</h1><p class="sub">سجّل ما صلّيته اليوم. يُحفظ على جهازك فقط.</p></div></div>${tabs('track')}
  <div class="list">${FIVE.map((k) => `<button class="item" data-p="${k}" aria-pressed="${cur.includes(k)}"><span class="grow" style="text-align:start"><b>${NAMES[k]}</b></span><span class="chip" aria-hidden="true">${cur.includes(k) ? '✓ تمت' : 'لم تُسجَّل'}</span></button>`).join('')}</div>
  <h2>آخر ٧ أيام</h2><div class="card"><div class="week">${days.map(([k, w], i) => { const n = DB.get('ptrack:' + k, []).length; return `<div class="${i === 6 ? 'today' : ''}"><i style="height:${n / 5 * 100}%"></i>${nf(n)}<br>${w}</div>`; }).join('')}</div></div>`;
}
export function bindTrack() {
  document.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const day = C.today(), cur = C.DB.get('ptrack:' + day, []), k = b.dataset.p; C.DB.set('ptrack:' + day, cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]); C.markActive(); C.route(); });
}
