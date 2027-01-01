package com.umutk.treatbite;

import android.app.*;
import android.content.*;
import android.os.*;

/** Keeps the process alive while a game is open, so switching apps does not close it. */
public class KeepService extends Service {
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent i, int f, int id) {
        Notification.Builder b = null;
        try { // notification channels are newer than the SDK this can be built with
            Class<?> c = Class.forName("android.app.NotificationChannel");
            Object ch = c.getConstructor(String.class, CharSequence.class, int.class).newInstance("play", "Open game", 1);
            NotificationManager.class.getMethod("createNotificationChannel", c).invoke(getSystemService(NOTIFICATION_SERVICE), ch);
            b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "play");
        } catch (Exception e) { b = new Notification.Builder(this); }
        PendingIntent p = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), 0x04000000 | PendingIntent.FLAG_UPDATE_CURRENT);
        try { startForeground(1, b.setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Treat-Bite").setContentText("Game open").setContentIntent(p).setOngoing(true).build()); } catch (Throwable e) { stopSelf(); }
        return START_NOT_STICKY;
    }
    @Override public void onTaskRemoved(Intent i) { stopSelf(); }
}
