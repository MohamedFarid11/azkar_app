let C, L, Q;
export const init = (c) => { C = c; };
async function load() {
  if (!L) L = await (await fetch('data/learn.json')).json();
  return L;
}
async function quran() { if (!Q) Q = await (await fetch('data/quran.json')).json(); return Q; }
const ayat = (qs) => qs.map(([s, a, b]) => { const S = Q[s - 1], t = S.v.slice(a - 1, b).map((x, i) => `${x} ﴿${C.nf(a + i)}﴾`).join(' '); return `<div class="card lq"><p class="ar">${C.esc(t)}</p><small>سورة ${C.esc(S.a)}، الآية ${C.nf(a)}${b > a ? '-' + C.nf(b) : ''}</small></div>`; }).join('');
const hd = (x) => `<div class="card lq"><p class="ar">«${C.esc(x.t)}»</p><small>${x.who ? 'عن ' + C.esc(x.who) + '، ' : ''}${C.esc(x.s)}${x.g ? ' · ' + C.esc(x.g) : ''}</small></div>`;
const aLink = (id) => { const i = C.DATA.items.find((z) => z.id === id); return i ? `<a class="item" href="#/adhkar/${i.categoryId}/${i.order - 1}"><span class="grow">${C.esc(i.arabicText.replace(/[()]/g, '').slice(0, 90))}…<br><small>${C.esc(i.source || 'حصن المسلم')}</small></span></a>` : ''; };
const top = (t, s) => `<div class="top"><div><h1>${t}</h1>${s ? `<p class="sub">${s}</p>` : ''}</div></div>`;
export async function hub() {
  return top('تعلّم وتعبّد', 'محتوى موثّق من القرآن والسنّة ومصادر رسمية') + `<div class="list">
  <a class="item" href="#/adhkar/ruqyah"><span class="grow"><b>الرقية الشرعية</b><br><small>أذكار الرقية مع مصدر كل ذكر</small></span></a>
  <a class="item" href="#/learn/salah"><span class="grow"><b>تعليم الصلاة</b><br><small>الخطوات من حديث «ارجع فصلّ»</small></span></a>
  <a class="item" href="#/learn/family"><span class="grow"><b>صلاة الأسرة</b><br><small>آيات وأحاديث وسجل صلاتكم معًا</small></span></a>
  <a class="item" href="#/learn/hajj"><span class="grow"><b>الحج والعمرة</b><br><small>الأركان والخطوات من الأوقاف والإفتاء</small></span></a>
  <a class="item" href="#/learn/widget"><span class="grow"><b>الويدجت</b><br><small>كيف تضيفه على شاشة أندرويد</small></span></a></div>`;
}
export async function page(k) {
  if (k === 'widget') return top('الويدجت', 'متاح في تطبيق أندرويد (APK) فقط') + `<div class="card"><p>لإضافة ويدجت سكينة:</p><ol><li>اضغط مطولًا على مساحة فارغة في الشاشة الرئيسية.</li><li>اختر «الأدوات» (Widgets).</li><li>ابحث عن «سكينة» واختر الحجم: صغير أو متوسط.</li><li>اسحبه إلى الشاشة.</li></ol><small>لا يعمل الويدجت في نسخة المتصفح أو على الآيفون.</small></div>`;
  const D = (await load())[k]; if (!D) return top('غير موجود');
  await quran();
  let h = top(D.title, D.intro);
  if (k === 'salah') {
    h += hd(D.head);
    h += D.steps.map((s) => `<h2 class="lh">${s.h}</h2>${s.h1.map(hd).join('')}${s.q ? ayat(s.q) : ''}${(s.a || []).map(aLink).join('')}`).join('');
  } else if (k === 'family') {
    h = `<div class="top"><div><h1>صلاة الأسرة</h1></div></div><div class="famhero"><span class="famic">${C.icon('family')}</span><h2>صلّوا معًا</h2><p class="sub">ذكّروا أنفسكم وأهل بيتكم بالصلاة جماعة، وتابعوا كم صلّيتم معًا. كل شيء على هذا الجهاز فقط.</p></div><div class="card famfeat">${[['chart', 'سجلّ صلاتكم معًا', 'علّم الصلوات التي صلّيتموها جماعة اليوم، ويُحسب لك آخر ٧ أيام.'], ['clock', 'تذكير بالصلاة معًا', 'اختر الصلوات التي تريد تنبيهًا عند دخول وقتها (أندرويد).'], ['book', 'آيات وأحاديث موثّقة', 'نصوص عن الصلاة وأمر الأهل بها، مع المصدر.'], ['shield', 'محلي على جهازك', 'لا حساب ولا خادم، ولا تُرسل بياناتك لأحد، ولا تتزامن مع أجهزة أخرى.']].map(([i, t, d]) => `<div class="famf"><span class="fi">${C.icon(i)}</span><div><b>${t}</b><p class="sub">${d}</p></div></div>`).join('')}</div>` + remind() + ayat(D.q) + D.h1.map(hd).join('') + tracker();
  } else if (k === 'hajj') {
    h += ayat(D.q) + `<h2 class="lh">أركان الحج</h2><div class="card"><ul>${D.pillars.map((x) => `<li>${C.esc(x)}</li>`).join('')}</ul></div><h2 class="lh">خطوات الحج بالترتيب</h2><div class="card"><ol>${D.steps.map((x) => `<li>${C.esc(x)}</li>`).join('')}</ol><small>المصدر: <a href="${D.src1.u}" target="_blank" rel="noopener">${C.esc(D.src1.t)}</a></small></div><h2 class="lh">أركان العمرة</h2><div class="card"><ul>${D.umra.map((x) => `<li>${C.esc(x)}</li>`).join('')}</ul><p>${C.esc(D.umra_note)}</p><small>المصدر: <a href="${D.src2.u}" target="_blank" rel="noopener">${C.esc(D.src2.t)}</a></small></div><h2 class="lh">أحاديث</h2>` + D.h1.map(hd).join('');
  }
  return h;
}
function remind() {
  const r = C.DB.get('famr', []);
  return `<h2 class="lh">ذكّرني بالصلاة معًا</h2><div class="card"><div class="famrow">${NM.map((n, i) => `<button class="chip famr ${r.includes(i) ? 'on' : ''}" data-r="${i}" aria-pressed="${r.includes(i)}">${n}</button>`).join('')}</div><small>يصلك تنبيه عند دخول وقت الصلاة المختارة. يعمل في تطبيق أندرويد (التنبيهات المحلية)، وغير متاح في المتصفح.</small></div>`;
}
const NM = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
const key = () => 'fam:' + C.DB.dayKey();
function tracker() {
  const d = C.DB.get(key(), []);
  let w = 0; for (let i = 0; i < 7; i++) { const x = new Date(); x.setDate(x.getDate() - i); w += (C.DB.get('fam:' + C.DB.dayKey(x), [])).length; }
  return `<h2 class="lh">صلّينا معًا اليوم</h2><div class="card"><div class="famrow">${NM.map((n, i) => `<button class="chip fam ${d.includes(i) ? 'on' : ''}" data-i="${i}" aria-pressed="${d.includes(i)}">${n}</button>`).join('')}</div><small id="famw">صلوات جماعية في آخر ٧ أيام: ${C.nf(w)}</small></div>`;
}
export function bind(k) {
  if (k !== 'family') return;
  document.querySelectorAll('.famr').forEach((b) => b.onclick = async () => {
    const i = +b.dataset.r, d = C.DB.get('famr', []), n = d.includes(i) ? d.filter((x) => x !== i) : [...d, i];
    C.DB.set('famr', n); b.classList.toggle('on', n.includes(i)); b.setAttribute('aria-pressed', n.includes(i)); (await import('./prayer.js')).schedule();
  });
  document.querySelectorAll('.fam').forEach((b) => b.onclick = () => {
    const i = +b.dataset.i, d = C.DB.get(key(), []), n = d.includes(i) ? d.filter((x) => x !== i) : [...d, i];
    C.DB.set(key(), n); const s = document.querySelector('.card .famrow'); s.closest('.card').outerHTML = tracker().replace(/^.*?<\/h2>/, ''); bind('family');
  });
}
