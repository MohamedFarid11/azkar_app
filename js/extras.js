import * as Native from './native.js';
// Duas hub, collections/notes, reminders, goals.
let C;
export function init(ctx) { C = ctx; }
const GROUPS = [['الصباح والمساء والنوم', ['morning', 'evening', 'sleep', 'wake']], ['الهم والحزن والكرب', ['distress', 'karb']], ['الاستغفار والصلاة على النبي ﷺ', ['istighfar', 'salawat']], ['السفر والطعام والمنزل', ['travel', 'food', 'home-in', 'home-out', 'mosque', 'wudu']], ['الحماية والرقية', ['ruqyah']], ['أدعية متنوعة', ['misc', 'tasbeeh-list']]];
export function duas() {
  const { esc, nf, icon } = C, cats = Object.fromEntries(C.DATA.categories.map((c) => [c.id, c]));
  return `<div class="top"><div><h1>الأدعية</h1></div></div><div class="list"><a class="item" href="#/duas/quran">${icon('quran')}<span class="grow"><b>أدعية من القرآن الكريم</b><br><small>نص الآيات مع مواضعها</small></span>${icon('fwd')}</a></div>` + GROUPS.map(([t, ids]) => `<h2>${t}</h2><div class="list">${ids.map((id) => `<a class="item" href="#/adhkar/${id}">${icon(cats[id].icon)}<span class="grow"><b>${esc(cats[id].title)}</b><br><small>${nf(cats[id].count)} · ${esc(cats[id].description)}</small></span>${icon('fwd')}</a>`).join('')}</div>`).join('');
}
/* collections + notes */
export const cols = () => C.DB.get('cols', {});
export const note = (id) => C.DB.get('note:' + id, '');
export function openNote(id, done) {
  const d = document.getElementById('dlg'), { esc, toast } = C;
  d.innerHTML = `<h2 style="margin:0 0 8px">مذكرتي</h2><textarea id="nt" maxlength="1000" rows="5" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--surface);color:var(--text);font:inherit">${esc(note(id))}</textarea><div class="acts"><button class="btn ghost sm" value="x">إلغاء</button><button class="btn sm" value="ok">حفظ</button></div>`;
  d.onclick = (e) => { const v = e.target.value; if (!v) return; if (v === 'ok') { const t = document.getElementById('nt').value.trim().slice(0, 1000); t ? C.DB.set('note:' + id, t) : C.DB.del('note:' + id); toast('تم الحفظ'); } d.close(); done?.(); };
  d.showModal();
}
export function openCollections(id, done) {
  const d = document.getElementById('dlg'), { esc } = C, c = cols();
  d.innerHTML = `<h2 style="margin:0 0 8px">المجموعات</h2><div class="list">${Object.keys(c).map((k) => `<button class="item" data-k="${esc(k)}"><span class="grow" style="text-align:start">${esc(k)}</span><b>${c[k].includes(id) ? '✓' : '+'}</b></button>`).join('') || '<p class="sub">لا مجموعات بعد.</p>'}</div><div class="row" style="margin-top:12px"><input type="text" id="nc" maxlength="30" placeholder="مجموعة جديدة"><button class="btn sm" id="ncb">إنشاء</button></div><div class="acts"><button class="btn ghost sm" value="x">إغلاق</button></div>`;
  d.onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { const n = cols(); n[k] = n[k].includes(id) ? n[k].filter((x) => x !== id) : [...n[k], id]; C.DB.set('cols', n); if (!C.DB.get('fav', []).includes(id)) C.DB.set('fav', [...C.DB.get('fav', []), id]); d.close(); done?.(); return; }
    if (e.target.id === 'ncb') { const nm = document.getElementById('nc').value.trim().slice(0, 30); if (!nm) return; const n = cols(); if (!n[nm]) n[nm] = []; C.DB.set('cols', n); d.close(); openCollections(id, done); return; }
    if (e.target.value === 'x') { d.close(); done?.(); } };
  d.showModal();
}
export function favorites(filter = '', q = '') {
  const { esc, nf, icon, DATA } = C, c = cols(), all = C.DB.get('fav', []);
  let ids = filter && c[filter] ? c[filter] : all; const n = (s) => C.norm(s);
  let items = ids.map((id) => DATA.items.find((i) => i.id === id)).filter(Boolean);
  if (q) items = items.filter((i) => n(i.arabicText).includes(n(q)) || n(note(i.id)).includes(n(q)));
  return `<div class="top"><h1>المفضلة</h1></div>
  <input type="search" id="fq" placeholder="ابحث في المفضلة والمذكرات" value="${esc(q)}" aria-label="بحث">
  <div class="chips" style="margin:12px 0;justify-content:flex-start"><a class="chip" href="#/favorites" aria-pressed="${!filter}">الكل (${nf(all.length)})</a>${Object.keys(c).map((k) => `<a class="chip" href="#/favorites/${encodeURIComponent(k)}" aria-pressed="${filter === k}">${esc(k)} (${nf(c[k].length)})</a>`).join('')}</div>
  ${items.length ? `<div class="list">${items.map((i) => `<div class="item" style="align-items:flex-start"><a class="grow" href="#/adhkar/${i.categoryId}/${i.order - 1}">${esc(i.arabicText.slice(0, 110))}…<br><small>${esc(DATA.categories.find((x) => x.id === i.categoryId).title)}</small>${note(i.id) ? `<div class="virtue" style="margin-top:8px"><b>مذكرتي:</b> ${esc(note(i.id))}</div>` : ''}</a><button class="icon-btn" data-rm="${i.id}" aria-label="إزالة">✕</button></div>`).join('')}</div>` : `<div class="card empty">${icon('fav').replace('<svg', '<svg style="width:40px;height:40px;color:var(--gold)"')}<p style="margin-top:8px">لا شيء هنا بعد. اضغط على النجمة في أي ذكر لحفظه.</p></div>`}
  ${filter && c[filter] ? `<button class="btn ghost sm" id="delcol" style="margin-top:14px">حذف المجموعة "${esc(filter)}"</button>` : ''}`;
}
export function bindFavorites(filter) {
  const q = document.getElementById('fq'); q.onchange = () => { C.DB.set('_fq', q.value); C.route(); };
  document.querySelectorAll('[data-rm]').forEach((b) => b.onclick = async () => { if (await C.confirmBox('إزالة', 'ستُزال من المفضلة وكل المجموعات. المذكرة تبقى.', 'إزالة')) { const id = b.dataset.rm; C.DB.set('fav', C.DB.get('fav', []).filter((x) => x !== id)); const c = cols(); Object.keys(c).forEach((k) => c[k] = c[k].filter((x) => x !== id)); C.DB.set('cols', c); C.route(); } });
  document.getElementById('delcol')?.addEventListener('click', async () => { if (await C.confirmBox('حذف المجموعة', 'تُحذف المجموعة فقط وتبقى الأذكار في المفضلة.', 'حذف')) { const c = cols(); delete c[filter]; C.DB.set('cols', c); location.hash = '#/favorites'; } });
}
/* reminders (only fire while the app is open or installed and running; no server push) */
const DEF = [{ id: 'morning', label: 'أذكار الصباح', t: '06:00', on: false, link: '/adhkar/morning' }, { id: 'evening', label: 'أذكار المساء', t: '17:30', on: false, link: '/adhkar/evening' }, { id: 'sleep', label: 'أذكار النوم', t: '22:30', on: false, link: '/adhkar/sleep' }, { id: 'salawat', label: 'الصلاة على النبي ﷺ', t: '12:00', on: false, link: '/tasbeeh' }];
export const rems = () => { const s = C.DB.get('rem', []); return [...DEF.map((d) => ({ ...d, ...(s.find((x) => x.id === d.id) || {}) })), ...s.filter((x) => x.custom)]; };
const saveRems = (l) => C.DB.set('rem', l);
export function reminders() {
  const { esc } = C, perm = 'Notification' in window ? Notification.permission : 'unsupported', ios = /iphone|ipad/i.test(navigator.userAgent);
  return `<div class="top"><div><h1>التذكيرات</h1><p class="sub">تنبيه بالأذكار في أوقات تختارها</p></div></div>
  <div class="card"><b>الإذن: ${perm === 'granted' ? 'مفعّل' : perm === 'denied' ? 'مرفوض (فعّله من إعدادات المتصفح)' : perm === 'unsupported' ? 'غير مدعوم في هذا المتصفح' : 'لم يُطلب بعد'}</b>${perm === 'default' ? '<br><button class="btn sm" id="perm" style="margin-top:10px">السماح بالتنبيهات</button>' : ''}
  ${Native.on ? '<p class="sub" style="margin-top:10px">تُجدول التنبيهات لـ ١٤ يومًا، افتح التطبيق كل أسبوعين.</p>' : `<p class="sub" style="margin-top:10px">التنبيه في المتصفح يعمل والتطبيق مفتوح فقط. الكامل في نسخة أندرويد.</p>`}</p></div>
  <div class="list" style="margin-top:14px">${rems().map((r) => `<div class="item"><span class="grow"><b>${esc(r.label)}</b></span><input type="time" data-t="${r.id}" value="${r.t}" style="width:110px;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--text);padding:0 8px" aria-label="وقت ${esc(r.label)}"><button class="chip" data-on="${r.id}" aria-pressed="${r.on}">${r.on ? 'يعمل' : 'متوقف'}</button>${r.custom ? `<button class="icon-btn" data-del="${r.id}" aria-label="حذف">✕</button>` : ''}</div>`).join('')}</div>
  <h2>تذكير مخصص</h2><div class="row"><input type="text" id="rl" maxlength="40" placeholder="مثال: ورد الاستغفار"><button class="btn sm" id="radd">إضافة</button></div>`;
}
export function bindReminders() {
  document.getElementById('perm')?.addEventListener('click', async () => { await Notification.requestPermission(); schedule(); C.route(); });
  const upd = (id, patch) => saveRems(rems().map((r) => r.id === id ? { ...r, ...patch } : r));
  document.querySelectorAll('[data-t]').forEach((i) => i.onchange = () => { upd(i.dataset.t, { t: i.value || '06:00' }); schedule(); });
  document.querySelectorAll('[data-on]').forEach((b) => b.onclick = async () => { const r = rems().find((x) => x.id === b.dataset.on); if (!r.on && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); upd(r.id, { on: !r.on }); schedule(); C.route(); });
  document.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { saveRems(rems().filter((r) => r.id !== b.dataset.del)); schedule(); C.route(); });
  document.getElementById('radd').onclick = () => { const l = document.getElementById('rl').value.trim().slice(0, 40); if (!l) return; saveRems([...rems(), { id: 'c' + Date.now(), label: l, t: '08:00', on: true, custom: true, link: '/tasbeeh' }]); schedule(); C.route(); };
}
let timers = [];
export function schedule() {
  timers.forEach(clearTimeout); timers = [];
  if (Native.on) {
    const items = []; rems().filter((r) => r.on).forEach((r, idx) => { const [h, m] = r.t.split(':').map(Number); for (let dOff = 0; dOff < 14; dOff++) { const at = new Date(); at.setDate(at.getDate() + dOff); at.setHours(h, m, 0, 0); if (at <= new Date()) continue; items.push({ id: 5000 + idx * 20 + dOff, title: r.label, body: 'حان وقت التذكير', at, link: r.link || '/' }); } });
    Native.replace('rem', items); return;
  }
  rems().filter((r) => r.on).forEach((r) => {
    const [h, m] = r.t.split(':').map(Number), at = new Date(); at.setHours(h, m, 0, 0); if (at <= Date.now()) at.setDate(at.getDate() + 1);
    const ms = at - Date.now(); if (ms > 2147000000) return;
    timers.push(setTimeout(async () => {
      if ('Notification' in window && Notification.permission === 'granted') { const reg = await navigator.serviceWorker?.getRegistration(); const o = { body: 'حان وقت التذكير', icon: 'icons/icon-192.png', tag: r.id, lang: 'ar', dir: 'rtl', data: { link: r.link } }; reg ? reg.showNotification(r.label, o) : new Notification(r.label, o); }
      else C.toast('تذكير: ' + r.label);
      schedule();
    }, ms));
  });
}

