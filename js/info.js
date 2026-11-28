// Help pages: feedback (real in-app send), privacy, sources and rights, app tour.
import { FIREBASE } from './fbconfig.js';
import { BUILD, VER } from './version.js';
import * as Quran from './quran.js';
import * as Native from './native.js';
let C;
export function init(ctx) { C = ctx; }
const back = () => `<a class="sub" href="#/more">${C.icon('back').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} المزيد</a>`;
const FV = '10.12.2';
let kind = 'problem';
const device = () => { const u = navigator.userAgent; const os = /android/i.test(u) ? 'Android' : /iphone|ipad|ipod/i.test(u) ? 'iOS' : /windows|macintosh|linux/i.test(u) ? 'Desktop' : 'Other'; return os + (window.Capacitor ? ' (app)' : ' (web)'); };
const LAST = 'fbk:last';

const SUPPORT = 'sakina.app.support@gmail.com'; // support address shown in the app
const W3K = '6e35cd93-572d-472d-acde-fc4cf8c21300'; // Web3Forms access key (public by design); empty = no email relay
const FB_WA = ''; // optional WhatsApp fallback number (digits with country code); empty = no fallback button
export function feedback(k) {
  kind = k === 'idea' ? 'idea' : 'problem';
  const P = kind === 'problem';
  return `<div class="top"><div>${back()}<h1>الشكاوى والاقتراحات</h1></div></div>
  <div class="seg fbseg" role="tablist" data-sel="${kind}"><i class="fbpill" aria-hidden="true"></i><button role="tab" data-k="problem" aria-pressed="${P}">مشكلة</button><button role="tab" data-k="idea" aria-pressed="${!P}">اقتراح</button></div>
  <label class="fbl" for="fbm">رسالتك</label>
  <textarea id="fbm" class="ninp fbta" maxlength="1500" rows="7" placeholder="${P ? 'اكتب المشكلة بالتفصيل: في أي قسم؟ وماذا حدث؟' : 'اكتب فكرتك: ماذا تحب أن نضيف أو نحسّن؟'}" aria-describedby="fbc"></textarea>
  <p class="sub fbc" id="fbc"><bdi dir="ltr"><span id="fbn">0</span> / 1500</bdi></p>
  <input id="fbname" class="ninp" maxlength="60" placeholder="الاسم (اختياري)" aria-label="الاسم (اختياري)" autocomplete="off">
  <p class="sub" style="margin:10px 4px">يُرفق رقم الإصدار ونوع الجهاز فقط.</p>
  <p class="fbres" id="fbr" role="status" aria-live="polite" hidden></p>
  <button class="btn" id="fbs" style="width:100%;min-height:52px">${C.icon('share')} إرسال</button>
  <p class="sub" style="text-align:center;margin:14px 4px">أو راسلنا: <a href="mailto:${SUPPORT}" dir="ltr">${SUPPORT}</a></p>`;
}
export function bindFeedback() {
  const ta = document.getElementById('fbm'), r = document.getElementById('fbr'), b = document.getElementById('fbs');
  const say = (t, ok) => { r.hidden = false; r.textContent = t; r.className = 'fbres ' + (ok ? 'ok' : 'bad'); };
  document.querySelectorAll('[data-k]').forEach((x) => x.onclick = () => {
    kind = x.dataset.k; const sg = document.querySelector('.fbseg');
    if (sg) sg.dataset.sel = kind;
    document.querySelectorAll('[data-k]').forEach((y) => y.setAttribute('aria-pressed', String(y.dataset.k === kind)));
    ta.placeholder = kind === 'problem' ? 'اكتب المشكلة بالتفصيل: في أي قسم؟ وماذا حدث؟' : 'اكتب فكرتك: ماذا تحب أن نضيف أو نحسّن؟';
  });
  ta.addEventListener('input', () => { document.getElementById('fbn').textContent = ta.value.length; });
  b.onclick = async () => {
    const msg = ta.value.trim(), name = document.getElementById('fbname').value.trim().slice(0, 60);
    if (msg.length < 5) { say('اكتب رسالة من 5 أحرف على الأقل.', false); return; }
    if (!navigator.onLine) { say('لا يوجد اتصال بالإنترنت. لم تُرسل رسالتك، حاول عند عودة الاتصال.', false); return; }
    const last = +localStorage.getItem(LAST) || 0; if (Date.now() - last < 60000) { say('أرسلت رسالة قبل قليل. انتظر دقيقة ثم حاول.', false); return; }
    b.disabled = true; b.textContent = 'جارٍ الإرسال…';
    try {
      const app = await import(`https://www.gstatic.com/firebasejs/${FV}/firebase-app.js`), fs = await import(`https://www.gstatic.com/firebasejs/${FV}/firebase-firestore.js`);
      const ap = app.getApps().length ? app.getApp() : app.initializeApp(FIREBASE), db = fs.getFirestore(ap);
      await Promise.race([fs.addDoc(fs.collection(db, 'feedback'), { kind, msg, name, ver: (VER + ' (' + BUILD + ')').slice(0, 20), dev: device().slice(0, 40), ts: fs.serverTimestamp() }), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 15000))]);
      if (W3K) fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: W3K, subject: 'سكينة: ' + (kind === 'idea' ? 'اقتراح' : 'مشكلة'), from_name: 'سكينة', name: name || 'بدون اسم', message: msg + '\n\nالإصدار: ' + (VER + ' (' + BUILD + ')').slice(0, 20) + ' · الجهاز: ' + device().slice(0, 40), botcheck: '' }) }).catch(() => {});
      localStorage.setItem(LAST, String(Date.now())); ta.value = ''; document.getElementById('fbn').textContent = '0';
      say('وصلتنا رسالتك. جزاك الله خيرًا.', true);
    } catch (e) {
      const denied = /permission|PERMISSION/.test((e && (e.code || e.message)) || '');
      say(denied ? 'خدمة استقبال الرسائل غير مفعّلة بعد، ولم تصلنا رسالتك. حاول لاحقًا.' : 'تعذّر الإرسال، ولم تصلنا رسالتك. تحقق من الاتصال وحاول مرة أخرى.', false);
      let w = FB_WA ? document.getElementById('fbwa') : null;
      if (FB_WA && !w) { w = document.createElement('a'); w.id = 'fbwa'; w.className = 'fbwa'; w.target = '_blank'; w.rel = 'noopener noreferrer'; r.after(w); }
      if (w) { w.href = 'https://wa.me/' + FB_WA + '?text=' + encodeURIComponent((kind === 'idea' ? 'اقتراح: ' : 'مشكلة: ') + msg + (name ? '\nالاسم: ' + name : '') + '\nالإصدار: ' + VER + ' (' + BUILD + ')');
      w.textContent = 'إرسال الرسالة بالواتساب'; }
    }
    b.disabled = false; b.innerHTML = C.icon('share') + ' إرسال';
  };
}

