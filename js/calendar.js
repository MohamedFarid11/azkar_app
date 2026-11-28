let C;
export function init(ctx) { C = ctx; }
const MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const EVENTS = [[1, 1, 'رأس السنة الهجرية'], [1, 10, 'يوم عاشوراء'], [3, 12, 'المولد النبوي (على المشهور)'], [7, 27, 'الإسراء والمعراج (على المشهور)'], [8, 15, 'ليلة النصف من شعبان'], [9, 1, 'بداية شهر رمضان'], [9, 27, 'ليلة السابع والعشرين من رمضان (يُرجى فيها ليلة القدر)'], [10, 1, 'عيد الفطر'], [12, 9, 'يوم عرفة'], [12, 10, 'عيد الأضحى']];
const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
export const shiftH = (d) => new Date(+d + (C?.DB?.get('hoff', 0) || 0) * 864e5);
export const hij = (d) => { d = shiftH(d); const o = {}; f.formatToParts(d).forEach((p) => { if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10); }); return { d: o.day, m: o.month, y: o.relatedYear || o.year }; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const noon = (d) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
const startOfMonth = (d) => { let x = noon(d); while (hij(x).d !== 1) x = addDays(x, -1); return x; };
const nextMonth = (s) => { let x = addDays(s, 28); while (hij(x).d !== 1) x = addDays(x, 1); return x; };
const prevMonth = (s) => startOfMonth(addDays(s, -1));
const ev = (m, d) => EVENTS.filter((e) => e[0] === m && e[1] === d).map((e) => e[2]);
export function ramadan() {
  const t = noon(new Date()), h = hij(t); if (h.m === 9) return { now: true, day: h.d };
  let x = t, n = 0; while (!(hij(x).m === 9 && hij(x).d === 1) && n < 400) { x = addDays(x, 1); n++; } return { now: false, days: n, date: x };
}
export function calendar(cursor) {
  const { nf, esc, icon } = C, start = cursor ? startOfMonth(new Date(cursor)) : startOfMonth(new Date()), h = hij(start);
  const days = []; let x = start; while (hij(x).m === h.m) { days.push(x); x = addDays(x, 1); }
  const lead = (start.getDay() + 1) % 7, today = noon(new Date()).toDateString(), g = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' });
  const wd = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], r = ramadan();
  const evs = days.flatMap((d) => ev(hij(d).m, hij(d).d).map((e) => [d, e]));
  const nowH = hij(new Date());
  const mp = moon(), gfull = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(new Date());
  const lat = (n) => nf(n).replace(/[٬,]/g, '');
  const hoff = C.DB.get('hoff', 0);
  return `<div class="top"><div><h1>التقويم الهجري</h1></div></div>
  <div class="chd"><b>${nf(nowH.d)} ${MONTHS[nowH.m - 1]} ${nf(nowH.y).replace(/[٬,]/g, "")} هـ</b><small>${gfull}</small></div>
  <section class="mooncard" aria-label="القمر الليلة"><svg class="mc-moon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#2b3550"/><path d="${mp.path}" fill="#f1e3b5"/></svg><div class="mc-t"><small>القمر الليلة</small><h2>${mp.name}</h2><p>مضيء ${lat(Math.round(mp.illum * 100))}٪ · العمر ${lat(Math.round(mp.age))} يومًا · يبعد ${lat(Math.round(mp.dist / 100) * 100)} كم</p><p class="mc-n">قيم تقريبية محسوبة فلكيًا لهذه اللحظة، والعمر تقريبي بنحو نصف يوم.</p></div></section>
  <div class="card" style="margin-top:14px"><div class="top" style="margin-bottom:10px"><button class="icon-btn" data-c="${nextMonth(start).toISOString()}" aria-label="الشهر التالي">${icon('back')}</button><div style="text-align:center"><b>${MONTHS[h.m - 1]} ${nf(h.y).replace(/[٬,]/g, "")}</b><br><small class="sub">${g.format(start)} - ${g.format(days[days.length - 1])}</small></div><button class="icon-btn" data-c="${prevMonth(start).toISOString()}" aria-label="الشهر السابق">${icon('fwd')}</button></div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">${wd.map((w) => `<small class="sub">${w}</small>`).join('')}${'<span></span>'.repeat(lead)}${days.map((d) => { const hd = hij(d), e = ev(hd.m, hd.d).length; return `<div style="padding:6px 0;border-radius:10px;${d.toDateString() === today ? 'background:var(--primary);color:var(--on-primary)' : e ? 'border:1px solid var(--gold)' : ''}"><b>${nf(hd.d)}</b><br><small style="opacity:.7;font-size:.7rem">${nf(d.getDate())}</small></div>`; }).join('')}</div>
  <p class="sub" style="margin-top:10px">التقويم محسوب (أم القرى) وقد يختلف يومًا عن رؤية الهلال في بلدك. المناسبات المعلَّمة تقديرية حتى تثبت الرؤية.</p></div>
  ${evs.length ? `<h2>مناسبات هذا الشهر</h2><div class="list">${evs.map(([d, e]) => `<div class="item"><span class="grow"><b>${e}</b><br><small>${nf(hij(d).d)} ${MONTHS[h.m - 1]} · ${new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }).format(d)} (تقديري)</small></span></div>`).join('')}</div>` : ''}
  <section class="card cadj"><div class="row" style="gap:12px"><span class="wi">${icon('gear')}</span><div style="flex:1"><b>تعديل التاريخ الهجري</b><p class="sub" style="margin:2px 0 0">إن اختلف بدء الشهر في بلدك (رؤية الهلال)</p></div><div class="wstep"><button data-adj="1" aria-label="يوم أكثر">+</button><b class="cadjv">${hoff > 0 ? '+' + nf(hoff) : nf(hoff)}</b><button data-adj="-1" aria-label="يوم أقل">−</button></div></div></section>
  <h2>المناسبات القادمة</h2><p class="sub" style="margin:-6px 4px 10px">اضغط على مناسبة لتعرف موعدها. المواعيد تقديرية حتى تثبت الرؤية.</p><div class="list">${upcoming(8).map((u) => `<a class="item" href="#/calendar/e/${u.i}"><span class="wi">${icon(u.ic)}</span><span class="grow"><b>${u.t}</b><br><small>${nf(u.d)} ${MONTHS[u.m - 1]}</small></span><span class="meta gold">${u.days === 0 ? 'اليوم' : u.days === 1 ? 'غدًا' : 'بعد ' + nf(u.days) + ' يومًا'}</span>${icon('fwd')}</a>`).join('')}</div>
  <h2>تحويل التاريخ</h2><div class="card"><label class="sub" for="g2h">ميلادي إلى هجري</label><input type="text" id="g2h" placeholder="YYYY-MM-DD" inputmode="numeric" dir="ltr"><p id="g2ho" style="margin:8px 0 14px"></p><label class="sub" for="h2g">هجري إلى ميلادي</label><input type="text" id="h2g" placeholder="YYYY-MM-DD (هجري) مثال 1448-06-18" inputmode="numeric" dir="ltr"><p id="h2go" style="margin-top:8px"></p></div>`;
}
const EIC = { 1: 'cal', 3: 'star', 7: 'moon', 8: 'moon', 9: 'moon', 10: 'star', 12: 'sun' };
export function upcoming(n) {
  const t = noon(new Date()), out = [];
  for (let i = 0; i < 400 && out.length < n; i++) { const x = addDays(t, i), h = hij(x); EVENTS.forEach((e, k) => { if (e[0] === h.m && e[1] === h.d) out.push({ i: k, t: e[2], m: e[0], d: e[1], days: i, date: x, ic: EIC[e[0]] || 'star' }); }); }
  return out;
}
export function occasion(k) {
  const { nf, icon } = C, e = EVENTS[+k]; if (!e) return '<div class="card empty">المناسبة غير موجودة.</div>';
  const u = upcoming(40).find((x) => x.i === +k), g = u ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full' }).format(u.date) : '';
  return `<div class="top"><div><a class="sub" href="#/calendar">${icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} التقويم</a><h1>${e[2]}</h1></div></div>
  <section class="wh kh0"><span class="wh-ic">${icon(EIC[e[0]] || 'star')}</span><h2>${nf(e[1])} ${MONTHS[e[0] - 1]}</h2>${u ? `<p>${u.days === 0 ? 'اليوم' : u.days === 1 ? 'غدًا' : 'بعد ' + nf(u.days) + ' يومًا'} · ${g} (تقديري)</p>` : ''}</section>
  <p class="sub" style="margin:12px 4px">الموعد محسوب بتقويم أم القرى ويختلف يومًا عن رؤية الهلال في بلدك. لا نذكر فضلًا أو عملًا مخصوصًا لهذه المناسبة إلا بعد توثيقه من مصدر موثوق، فما لم يثبت لا نضيفه.</p>`;
}
export function bindCalendar() {
  document.querySelectorAll('[data-adj]').forEach((b) => b.onclick = () => { const v = Math.max(-2, Math.min(2, (C.DB.get('hoff', 0) || 0) + (+b.dataset.adj))); C.DB.set('hoff', v); C.route(); });
  document.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { C.DB.set('_cal', b.dataset.c); C.route(); });
  const { nf } = C;
  document.getElementById('g2h').oninput = (e) => { const m = e.target.value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), o = document.getElementById('g2ho'); if (!m) { o.textContent = ''; return; } const d = new Date(+m[1], m[2] - 1, +m[3], 12); if (isNaN(d) || d.getMonth() !== m[2] - 1) { o.textContent = 'تاريخ غير صالح'; return; } const h = hij(d); o.textContent = `${nf(h.d)} ${MONTHS[h.m - 1]} ${nf(h.y).replace(/[٬,]/g, "")} هـ`; };
  document.getElementById('h2g').oninput = (e) => { const m = e.target.value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), o = document.getElementById('h2go'); if (!m) { o.textContent = ''; return; } const [y, mo, d] = [+m[1], +m[2], +m[3]]; if (y < 1300 || y > 1600 || mo < 1 || mo > 12 || d < 1 || d > 30) { o.textContent = 'التاريخ خارج النطاق المدعوم (١٣٠٠ إلى ١٦٠٠ هـ)'; return; }
    let x = noon(new Date(Math.round(622 + (y - 1) * 0.970229 + (mo - 1) * 0.0808 ), 0, 1)); x = addDays(x, Math.round((mo - 1) * 29.53 + d + 10)); let n = 0; const key = (h) => h.y * 10000 + h.m * 100 + h.d, t = y * 10000 + mo * 100 + d;
    while (key(hij(x)) !== t && n < 800) { x = addDays(x, key(hij(x)) < t ? 1 : -1); n++; if (key(hij(x)) > t && key(hij(addDays(x, -1))) < t) break; }
    o.textContent = key(hij(x)) === t ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full' }).format(x) : 'لا يوجد هذا اليوم في التقويم'; };
}

