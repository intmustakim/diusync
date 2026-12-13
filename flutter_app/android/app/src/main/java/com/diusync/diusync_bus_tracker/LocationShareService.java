package com.diusync.diusync_bus_tracker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class LocationShareService extends Service {
    public static final String ACTION_START = "com.diusync.bustracker.START";
    public static final String ACTION_STOP = "com.diusync.bustracker.STOP";
    public static final String BROADCAST_STATUS = "com.diusync.bustracker.STATUS";

    private static final String CHANNEL_ID = "diusync_live_bus";
    private static final int NOTIF_ID = 1042;
    private static final String BASE_URL = "https://www.diusync.com";

    public static volatile boolean isRunning = false;
    public static volatile String activeSlotKey = "";
    public static volatile String lastStatusText = "Idle Â· Ready to share";
    public static volatile double lastLat = 0.0;
    public static volatile double lastLng = 0.0;
    public static volatile int lastEtaMins = -1;
    public static volatile double lastDistKm = -1.0;

    private LocationManager locationManager;
    private PowerManager.WakeLock wakeLock;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private long lastPostMs = 0L;
    private long lastGoodGpsMs = 0L;

    private String slotKey = "";
    private String routeKey = "";
    private String routeName = "";
    private String direction = "from_home";
    private String busNumber = "1";
    private String sessionId = "";

    private final LocationListener listener = new LocationListener() {
        @Override
        public void onLocationChanged(Location location) {
            if (location == null) return;
            long now = System.currentTimeMillis();
            String prov = location.getProvider();
            float acc = location.hasAccuracy() ? location.getAccuracy() : 999f;
            if ((LocationManager.GPS_PROVIDER.equals(prov) || "fused".equalsIgnoreCase(prov)) && acc <= 40f) {
                lastGoodGpsMs = now;
            } else if (LocationManager.NETWORK_PROVIDER.equals(prov) && (now - lastGoodGpsMs) < 12000L) {
                return;
            }
            if (now - lastPostMs < 2500L) return;
            lastPostMs = now;
            sendLocation(location);
        }

        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {}

        @Override
        public void onProviderEnabled(String provider) {}

        @Override
        public void onProviderDisabled(String provider) {}
    };

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopSharingAndCleanUp("Stopped");
            return START_NOT_STICKY;
        }

        if (ACTION_START.equals(action)) {
            slotKey = safeStr(intent.getStringExtra("slotKey"));
            routeKey = safeStr(intent.getStringExtra("routeKey"));
            routeName = safeStr(intent.getStringExtra("routeName"));
            direction = safeStr(intent.getStringExtra("direction"));
            busNumber = safeStr(intent.getStringExtra("busNumber"));
            if (busNumber.isEmpty()) busNumber = "1";
            sessionId = safeStr(intent.getStringExtra("sessionId"));

            if (slotKey.isEmpty() || sessionId.isEmpty()) {
                stopSelf();
                return START_NOT_STICKY;
            }

            isRunning = true;
            activeSlotKey = slotKey;
            lastPostMs = 0L;
            createNotificationChannel();
            Notification notif = buildNotification("Bus " + busNumber + " Â· " + routeName);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            } else {
                startForeground(NOTIF_ID, notif);
            }

            acquireWakeLock();
            startGpsUpdates();
        }

        return START_STICKY;
    }

    private void startGpsUpdates() {
        locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (locationManager == null) {
            stopSharingAndCleanUp("Location service unavailable");
            return;
        }

        try {
            boolean gpsOn = locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER);
            boolean netOn = locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
            if (!gpsOn && !netOn) {
                emitStatus("Turn ON phone Location (GPS) to share");
                return;
            }

            emitStatus("Getting your locationâ€¦");

            // 1. Immediately grab the freshest lastKnownLocation across all providers (instant unlock!)
            Location bestLast = null;
            List<String> providers = locationManager.getAllProviders();
            for (String p : providers) {
                try {
                    Location loc = locationManager.getLastKnownLocation(p);
                    if (loc != null && (bestLast == null || loc.getTime() > bestLast.getTime())) {
                        bestLast = loc;
                    }
                } catch (Exception ignored) {}
            }
            if (bestLast != null) {
                lastPostMs = System.currentTimeMillis();
                sendLocation(bestLast);
            }

            // 2. Register live updates on FUSED (API 31+), GPS, and NETWORK with 0m minDistance
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                try {
                    locationManager.requestLocationUpdates(
                            LocationManager.FUSED_PROVIDER, 2000L, 0f, listener, Looper.getMainLooper()
                    );
                } catch (Exception ignored) {}
            }
            if (gpsOn) {
                locationManager.requestLocationUpdates(
                        LocationManager.GPS_PROVIDER, 2000L, 0f, listener, Looper.getMainLooper()
                );
            }
            if (netOn) {
                locationManager.requestLocationUpdates(
                        LocationManager.NETWORK_PROVIDER, 3000L, 0f, listener, Looper.getMainLooper()
                );
            }
        } catch (SecurityException se) {
            stopSharingAndCleanUp("Location permission denied");
        }
    }

    private void sendLocation(Location loc) {
        final double lat = loc.getLatitude();
        final double lng = loc.getLongitude();
        final float speedMs = loc.hasSpeed() ? loc.getSpeed() : -1f;
        final float bearing = loc.hasBearing() ? loc.getBearing() : -1f;
        final float accuracy = loc.hasAccuracy() ? loc.getAccuracy() : -1f;

        lastLat = lat;
        lastLng = lng;

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(BASE_URL + "/api/transport/live");
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");

                JSONObject body = new JSONObject();
                body.put("slotKey", slotKey);
                body.put("routeKey", routeKey);
                body.put("routeName", routeName);
                body.put("direction", direction);
                body.put("busNumber", busNumber);
                body.put("lat", lat);
                body.put("lng", lng);
                if (speedMs >= 0f) body.put("speedKmh", Math.round(speedMs * 3.6f));
                if (bearing >= 0f) body.put("heading", Math.round(bearing));
                if (accuracy >= 0f) body.put("accuracy", Math.round(accuracy));
                body.put("sessionId", sessionId);
                body.put("source", "android");

                byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(bytes);
                }

                int code = conn.getResponseCode();
                if (code == 409) {
                    stopSharingAndCleanUp("Bus " + busNumber + " is already booked by another passenger");
                    return;
                }
                if (code >= 200 && code < 300) {
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                        StringBuilder sb = new StringBuilder();
                        String line;
                        while ((line = br.readLine()) != null) sb.append(line);
                        JSONObject resp = new JSONObject(sb.toString());
                        lastEtaMins = resp.optInt("etaMinutes", -1);
                        lastDistKm = resp.optDouble("distanceKm", -1.0);
                    } catch (Exception ignored) {}

                    String msg = "Live Â· Bus " + busNumber
                            + (lastEtaMins > 0 ? " Â· ~" + lastEtaMins + " min (" + lastDistKm + " km)" : "");
                    emitStatus(msg);
                } else {
                    emitStatus("Server error (" + code + "), retryingâ€¦");
                }
            } catch (Exception e) {
                emitStatus("Network hiccup, retryingâ€¦");
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private void stopSharingAndCleanUp(String reason) {
        final String sKey = slotKey;
        final String sId = sessionId;
        isRunning = false;
        activeSlotKey = "";
        emitStatus(reason);

        if (locationManager != null) {
            try {
                locationManager.removeUpdates(listener);
            } catch (Exception ignored) {}
        }
        releaseWakeLock();

        if (!sKey.isEmpty() && !sId.isEmpty()) {
            executor.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    String q = BASE_URL + "/api/transport/live?slotKey="
                            + URLEncoder.encode(sKey, "UTF-8")
                            + "&sessionId=" + URLEncoder.encode(sId, "UTF-8");
                    conn = (HttpURLConnection) new URL(q).openConnection();
                    conn.setRequestMethod("DELETE");
                    conn.setConnectTimeout(6000);
                    conn.setReadTimeout(6000);
                    conn.getResponseCode();
                } catch (Exception ignored) {
                } finally {
                    if (conn != null) conn.disconnect();
                }
            });
        }

        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private void emitStatus(String text) {
        lastStatusText = text;
        Intent b = new Intent(BROADCAST_STATUS);
        b.setPackage(getPackageName());
        b.putExtra("status", text);
        b.putExtra("running", isRunning);
        b.putExtra("lat", lastLat);
        b.putExtra("lng", lastLng);
        sendBroadcast(b);
    }

    private void acquireWakeLock() {
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null && (wakeLock == null || !wakeLock.isHeld())) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "DIUSync::BusTracker");
            wakeLock.acquire(4 * 60 * 60 * 1000L);
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {}
        }
        wakeLock = null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "DIUSync Live Bus Sharing",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private Notification buildNotification(String text) {
        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent openPi = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, LocationShareService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(
                this, 1, stopIntent, PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        return builder
                .setContentTitle("DIUSync Bus Tracker")
                .setContentText(text)
                .setSmallIcon(R.drawable.diusync_logo)
                .setContentIntent(openPi)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_menu_close_clear_cancel, "Stop Sharing", stopPi
                ).build())
                .build();
    }

    private static String safeStr(String s) {
        return s == null ? "" : s.trim();
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        isRunning = false;
        releaseWakeLock();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}