export function quranDuas() {
  return `<div class="top"><div><a class="sub" href="#/duas">الأدعية</a><h1>أدعية من القرآن</h1><p class="sub">نص الآيات من المصحف داخل التطبيق</p></div></div><div id="qd" class="list"><p class="sub">جارٍ التحميل…</p></div><p class="sub" style="margin:10px 4px">المصدر: قائمة مراجعة المواضع في <a href="#/sources">المصادر</a></p>`;
}
export async function bindQuranDuas() {
  const { esc, nf, toast } = C, box = document.getElementById('qd');
  try {
    const L = await (await fetch('data/duas-quran.json')).json();
    box.innerHTML = L.map((d, i) => `<div class="card qd"><p class="qdt" dir="rtl">${esc(d.t)}</p><div class="row" style="justify-content:space-between"><a class="pill" href="#/quran/s/${d.s}/${d.a}">${esc(d.n)} · ${nf(d.a)}${d.b > d.a ? '-' + nf(d.b) : ''}</a><button class="btn ghost sm" data-i="${i}">نسخ</button></div></div>`).join('');
    box.onclick = async (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const d = L[+b.dataset.i]; try { await navigator.clipboard.writeText(`${d.t}\n[${d.n}: ${d.a}${d.b > d.a ? '-' + d.b : ''}]\nمن تطبيق سكينة`); toast('تم النسخ'); } catch { toast('تعذّر النسخ'); } };
  } catch { box.innerHTML = '<p class="sub">تعذّر التحميل.</p>'; }
}

