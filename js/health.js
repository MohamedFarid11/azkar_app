// Notification health screen + test buttons (Settings). Android APK shows real system state; the browser shows what it can.
import * as Native from './native.js';
import * as Prayer from './prayer.js';
let C;
export function init(ctx) { C = ctx; }
const IMP = (i) => (i >= 4 ? 'عالية: تظهر فوق الشاشة مع صوت' : i === 3 ? 'متوسطة: صوت بدون ظهور منبثق' : i === 2 ? 'منخفضة: بدون صوت' : i === 1 ? 'دنيا: صامتة' : 'مغلقة');
const row = (ok, title, sub, btn) => `<div class="item" style="flex-wrap:wrap;gap:8px"><span class="chip" style="min-width:34px;text-align:center;${ok ? '' : 'background:#b4530922;color:#b45309'}">${ok ? '✓' : '!'}</span><span class="grow"><b>${title}</b><br><small class="sub">${sub}</small></span>${btn ? `<div style="flex-basis:100%;display:flex;gap:8px;flex-wrap:wrap">${btn}</div>` : ''}</div>`;
let H = null;
export function view() {
  const { esc } = C;
  return `<div class="top"><div><h1>صحة الإشعارات</h1><p class="sub">تأكد أن التنبيه يصلك في وقته مثل أي إشعار عادي</p></div></div>
  <div class="card"><b>تجربة الآن</b><p class="sub" style="margin:4px 0 10px">تستخدم نفس القناة والصوت المختار للأذان (${esc(Prayer.SOUNDS.find((s) => s[0] === Prayer.soundId())[1])}).</p>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="t-now">إشعار الآن</button><button class="btn ghost" id="t-min">إشعار بعد دقيقة</button></div><p class="sub" id="t-msg" style="margin-top:8px"></p>
  <p class="sub" style="margin-top:4px">لتجربة الدقيقة: اقفل الشاشة أو اخرج من التطبيق وانتظر. هذا يختبر التنبيه والتطبيق مغلق.</p></div>
  <h2>الفحص</h2><div class="list" id="hl"><div class="item">جارٍ الفحص...</div></div>
  <div id="hch"></div>`;
}
async function render() {
  const el = document.getElementById('hl'); if (!el) return;
  const { esc, nf } = C;
  if (!Native.on) {
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    el.innerHTML = row(perm === 'granted', 'إذن الإشعارات في المتصفح', perm === 'granted' ? 'مفعّل' : perm === 'denied' ? 'مرفوض، فعّله من إعدادات الموقع في المتصفح' : perm === 'unsupported' ? 'المتصفح لا يدعم الإشعارات' : 'لم يُطلب بعد', perm === 'default' ? '<button class="btn sm" id="h-perm">السماح</button>' : '')
      + row(false, 'التنبيه والتطبيق مغلق', 'المتصفح لا يضمن إشعارًا بصوت الأذان والصفحة مغلقة. لهذا الغرض ثبّت تطبيق الأندرويد.', '');
    document.getElementById('h-perm')?.addEventListener('click', async () => { await Notification.requestPermission(); render(); });
    return;
  }
  H = await Native.health(); const pend = await Native.pending(), en = await Native.enabled();
  if (!H) { el.innerHTML = row(false, 'تعذّر قراءة حالة النظام', 'أعد فتح التطبيق', ''); return; }
  const nxt = pend.length ? pend.map((p) => +new Date(p.schedule?.at || 0)).filter((x) => x > Date.now()).sort((a, b) => a - b)[0] : 0;
  const tf = (t) => new Intl.DateTimeFormat('ar-EG', { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(t));
  const btn = (id, l, cls = 'btn sm') => `<button class="${cls}" id="${id}">${l}</button>`;
  el.innerHTML =
    row(en && H.notificationsEnabled, 'إذن الإشعارات', en && H.notificationsEnabled ? 'مفعّل' : 'مغلق: لن يصلك أي تنبيه', en && H.notificationsEnabled ? '' : btn('h-perm', 'تفعيل'))
    + row(H.exactAlarm, 'المنبّه الدقيق (يوقظ الجهاز وقت الصلاة بالثانية)', H.exactAlarm ? 'مفعّل' : 'مغلق: قد يتأخر التنبيه عدة دقائق', H.exactAlarm ? '' : btn('h-exact', 'فتح الإعداد'))
    + row(H.ignoringBattery, 'تحسين البطارية', H.ignoringBattery ? 'التطبيق مستثنى من توفير البطارية' : 'التطبيق خاضع لتوفير البطارية وقد يؤخر التنبيهات. الأفضل السماح له بالعمل بدون قيود.', H.ignoringBattery ? '' : btn('h-batt', 'السماح بدون قيود') + btn('h-battset', 'إعدادات البطارية', 'btn sm ghost'))
    + row(!H.backgroundRestricted, 'قيود الخلفية', H.backgroundRestricted ? 'مفعّلة من النظام: التنبيه قد لا يعمل. أزلها من معلومات التطبيق > البطارية.' : 'لا توجد قيود', H.backgroundRestricted ? btn('h-info', 'معلومات التطبيق') : '')
    + row(H.interruptionFilter === undefined || H.interruptionFilter <= 1, 'وضع عدم الإزعاج', H.interruptionFilter > 1 ? 'مفعّل الآن وقد يكتم صوت الأذان' : 'غير مفعّل', '')
    + row(pend.length > 0, 'التنبيهات المجدولة', pend.length ? `${nf(pend.length)} تنبيه. التالي: ${nxt ? tf(nxt) : '-'}` : 'لا توجد تنبيهات مجدولة. فعّل التنبيهات من الصلاة > التنبيهات وحدد المدينة.', '')
    + `<div class="item"><span class="grow"><small class="sub">الجهاز: ${esc(H.maker || '')} ${esc(H.model || '')} · أندرويد ${nf(H.sdk)}${/xiaomi|redmi|poco|huawei|honor|oppo|realme|vivo|oneplus|samsung/i.test(H.maker || '') ? '<br>أجهزة ' + esc(H.maker) + ' لها إعدادات إضافية للتشغيل التلقائي وإيقاف التطبيقات في الخلفية. فعّل "التشغيل التلقائي" وامنع التطبيق من الإغلاق التلقائي إن وُجد الخيار. لا يمكن لأي تطبيق فحص ذلك.' : ''}</small></span></div>`;
  const ch = (H.channels || []).filter((c) => /^azkari_/.test(c.id));
  document.getElementById('hch').innerHTML = `<h2>قنوات الإشعارات</h2><div class="list">${ch.map((c) => row(c.importance >= 4 && (c.hasSound || !/prayer_adhan/.test(c.id)), esc(c.name), `${IMP(c.importance)}${/prayer_adhan/.test(c.id) ? (c.hasSound ? ' · صوت الأذان مفعّل' : ' · الصوت مكتوم') : ''}`, `<button class="btn sm ghost" data-ch="${esc(c.id)}">إعدادات</button>`)).join('')}</div><p class="sub" style="margin-top:8px">إن غيّرت أهمية قناة من النظام فهي التي تُطبَّق. اجعلها "عالية" ليظهر التنبيه فوق الشاشة.</p>`;
  const $ = (id) => document.getElementById(id);
  $('h-perm')?.addEventListener('click', async () => { const ok = await Native.requestPerm(); if (!ok) await Native.openSetting('openAppNotifications'); Prayer.schedule(); setTimeout(render, 600); });
  $('h-exact')?.addEventListener('click', () => Native.openExactSetting());
  $('h-batt')?.addEventListener('click', () => Native.openSetting('requestIgnoreBattery'));
  $('h-battset')?.addEventListener('click', () => Native.openSetting('openBatterySettings'));
  $('h-info')?.addEventListener('click', () => Native.openSetting('openAppInfo'));
  document.querySelectorAll('[data-ch]').forEach((b) => b.onclick = () => Native.openSetting('openChannel', b.dataset.ch));
}
export function bind() {
  const msg = document.getElementById('t-msg'), snd = Prayer.soundId(), title = 'تجربة تنبيه الأذان', body = 'إن ظهر هذا الإشعار وسمعت الصوت فالتنبيهات تعمل';
  const run = async (sec) => {
    if (Native.on) {
      if (!(await Native.enabled())) { if (!(await Native.requestPerm())) { msg.textContent = 'الإشعارات مغلقة. فعّلها أولًا من الفحص بالأسفل.'; return; } }
      const nt = Prayer.notifText('asr', 0, new Date()), ok = await Native.test(sec, snd, nt.title, nt.body, nt.large, 'تجربة التنبيه'); msg.textContent = ok ? (sec > 5 ? 'سيصلك إشعار بعد دقيقة. اقفل الشاشة وانتظر.' : 'أُرسل. انتظر ثانيتين.') : 'تعذّر جدولة الإشعار.'; return;
    }
    if (!('Notification' in window)) { msg.textContent = 'المتصفح لا يدعم الإشعارات.'; return; }
    if (Notification.permission === 'default') await Notification.requestPermission();
    if (Notification.permission !== 'granted') { msg.textContent = 'إذن الإشعارات غير مفعّل في المتصفح.'; return; }
    msg.textContent = sec > 5 ? 'سيصلك إشعار بعد دقيقة (يجب إبقاء التطبيق مفتوحًا في المتصفح).' : 'أُرسل.';
    setTimeout(async () => { const reg = await navigator.serviceWorker?.getRegistration(); const o = { body, icon: 'icons/icon-192.png', lang: 'ar', dir: 'rtl', tag: 'test' }; reg ? reg.showNotification(title, o) : new Notification(title, o); Prayer.playSound(snd); }, sec * 1000);
  };
  document.getElementById('t-now').onclick = () => run(2);
  document.getElementById('t-min').onclick = () => run(60);
  render();
  const vis = () => { if (document.visibilityState === 'visible') render(); };
  document.addEventListener('visibilitychange', vis);
  const iv = setInterval(() => { if (!document.getElementById('hl')) { clearInterval(iv); document.removeEventListener('visibilitychange', vis); } }, 5000);
}
