package app.azkari.android;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.appwidget.AppWidgetProvider;

public class AzkariWidgetMedium extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { AzkariWidget.refreshAll(c); }
    @Override public void onEnabled(Context c) { AzkariWidget.refreshAll(c); }
    @Override public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        if (AzkariWidget.ACTION_REFRESH.equals(i.getAction())) AzkariWidget.refreshAll(c);
    }
}
