import { FIREBASE } from './fbconfig.js';
let C, fb = null, user = null, busy = false, timer = 0, applying = false;
const V = '10.12.2', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
// only these keys leave the device. Location, prayer log, family tracker, adhan sound and reminders stay local.
const SYNC = /^(fav|cols|note:.+|q:bm|q:last|qn:.+|kh|khh|wg|wp:.+|mz|hc|mc|hq|q:hide|theme|fs|fr|fu|photo|haptic|trate|rauto|tsb:.+|tot:.+|c:.+|qr:.+|qu|lh)$/;
const TK = 'azsync:t', LK = 'azsync:last';
const T = () => { try { return JSON.parse(localStorage.getItem(TK) || '{}'); } catch { return {}; } };
const setT = (t) => { try { localStorage.setItem(TK, JSON.stringify(t)); } catch {} };
export const enabled = !!FIREBASE;
export const firstRun = () => enabled && !localStorage.getItem('azsync:seen');
export const init = (c) => {
  C = c; if (!enabled) return;
  C.DB.setHook((k, del) => { if (applying || !SYNC.test(k)) return; const t = T(); t[k] = Date.now(); setT(t); if (del) { const d = JSON.parse(localStorage.getItem('azsync:del') || '[]'); if (!d.includes(k)) d.push(k); localStorage.setItem('azsync:del', JSON.stringify(d)); } schedule(); });
  if (localStorage.getItem('azsync:on') === '1') boot();
};
async function sdk() {
  if (fb) return fb;
  const [a, au, fs] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const app = a.initializeApp(FIREBASE);
  fb = { au, fs, auth: au.getAuth(app), db: fs.getFirestore(app) };
  fb.au.onAuthStateChanged(fb.auth, (u) => { user = u; if (u && /#\/welcome/.test(location.hash) && (u.emailVerified || u.providerData.some((p) => p.providerId === 'google.com'))) location.hash = '#/'; if (u && (u.emailVerified || u.providerData.some((p) => p.providerId === 'google.com'))) sync(); C.route(); });
  return fb;
}
const CONT = { url: 'https://sakinamuslim.github.io/#/' };
const boot = () => sdk().catch(() => {});
const ok = () => user && (user.emailVerified || user.providerData.some((p) => p.providerId === 'google.com'));
function schedule() { if (!ok() || !navigator.onLine) return; clearTimeout(timer); timer = setTimeout(sync, 5000); }
export async function sync(manual) {
  if (busy || !ok()) return; busy = true;
  try {
    const { fs, db } = fb, ref = fs.doc(db, 'users', user.uid), snap = await fs.getDoc(ref);
    let remote = {}; if (snap.exists()) { try { remote = JSON.parse(snap.data().blob || '{}'); } catch {} }
    const t = T(), dels = JSON.parse(localStorage.getItem('azsync:del') || '[]'), out = { ...remote }; let pulled = 0;
    const keys = new Set([...C.DB.keys().filter((k) => SYNC.test(k)), ...Object.keys(remote).filter((k) => SYNC.test(k)), ...dels]);
    applying = true;
    for (const k of keys) {
      const r = remote[k], lt = t[k] || 0, has = C.DB.keys().includes(k);
      if (r && r.t > lt) { if (r.v === null) { if (has) C.DB.del(k); } else C.DB.set(k, r.v); t[k] = r.t; pulled++; }
      else if (has && lt > (r ? r.t : -1)) out[k] = { v: C.DB.get(k), t: lt };
      else if (has && !r) { t[k] = t[k] || 1; out[k] = { v: C.DB.get(k), t: t[k] }; }
      else if (!has && dels.includes(k) && (!r || lt > r.t)) out[k] = { v: null, t: lt };
    }
    applying = false; setT(t); localStorage.removeItem('azsync:del');
    const blob = JSON.stringify(out); if (blob.length > 900000) throw new Error('size');
    await fs.setDoc(ref, { blob, updated: Date.now() });
    localStorage.setItem(LK, String(Date.now()));
    if (pulled) C.route();
    if (manual) { C.toast('تمت المزامنة'); C.route(); }
  } catch (e) { applying = false; if (manual) C.toast(e.message === 'size' ? 'البيانات أكبر من الحد المسموح للمزامنة' : 'تعذّرت المزامنة، تحقق من الاتصال'); }
  busy = false;
}
const isNative = () => !!window.Capacitor?.isNativePlatform?.();
const MSG = { 'auth/invalid-credential': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/email-already-in-use': 'هذا الإيميل مسجّل بالفعل، جرّب تسجيل الدخول', 'auth/weak-password': 'كلمة المرور ضعيفة (٦ أحرف على الأقل)', 'auth/invalid-email': 'صيغة الإيميل غير صحيحة', 'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت', 'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة', 'native/no-token': 'تعذّر الدخول بجوجل، تأكد من إضافة بصمة التطبيق في Firebase', 'auth/popup-closed-by-user': 'تم إغلاق نافذة جوجل', 'auth/missing-email': 'اكتب الإيميل', 'auth/missing-password': 'اكتب كلمة المرور', 'auth/user-not-found': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/wrong-password': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/user-disabled': 'هذا الحساب موقوف', 'auth/unauthorized-domain': 'هذا العنوان غير مصرّح له في إعدادات الحساب', 'auth/operation-not-allowed': 'هذه الطريقة غير مفعّلة', 'auth/popup-blocked': 'المتصفح منع نافذة جوجل، اسمح بالنوافذ المنبثقة', 'auth/cancelled-popup-request': 'تم إلغاء الطلب', 'auth/account-exists-with-different-credential': 'هذا الإيميل مسجّل بطريقة دخول أخرى', 'auth/requires-recent-login': 'لأمانك، اخرج وادخل من جديد ثم أعد المحاولة' };
const err = (e) => MSG[e.code] || ('حدث خطأ، أعد المحاولة' + (e && e.message ? ' (' + String(e.message).slice(0, 80) + ')' : ''));
export const getUser = () => (ok() ? user : null);
export const avatar = (size = 96) => { const ph = C.DB.get('photo', ''), nm = (C.DB.get('name', '') || '').trim(); return ph ? `<img class="av" src="${ph}" width="${size}" height="${size}" alt="">` : `<span class="av ph" style="width:${size}px;height:${size}px;font-size:${size * 0.42}px">${nm ? C.esc(nm[0]) : C.icon('user')}</span>`; };
export function card() {
  if (!enabled) return '';
  return `<div class="card acct"><h2>الحساب والمزامنة</h2><p class="sub">${ok() ? C.esc(user.email || '') : 'التطبيق يعمل كاملًا بدون حساب.'}</p><div class="famrow"><a class="chip" href="#/account">فتح صفحة الحساب</a></div></div>`;
}
const LI = (t) => `<li>${C.esc(t)}</li>`;
export function page() {
  const { esc } = C, nm = (C.DB.get('name', '') || '').trim(), last = +localStorage.getItem(LK) || 0, ph = C.DB.get('photo', '');
  const head = `<div class="card acct-head"><button class="avbtn" id="ph-pick" aria-label="اختيار صورة">${avatar(104)}<span class="cam" aria-hidden="true">${C.icon('camera')}</span></button><h2>${nm ? esc(nm) : 'ضيفنا الكريم'}</h2><p class="sub">${user ? 'مسجّل الدخول' : 'تستخدم التطبيق بدون حساب'}</p><p class="sub" style="font-size:.8rem">${ph ? 'اضغط على الصورة لتغييرها أو إزالتها' : 'الصورة اختيارية، اضغط للاختيار، وتُحفظ على جهازك'}</p></div>`;
  let st;
  if (!enabled) st = `<div class="card"><p>الحساب غير مفعّل في هذه النسخة.</p></div>`;
  else if (user && ok()) st = `<div class="card acct"><div class="srow"><b>الحساب</b><span>مسجّل الدخول</span></div><div class="srow"><b>المزامنة</b><span>${last ? 'آخر مرة: ' + esc(new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(last)) : 'لم تتم بعد'}</span></div><div class="famrow"><button class="chip" id="ac-sync">زامن الآن</button><button class="chip" id="ac-out">تسجيل الخروج</button></div><button class="wlink" id="ac-del" style="color:#c0392b">حذف الحساب وبياناتي السحابية</button></div>`;
  else if (user) st = `<div class="card acct"><div class="srow"><b>الحساب</b><span>${esc(user.email || '')}</span></div><p class="sub">أكّد إيميلك من الرسالة التي أرسلناها (قد تكون في الرسائل غير المرغوبة)، ثم اضغط «تحقّقت».</p><div class="famrow"><button class="chip" id="ac-chk">تحقّقت</button><button class="chip" id="ac-resend">أعد الإرسال</button><button class="chip" id="ac-out">تسجيل الخروج</button></div></div>`;
  else st = `<div class="card acct"><div class="srow"><b>الحساب</b><span>بدون حساب</span></div><div class="srow"><b>المزامنة</b><span>متوقفة، بياناتك على هذا الجهاز فقط</span></div><div class="famrow"><a class="chip" href="#/welcome">تسجيل الدخول أو إنشاء حساب</a></div></div>`;
  const priv = `<div class="card"><h3 class="lh2">خصوصيتك أولًا</h3><ul class="ticks">${[
    'الحساب اختياري، والتطبيق يعمل كاملًا بدونه.',
    'اسمك وصورتك يبقيان على جهازك، ولا يُزامَنان إلا إذا سجّلت الدخول.',
    'عند الدخول تُحفظ بياناتك في قاعدة بيانات Google (Firebase) مرتبطة بحسابك فقط.',
    'لا إعلانات ولا أدوات تتبّع.',
    'يمكنك حذف حسابك وبياناتك السحابية في أي وقت من هذه الصفحة.'].map(LI).join('')}</ul></div>`;
  const saved = `<div class="card"><h3 class="lh2">ما الذي يُزامَن عند الدخول</h3><ul class="ticks">${['المفضلة والمجموعات والملاحظات','علامات المصحف ومكان القراءة وما قرأته','عدّادات الأذكار والمسبحة','الإعدادات (المظهر والخط) والاسم والصورة'].map(LI).join('')}</ul><h3 class="lh2" style="margin-top:12px">ما يبقى على جهازك دائمًا</h3><ul class="ticks off">${['سجل الصلاة وصلاة الأسرة','الموقع وإعدادات المواقيت','صوت الأذان والتذكيرات'].map(LI).join('')}</ul></div>`;
  return `<div class="top"><h1>الحساب والمزامنة</h1></div>${head}${st}${priv}${saved}`;
}
const resize = (file) => new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { const s = 192, c = document.createElement('canvas'); c.width = c.height = s; const m = Math.min(im.width, im.height), x = (im.width - m) / 2, y = (im.height - m) / 2; c.getContext('2d').drawImage(im, x, y, m, m, 0, 0, s, s); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; });
const sheet = (html) => new Promise((res) => { const d = document.createElement('dialog'); d.className = 'phdlg'; d.innerHTML = html; document.body.appendChild(d); d.onclick = (e) => { const k = e.target.closest('[data-a]')?.dataset.a; if (k) { d.close(); res(k); } else if (e.target === d) { d.close(); res(null); } }; d.addEventListener('cancel', () => res(null)); d.addEventListener('close', () => { setTimeout(() => d.remove(), 300); res(null); }); d.showModal(); });
const pickFile = () => new Promise((res) => { const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.style.display = 'none'; document.body.appendChild(fi); let done = false; const fin = (f) => { if (done) return; done = true; fi.remove(); res(f); }; fi.onchange = () => fin(fi.files[0] || null); fi.addEventListener('cancel', () => fin(null)); fi.click(); });
export async function photoFlow() {
  const has = !!C.DB.get('photo', '');
  const act = await sheet(`<h3 class="lh2" style="margin:0 0 12px">صورة الملف الشخصي</h3><div class="phacts"><button data-a="pick" class="chip">${has ? 'تغيير الصورة' : 'اختيار صورة من المعرض'}</button>${has ? '<button data-a="rm" class="chip danger">إزالة الصورة</button>' : ''}<button data-a="x" class="chip ghost">إلغاء</button></div>`);
  if (act === 'rm') { C.DB.del('photo'); C.route(); return; }
  if (act !== 'pick') return;
  const f = await pickFile(); if (!f) return;
  let url; try { url = await resize(f); } catch { C.toast('تعذّر قراءة الصورة'); return; }
  const ok2 = await sheet(`<h3 class="lh2" style="margin:0 0 12px">استخدام هذه الصورة؟</h3><div style="text-align:center"><img class="av" src="${url}" width="140" height="140" alt=""></div><div class="phacts" style="margin-top:16px"><button data-a="ok" class="chip pri">تأكيد</button><button data-a="x" class="chip ghost">إلغاء</button></div>`);
  if (ok2 === 'ok') { C.DB.set('photo', url); C.route(); C.toast('تم حفظ الصورة'); }
}
export const bindPhotoOnly = () => { bindPhoto(); const n = document.getElementById('nm-edit'); if (n) n.onclick = () => nameFlow(); };
export async function nameFlow() {
  const cur = (C.DB.get('name', '') || '').trim();
  const v = await new Promise((res) => { const d = document.createElement('dialog'); d.className = 'phdlg'; d.innerHTML = `<h3 class="lh2" style="margin:0 0 12px">ما اسمك؟</h3><input id="nmi" type="text" maxlength="30" value="${C.esc(cur)}" placeholder="الاسم يظهر لك فقط" style="width:100%;padding:13px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--text);font:inherit"><div class="phacts" style="margin-top:14px"><button data-a="ok" class="chip pri">حفظ</button><button data-a="x" class="chip ghost">إلغاء</button></div>`; document.body.appendChild(d); let out = null; d.onclick = (e) => { const k = e.target.closest('[data-a]')?.dataset.a; if (k === 'ok') { out = d.querySelector('#nmi').value.trim().slice(0, 30); d.close(); } else if (k || e.target === d) d.close(); }; d.addEventListener('close', () => { setTimeout(() => d.remove(), 300); res(out); }); d.showModal(); });
  if (v === null) return; if (v) C.DB.set('name', v); else C.DB.del('name'); C.route();
}
function bindPhoto() {
  const pk = document.getElementById('ph-pick'); if (pk) pk.onclick = () => photoFlow();
}
export function screen() {
  const { esc } = C; if (user && ok()) { setTimeout(() => { location.hash = '#/'; }, 0); return ''; }
  try { localStorage.setItem('azsync:seen', '1'); } catch {}
  if (user) return `<div class="welc"><img class="wlogo" src="icons/icon-192.png" alt="" width="84" height="84"><h1>تأكيد الإيميل</h1><p class="wnote">أرسلنا رسالة تأكيد إلى</p><p class="wnote" dir="ltr"><b>${esc(user.email || '')}</b></p><p class="wnote">افتح الرابط الذي فيها (قد تكون في الرسائل غير المرغوبة)، ثم ارجع هنا.</p><button class="wbtn wp" id="ac-chk">تحقّقت</button><button class="wbtn ws" id="ac-resend">أعد الإرسال</button><button class="wbtn wskip" id="ac-out">تسجيل الخروج</button><p class="sub wmsg" id="ac-m" role="status"></p></div>`;
  return `<div class="welc"><img class="wlogo" src="icons/icon-192.png" alt="" width="84" height="84"><h1>سكينة</h1><p class="wsub">رفيقك اليومي لذكر الله</p>
  <p class="wnote">يمكنك استخدام كل التطبيق بدون حساب. الحساب اختياري، ويفيدك فقط في مزامنة تقدّمك بين أجهزتك.</p>
  <button class="wbtn wg" id="ac-g"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3-3C17.2 1.8 14.8.8 12 .8 7.7.8 4 3.3 2.2 6.9l3.5 2.7C6.600 7 9.100 5 12 5z"/><path fill="#4285F4" d="M23.200 12.300c0-.8-.1-1.500-.2-2.200H12v4.300h6.300c-.3 1.400-1.100 2.600-2.300 3.400l3.500 2.700c2.100-1.900 3.700-4.700 3.700-8.200z"/><path fill="#FBBC05" d="M5.700 14.300c-.5-1.400-.5-2.900 0-4.300L2.200 7.300C.7 10.300.7 13.800 2.200 16.800z"/><path fill="#34A853" d="M12 23.200c3 0 5.500-1 7.400-2.700l-3.500-2.700c-1 .7-2.300 1.100-3.900 1.100-2.900 0-5.400-2-6.300-4.600L2.200 17c1.800 3.600 5.500 6.200 9.800 6.200z"/></svg><span>المتابعة بحساب جوجل</span></button>
  <div class="wdiv"><span>أو بالإيميل</span></div>
  <p class="wnm-p" id="wnp">أهلًا<span id="wnn"></span></p><input type="text" id="ac-n" maxlength="30" placeholder="اسمك (اختياري)" autocomplete="given-name"><input type="email" id="ac-e" placeholder="الإيميل" autocomplete="email" dir="ltr"><input type="password" id="ac-p" placeholder="كلمة المرور (٦ أحرف على الأقل)" autocomplete="current-password" dir="ltr">
  <button class="wbtn wp" id="ac-in">تسجيل الدخول</button><button class="wbtn ws" id="ac-up">إنشاء حساب جديد</button><button class="wlink" id="ac-rst">نسيت كلمة المرور؟</button>
  <p class="sub wmsg" id="ac-m" role="status"></p>
  <button class="wbtn wskip" id="ac-skip">المتابعة بدون حساب</button>
  <p class="wfoot">بدون حساب: كل بياناتك على جهازك فقط. مع الحساب: تُحفظ المفضلة والعدّادات والملاحظات والإعدادات على خوادم Google (Firebase) مربوطة بإيميلك. سجل الصلاة والموقع لا يُرسلان أبدًا. <a href="#/privacy">سياسة الخصوصية</a></p></div>`;
}
export async function bind() {
  bindPhoto();
  const sk = document.getElementById('ac-skip'); if (sk) sk.onclick = () => { try { localStorage.setItem('azsync:seen', '1'); } catch {} location.hash = '#/'; };
  if (!enabled) return;
  const $ = (s) => document.getElementById(s), msg = (t) => { const m = $('ac-m'); if (m) m.textContent = t; else C.toast(t); };
  try { await sdk(); } catch { msg('تعذّر تحميل خدمة الحساب، تحقق من الاتصال'); return; }
  const { au, auth, fs, db } = fb; let on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  const go = (f) => async () => { try { localStorage.setItem('azsync:on', '1'); await f(); } catch (e) { msg(err(e)); } };
  on('ac-in', go(async () => { if (!$('ac-e').value.trim()) throw Object.assign(new Error('e'), { code: 'auth/missing-email' }); await au.signInWithEmailAndPassword(auth, $('ac-e').value.trim(), $('ac-p').value); }));
  { const ni = document.getElementById('ac-n'); if (ni) { ni.value = C.DB.get('name', '') || ''; const up = () => { const v = ni.value.trim().slice(0, 30); document.getElementById('wnn').textContent = v ? '، ' + v : ''; if (v) C.DB.set('name', v); else C.DB.del('name'); }; ni.oninput = up; up(); } }
  on('ac-up', go(async () => { const r = await au.createUserWithEmailAndPassword(auth, $('ac-e').value.trim(), $('ac-p').value); await au.sendEmailVerification(r.user, CONT); }));
  on('ac-rst', go(async () => { await au.sendPasswordResetEmail(auth, $('ac-e').value.trim()); msg('أرسلنا رابط إعادة التعيين إن كان الإيميل مسجّلًا'); }));
  on('ac-g', go(async () => { if (isNative()) {
      const FA = window.Capacitor.Plugins?.FirebaseAuthentication || window.Capacitor.registerPlugin('FirebaseAuthentication');
      const r = await FA.signInWithGoogle(); const tok = r?.credential?.idToken;
      if (!tok) throw Object.assign(new Error('no token'), { code: 'native/no-token' });
      await au.signInWithCredential(auth, au.GoogleAuthProvider.credential(tok)); return;
    }
    await au.signInWithPopup(auth, new au.GoogleAuthProvider()); }));
  on('ac-sync', () => sync(true));
  on('ac-resend', async () => { try { await au.sendEmailVerification(user, CONT); msg('أُرسلت الرسالة'); } catch (e) { msg(err(e)); } });
  let chkBusy = false;
  const chk = async (quiet) => { if (!auth.currentUser || chkBusy) return; chkBusy = true; try { await auth.currentUser.reload(); } catch { chkBusy = false; return; } chkBusy = false; user = auth.currentUser; if (ok()) { sync(); location.hash = '#/'; C.route(); } else if (!quiet) msg('لم يُؤكَّد الإيميل بعد'); };
  on('ac-chk', () => chk(false));
  if ($('ac-chk')) { chk(true); const vis = () => { if (document.visibilityState === 'visible' && $('ac-chk')) chk(true); }; document.addEventListener('visibilitychange', vis); window.addEventListener('focus', vis); window.addEventListener('pageshow', vis); clearInterval(window.__acPoll); window.__acPoll = setInterval(() => { if ($('ac-chk')) chk(true); else clearInterval(window.__acPoll); }, 1500); }
  on('ac-out', async () => { await au.signOut(auth); localStorage.removeItem('azsync:on'); C.route(); });
  on('ac-del', async () => {
    if (!(await C.confirmBox('حذف الحساب؟', 'سيُحذف حسابك وبياناتك المخزّنة على السحابة نهائيًا. بياناتك على هذا الجهاز تبقى.', 'حذف'))) return;
    try { await fs.deleteDoc(fs.doc(db, 'users', user.uid)); await au.deleteUser(user); localStorage.removeItem('azsync:on'); localStorage.removeItem(LK); C.toast('تم حذف الحساب'); C.route(); } catch (e) { C.toast(err(e)); }
  });
}