export function privacy() {
  const acc = C.Account_enabled;
  return `<div class="top"><div>${back()}<h1>سياسة الخصوصية</h1></div></div>
  <section class="card"><h3>ما يبقى على جهازك</h3><p>العدّادات والمفضلة والملاحظات والعلامات وتقدّم القراءة والورد والختمة والحفظ وسجل الصلاة والإعدادات تُحفظ على جهازك فقط. التطبيق يعمل كاملًا بلا حساب.</p></section>
  <section class="card"><h3>الموقع</h3><p>إن سمحت به أو اخترت مدينة، يُستخدم لحساب مواقيت الصلاة واتجاه القبلة داخل جهازك. لا نرسله إلى أي خادم، ولا يُزامَن مع حسابك.</p></section>
  <section class="card"><h3>الحساب (اختياري)</h3><p>إن أنشأت حسابًا نخزّن بريدك وبيانات المزامنة (المفضلة والعلامات والملاحظات والعدّادات والورد والختمة والحفظ والإعدادات) في Google Firebase مربوطة بحسابك. سجل الصلاة والموقع لا يُرسلان أبدًا. يمكنك حذف الحساب وبياناته السحابية من صفحة الحساب.</p></section>
  <section class="card"><h3>الشكاوى والاقتراحات</h3><p>حين ترسل رسالة من داخل التطبيق، تُحفظ في Firebase مع رقم الإصدار ونوع الجهاز واسمك إن كتبته${W3K ? '، وتُرسل نسخة منها بالبريد عبر خدمة Web3Forms إلى بريد الدعم' : ''}. لا نربطها بحسابك.</p><p style="margin-top:8px">للتواصل: <a href="mailto:${SUPPORT}" dir="ltr">${SUPPORT}</a></p></section>
  <section class="card"><h3>الاتصال بالإنترنت</h3><p>تلاوة الآيات تُجلب من خادم everyayah.com عند تشغيلها، فيرى ذلك الخادم عنوان الاتصال كأي موقع. باقي التطبيق، بما فيه المصحف والأذكار والمواقيت، يعمل دون إنترنت.</p></section>
  <section class="card"><h3>ما لا نفعله</h3><p>لا إعلانات، ولا أدوات تحليلات أو تتبّع، ولا بيع بيانات.</p></section>
  <p class="sub" style="text-align:center"><a href="#/terms">شروط الاستخدام</a> · <a href="#/about">عن سكينة</a></p>`;
}