const KAABA = 'https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live';
export function radio() {
  const { icon } = C;
  return `<div class="top"><div><h1>الإذاعة والحرم</h1><p class="sub">البث يحتاج إنترنت</p></div></div>
  <div class="list"><a class="item" href="${KAABA}" target="_blank" rel="noopener noreferrer">${icon('quran')}<span class="grow"><b>الكعبة المشرفة مباشر</b><br><small>قناة القرآن الكريم، يفتح في يوتيوب</small></span>${icon('fwd')}</a></div>
  <p class="sub" id="rst" role="status" style="margin:12px 4px">اختر إذاعة للاستماع</p><div id="rl"></div>`;
}
export async function bindRadio() {
  const { esc, toast } = C, box = document.getElementById('rl'), st = document.getElementById('rst'); let au = null, cur = null;
  let L; try { L = await (await fetch('data/radio.json')).json(); } catch { box.innerHTML = '<p class="sub">تعذّر التحميل.</p>'; return; }
  const groups = [...new Set(L.map((x) => x.g))];
  box.innerHTML = groups.map((g) => `<h2>${g}</h2><div class="list">${L.map((x, i) => [x, i]).filter(([x]) => x.g === g).map(([x, i]) => `<button class="item rd" data-i="${i}" aria-pressed="false"><span class="rd-p" aria-hidden="true">▶</span><span class="grow" style="text-align:start"><b>${esc(x.n)}</b></span></button>`).join('')}</div>`).join('') + '<p class="sub" style="margin:12px 4px"><a href="#/sources">المصادر والرخص</a></p>';
  const reset = () => box.querySelectorAll('.rd').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.querySelector('.rd-p').textContent = '▶'; });
  box.onclick = (e) => { const b = e.target.closest('.rd'); if (!b) return; const i = +b.dataset.i;
    if (cur === i && au && !au.paused) { au.pause(); au.src = ''; au = null; cur = null; reset(); st.textContent = 'تم الإيقاف'; return; }
    if (au) { au.pause(); au.src = ''; } reset(); cur = i; au = new Audio(); au.preload = 'none'; au.src = L[i].u;
    b.setAttribute('aria-pressed', 'true'); b.querySelector('.rd-p').textContent = '❚❚'; st.textContent = 'جارٍ الاتصال…';
    au.onplaying = () => { st.textContent = 'يُبث الآن: ' + L[i].n; };
    au.onwaiting = () => { st.textContent = 'جارٍ التحميل…'; };
    au.onerror = () => { reset(); cur = null; st.textContent = 'تعذّر البث. تحقق من الاتصال أو جرّب إذاعة أخرى.'; toast('تعذّر البث'); };
    au.play().catch(() => { reset(); cur = null; st.textContent = 'تعذّر البث. تحقق من الاتصال أو جرّب إذاعة أخرى.'; }); };
  window.addEventListener('hashchange', () => { if (au) { au.pause(); au.src = ''; au = null; } }, { once: true });
}
