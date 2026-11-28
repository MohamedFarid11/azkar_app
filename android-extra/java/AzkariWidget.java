package app.azkari.android;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Shared logic for the Azkari home-screen widgets. Reads prayer times saved by the app (real data only). */
public class AzkariWidget {
    public static final String ACTION_REFRESH = "app.azkari.android.WIDGET_REFRESH";
    static final String[] KEYS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] NAMES = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};
    static final String[] K6 = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] N6 = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};
    static final int[] M6 = {0, 2, 3, 4, 5}; // index of each of the 5 prayers inside the 6 cells
    static final int[] CN = {R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5};
    static final int[] CT = {R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5};

    static JSONObject load(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String s = sp.getString("widget", null);
            return s == null ? null : new JSONObject(s);
        } catch (Exception e) { return null; }
    }

    static String fmt(long ms, boolean h24) {
        SimpleDateFormat f = new SimpleDateFormat(h24 ? "HH:mm" : "h:mm a", new Locale("ar", "EG"));
        return f.format(new Date(ms));
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        long next = -1;
        int[] small = m.getAppWidgetIds(new ComponentName(ctx, AzkariWidgetSmall.class));
        int[] medium = m.getAppWidgetIds(new ComponentName(ctx, AzkariWidgetMedium.class));
        for (int id : small) next = update(ctx, m, id, false);
        for (int id : medium) next = update(ctx, m, id, true);
        if ((small.length + medium.length) > 0 && next > 0) schedule(ctx, next + 3000);
    }

    static void schedule(Context ctx, long at) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            Intent i = new Intent(ctx, AzkariWidgetSmall.class).setAction(ACTION_REFRESH);
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 77, i, fl);
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi); else am.set(AlarmManager.RTC, at, pi);
        } catch (Exception ignored) {}
    }

    /** Returns the time (ms) of the next prayer, or -1 when there is no usable data. */
    static long update(Context ctx, AppWidgetManager m, int id, boolean medium) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), medium ? R.layout.azkari_widget_medium : R.layout.azkari_widget_small);
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        if (open != null) v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(ctx, 0, open, fl));
        long now = System.currentTimeMillis(), next = -1, prev = -1;
        int nextIdx = -1, prevIdx = -1; String hijri = "", loc = ""; boolean h24 = false;
        JSONObject d = load(ctx);
        try {
            if (d != null) {
                h24 = d.optBoolean("h24", false); loc = d.optString("loc", "");
                JSONArray days = d.getJSONArray("days");
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(now));
                JSONObject todayObj = null;
                for (int i = 0; i < days.length(); i++) {
                    JSONObject day = days.getJSONObject(i);
                    if (today.equals(day.optString("date"))) { todayObj = day; hijri = day.optString("h", ""); }
                    JSONObject t = day.getJSONObject("t");
                    for (int k = 0; k < 5; k++) {
                        long at = t.getLong(KEYS[k]);
                        if (at <= now) { prev = at; prevIdx = k; }
                        else if (next < 0) { next = at; nextIdx = k; }
                    }
                }
                if (medium && todayObj != null) {
                    JSONObject t = todayObj.getJSONObject("t");
                    for (int c = 0; c < 6; c++) {
                        v.setTextViewText(CN[c], N6[c]);
                        v.setTextViewText(CT[c], fmt(t.getLong(K6[c]), h24));
                        v.setTextColor(CN[c], nextIdx >= 0 && M6[nextIdx] == c ? 0xFFE9CF93 : 0xAAFFFFFF);
                    }
                }
            }
        } catch (Exception e) { next = -1; }
        if (next < 0) {
            v.setTextViewText(R.id.name, "افتح رفيق المسلم");
            v.setViewVisibility(R.id.cd, View.GONE);
            v.setTextViewText(R.id.time, "لتحديث المواقيت");
            if (medium) { v.setViewVisibility(R.id.elrow, View.GONE); for (int c = 0; c < 6; c++) { v.setTextViewText(CN[c], N6[c]); v.setTextViewText(CT[c], "--"); v.setTextColor(CN[c], 0xAAFFFFFF); } }
        } else {
            v.setTextViewText(R.id.name, NAMES[nextIdx]);
            v.setTextViewText(R.id.time, fmt(next, h24));
            if (Build.VERSION.SDK_INT >= 24) {
                v.setViewVisibility(R.id.cd, View.VISIBLE);
                v.setChronometerCountDown(R.id.cd, true);
                v.setChronometer(R.id.cd, SystemClock.elapsedRealtime() + (next - now), null, true);
            } else v.setViewVisibility(R.id.cd, View.GONE);
            if (medium) {
                if (prev > 0 && Build.VERSION.SDK_INT >= 24) {
                    v.setViewVisibility(R.id.elrow, View.VISIBLE);
                    v.setTextViewText(R.id.prevl, "منذ أذان " + NAMES[prevIdx]);
                    v.setChronometerCountDown(R.id.el, false);
                    v.setChronometer(R.id.el, SystemClock.elapsedRealtime() - (now - prev), null, true);
                } else v.setViewVisibility(R.id.elrow, View.GONE);
            }
        }
        if (medium) { v.setTextViewText(R.id.hijri, hijri); v.setTextViewText(R.id.place, loc); }
        m.updateAppWidget(id, v);
        return next;
    }
}
