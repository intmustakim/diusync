package com.diusync.bustracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class MainActivity extends Activity {
    private static final String BASE_URL = "https://www.diusync.com";
    private static final String RTDB_TRANSPORT_URL =
            "https://diusyncs-default-rtdb.firebaseio.com/transportData/transport.json";
    private static final int REQ_PERMS = 2001;

    static class RouteItem {
        String key;
        String label;
        String name;
    }

    private final List<RouteItem> routes = new ArrayList<>();
    private final List<String> activeSlotKeys = new ArrayList<>();
    private final Handler pollHandler = new Handler(Looper.getMainLooper());

    private Spinner routeSpinner;
    private Button btnToCampus;
    private Button btnFromCampus;
    private EditText busInput;
    private final Button[] presetBtns = new Button[3];
    private Button btnAction;
    private TextView statusText;
    private TextView livePillText;
    private WebView mapWebView;
    private boolean mapReady = false;

    private String selectedDirection = "from_home";
    private String sessionId;

    private final Runnable livePollTask = new Runnable() {
        @Override
        public void run() {
            fetchBookedSlotsAndMap();
            pollHandler.postDelayed(this, 5000);
        }
    };

    private final BroadcastReceiver statusReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String msg = intent.getStringExtra("status");
            if (msg != null) {
                statusText.setText(msg);
            }
            double lat = intent.getDoubleExtra("lat", 0.0);
            double lng = intent.getDoubleExtra("lng", 0.0);
            if (lat != 0.0 && lng != 0.0) {
                updateMapPoint(lat, lng, getBusNumber(), LocationShareService.lastEtaMins);
            }
            refreshActionButton();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        sessionId = getSharedPreferences("diusync_bus", MODE_PRIVATE)
                .getString("sessionId", null);
        if (sessionId == null) {
            sessionId = "and_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
            getSharedPreferences("diusync_bus", MODE_PRIVATE)
                    .edit().putString("sessionId", sessionId).apply();
        }

        buildUi();
        requestLocationPermissions();
        fetchRoutesAndLocks();
    }

    @Override
    protected void onResume() {
        super.onResume();
        IntentFilter filter = new IntentFilter(LocationShareService.BROADCAST_STATUS);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(statusReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(statusReceiver, filter);
        }
        statusText.setText(LocationShareService.lastStatusText);
        if (LocationShareService.lastLat != 0.0 && LocationShareService.lastLng != 0.0) {
            updateMapPoint(
                    LocationShareService.lastLat,
                    LocationShareService.lastLng,
                    getBusNumber(),
                    LocationShareService.lastEtaMins
            );
        }
        refreshActionButton();
        pollHandler.post(livePollTask);
    }

    @Override
    protected void onPause() {
        super.onPause();
        pollHandler.removeCallbacks(livePollTask);
        try {
            unregisterReceiver(statusReceiver);
        } catch (Exception ignored) {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0E0E0D"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(16);
        root.setPadding(pad, dp(34), pad, dp(28));

        // 1. Website-matched Top Header (Logo + DIU Sync + Status Pill)
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(2), 0, dp(2), dp(14));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.diusync_logo);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(dp(40), dp(40));
        logoLp.rightMargin = dp(10);
        header.addView(logo, logoLp);

        LinearLayout titleCol = new LinearLayout(this);
        titleCol.setOrientation(LinearLayout.VERTICAL);
        TextView title = new TextView(this);
        title.setText("DIU Sync");
        title.setTextColor(Color.parseColor("#F3F3F0"));
        title.setTextSize(20f);
        title.setTypeface(null, Typeface.BOLD);
        titleCol.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("Live Transport & Bus Sharer");
        subtitle.setTextColor(Color.parseColor("#9B9B95"));
        subtitle.setTextSize(12f);
        titleCol.addView(subtitle);
        header.addView(titleCol, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        livePillText = new TextView(this);
        livePillText.setText("READY");
        livePillText.setTextColor(Color.parseColor("#10B981"));
        livePillText.setTextSize(10.5f);
        livePillText.setTypeface(null, Typeface.BOLD);
        livePillText.setPadding(dp(11), dp(5), dp(11), dp(5));
        livePillText.setBackground(makeRounded(Color.parseColor("#161615"), Color.parseColor("#2A2A28"), 20));
        header.addView(livePillText);
        root.addView(header);

        // 2. LIVE MAP AT THE TOP (Pathao / Uber Hero Map Card)
        LinearLayout mapCard = new LinearLayout(this);
        mapCard.setOrientation(LinearLayout.VERTICAL);
        mapCard.setPadding(dp(8), dp(8), dp(8), dp(8));
        mapCard.setBackground(makeRounded(Color.parseColor("#161615"), Color.parseColor("#2A2A28"), 20));

        mapWebView = new WebView(this);
        WebSettings ws = mapWebView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        mapWebView.setBackgroundColor(Color.parseColor("#0E0E0D"));
        mapWebView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                mapReady = true;
                if (LocationShareService.lastLat != 0.0 && LocationShareService.lastLng != 0.0) {
                    updateMapPoint(
                            LocationShareService.lastLat,
                            LocationShareService.lastLng,
                            getBusNumber(),
                            LocationShareService.lastEtaMins
                    );
                }
            }
        });
        mapWebView.loadDataWithBaseURL("https://www.diusync.com", buildLeafletHtml(), "text/html", "UTF-8", null);
        mapCard.addView(mapWebView, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(300)));
        root.addView(mapCard);

        // 3. DIUSync Homepage-Style Control Card (.cmd)
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        cardLp.topMargin = dp(12);
        card.setPadding(dp(16), dp(14), dp(16), dp(16));
        card.setBackground(makeRounded(Color.parseColor("#161615"), Color.parseColor("#2A2A28"), 20));

        // Segmented Direction Switch (.seg style)
        LinearLayout segWrap = new LinearLayout(this);
        segWrap.setOrientation(LinearLayout.HORIZONTAL);
        segWrap.setPadding(dp(4), dp(4), dp(4), dp(4));
        segWrap.setBackground(makeRounded(Color.parseColor("#0E0E0D"), Color.parseColor("#2A2A28"), 14));
        btnToCampus = makeToggleBtn("To Campus");
        btnFromCampus = makeToggleBtn("From Campus");
        btnToCampus.setOnClickListener(v -> {
            selectedDirection = "from_home";
            refreshDirectionButtons();
            refreshActionButton();
            fetchBookedSlotsAndMap();
        });
        btnFromCampus.setOnClickListener(v -> {
            selectedDirection = "from_campus";
            refreshDirectionButtons();
            refreshActionButton();
            fetchBookedSlotsAndMap();
        });
        segWrap.addView(btnToCampus, new LinearLayout.LayoutParams(0, dp(38), 1f));
        View spacer = new View(this);
        segWrap.addView(spacer, new LinearLayout.LayoutParams(dp(4), dp(1)));
        segWrap.addView(btnFromCampus, new LinearLayout.LayoutParams(0, dp(38), 1f));
        card.addView(segWrap);

        // Route Selector
        LinearLayout routeHdr = new LinearLayout(this);
        routeHdr.setOrientation(LinearLayout.HORIZONTAL);
        routeHdr.setGravity(Gravity.CENTER_VERTICAL);
        TextView rLbl = makeLabel("ROUTE");
        routeHdr.addView(rLbl, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        TextView refreshBtn = new TextView(this);
        refreshBtn.setText("Refresh");
        refreshBtn.setTextColor(Color.parseColor("#10B981"));
        refreshBtn.setTextSize(12f);
        refreshBtn.setTypeface(null, Typeface.BOLD);
        refreshBtn.setPadding(dp(8), dp(10), dp(4), dp(4));
        refreshBtn.setOnClickListener(v -> fetchRoutesAndLocks());
        routeHdr.addView(refreshBtn);
        card.addView(routeHdr);

        routeSpinner = new Spinner(this);
        routeSpinner.setBackground(makeRounded(Color.parseColor("#1F1F1D"), Color.parseColor("#3A3A36"), 12));
        routeSpinner.setPadding(dp(12), dp(10), dp(12), dp(10));
        routeSpinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> p, View v, int pos, long id) {
                refreshActionButton();
                fetchBookedSlotsAndMap();
            }
            @Override
            public void onNothingSelected(AdapterView<?> p) {}
        });
        card.addView(routeSpinner);

        // Bus Number Input + Quick Chips
        card.addView(makeLabel("BUS NUMBER / CODE (SYNCS TO WEBSITE)"));
        busInput = new EditText(this);
        busInput.setText("1");
        busInput.setHint("e.g. 1, 2, 12, Surjomukhi");
        busInput.setHintTextColor(Color.parseColor("#6C6C67"));
        busInput.setTextColor(Color.parseColor("#F3F3F0"));
        busInput.setTextSize(14f);
        busInput.setSingleLine(true);
        busInput.setPadding(dp(14), dp(12), dp(14), dp(12));
        busInput.setBackground(makeRounded(Color.parseColor("#1F1F1D"), Color.parseColor("#3A3A36"), 12));
        busInput.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override
            public void afterTextChanged(Editable s) {
                refreshPresetButtons();
                refreshActionButton();
            }
        });
        card.addView(busInput);

        LinearLayout presetRow = new LinearLayout(this);
        presetRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams presetLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        presetLp.topMargin = dp(8);
        for (int i = 0; i < 3; i++) {
            final String numStr = String.valueOf(i + 1);
            presetBtns[i] = makeToggleBtn("Bus #" + numStr);
            presetBtns[i].setOnClickListener(v -> busInput.setText(numStr));
            presetRow.addView(presetBtns[i], new LinearLayout.LayoutParams(0, dp(36), 1f));
            if (i < 2) {
                View gap = new View(this);
                presetRow.addView(gap, new LinearLayout.LayoutParams(dp(8), dp(1)));
            }
        }
        card.addView(presetRow, presetLp);

        // Primary Start / Stop CTA
        btnAction = new Button(this);
        btnAction.setAllCaps(false);
        btnAction.setTextSize(14.5f);
        btnAction.setTypeface(null, Typeface.BOLD);
        LinearLayout.LayoutParams actionLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(50)
        );
        actionLp.topMargin = dp(16);
        btnAction.setOnClickListener(v -> onActionClick());
        card.addView(btnAction, actionLp);

        statusText = new TextView(this);
        statusText.setText("Idle · Ready to share");
        statusText.setTextColor(Color.parseColor("#9B9B95"));
        statusText.setTextSize(12.5f);
        statusText.setGravity(Gravity.CENTER);
        statusText.setPadding(0, dp(10), 0, 0);
        card.addView(statusText);

        root.addView(card, cardLp);
        scroll.addView(root);
        setContentView(scroll);

        refreshDirectionButtons();
        refreshPresetButtons();
        refreshActionButton();
    }

    private String getBusNumber() {
        String raw = busInput.getText().toString().trim().replaceAll("[^A-Za-z0-9\\- ]", "");
        if (raw.length() > 20) raw = raw.substring(0, 20);
        return raw.isEmpty() ? "1" : raw;
    }

    private String getBusSlug() {
        String slug = getBusNumber().toLowerCase().replaceAll("[^a-z0-9]+", "_").replaceAll("^_|_$", "");
        return slug.isEmpty() ? "1" : slug;
    }

    private String getCurrentSlotKey() {
        if (routes.isEmpty() || routeSpinner.getSelectedItemPosition() < 0) return "";
        RouteItem r = routes.get(routeSpinner.getSelectedItemPosition());
        return r.key + "__" + selectedDirection + "__bus_" + getBusSlug();
    }

    private void onActionClick() {
        if (LocationShareService.isRunning) {
            Intent stop = new Intent(this, LocationShareService.class);
            stop.setAction(LocationShareService.ACTION_STOP);
            startService(stop);
            return;
        }

        if (routes.isEmpty()) {
            Toast.makeText(this, "Loading routes, please wait…", Toast.LENGTH_SHORT).show();
            fetchRoutesAndLocks();
            return;
        }

        if (!hasLocationPerm()) {
            requestLocationPermissions();
            return;
        }

        String slotKey = getCurrentSlotKey();
        if (activeSlotKeys.contains(slotKey)) {
            Toast.makeText(this, "Bus " + getBusNumber() + " is already booked!", Toast.LENGTH_SHORT).show();
            return;
        }

        RouteItem route = routes.get(routeSpinner.getSelectedItemPosition());
        Intent start = new Intent(this, LocationShareService.class);
        start.setAction(LocationShareService.ACTION_START);
        start.putExtra("slotKey", slotKey);
        start.putExtra("routeKey", route.key);
        start.putExtra("routeName", route.name);
        start.putExtra("direction", selectedDirection);
        start.putExtra("busNumber", getBusNumber());
        start.putExtra("sessionId", sessionId);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(start);
        } else {
            startService(start);
        }
    }

    private void updateMapPoint(double lat, double lng, String busLabel, int etaMins) {
        if (!mapReady || mapWebView == null) return;
        String safeLabel = busLabel.replace("'", "");
        String js = "if(window.updateBus){window.updateBus(" + lat + "," + lng + ",'" + safeLabel + "'," + etaMins + ");}";
        mapWebView.evaluateJavascript(js, null);
    }

    private void refreshDirectionButtons() {
        styleSegment(btnToCampus, "from_home".equals(selectedDirection));
        styleSegment(btnFromCampus, "from_campus".equals(selectedDirection));
    }

    private void refreshPresetButtons() {
        String cur = getBusNumber();
        for (int i = 0; i < 3; i++) {
            styleToggle(presetBtns[i], cur.equals(String.valueOf(i + 1)));
        }
    }

    private void refreshActionButton() {
        if (LocationShareService.isRunning) {
            livePillText.setText("● LIVE");
            livePillText.setTextColor(Color.parseColor("#10B981"));
            btnAction.setText("Stop Live Sharing");
            btnAction.setTextColor(Color.WHITE);
            btnAction.setBackground(makeRounded(Color.parseColor("#E11D48"), Color.TRANSPARENT, 14));
        } else {
            livePillText.setText("READY");
            livePillText.setTextColor(Color.parseColor("#9B9B95"));
            btnAction.setText("Start Live Sharing · Bus " + getBusNumber());
            btnAction.setTextColor(Color.WHITE);
            btnAction.setBackground(makeRounded(Color.parseColor("#10B981"), Color.TRANSPARENT, 14));
        }
    }

    private void fetchRoutesAndLocks() {
        new Thread(() -> {
            List<RouteItem> loaded = new ArrayList<>();
            try {
                loaded = parseRoutesJson(httpGet(BASE_URL + "/api/transport"));
            } catch (Exception ignored) {}

            if (loaded.isEmpty()) {
                try {
                    loaded = parseRoutesJson(httpGet(RTDB_TRANSPORT_URL));
                } catch (Exception ignored) {}
            }

            final List<RouteItem> finalRoutes = loaded;
            runOnUiThread(() -> {
                if (!finalRoutes.isEmpty()) {
                    routes.clear();
                    routes.addAll(finalRoutes);
                    List<String> labels = new ArrayList<>();
                    for (RouteItem item : routes) labels.add(item.label);

                    ArrayAdapter<String> adapter = new ArrayAdapter<String>(
                            this, android.R.layout.simple_spinner_item, labels
                    ) {
                        @Override
                        public View getView(int pos, View convertView, ViewGroup parent) {
                            TextView tv = (TextView) super.getView(pos, convertView, parent);
                            tv.setTextColor(Color.parseColor("#F3F3F0"));
                            tv.setTextSize(13.5f);
                            tv.setTypeface(null, Typeface.BOLD);
                            return tv;
                        }

                        @Override
                        public View getDropDownView(int pos, View convertView, ViewGroup parent) {
                            TextView tv = (TextView) super.getDropDownView(pos, convertView, parent);
                            tv.setBackgroundColor(Color.parseColor("#1F1F1D"));
                            tv.setTextColor(Color.parseColor("#F3F3F0"));
                            tv.setTextSize(13.5f);
                            tv.setPadding(dp(14), dp(12), dp(14), dp(12));
                            return tv;
                        }
                    };
                    routeSpinner.setAdapter(adapter);
                    refreshActionButton();
                } else {
                    statusText.setText("Tap Refresh to load routes");
                }
            });
            fetchBookedSlotsAndMap();
        }).start();
    }

    private List<RouteItem> parseRoutesJson(String jsonStr) throws Exception {
        JSONObject root = new JSONObject(jsonStr);
        JSONObject data = root.optJSONObject("data");
        List<RouteItem> loaded = new ArrayList<>();
        if (data != null) {
            addRoutes(loaded, data.optJSONArray("regular_road"), "Regular");
            addRoutes(loaded, data.optJSONArray("shuttle_road"), "Shuttle");
            addRoutes(loaded, data.optJSONArray("friday_road"), "Friday");
        }
        return loaded;
    }

    private void fetchBookedSlotsAndMap() {
        final String curRouteKey = (!routes.isEmpty() && routeSpinner.getSelectedItemPosition() >= 0)
                ? routes.get(routeSpinner.getSelectedItemPosition()).key
                : "";
        new Thread(() -> {
            try {
                String jsonStr = httpGet(BASE_URL + "/api/transport/live");
                JSONObject root = new JSONObject(jsonStr);
                JSONArray buses = root.optJSONArray("buses");
                List<String> next = new ArrayList<>();
                JSONObject firstMatch = null;
                if (buses != null) {
                    for (int i = 0; i < buses.length(); i++) {
                        JSONObject b = buses.optJSONObject(i);
                        if (b == null) continue;
                        next.add(b.optString("slotKey"));
                        if (firstMatch == null
                                && (curRouteKey.isEmpty() || curRouteKey.equals(b.optString("routeKey")))
                                && selectedDirection.equals(b.optString("direction"))) {
                            firstMatch = b;
                        }
                    }
                }
                final JSONObject match = firstMatch;
                runOnUiThread(() -> {
                    activeSlotKeys.clear();
                    activeSlotKeys.addAll(next);
                    if (!LocationShareService.isRunning && match != null) {
                        updateMapPoint(
                                match.optDouble("lat", 0.0),
                                match.optDouble("lng", 0.0),
                                match.optString("busNumber", "1"),
                                match.optInt("etaMinutes", -1)
                        );
                    }
                });
            } catch (Exception ignored) {}
        }).start();
    }

    private void addRoutes(List<RouteItem> out, JSONArray arr, String group) {
        if (arr == null) return;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject o = arr.optJSONObject(i);
            if (o == null) continue;
            RouteItem item = new RouteItem();
            item.key = group + "_" + o.optInt("id");
            item.name = o.optString("name");
            item.label = "[" + group + "] " + item.name;
            out.add(item);
        }
    }

    private String httpGet(String urlStr) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(8000);
        conn.setReadTimeout(8000);
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            return sb.toString();
        } finally {
            conn.disconnect();
        }
    }

    private boolean hasLocationPerm() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void requestLocationPermissions() {
        List<String> perms = new ArrayList<>();
        perms.add(Manifest.permission.ACCESS_FINE_LOCATION);
        perms.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        requestPermissions(perms.toArray(new String[0]), REQ_PERMS);
    }

    private TextView makeLabel(String text) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor("#9B9B95"));
        tv.setTextSize(10.5f);
        tv.setTypeface(null, Typeface.BOLD);
        tv.setPadding(dp(2), dp(12), 0, dp(6));
        return tv;
    }

    private Button makeToggleBtn(String text) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(12.5f);
        b.setTypeface(null, Typeface.BOLD);
        return b;
    }

    private void styleSegment(Button b, boolean active) {
        if (active) {
            b.setTextColor(Color.parseColor("#0E0E0D"));
            b.setBackground(makeRounded(Color.parseColor("#F3F3F0"), Color.TRANSPARENT, 10));
        } else {
            b.setTextColor(Color.parseColor("#9B9B95"));
            b.setBackground(makeRounded(Color.TRANSPARENT, Color.TRANSPARENT, 10));
        }
    }

    private void styleToggle(Button b, boolean active) {
        if (active) {
            b.setTextColor(Color.parseColor("#0E0E0D"));
            b.setBackground(makeRounded(Color.parseColor("#F3F3F0"), Color.parseColor("#F3F3F0"), 10));
        } else {
            b.setTextColor(Color.parseColor("#F3F3F0"));
            b.setBackground(makeRounded(Color.parseColor("#1F1F1D"), Color.parseColor("#3A3A36"), 10));
        }
    }

    private GradientDrawable makeRounded(int bg, int stroke, int radiusDp) {
        GradientDrawable gd = new GradientDrawable();
        gd.setColor(bg);
        gd.setCornerRadius(dp(radiusDp));
        gd.setStroke(dp(1), stroke);
        return gd;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private String buildLeafletHtml() {
        return "<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width,initial-scale=1,maximum-scale=1'>"
                + "<link rel='stylesheet' href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'/>"
                + "<script src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'></script>"
                + "<style>"
                + "html,body,#m{margin:0;padding:0;width:100%;height:100%;background:#111315;font-family:system-ui,sans-serif;}"
                + ".leaflet-tile-pane{filter:saturate(0.45) invert(92%) hue-rotate(180deg) brightness(0.95) contrast(1.08);}"
                + ".eta-notch{position:fixed;top:10px;left:10px;z-index:999;background:rgba(14,14,13,.88);border:1px solid rgba(255,255,255,.14);color:#f3f3f0;padding:6px 12px;border-radius:999px;font-size:11.5px;font-weight:700;display:flex;align-items:center;gap:7px;backdrop-filter:blur(8px);box-shadow:0 8px 20px rgba(0,0,0,.4);}"
                + ".eta-dot{width:8px;height:8px;border-radius:999px;background:#10b981;}"
                + "</style></head><body>"
                + "<div class='eta-notch'><span class='eta-dot'></span><span id='ep'>DIU Smart City (DSC)</span></div>"
                + "<div id='m'></div><script>"
                + "var dest=[23.8768,90.3204];"
                + "var m=L.map('m',{zoomControl:true,attributionControl:false}).setView(dest,13);"
                + "L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(m);"
                + "var dIcon=L.divIcon({className:'',iconSize:[110,38],iconAnchor:[55,34],html:'<div style=\"display:flex;flex-direction:column;align-items:center;\"><div style=\"background:#141413;color:#fff;border:1.5px solid rgba(255,255,255,.25);padding:2px 8px;border-radius:999px;font:700 10px system-ui;margin-bottom:3px;\">DSC Campus</div><div style=\"width:12px;height:12px;border-radius:999px;background:#141413;border:2.5px solid #fff;\"></div></div>'});"
                + "L.marker(dest,{icon:dIcon}).addTo(m);"
                + "var bm=null,glow=null,line=null,lastRouteAt=0;"
                + "window.updateBus=function(lat,lng,lbl,eta){"
                + "var txt='Bus '+lbl+(eta>0?' · '+eta+'m':'');"
                + "var ic=L.divIcon({className:'',iconSize:[90,48],iconAnchor:[45,32],"
                + "html:'<div style=\"display:flex;flex-direction:column;align-items:center;\"><div style=\"background:#10b981;color:#fff;border:2px solid #fff;padding:2px 8px;border-radius:999px;font:800 10px system-ui;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.4);margin-bottom:3px;\">'+txt+'</div><div style=\"width:14px;height:14px;border-radius:999px;background:#10b981;border:2.5px solid #fff;\"></div></div>'});"
                + "if(!bm){bm=L.marker([lat,lng],{icon:ic}).addTo(m);m.fitBounds([[lat,lng],dest],{padding:[40,40],maxZoom:15});}"
                + "else{bm.setLatLng([lat,lng]);bm.setIcon(ic);}"
                + "var ep=document.getElementById('ep');"
                + "if(ep)ep.textContent='Bus '+lbl+(eta>0?' · ~'+eta+' min to DSC':' · Live');"
                + "var now=Date.now();if(now-lastRouteAt>15000){lastRouteAt=now;"
                + "fetch('https://router.project-osrm.org/route/v1/driving/'+lng+','+lat+';'+dest[1]+','+dest[0]+'?overview=full&geometries=geojson')"
                + ".then(function(r){return r.json()}).then(function(d){"
                + "if(d&&d.routes&&d.routes[0]&&d.routes[0].geometry){"
                + "var pts=d.routes[0].geometry.coordinates.map(function(c){return[c[1],c[0]];});"
                + "if(glow)glow.remove();if(line)line.remove();"
                + "glow=L.polyline(pts,{color:'#10b981',weight:10,opacity:0.25}).addTo(m);"
                + "line=L.polyline(pts,{color:'#10b981',weight:4,opacity:0.95}).addTo(m);"
                + "}}).catch(function(){});}"
                + "};</script></body></html>";
    }
}
