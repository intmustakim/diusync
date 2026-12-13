package com.diusync.bustracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.ViewOutlineProvider;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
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
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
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
    private boolean suppressRouteSave = false;
    private boolean userManuallySelectedRoute = false;
    private boolean autoRouteApplied = false;
    private boolean hasPendingAutoLocation = false;
    private double pendingAutoLat = 0.0;
    private double pendingAutoLng = 0.0;
    private LocationManager locationManager;
    private LocationListener oneShotLocationListener;

    private final Runnable livePollTask = new Runnable() {
        @Override
        public void run() {
            fetchBookedSlotsAndMap();
            pollHandler.postDelayed(this, 3000);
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
        SharedPreferences prefs = getSharedPreferences("diusync_bus", MODE_PRIVATE);
        sessionId = prefs.getString("sessionId", null);
        if (sessionId == null) {
            sessionId = "and_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
            prefs.edit().putString("sessionId", sessionId).apply();
        }
        selectedDirection = prefs.getString("savedDirection", "from_home");
        String savedBus = prefs.getString("savedBusNumber", "1");

        buildUi();
        if (savedBus != null && !savedBus.isEmpty()) {
            busInput.setText(savedBus);
        }
        requestLocationPermissions();
        fetchRoutesAndLocks();
        detectAndSelectRouteFromLocation(false);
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
        stopOneShotLocation();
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
        subtitle.setText("Campus transport · Live Tracker");
        subtitle.setTextColor(Color.parseColor("#9B9B95"));
        subtitle.setTextSize(12f);
        titleCol.addView(subtitle);
        header.addView(titleCol, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        livePillText = new TextView(this);
        livePillText.setText("● READY");
        livePillText.setTextColor(Color.parseColor("#4ADE80"));
        livePillText.setTextSize(10.5f);
        livePillText.setTypeface(null, Typeface.BOLD);
        livePillText.setPadding(dp(11), dp(5), dp(11), dp(5));
        livePillText.setBackground(makeRounded(Color.parseColor("#16281E"), Color.parseColor("#2A2A28"), 20));
        header.addView(livePillText);
        root.addView(header);

        // 2. LIVE MAP AT THE TOP (Transport Page Hero Map Card)
        LinearLayout mapCard = new LinearLayout(this);
        mapCard.setOrientation(LinearLayout.VERTICAL);
        mapCard.setPadding(dp(10), dp(10), dp(10), dp(10));
        mapCard.setBackground(makeRounded(Color.parseColor("#161615"), Color.parseColor("#2A2A28"), 24));

        mapWebView = new WebView(this);
        WebSettings ws = mapWebView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        mapWebView.setBackgroundColor(Color.parseColor("#0E0E0D"));
        mapWebView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                mapReady = true;
                syncDestinationToMap();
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
        mapWebView.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View view, Outline outline) {
                outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), dp(18));
            }
        });
        mapWebView.setClipToOutline(true);
        mapCard.addView(mapWebView, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(320)));
        root.addView(mapCard);

        // 3. Transport Page-Matched Control Card (.tr-mc / .tr-cd)
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        cardLp.topMargin = dp(12);
        card.setPadding(dp(16), dp(16), dp(16), dp(16));
        card.setBackground(makeRounded(Color.parseColor("#161615"), Color.parseColor("#2A2A28"), 24));

        // Segmented Direction Switch (.tr-dr style)
        LinearLayout segWrap = new LinearLayout(this);
        segWrap.setOrientation(LinearLayout.HORIZONTAL);
        segWrap.setPadding(dp(4), dp(4), dp(4), dp(4));
        segWrap.setBackground(makeRounded(Color.parseColor("#222220"), Color.parseColor("#2A2A28"), 14));
        btnToCampus = makeToggleBtn("To Campus");
        btnFromCampus = makeToggleBtn("From Campus");
        btnToCampus.setOnClickListener(v -> {
            selectedDirection = "from_home";
            getSharedPreferences("diusync_bus", MODE_PRIVATE)
                    .edit().putString("savedDirection", selectedDirection).apply();
            refreshDirectionButtons();
            syncDestinationToMap();
            refreshActionButton();
            fetchBookedSlotsAndMap();
        });
        btnFromCampus.setOnClickListener(v -> {
            selectedDirection = "from_campus";
            getSharedPreferences("diusync_bus", MODE_PRIVATE)
                    .edit().putString("savedDirection", selectedDirection).apply();
            refreshDirectionButtons();
            syncDestinationToMap();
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

        TextView autoBtn = new TextView(this);
        autoBtn.setText("Auto GPS");
        autoBtn.setTextColor(Color.parseColor("#38BDF8"));
        autoBtn.setTextSize(11.5f);
        autoBtn.setTypeface(null, Typeface.BOLD);
        autoBtn.setPadding(dp(10), dp(5), dp(10), dp(5));
        autoBtn.setBackground(makeRounded(Color.parseColor("#16232C"), Color.parseColor("#253A4A"), 10));
        LinearLayout.LayoutParams autoLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        autoLp.rightMargin = dp(6);
        autoLp.topMargin = dp(6);
        autoLp.bottomMargin = dp(6);
        autoBtn.setOnClickListener(v -> {
            userManuallySelectedRoute = false;
            detectAndSelectRouteFromLocation(true);
        });
        routeHdr.addView(autoBtn, autoLp);

        TextView refreshBtn = new TextView(this);
        refreshBtn.setText("Refresh");
        refreshBtn.setTextColor(Color.parseColor("#4ADE80"));
        refreshBtn.setTextSize(11.5f);
        refreshBtn.setTypeface(null, Typeface.BOLD);
        refreshBtn.setPadding(dp(10), dp(5), dp(10), dp(5));
        refreshBtn.setBackground(makeRounded(Color.parseColor("#16281E"), Color.parseColor("#234230"), 10));
        LinearLayout.LayoutParams refLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
        );
        refLp.topMargin = dp(6);
        refLp.bottomMargin = dp(6);
        refreshBtn.setOnClickListener(v -> fetchRoutesAndLocks());
        routeHdr.addView(refreshBtn, refLp);
        card.addView(routeHdr);

        routeSpinner = new Spinner(this);
        routeSpinner.setBackground(makeRounded(Color.parseColor("#222220"), Color.parseColor("#2A2A28"), 16));
        routeSpinner.setPadding(dp(14), dp(12), dp(14), dp(12));
        routeSpinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> p, View v, int pos, long id) {
                if (!suppressRouteSave && pos >= 0 && pos < routes.size()) {
                    userManuallySelectedRoute = true;
                    getSharedPreferences("diusync_bus", MODE_PRIVATE)
                            .edit().putString("savedRouteKey", routes.get(pos).key).apply();
                }
                refreshDirectionButtons();
                syncDestinationToMap();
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
        busInput.setBackground(makeRounded(Color.parseColor("#222220"), Color.parseColor("#2A2A28"), 16));
        busInput.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override
            public void afterTextChanged(Editable s) {
                getSharedPreferences("diusync_bus", MODE_PRIVATE)
                        .edit().putString("savedBusNumber", getBusNumber()).apply();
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

    private static class DestInfo {
        double lat;
        double lng;
        String label;
        DestInfo(double lat, double lng, String label) {
            this.lat = lat;
            this.lng = lng;
            this.label = label;
        }
    }

    private DestInfo resolveDestination() {
        if ("from_home".equals(selectedDirection)) {
            return new DestInfo(23.8768, 90.3204, "DSC Campus");
        }
        String rName = "";
        if (!routes.isEmpty() && routeSpinner != null && routeSpinner.getSelectedItemPosition() >= 0) {
            rName = routes.get(routeSpinner.getSelectedItemPosition()).name;
        }
        String low = rName == null ? "" : rName.toLowerCase(Locale.US);
        if (low.contains("ecb")) return new DestInfo(23.82258, 90.39343, "ECB Chattar");
        if (low.contains("dhanmondi")) return new DestInfo(23.75755, 90.37542, "Dhanmondi");
        if (low.contains("uttara")) return new DestInfo(23.8682, 90.4004, "Uttara");
        if (low.contains("mirpur 10") || low.contains("mirpur-10")) return new DestInfo(23.8071, 90.3686, "Mirpur 10");
        if (low.contains("sony") || low.contains("mirpur")) return new DestInfo(23.80049, 90.35539, "Mirpur 1");
        if (low.contains("technical")) return new DestInfo(23.7812, 90.3514, "Technical");
        if (low.contains("baipail")) return new DestInfo(23.9475, 90.2683, "Baipail");
        if (low.contains("nabinagar")) return new DestInfo(23.9134, 90.2591, "Nabinagar");
        if (low.contains("dhamrai")) return new DestInfo(23.9108, 90.2148, "Dhamrai");
        if (low.contains("c&b")) return new DestInfo(23.86977, 90.27080, "C&B");
        if (low.contains("savar")) return new DestInfo(23.8583, 90.2667, "Savar");
        if (low.contains("tongi")) return new DestInfo(23.8794, 90.4005, "Tongi");
        if (low.contains("konabari") || low.contains("gazipur")) return new DestInfo(24.0023, 90.3125, "Konabari");
        if (low.contains("narayanganj")) return new DestInfo(23.6617, 90.4718, "Narayanganj");
        if (low.contains("mugha") || low.contains("mugda")) return new DestInfo(23.7322, 90.4316, "Mugda");
        return new DestInfo(23.7808, 90.3760, "Dhaka Drop-off");
    }

    private void syncDestinationToMap() {
        if (!mapReady || mapWebView == null) return;
        DestInfo d = resolveDestination();
        String safeLbl = d.label.replace("'", "");
        String js = "if(window.setDestination){window.setDestination(" + d.lat + "," + d.lng + ",'" + safeLbl + "');}";
        mapWebView.evaluateJavascript(js, null);
    }

    private void updateMapPoint(double lat, double lng, String busLabel, int etaMins) {
        if (!mapReady || mapWebView == null) return;
        String safeLabel = busLabel.replace("'", "");
        String js = "if(window.updateBus){window.updateBus(" + lat + "," + lng + ",'" + safeLabel + "'," + etaMins + ");}";
        mapWebView.evaluateJavascript(js, null);
    }

    private void refreshDirectionButtons() {
        String areaName = "City";
        if (!routes.isEmpty() && routeSpinner != null && routeSpinner.getSelectedItemPosition() >= 0) {
            String prev = selectedDirection;
            selectedDirection = "from_campus";
            areaName = resolveDestination().label;
            selectedDirection = prev;
        }
        btnToCampus.setText("To Campus (→ DSC)");
        btnFromCampus.setText("From Campus (DSC → " + areaName + ")");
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
            btnAction.setBackground(makeRounded(Color.parseColor("#16A34A"), Color.TRANSPARENT, 16));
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
                    suppressRouteSave = true;
                    routeSpinner.setAdapter(adapter);

                    String savedRouteKey = getSharedPreferences("diusync_bus", MODE_PRIVATE)
                            .getString("savedRouteKey", "");
                    int restoredIdx = findRouteIndexByKey(savedRouteKey);
                    if (restoredIdx >= 0) {
                        routeSpinner.setSelection(restoredIdx, false);
                    }
                    routeSpinner.post(() -> suppressRouteSave = false);

                    if (hasPendingAutoLocation) {
                        hasPendingAutoLocation = false;
                        applyAutoRouteSelection(pendingAutoLat, pendingAutoLng, false);
                    } else if (LocationShareService.lastLat != 0.0 && LocationShareService.lastLng != 0.0) {
                        applyAutoRouteSelection(LocationShareService.lastLat, LocationShareService.lastLng, false);
                    }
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
            String cleanName = item.name
                    .replaceAll("(?i)^(?:Shuttle|Friday Schedule)\\s*:\\s*", "")
                    .replaceAll("\\s*<>\\s*", " ↔ ")
                    .replaceAll("\\s*>\\s*", " → ")
                    .trim();
            item.label = group + " · " + cleanName;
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

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERMS && hasLocationPerm()) {
            detectAndSelectRouteFromLocation(false);
        }
    }

    @SuppressLint("MissingPermission")
    private void detectAndSelectRouteFromLocation(boolean forceAuto) {
        if (!hasLocationPerm()) return;

        // On startup, only auto-select if no route was previously saved in local storage
        if (!forceAuto) {
            String savedKey = getSharedPreferences("diusync_bus", MODE_PRIVATE)
                    .getString("savedRouteKey", "");
            if (savedKey != null && !savedKey.isEmpty()) {
                return;
            }
        } else {
            statusText.setText("Detecting live GPS location…");
        }

        if (LocationShareService.lastLat != 0.0 && LocationShareService.lastLng != 0.0) {
            applyAutoRouteSelection(LocationShareService.lastLat, LocationShareService.lastLng, forceAuto);
            if (!forceAuto) return;
        }
        try {
            if (locationManager == null) {
                locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
            }
            if (locationManager == null) return;

            if (!forceAuto) {
                Location bestLast = null;
                List<String> providers = locationManager.getProviders(true);
                for (String p : providers) {
                    try {
                        Location l = locationManager.getLastKnownLocation(p);
                        if (l != null && (bestLast == null || l.getTime() > bestLast.getTime())) {
                            bestLast = l;
                        }
                    } catch (Exception ignored) {}
                }
                if (bestLast != null && System.currentTimeMillis() - bestLast.getTime() < 120_000L) {
                    applyAutoRouteSelection(bestLast.getLatitude(), bestLast.getLongitude(), false);
                    return;
                }
            }

            stopOneShotLocation();
            oneShotLocationListener = new LocationListener() {
                @Override
                public void onLocationChanged(Location loc) {
                    if (loc == null) return;
                    stopOneShotLocation();
                    applyAutoRouteSelection(loc.getLatitude(), loc.getLongitude(), forceAuto);
                }
                @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
                @Override public void onProviderEnabled(String provider) {}
                @Override public void onProviderDisabled(String provider) {}
            };

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && locationManager.isProviderEnabled(LocationManager.FUSED_PROVIDER)) {
                locationManager.requestLocationUpdates(LocationManager.FUSED_PROVIDER, 0L, 0f, oneShotLocationListener, Looper.getMainLooper());
            } else {
                if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                    locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 0L, 0f, oneShotLocationListener, Looper.getMainLooper());
                }
                if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0L, 0f, oneShotLocationListener, Looper.getMainLooper());
                }
            }
        } catch (Exception ignored) {}
    }

    private void stopOneShotLocation() {
        if (locationManager != null && oneShotLocationListener != null) {
            try {
                locationManager.removeUpdates(oneShotLocationListener);
            } catch (Exception ignored) {}
            oneShotLocationListener = null;
        }
    }

    private void applyAutoRouteSelection(double lat, double lng, boolean forceAuto) {
        if (lat == 0.0 && lng == 0.0) return;
        if (!forceAuto && (userManuallySelectedRoute || autoRouteApplied)) return;
        if (routes.isEmpty()) {
            pendingAutoLat = lat;
            pendingAutoLng = lng;
            hasPendingAutoLocation = true;
            return;
        }

        // If already at DIU Smart City (DSC) Campus, keep saved route from local storage
        double distToDscKm = haversineKm(lat, lng, 23.8768, 90.3204);
        if (distToDscKm < 1.2) {
            if (forceAuto) {
                Toast.makeText(this, "At DSC Campus · Using saved route", Toast.LENGTH_SHORT).show();
            }
            return;
        }

        // Known route origin & key stop coordinates matched to route name keywords
        final double[] anchorLats = {
                23.7461, // Dhanmondi / Sobhanbag
                23.7600, // Asad Gate
                23.7745, // Shyamoli / Kallyanpur
                23.8682, // Uttara Rajlokkhi
                23.8693, // Uttara North Metro
                23.8915, // Tongi College Gate
                23.8226, // ECB Chattor
                23.8350, // Kalshi Mor
                23.8260, // Pallabi / Mirpur 12
                23.8071, // Mirpur 10 Circle
                23.7956, // Mirpur-1 Sony Cinema Hall
                23.7812, // Technical / Gabtoli
                23.9475, // Baipail
                23.9134, // Nabinagar
                23.9108, // Dhamrai
                23.8583, // Savar
                23.8835, // C&B
                23.6238, // Narayanganj
                23.7322, // Mugha / Mugda
                23.9985  // Konabari
        };
        final double[] anchorLngs = {
                90.3742, 90.3720, 90.3640, 90.4004, 90.3676, 90.4023,
                90.3842, 90.3770, 90.3640, 90.3687, 90.3537, 90.3514,
                90.2683, 90.2591, 90.2148, 90.2667, 90.2685, 90.4998,
                90.4316, 90.3150
        };
        final String[] keywords = {
                "dhanmondi", "dhanmondi", "dhanmondi", "uttara", "uttara", "tongi",
                "ecb", "ecb", "mirpur", "mirpur", "sony", "technical",
                "baipail", "nabinagar", "dhamrai", "savar", "c&b", "narayanganj",
                "mugha", "konabari"
        };

        int bestAnchor = 0;
        double bestDist = Double.MAX_VALUE;
        for (int i = 0; i < anchorLats.length; i++) {
            double d = haversineKm(lat, lng, anchorLats[i], anchorLngs[i]);
            if (d < bestDist) {
                bestDist = d;
                bestAnchor = i;
            }
        }

        int matchedIdx = findRouteIndexByKeyword(keywords[bestAnchor]);
        if (matchedIdx < 0) return;

        autoRouteApplied = true;
        RouteItem bestRoute = routes.get(matchedIdx);
        getSharedPreferences("diusync_bus", MODE_PRIVATE)
                .edit().putString("savedRouteKey", bestRoute.key).apply();

        suppressRouteSave = true;
        routeSpinner.setSelection(matchedIdx, false);
        routeSpinner.post(() -> suppressRouteSave = false);

        refreshActionButton();
        fetchBookedSlotsAndMap();
        if (!LocationShareService.isRunning) {
            statusText.setText("Auto-selected: " + bestRoute.name);
        }
        Toast.makeText(this, "Route auto-selected: " + bestRoute.name, Toast.LENGTH_SHORT).show();
    }

    private int findRouteIndexByKey(String key) {
        if (key == null || key.isEmpty()) return -1;
        for (int i = 0; i < routes.size(); i++) {
            if (key.equals(routes.get(i).key)) return i;
        }
        return -1;
    }

    private int findRouteIndexByKeyword(String keyword) {
        if (keyword == null || keyword.isEmpty()) return -1;
        String kw = keyword.toLowerCase(Locale.US);
        boolean isFriday = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY;

        int fallbackIdx = -1;
        int regularIdx = -1;
        int shuttleIdx = -1;
        int fridayIdx = -1;

        for (int i = 0; i < routes.size(); i++) {
            RouteItem r = routes.get(i);
            String nameLow = r.name == null ? "" : r.name.toLowerCase(Locale.US);
            if (!nameLow.contains(kw)) continue;
            if (fallbackIdx < 0) fallbackIdx = i;
            if (r.key.startsWith("Friday_") && fridayIdx < 0) fridayIdx = i;
            else if (r.key.startsWith("Regular_") && regularIdx < 0) regularIdx = i;
            else if (r.key.startsWith("Shuttle_") && shuttleIdx < 0) shuttleIdx = i;
        }

        if (isFriday && fridayIdx >= 0) return fridayIdx;
        if (regularIdx >= 0) return regularIdx;
        if (shuttleIdx >= 0) return shuttleIdx;
        return fallbackIdx;
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
                + "html,body,#m{margin:0;padding:0;width:100%;height:100%;background:#111315;font-family:system-ui,-apple-system,sans-serif;}"
                + ".leaflet-tile-pane{filter:invert(94%) hue-rotate(180deg) saturate(0.55) contrast(1.05) brightness(0.90);}"
                + ".eta-notch{position:fixed;top:10px;left:10px;z-index:999;background:rgba(14,14,13,.88);border:1px solid rgba(255,255,255,.15);color:#f3f3f0;padding:6px 12px;border-radius:999px;font-size:11.5px;font-weight:700;display:flex;align-items:center;gap:7px;backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.45);}"
                + ".eta-dot{width:8px;height:8px;border-radius:999px;background:#10b981;box-shadow:0 0 8px #10b981;}"
                + ".rc-btn{position:fixed;bottom:10px;right:10px;z-index:999;display:none;align-items:center;justify-content:center;width:40px;height:40px;background:rgba(22,22,21,.95);border:1px solid rgba(255,255,255,.18);color:#10b981;border-radius:999px;box-shadow:0 8px 20px rgba(0,0,0,.45);}"
                + "</style></head><body>"
                + "<div class='eta-notch'><span class='eta-dot'></span><span id='ep'>DSC Campus</span></div>"
                + "<button class='rc-btn' id='rc' onclick='recenter()' aria-label='Re-center'><svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><line x1='2' y1='12' x2='5' y2='12'/><line x1='19' y1='12' x2='22' y2='12'/><line x1='12' y1='2' x2='12' y2='5'/><line x1='12' y1='19' x2='12' y2='22'/><circle cx='12' cy='12' r='7'/><circle cx='12' cy='12' r='2'/></svg></button>"
                + "<div id='m'></div><script>"
                + "var dest=[23.8768,90.3204],destLbl='DSC Campus',follow=true;"
                + "var dhakaBounds=[[23.0,89.6],[24.6,91.15]];"
                + "var m=L.map('m',{zoomControl:false,attributionControl:false,minZoom:10,maxZoom:20,maxBounds:dhakaBounds,maxBoundsViscosity:0.9}).setView(dest,14);"
                + "var wk=Math.floor(Date.now()/(7*24*60*60*1000));"
                + "L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}&v='+wk,{subdomains:['0','1','2','3'],maxZoom:20,minZoom:10}).addTo(m);"
                + "m.on('dragstart',function(){follow=false;var rc=document.getElementById('rc');if(rc)rc.style.display='inline-flex';});"
                + "var dm=null,bm=null,busPos=null,glow=null,line=null,lastRouteAt=0,animId=null,fittedRoute=false;"
                + "window.recenter=function(){follow=true;var rc=document.getElementById('rc');if(rc)rc.style.display='none';if(busPos){m.setView(busPos,Math.max(m.getZoom(),15),{animate:true});}else{m.setView(dest,14,{animate:true});}};"
                + "function drawDest(){"
                + "if(dm)dm.remove();"
                + "var ic=L.divIcon({className:'',iconSize:[0,0],iconAnchor:[0,0],html:'<div style=\"display:flex;flex-direction:column;align-items:center;transform:translate(-50%,calc(-100% + 7px));width:max-content;\"><div style=\"background:#141413;color:#fff;border:1.5px solid rgba(255,255,255,.28);padding:3px 9px;border-radius:999px;font:700 10.5px system-ui;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.45);margin-bottom:3px;\">'+destLbl+'</div><div style=\"width:13px;height:13px;border-radius:999px;background:#141413;border:3px solid #fff;\"></div></div>'});"
                + "dm=L.marker(dest,{icon:ic}).addTo(m);"
                + "}drawDest();"
                + "window.setDestination=function(lat,lng,lbl){"
                + "dest=[lat,lng];destLbl=lbl||'Destination';lastRouteAt=0;fittedRoute=false;drawDest();"
                + "var ep=document.getElementById('ep');if(ep&&!busPos)ep.textContent=destLbl;"
                + "if(busPos){fetchRoute(busPos[0],busPos[1]);}else{m.setView(dest,14);}"
                + "};"
                + "function fetchRoute(lat,lng){"
                + "fetch('https://www.diusync.com/api/transport/route-eta?fromLat='+lat+'&fromLng='+lng+'&toLat='+dest[0]+'&toLng='+dest[1])"
                + ".then(function(r){return r.json()}).then(function(d){"
                + "if(d&&d.polyline&&d.polyline.length>=2){"
                + "var pts=d.polyline;"
                + "if(glow)glow.remove();if(line)line.remove();"
                + "glow=L.polyline(pts,{color:'#10b981',weight:10,opacity:0.24,lineJoin:'round',lineCap:'round'}).addTo(m);"
                + "line=L.polyline(pts,{color:'#10b981',weight:4.2,opacity:0.96,lineJoin:'round',lineCap:'round'}).addTo(m);"
                + "if(!fittedRoute&&follow){fittedRoute=true;m.fitBounds(line.getBounds(),{padding:[45,45],maxZoom:15,animate:true});}"
                + "}}).catch(function(){});"
                + "}"
                + "window.updateBus=function(lat,lng,lbl,eta){"
                + "var txt='Bus '+lbl+(eta>0?' · '+eta+'m':'');"
                + "var ic=L.divIcon({className:'',iconSize:[0,0],iconAnchor:[0,0],"
                + "html:'<div style=\"display:flex;flex-direction:column;align-items:center;transform:translate(-50%,calc(-100% + 8px));width:max-content;\"><div style=\"background:#10b981;color:#fff;border:2px solid #fff;padding:3px 9px;border-radius:999px;font:800 10.5px system-ui;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.45);margin-bottom:3px;\">'+txt+'</div><div style=\"width:15px;height:15px;border-radius:999px;background:#10b981;border:2.5px solid #fff;box-shadow:0 0 12px rgba(16,185,129,.7);\"></div></div>'});"
                + "if(!bm){bm=L.marker([lat,lng],{icon:ic}).addTo(m);busPos=[lat,lng];follow=true;m.setView(busPos,Math.max(m.getZoom(),15),{animate:true});}"
                + "else{bm.setIcon(ic);var sLat=busPos[0],sLng=busPos[1],dLat=lat-sLat,dLng=lng-sLng;busPos=[lat,lng];"
                + "if(Math.abs(dLat)>0.00001||Math.abs(dLng)>0.00001){if(animId)cancelAnimationFrame(animId);var t0=performance.now();"
                + "(function step(now){var t=Math.min(1,(now-t0)/850),e=1-Math.pow(1-t,3);"
                + "bm.setLatLng([sLat+dLat*e,sLng+dLng*e]);if(t<1)animId=requestAnimationFrame(step);})(t0);}"
                + "if(follow){m.panTo(busPos,{animate:true,duration:0.8,easeLinearity:0.25});}}"
                + "var ep=document.getElementById('ep');"
                + "if(ep)ep.textContent='Bus '+lbl+(eta>0?' · ~'+eta+'m → '+destLbl:' · Live → '+destLbl);"
                + "var now=Date.now();if(now-lastRouteAt>10000){lastRouteAt=now;fetchRoute(lat,lng);}"
                + "};</script></body></html>";
    }
}
