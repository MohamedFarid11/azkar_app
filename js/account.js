import { FIREBASE } from './fbconfig.js';
let C, fb = null, user = null, busy = false, timer = 0, applying = false;
const V = '10.12.2', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
// only these keys leave the device. Location, prayer log, family tracker, adhan sound and reminders stay local.
const SYNC = /^(fav|cols|note:.+|q:bm|q:last|q:hide|theme|fs|fr|fu|name|haptic|trate|rauto|tsb:.+|tot:.+|c:.+|qr:.+|qu|lh)$/;
const TK = 'azsync:t', LK = 'azsync:last';
const T = () => { try { return JSON.parse(localStorage.getItem(TK) || '{}'); } catch { return {}; } };
const setT = (t) => { try { localStorage.setItem(TK, JSON.stringify(t)); } catch {} };
export const enabled = !!FIREBASE;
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
  fb.au.onAuthStateChanged(fb.auth, (u) => { user = u; if (u && (u.emailVerified || u.providerData.some((p) => p.providerId === 'google.com'))) sync(); C.route(); });
  return fb;
}
const boot = () => sdk().catch(() => {});
const ok = () => user && (user.emailVerified || user.providerData.some((p) => p.providerId === 'google.com'));
function schedule() { if (!ok() || !navigator.onLine) return; clearTimeout(timer); timer = setTimeout(sync, 5000); }
export async function sync(manual) {
  if (busy || !ok()) return; busy = true;
  try {
    const { fs, db } = fb, ref = fs.doc(db, 'users', user.uid), snap = await fs.getDoc(ref);
    let remote = {}; if (snap.exists()) { try { remote = JSON.parse(snap.data().blob || '{}'); } catch {} }
    const t = T(), dels = JSON.parse(localStorage.getItem('azsync:del') || '[]'), out = { ...remote }; let pulled = 0;
    const keys = new Set([...C.DB.keys().filter((k) => SYNC.test(k)), ...Object.keys(remote), ...dels]);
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
const MSG = { 'auth/invalid-credential': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/email-already-in-use': 'هذا الإيميل مسجّل بالفعل، جرّب تسجيل الدخول', 'auth/weak-password': 'كلمة المرور ضعيفة (٦ أحرف على الأقل)', 'auth/invalid-email': 'صيغة الإيميل غير صحيحة', 'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت', 'auth/too-many-requests': 'محاولات كثيرة، انتظر قليلًا ثم أعد المحاولة', 'native/no-token': 'تعذّر الدخول بجوجل، تأكد من إضافة بصمة التطبيق في Firebase', 'auth/popup-closed-by-user': 'تم إغلاق نافذة جوجل', 'auth/requires-recent-login': 'لأمانك، اخرج وادخل من جديد ثم أعد المحاولة' };
const err = (e) => MSG[e.code] || ('حدث خطأ، أعد المحاولة' + (e && e.message ? ' (' + String(e.message).slice(0, 80) + ')' : ''));
export function card() {
  if (!enabled) return '';
  const { esc } = C, last = +localStorage.getItem(LK) || 0;
  if (user) return `<div class="card acct"><h2>الحساب</h2><p class="sub">${esc(user.email || '')}</p>${ok() ? `<p class="sub">آخر مزامنة: ${last ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(last) : 'لم تتم بعد'}</p>` : '<p class="sub">أكّد إيميلك من الرسالة التي أرسلناها، ثم اضغط «تحقّقت».</p>'}<div class="famrow">${ok() ? '<button class="chip" id="ac-sync">زامن الآن</button>' : '<button class="chip" id="ac-chk">تحقّقت</button><button class="chip" id="ac-resend">أعد الإرسال</button>'}<button class="chip" id="ac-out">تسجيل الخروج</button><button class="chip" id="ac-del" style="color:#c0392b">حذف الحساب وبياناتي</button></div><p class="sub" style="margin-top:8px">تُزامَن: المفضلة، العلامات، العدّادات، الملاحظات، الإعدادات ومكان القراءة. سجل الصلاة والموقع وصلاة الأسرة تبقى على جهازك فقط.</p></div>`;
  return `<div class="card acct"><h2>الحساب (اختياري)</h2><p class="sub">التطبيق يعمل كاملًا بدون حساب. الحساب يزامن تقدّمك بين أجهزتك فقط، ويُخزَّن على خوادم Google (Firebase) مربوطًا بإيميلك.</p><input type="email" id="ac-e" placeholder="الإيميل" autocomplete="email" dir="ltr" style="width:100%;margin:6px 0"><input type="password" id="ac-p" placeholder="كلمة المرور" autocomplete="current-password" dir="ltr" style="width:100%;margin:6px 0"><div class="famrow"><button class="chip" id="ac-in">دخول</button><button class="chip" id="ac-up">إنشاء حساب</button><button class="chip" id="ac-rst">نسيت كلمة المرور</button><button class="chip" id="ac-g">الدخول بجوجل</button></div><p class="sub" id="ac-m" role="status"></p></div>`;
}
export async function bind() {
  if (!enabled) return;
  const $ = (s) => document.getElementById(s), msg = (t) => { const m = $('ac-m'); if (m) m.textContent = t; else C.toast(t); };
  try { await sdk(); } catch { msg('تعذّر تحميل خدمة الحساب، تحقق من الاتصال'); return; }
  const { au, auth, fs, db } = fb; let on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  const go = (f) => async () => { try { localStorage.setItem('azsync:on', '1'); await f(); } catch (e) { msg(err(e)); } };
  on('ac-in', go(async () => { await au.signInWithEmailAndPassword(auth, $('ac-e').value.trim(), $('ac-p').value); }));
  on('ac-up', go(async () => { const r = await au.createUserWithEmailAndPassword(auth, $('ac-e').value.trim(), $('ac-p').value); await au.sendEmailVerification(r.user); }));
  on('ac-rst', go(async () => { await au.sendPasswordResetEmail(auth, $('ac-e').value.trim()); msg('أرسلنا رابط إعادة التعيين إن كان الإيميل مسجّلًا'); }));
  on('ac-g', go(async () => { if (isNative()) {
      const FA = window.Capacitor.Plugins?.FirebaseAuthentication || window.Capacitor.registerPlugin('FirebaseAuthentication');
      const r = await FA.signInWithGoogle(); const tok = r?.credential?.idToken;
      if (!tok) throw Object.assign(new Error('no token'), { code: 'native/no-token' });
      await au.signInWithCredential(auth, au.GoogleAuthProvider.credential(tok)); return;
    }
    await au.signInWithPopup(auth, new au.GoogleAuthProvider()); }));
  on('ac-sync', () => sync(true));
  on('ac-resend', async () => { try { await au.sendEmailVerification(user); C.toast('أُرسلت الرسالة'); } catch (e) { C.toast(err(e)); } });
  on('ac-chk', async () => { await user.reload(); user = auth.currentUser; sync(true); C.route(); });
  on('ac-out', async () => { await au.signOut(auth); localStorage.removeItem('azsync:on'); C.route(); });
  on('ac-del', async () => {
    if (!(await C.confirmBox('حذف الحساب؟', 'سيُحذف حسابك وبياناتك المخزّنة على السحابة نهائيًا. بياناتك على هذا الجهاز تبقى.', 'حذف'))) return;
    try { await fs.deleteDoc(fs.doc(db, 'users', user.uid)); await au.deleteUser(user); localStorage.removeItem('azsync:on'); localStorage.removeItem(LK); C.toast('تم حذف الحساب'); C.route(); } catch (e) { C.toast(err(e)); }
  });
}
