package app.azkari.android;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Read-only health info about notifications plus shortcuts to the right Android settings screens. */
@CapacitorPlugin(name = "AzkariHealth")
public class AzkariHealth extends Plugin {
    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("maker", Build.MANUFACTURER);
        o.put("model", Build.MODEL);
        o.put("notificationsEnabled", NotificationManagerCompat.from(c).areNotificationsEnabled());
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        o.put("ignoringBattery", pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        boolean exact = true;
        if (Build.VERSION.SDK_INT >= 31) {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            exact = am != null && am.canScheduleExactAlarms();
        }
        o.put("exactAlarm", exact);
        boolean restricted = false;
        ActivityManager act = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        if (Build.VERSION.SDK_INT >= 28 && act != null) restricted = act.isBackgroundRestricted();
        o.put("backgroundRestricted", restricted);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 23 && nm != null) o.put("interruptionFilter", nm.getCurrentInterruptionFilter());
        JSArray chs = new JSArray();
        if (Build.VERSION.SDK_INT >= 26 && nm != null) {
            for (NotificationChannel ch : nm.getNotificationChannels()) {
                JSObject j = new JSObject();
                j.put("id", ch.getId());
                j.put("name", String.valueOf(ch.getName()));
                j.put("importance", ch.getImportance());
                j.put("hasSound", ch.getSound() != null);
                j.put("sound", ch.getSound() == null ? "" : ch.getSound().toString());
                j.put("vibration", ch.shouldVibrate());
                chs.put(j);
            }
        }
        o.put("channels", chs);
        call.resolve(o);
    }

    private void go(PluginCall call, Intent i) {
        try {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    private Intent appInfo() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
    }

    @PluginMethod
    public void openAppNotifications(PluginCall call) {
        Intent i = new Intent(Build.VERSION.SDK_INT >= 26 ? Settings.ACTION_APP_NOTIFICATION_SETTINGS : Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        if (Build.VERSION.SDK_INT >= 26) i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        else i.setData(Uri.parse("package:" + getContext().getPackageName()));
        go(call, i);
    }

    @PluginMethod
    public void openChannel(PluginCall call) {
        String id = call.getString("id", "");
        if (Build.VERSION.SDK_INT < 26) { go(call, appInfo()); return; }
        Intent i = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
        i.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        i.putExtra(Settings.EXTRA_CHANNEL_ID, id);
        go(call, i);
    }

    /** Direct system dialog "let the app run in the background without limits". */
    @PluginMethod
    public void requestIgnoreBattery(PluginCall call) {
        go(call, new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName())));
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        go(call, new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        go(call, appInfo());
    }
}
