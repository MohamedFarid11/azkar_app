// Native Android notifications (Capacitor Local Notifications). Active only inside the APK.
// In the browser/PWA this file does nothing and the page-timer path is used instead.
const cap = window.Capacitor;
const plug = (name) => { try { return cap?.Plugins?.[name] || cap?.registerPlugin?.(name); } catch { return null; } };
const LN = cap?.isNativePlatform?.() ? plug('LocalNotifications') : null;
const HP = cap?.isNativePlatform?.() ? plug('AzkariHealth') : null;
export const on = !!LN;
const CH = { prayer: 'azkari_prayer', rem: 'azkari_rem', family: 'azkari_rem' };
const SND = ['adhan1', 'adhan2', 'adhan3', 'adhan4', 'adhan5', 'adhan6', 'adhan7', 'adhan8', 'adhan9', 'adhan10', 'adhan11'];
const chFor = (group, i) => (group === 'prayer' && SND.includes(i.sound) ? 'azkari_prayer_' + i.sound : CH[group]);
export const RANGE = { prayer: [1000, 1999], rem: [5000, 9999], family: [3000, 3999] };
export let exactOk = true;
if (on) {
  try {
    if (!('Notification' in window)) {
      const N = function () {}; N.permission = 'default';
      N.requestPermission = async () => { const r = await LN.requestPermissions(); N.permission = r.display === 'granted' ? 'granted' : 'denied'; return N.permission; };
      window.Notification = N;
    }
    const p = await LN.checkPermissions(); window.Notification.permission = p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'default';
    await LN.createChannel({ id: CH.prayer, name: 'مواقيت الصلاة', description: 'تنبيه عند دخول وقت الصلاة', importance: 5, visibility: 1, vibration: true });
    for (const s of SND) await LN.createChannel({ id: 'azkari_prayer_' + s, name: 'مواقيت الصلاة (' + s.replace('adhan', 'أذان ') + ')', description: 'تنبيه عند دخول وقت الصلاة بصوت الأذان', importance: 5, visibility: 1, vibration: true, sound: s + '.mp3' });
    await LN.createChannel({ id: CH.rem, name: 'تذكيرات الأذكار', description: 'تذكيرات الأذكار في الأوقات التي تختارها', importance: 4, visibility: 1, vibration: true });
    try { exactOk = (await LN.checkExactNotificationSetting()).exact_alarm !== 'denied'; } catch {}
    LN.addListener('localNotificationActionPerformed', (e) => { const l = e.notification?.extra?.link; if (l) location.hash = '#' + l; });
  } catch (e) { console.warn('native init', e); }
}
export async function openExactSetting() { try { await LN.changeExactNotificationSetting(); } catch {} }
// Replace every pending notification of one group ('prayer' or 'rem') with the given list.
export async function replace(group, items) {
  if (!on) return;
  try {
    const [lo, hi] = RANGE[group], pend = (await LN.getPending()).notifications.filter((n) => n.id >= lo && n.id <= hi);
    if (pend.length) await LN.cancel({ notifications: pend.map((n) => ({ id: n.id })) });
    if (!items.length || window.Notification?.permission !== 'granted') return;
    await LN.schedule({ notifications: items.map((i) => ({ id: i.id, title: i.title, body: i.body, largeBody: i.large, summaryText: i.summary, largeIcon: 'ic_large', channelId: chFor(group, i), smallIcon: 'ic_stat', iconColor: '#123D32', extra: { link: i.link }, schedule: { at: i.at, allowWhileIdle: true } })) });
  } catch (e) { console.warn('native schedule', e); }
}
export async function pendingCount() { try { return (await LN.getPending()).notifications.length; } catch { return 0; } }

// Save real prayer times where the Android home-screen widget can read them.
export async function saveWidget(data) {
  const P = plug('Preferences'); if (!on || !P) return;
  try { if (data) await P.set({ key: 'widget', value: JSON.stringify(data) }); else await P.remove({ key: 'widget' }); } catch (e) { console.warn('widget data', e); }
}

// ---- notification health + test ----
export const health = async () => { if (!HP) return null; try { return await HP.status(); } catch (e) { console.warn('health', e); return null; } };
export const openSetting = async (what, id) => { try { await HP[what](id ? { id } : {}); } catch (e) { console.warn('open setting', e); } };
export async function pending() { try { return (await LN.getPending()).notifications || []; } catch { return []; } }
export async function requestPerm() { try { const r = await LN.requestPermissions(); return r.display === 'granted'; } catch { return false; } }
export async function enabled() { try { return (await LN.areEnabled()).value; } catch { return false; } }
// Schedule one test notification after `sec` seconds on the same channel the real prayer alarms use.
export async function test(sec, sound, title, body, large, summary) {
  if (!on) return false;
  try {
    await LN.schedule({ notifications: [{ id: 900 + (sec > 5 ? 1 : 0), title, body, largeBody: large, summaryText: summary, largeIcon: 'ic_large', channelId: chFor('prayer', { sound }), smallIcon: 'ic_stat', iconColor: '#123D32', extra: { link: '/notifications' }, schedule: { at: new Date(Date.now() + sec * 1000), allowWhileIdle: true } }] });
    return true;
  } catch (e) { console.warn('test notif', e); return false; }
}

// Location: one place for the browser, iPhone Safari and the APK. Long timeout (the permission prompt counts on some browsers), one retry, clear Arabic errors.
const ua = navigator.userAgent || '';
export function locMsg(code) {
  if (code === 1) return cap?.isNativePlatform?.() ? 'إذن الموقع مرفوض. فعّله من إعدادات الهاتف: التطبيقات ثم سكينة ثم الأذونات ثم الموقع. أو اختر مدينة.'
    : /iphone|ipad/i.test(ua) ? 'إذن الموقع مرفوض. فعّله من الإعدادات: الخصوصية والأمان ثم خدمات الموقع ثم Safari. أو اختر مدينة.'
    : 'إذن الموقع مرفوض. فعّله من إعدادات المتصفح للموقع، أو اختر مدينة.';
  if (code === 3) return 'تأخّر تحديد الموقع. تأكد أن خدمات الموقع مفعّلة وحاول مجددًا، أو اختر مدينة.';
  if (code === 0) return 'هذا الجهاز لا يدعم تحديد الموقع. اختر مدينة.';
  return 'تعذّر تحديد الموقع. فعّل خدمات الموقع في الهاتف وحاول مجددًا، أو اختر مدينة.';
}
export function locate() {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) { no({ code: 0 }); return; }
    const go = (hi, last) => navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4) }),
      (e) => { if (!last && e.code !== 1) go(true, true); else no({ code: e.code }); },
      { enableHighAccuracy: hi, timeout: 30000, maximumAge: 600000 });
    go(false, false);
  });
}