export function nextEvent() {
  const t = noon(new Date()); for (let i = 0; i < 400; i++) { const x = addDays(t, i), h = hij(x), e = ev(h.m, h.d); if (e.length) return { label: e[0], days: i, date: x }; } return null;
}
export function todayParts() { const h = hij(new Date()); return { d: h.d, month: MONTHS[h.m - 1], y: h.y }; }

export function moon(d = new Date()) {
  const SYN = 29.530588853, jd = d.getTime() / 864e5 + 2440587.5, age = (((jd - 2451550.26) % SYN) + SYN) % SYN, ph = age / SYN, illum = (1 - Math.cos(2 * Math.PI * ph)) / 2;
  const names = ['محاق (قمر جديد)', 'هلال متزايد', 'تربيع أول', 'أحدب متزايد', 'بدر', 'أحدب متناقص', 'تربيع أخير', 'هلال متناقص'];
  const name = names[Math.floor(ph * 8 + .5) % 8];
  // lit part: right side lit while waxing (northern view), left while waning; terminator is an ellipse
  const k = Math.cos(2 * Math.PI * ph), rx = Math.abs(k) * 20, waxing = ph < .5, R = 20, cx = 24, cy = 24;
  const sweepOuter = waxing ? 1 : 0, crescent = k > 0; // k>0: less than half lit
  const path = `M${cx} ${cy - R} A${R} ${R} 0 0 ${sweepOuter} ${cx} ${cy + R} A${rx.toFixed(2)} ${R} 0 0 ${(crescent ? sweepOuter ? 0 : 1 : sweepOuter) } ${cx} ${cy - R}Z`;
  const T = (jd - 2451545) / 36525, rad = Math.PI / 180, D = (297.8501921 + 445267.1114034 * T) * rad, M = (357.5291092 + 35999.0502909 * T) * rad, Mp = (134.9633964 + 477198.8675055 * T) * rad;
  const dist = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp) - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp) + 48.888 * Math.cos(M) + 246.158 * Math.cos(2 * D - 2 * Mp) - 152.138 * Math.cos(2 * D - M - Mp) - 170.733 * Math.cos(2 * D + Mp) - 204.586 * Math.cos(2 * D - M) - 129.62 * Math.cos(Mp - M) + 108.743 * Math.cos(D) + 104.755 * Math.cos(Mp + M);
  return { age, illum, name, path, dist };
}

export function hijriLabel(d) { const h = hij(d); return `${C.nf(h.d)} ${MONTHS[h.m - 1]} ${C.nf(h.y).replace(/[٬,]/g, '')}`; }