const SRC = [
  ['القرآن الكريم', [
    ['نص المصحف العثماني', 'quran-json 3.1.2 · CC BY 4.0', 'https://github.com/risan/quran-json'],
    ['الترجمة الإنجليزية', 'quran-json · المترجم غير مذكور في الحزمة', 'https://github.com/risan/quran-json'],
    ['حدود الصفحات والأجزاء', 'Quran.com API', 'https://api.quran.com'],
    ['أدعية القرآن', 'مواضع متفق عليها بين قائمتين على الأقل: التراث الإسلامي، أذكار المسلم، المتدبر، جامعة الملك فهد · النص من المصحف أعلاه', 'https://www.ihcproject.com/adiyat-al-quran-al-jamiah']]],
  ['الأذكار والأحاديث', [
    ['الأذكار', 'حصن المسلم عبر مشروع «أذكاري» · الرخصة غير محددة في المشروع', ''],
    ['الأحاديث', 'صحيحا البخاري ومسلم · مراجعة النص على sunnah.com', 'https://sunnah.com']]],
  ['الصوتيات', [
    ['التلاوات', 'everyayah.com · الحقوق لقرّائها وناشريها', 'https://everyayah.com'],
    ['الإذاعات', 'قائمة MP3Quran (MIT) · البث لأصحابه', 'https://mp3quran.net/eng/api'],
    ['بث الكعبة', 'قناة القرآن الكريم الرسمية على يوتيوب، تفتح خارج التطبيق', 'https://saudiatv.sba.sa/Channel-%D9%82%D9%86%D8%A7%D8%A9-%D8%A7%D9%84%D9%82%D8%B1%D8%A7%D9%86-%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85--11'],
    ['أذان مكة والمدينة (رابط)', 'هيئة الإذاعة والتلفزيون السعودية · الحقوق لأصحابها · يفتح خارج التطبيق', 'https://saudiatv.sba.sa/Channel-%D9%82%D9%86%D8%A7%D8%A9-%D8%A7%D9%84%D8%B3%D9%86%D8%A9-%D8%A7%D9%84%D9%86%D8%A8%D9%88%D9%8A%D8%A9-5'],
    ['أذان مصر (رابط)', 'إذاعة القرآن الكريم · مصر · الحقوق لأصحابها · يفتح خارج التطبيق', 'https://misrquran.gov.eg/'],
    ['الشيخ أحمد (مسجد عمر مكرم، القاهرة)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237169'],
    ['الشيخ سعيد (مسجد السلطان حسن، القاهرة)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237239'],
    ['الشيخ محمد (مسجد الشيخ عبدالله، القاهرة)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237235'],
    ['الشيخ عنتر (مسجد قانصوه الغوري، القاهرة)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237174'],
    ['الشيخ حامد (أذان الفجر، مسجد المحمودية)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237237'],
    ['الشيخ شعبان (مسجد أبو العلا، بولاق)', 'مشروع «أصوات ووجوه الأذان: القاهرة» · جامعة كامبريدج · CC BY-NC-ND 3.0 · بلا تعديل · للاستخدام غير التجاري', 'https://repository.cam.ac.uk/handle/1810/237238'],
    ['أذان الشيخ مشاري العفاسي', 'الحقوق لأصحابها · ملف قدّمه صاحب التطبيق · عُدّل مستوى الصوت', ''],
    ['أذان الحرم المكي', 'الحقوق لأصحابها · ملف قدّمه صاحب التطبيق · عُدّل مستوى الصوت', ''],
    ['أذان ١', 'Atcovi · CC BY-SA 4.0 · عُدّل مستوى الصوت', 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3'],
    ['أذان ٢', 'ejaz215 · CC BY 3.0 · عُدّل مستوى الصوت', 'https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg'],
    ['أذان ٣', 'Isaacayodele32 · CC BY-SA 4.0 · عُدّل مستوى الصوت وأُزيل القصّ', 'https://commons.wikimedia.org/wiki/File:Call_to_prayer.ogg']]],
  ['المواقيت والخرائط', [
    ['حساب المواقيت', 'Adhan JS', 'https://github.com/batoulapps/adhan-js'],
    ['التقويم الهجري', 'طريقة أم القرى', ''],
    ['خريطة القبلة', 'OpenStreetMap · ODbL', 'https://www.openstreetmap.org/copyright'],
    ['مكتبة الخرائط', 'Leaflet 1.9.4 · BSD-2', 'https://leafletjs.com'],
    ['حدود المحافظات', 'geoBoundaries · © مساهمو OpenStreetMap · ODbL', 'https://www.geoboundaries.org']]],
  ['الخطوط', [
    ['Amiri · Cairo · Tajawal · Noto Kufi · Noto Naskh · Scheherazade New · IBM Plex Sans Arabic', 'SIL OFL 1.1 · النصوص في مجلد fonts', 'https://openfontlicense.org']]],
];
export function sources() {
  return `<div class="top"><div>${back()}<h1>المصادر والرخص</h1></div></div>
  ${SRC.map(([g, rows]) => `<h2>${g}</h2><section class="card">${rows.map(([t, d, u]) => `<div class="srow"><b>${t}</b><p>${d}</p>${u ? `<a href="${u}" target="_blank" rel="noopener noreferrer" dir="ltr">${u.replace(/^https?:\/\//, '').slice(0, 48)}</a>` : ''}</div>`).join('')}</section>`).join('')}
  <p class="sub" style="text-align:center;margin:12px 4px">خطأ أو حق لم نذكره؟ <a href="#/feedback">أخبرنا</a></p>`;
}

const TOUR = [
  ['home', 'الرئيسية', 'مواقيت اليوم والصلاة القادمة، وآية اليوم، وذكر الوقت، وتابع من حيث توقفت.'],
  ['quran', 'القرآن الكريم', 'مصحف 604 صفحة، وفهرس السور، وتلاوة آية بآية، وعلامات وملاحظات على الآيات.'],
  ['prayer', 'الصلاة', 'مواقيت حسب موقعك، وأذان وتنبيهات، واتجاه القبلة، ومتابعة صلواتك.'],
  ['adhkar', 'الأذكار', 'أذكار الصباح والمساء والنوم وغيرها، وعدّاد وتذكيرات، والمسبحة.'],
  ['fire', 'الورد والختمة والحفظ', 'حدّد هدف صفحاتك اليومي، وابدأ خطة ختمة، وراجع محفوظك بجدول مقترح.'],
  ['gear', 'المزيد', 'الحساب الاختياري للمزامنة، وتخصيص الصفحات، والإعدادات، والمساعدة.'],
];
export function tour() {
  return `<div class="top"><div>${back()}<h1>جولة في التطبيق</h1></div></div><section class="card tour">${TOUR.map(([i, t, d], n) => `<div class="trow"><span class="wi">${C.icon(i === 'home' ? 'sun' : i)}</span><div><b>${n + 1}. ${t}</b><p>${d}</p></div></div>`).join('')}</section><a class="btn" href="#/" style="width:100%;min-height:52px;margin-top:12px;display:flex;align-items:center;justify-content:center">ابدأ</a>`;
}

/* ---------- offline audio downloads ---------- */
const mb = (b) => (b / 1048576).toFixed(b < 10485760 ? 1 : 0);
let dlBusy = null;
export async function downloads() {
  const r = Quran.recCur(), has = {};
  try { const c = await caches.open(Quran.AUDIO_CACHE); for (const k of await c.keys()) { const m = k.url.match(/\/data\/([^/]+)\/(\d{3})(\d{3})\.mp3$/); if (m && m[1] === r.folder) has[+m[2]] = (has[+m[2]] || 0) + 1; } } catch {}
  let est = ''; try { const e = await navigator.storage.estimate(); est = e.usage ? `المساحة التي يستخدمها التطبيق الآن: ${mb(e.usage)} ميغابايت` : ''; } catch {}
  const rows = []; for (let n = 1; n <= 114; n++) { const t = Quran.slen(n), d = has[n] || 0, bytes = C.DB.get(`dl:${r.folder}:${n}`, 0), full = d >= t;
    rows.push(`<div class="hrow"><span class="hn">${n}</span><span class="grow"><b class="amiri">سورة ${Quran.surahName(n)}</b><small>${t} آية${full ? ' · محمّلة' + (bytes ? ' · ' + mb(bytes) + ' ميغابايت' : '') : d ? ` · نزل ${d} من ${t}` : ''}</small></span>${full ? `<button class="hst d" data-del="${n}">حذف</button>` : `<button class="hrv" data-dl="${n}">${d ? 'أكمل' : 'نزّل'}</button>`}</div>`); }
  return `<div class="top"><div>${back()}<h1>التنزيلات</h1></div></div>
  <section class="card"><p style="margin:0">تلاوة <b>${C.esc(r.name)}</b> (${r.style}). نزّل السور التي تريد سماعها دون إنترنت. التنزيل يخص هذا القارئ، ويمكنك تغيير القارئ من صفحة الاستماع.</p><p class="sub" style="margin:8px 0 0">واي فاي مفضّل للتنزيل.</p><p class="fbres" id="dlst" role="status" aria-live="polite" hidden></p></section>
  <section class="card hlist" style="margin-top:12px">${rows.join('')}</section>`;
}
export function bindDownloads() {
  const r = Quran.recCur(), st = document.getElementById('dlst'), say = (t) => { st.hidden = false; st.className = 'fbres ok'; st.textContent = t; };
  document.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => { const n = +b.dataset.del; if (!(await C.confirmBox('حذف التنزيل', `سيُحذف صوت سورة ${Quran.surahName(n)} من جهازك. يمكنك تنزيله لاحقًا.`, 'حذف'))) return; const c = await caches.open(Quran.AUDIO_CACHE); for (let v = 1; v <= Quran.slen(n); v++) await c.delete(Quran.ayahUrl(r.folder, n, v)); C.DB.del(`dl:${r.folder}:${n}`); C.route(); });
  document.querySelectorAll('[data-dl]').forEach((b) => b.onclick = async () => {
    if (dlBusy) { C.toast('انتظر انتهاء التنزيل الحالي'); return; } if (!navigator.onLine) { C.toast('لا يوجد اتصال بالإنترنت'); return; }
    const n = +b.dataset.dl, t = Quran.slen(n); dlBusy = n; document.querySelectorAll('[data-dl]').forEach((x) => x.disabled = true);
    try {
      const c = await caches.open(Quran.AUDIO_CACHE); let bytes = C.DB.get(`dl:${r.folder}:${n}`, 0), done = 0;
      for (let v = 1; v <= t; v++) {
        const u = Quran.ayahUrl(r.folder, n, v); if (await c.match(u)) { done++; continue; }
        const res = await fetch(u, { mode: 'cors' }); if (!res.ok) throw new Error('http ' + res.status);
        const blob = await res.blob(); bytes += blob.size; await c.put(u, new Response(blob, { headers: { 'content-type': 'audio/mpeg' } })); done++;
        if (v % 3 === 0 || v === t) say(`سورة ${Quran.surahName(n)}: ${done} من ${t}`);
      }
      C.DB.set(`dl:${r.folder}:${n}`, bytes); dlBusy = null; C.toast('اكتمل التنزيل'); C.route();
    } catch { dlBusy = null; say('توقف التنزيل قبل اكتماله. ما نزل محفوظ، اضغط "أكمل" لاحقًا.'); st.className = 'fbres bad'; document.querySelectorAll('[data-dl]').forEach((x) => x.disabled = false); }
  });
}

/* ---------- first-run permissions ---------- */
const PERM = { notif: 'unknown', loc: 'unknown' };
async function states() {
  if (Native.on) { try { PERM.notif = (await Native.enabled()) ? 'granted' : 'default'; } catch {} }
  else PERM.notif = 'Notification' in window ? (Notification.permission === 'default' ? 'default' : Notification.permission) : 'unsupported';
  try { const q = await navigator.permissions?.query({ name: 'geolocation' }); PERM.loc = q ? q.state : 'default'; } catch { PERM.loc = 'default'; }
  PERM.cfg = C.DB.get('p:cfg', null); PERM.H = Native.on ? await Native.health() : null;
}
const stt = (ok, t) => `<span class="pst ${ok ? 'ok' : ''}">${t}</span>`;
export async function setup() {
  await states(); const H = PERM.H, hasLoc = !!(PERM.cfg && PERM.cfg.lat != null);
  const card = (ic, t, d, state, btn) => `<section class="card pcard"><span class="wi">${C.icon(ic)}</span><div class="grow"><b>${t}</b><p>${d}</p>${state}</div>${btn}</section>`;
  const nOk = PERM.notif === 'granted', lOk = hasLoc;
  return `<div class="top"><div><h1>تجهيز سكينة</h1><p class="sub">أذونات قليلة ليعمل التطبيق كما ينبغي. لا نشاركها مع أحد.</p></div></div>
  ${card('clock', 'الإشعارات', 'لتصلك تنبيهات الصلاة والأذكار في وقتها، والتطبيق مغلق.', stt(nOk, nOk ? 'مفعّلة' : PERM.notif === 'denied' ? 'مرفوضة، فعّلها من إعدادات الجهاز' : PERM.notif === 'unsupported' ? 'غير مدعومة في هذا المتصفح' : 'غير مفعّلة'), nOk || PERM.notif === 'unsupported' ? '' : `<button class="btn" id="pn">السماح</button>`)}
  ${card('compass', 'الموقع', 'لحساب مواقيت الصلاة واتجاه القبلة في مكانك. يبقى على جهازك ولا يُرسل لأي جهة. يمكنك اختيار مدينة يدويًا بدلًا منه.', stt(lOk, lOk ? 'محدّد: ' + C.esc(PERM.cfg.label || '') : PERM.loc === 'denied' ? 'مرفوض، اختر مدينة من المواقيت' : 'غير محدّد'), lOk ? '' : `<button class="btn" id="pl">السماح</button>`)}
  ${H ? card('gear', 'المنبّه الدقيق', 'يوقظ الجهاز وقت الصلاة بالثانية.', stt(H.exactAlarm, H.exactAlarm ? 'مفعّل' : 'مغلق'), H.exactAlarm ? '' : '<button class="btn" id="pe">فتح الإعداد</button>') : ''}
  ${H ? card('shield', 'تحسين البطارية', 'بعض الأجهزة توقف التطبيقات في الخلفية فتتأخر التنبيهات. استثناء سكينة من توفير البطارية يمنع ذلك.', stt(H.ignoringBattery, H.ignoringBattery ? 'سكينة مستثناة' : 'خاضعة للتوفير'), H.ignoringBattery ? '' : '<button class="btn" id="pb">استثناء سكينة</button>') : ''}
  <p class="fbres" id="pmsg" role="status" aria-live="polite" hidden></p>
  <button class="btn" id="pdone" style="width:100%;min-height:52px;margin-top:6px">${nOk && lOk ? 'ابدأ' : 'متابعة'}</button>
  <p class="sub" style="text-align:center;margin:10px 4px">يمكنك تغيير هذا لاحقًا من الإعدادات وصحة الإشعارات. ${Native.on ? '' : 'التنبيه والتطبيق مغلق يتطلب تثبيت تطبيق الأندرويد.'}</p>`;
}
export function bindSetup() {
  const msg = document.getElementById('pmsg'), say = (t) => { msg.hidden = false; msg.className = 'fbres bad'; msg.textContent = t; };
  document.getElementById('pn')?.addEventListener('click', async () => { let ok = false; try { if (Native.on) ok = await Native.requestPerm(); else ok = (await Notification.requestPermission()) === 'granted'; } catch {} if (!ok) { say('لم يُمنح الإذن. يمكنك تفعيله لاحقًا من إعدادات الجهاز.'); setTimeout(() => C.route(), 1500); return; } C.route(); });
  document.getElementById('pl')?.addEventListener('click', () => {
    Native.locate().then(({ lat, lon }) => { C.DB.set('p:cfg', { ...C.DB.get('p:cfg', {}), lat, lon, label: 'موقعي الحالي', gps: true }); C.route(); }, (e) => say(Native.locMsg(e.code)));
  });
  document.getElementById('pe')?.addEventListener('click', () => Native.openExactSetting());
  document.getElementById('pb')?.addEventListener('click', async () => { await Native.openSetting('requestIgnoreBattery'); });
  document.getElementById('pdone')?.addEventListener('click', () => { localStorage.setItem('azsetup', '1'); location.hash = '#/'; });
}
