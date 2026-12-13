import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:permission_handler/permission_handler.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class LiveTrackScreen extends StatefulWidget {
  final RouteItem? lockedRoute;
  final String sessionId;
  final ValueChanged<bool> onSharingChanged;
  final VoidCallback onOpenSettings;

  const LiveTrackScreen({
    super.key,
    required this.lockedRoute,
    required this.sessionId,
    required this.onSharingChanged,
    required this.onOpenSettings,
  });

  @override
  State<LiveTrackScreen> createState() => _LiveTrackScreenState();
}

class _LiveTrackScreenState extends State<LiveTrackScreen> {
  static const MethodChannel _svc = MethodChannel('com.diusync.bustracker/service');

  // Uber Dark color matrix for Google Maps light tiles
  static const ColorFilter _uberDarkFilter = ColorFilter.matrix([
    -0.88, 0, 0, 0, 240,
    0, -0.88, 0, 0, 242,
    0, 0, -0.86, 0, 246,
    0, 0, 0, 1, 0,
  ]);

  final MapController _mapCtrl = MapController();
  final TextEditingController _busCtrl = TextEditingController(text: '1');

  String _direction = 'from_home';
  bool _isRunning = false;
  String _statusText = 'Ready to broadcast live location';
  double _busLat = 0.0;
  double _busLng = 0.0;
  int _etaMins = -1;
  List<LatLng> _polyline = [];
  List<String> _activeSlots = [];
  bool _followMode = true;
  bool _fittedRouteOnce = false;
  DateTime _lastRouteFetch = DateTime.fromMillisecondsSinceEpoch(0);
  Timer? _pollTimer;

  static final int _weekEpoch =
      DateTime.now().millisecondsSinceEpoch ~/ (7 * 24 * 60 * 60 * 1000);

  @override
  void initState() {
    super.initState();
    _syncNativeStatus();
    _pollTimer = Timer.periodic(const Duration(seconds: 3), (_) {
      _syncNativeStatus();
      _pollLiveBuses();
    });
    _pollLiveBuses();
  }

  @override
  void didUpdateWidget(covariant LiveTrackScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.lockedRoute?.key != widget.lockedRoute?.key) {
      _fittedRouteOnce = false;
      _polyline = [];
      _pollLiveBuses();
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _busCtrl.dispose();
    _mapCtrl.dispose();
    super.dispose();
  }

  String get _busNumber {
    final clean = _busCtrl.text.trim().replaceAll(RegExp(r'[^A-Za-z0-9\- ]'), '');
    if (clean.isEmpty) return '1';
    return clean.length > 20 ? clean.substring(0, 20) : clean;
  }

  String get _busSlug {
    final s = _busNumber
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9]+'), '_')
        .replaceAll(RegExp(r'^_|_$'), '');
    return s.isEmpty ? '1' : s;
  }

  String get _slotKey {
    final r = widget.lockedRoute;
    if (r == null) return '';
    return '${r.key}__${_direction}__bus_$_busSlug';
  }

  DestPoint get _destination {
    return ApiService.resolveDestination(widget.lockedRoute?.name ?? '', _direction);
  }

  Future<void> _syncNativeStatus() async {
    try {
      final res = await _svc.invokeMapMethod<String, dynamic>('getStatus');
      if (res == null || !mounted) return;
      final running = res['isRunning'] == true;
      final status = (res['status'] ?? 'Ready to broadcast live location').toString();
      final lat = (res['lat'] as num?)?.toDouble() ?? 0.0;
      final lng = (res['lng'] as num?)?.toDouble() ?? 0.0;
      final eta = (res['etaMinutes'] as num?)?.toInt() ?? -1;

      if (running != _isRunning) {
        widget.onSharingChanged(running);
      }

      setState(() {
        _isRunning = running;
        _statusText = status;
        if (running && lat != 0.0 && lng != 0.0) {
          _busLat = lat;
          _busLng = lng;
          _etaMins = eta;
        }
      });

      if (running && lat != 0.0 && lng != 0.0) {
        _maybeMoveCamera(lat, lng);
        _maybeFetchRoute(lat, lng);
      }
    } catch (_) {}
  }

  Future<void> _pollLiveBuses() async {
    final r = widget.lockedRoute;
    if (r == null) return;
    final buses = await ApiService.fetchLiveBuses(r.key);
    if (!mounted) return;

    final slots = buses.map((b) => b.slotKey).toList();
    LiveBusItem? match;
    for (final b in buses) {
      if (b.direction == _direction) {
        match = b;
        break;
      }
    }

    setState(() {
      _activeSlots = slots;
      if (!_isRunning) {
        if (match != null && match.lat != 0.0 && match.lng != 0.0) {
          _busLat = match.lat;
          _busLng = match.lng;
          _etaMins = match.etaMinutes;
        } else {
          _busLat = 0.0;
          _busLng = 0.0;
          _etaMins = -1;
          _polyline = [];
        }
      }
    });

    if (!_isRunning && match != null && match.lat != 0.0 && match.lng != 0.0) {
      _maybeMoveCamera(match.lat, match.lng);
      _maybeFetchRoute(match.lat, match.lng);
    }
  }

  void _maybeMoveCamera(double lat, double lng) {
    if (!_followMode) return;
    try {
      final d = _destination;
      if (!_fittedRouteOnce) {
        _fittedRouteOnce = true;
        final bounds = LatLngBounds.fromPoints([
          LatLng(lat, lng),
          LatLng(d.lat, d.lng),
        ]);
        _mapCtrl.fitCamera(
          CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(64)),
        );
      } else {
        _mapCtrl.move(LatLng(lat, lng), _mapCtrl.camera.zoom);
      }
    } catch (_) {}
  }

  Future<void> _maybeFetchRoute(double lat, double lng) async {
    final now = DateTime.now();
    if (now.difference(_lastRouteFetch).inSeconds < 12) return;
    _lastRouteFetch = now;
    final d = _destination;
    final pts = await ApiService.fetchBusCorridorPolyline(
      fromLat: lat,
      fromLng: lng,
      toLat: d.lat,
      toLng: d.lng,
      routeName: widget.lockedRoute?.name ?? '',
      direction: _direction,
    );
    if (mounted && pts.isNotEmpty) {
      setState(() => _polyline = pts);
    }
  }

  void _recenter() {
    setState(() => _followMode = true);
    final d = _destination;
    if (_busLat != 0.0 && _busLng != 0.0) {
      final bounds = LatLngBounds.fromPoints([
        LatLng(_busLat, _busLng),
        LatLng(d.lat, d.lng),
      ]);
      _mapCtrl.fitCamera(
        CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(64)),
      );
    } else {
      _mapCtrl.move(LatLng(d.lat, d.lng), 15.0);
    }
  }

  Future<void> _startSharing() async {
    final r = widget.lockedRoute;
    if (r == null) return;

    final locStatus = await Permission.locationWhenInUse.request();
    if (!locStatus.isGranted) {
      if (!mounted) return;
      _showMsg('Location permission is required to share live bus position.');
      return;
    }
    await Permission.notification.request();

    final d = _destination;
    try {
      await _svc.invokeMethod('startSharing', {
        'slotKey': _slotKey,
        'routeKey': r.key,
        'routeName': r.cleanName,
        'direction': _direction,
        'busNumber': _busNumber,
        'sessionId': widget.sessionId,
        'destLat': d.lat,
        'destLng': d.lng,
        'destLabel': d.label,
      });
      setState(() {
        _isRunning = true;
        _followMode = true;
        _fittedRouteOnce = false;
        _statusText = 'Acquiring GPS signal...';
      });
      widget.onSharingChanged(true);
    } on PlatformException catch (e) {
      _showMsg(e.message ?? 'Could not start sharing.');
    }
  }

  Future<void> _stopSharing() async {
    try {
      await _svc.invokeMethod('stopSharing');
      setState(() {
        _isRunning = false;
        _statusText = 'Ready to broadcast live location';
      });
      widget.onSharingChanged(false);
    } on PlatformException catch (e) {
      _showMsg(e.message ?? 'Could not stop sharing.');
    }
  }

  void _showMsg(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: const TextStyle(color: AppColors.fg)),
        backgroundColor: AppColors.surface,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.lockedRoute;
    final dest = _destination;
    final hasBus = _busLat != 0.0 && _busLng != 0.0;
    final center = hasBus ? LatLng(_busLat, _busLng) : LatLng(dest.lat, dest.lng);

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: Column(
        children: [
          // Top Full-Bleed Map Area (Uber / Pathao style)
          Expanded(
            child: Stack(
              children: [
                FlutterMap(
                  mapController: _mapCtrl,
                  options: MapOptions(
                    initialCenter: center,
                    initialZoom: 14.2,
                    minZoom: 9.0,
                    maxZoom: 19.0,
                    cameraConstraint: CameraConstraint.contain(
                      bounds: LatLngBounds(
                        const LatLng(23.25, 89.70),
                        const LatLng(24.30, 91.05),
                      ),
                    ),
                    onPositionChanged: (pos, hasGesture) {
                      if (hasGesture && _followMode) {
                        setState(() => _followMode = false);
                      }
                    },
                  ),
                  children: [
                    TileLayer(
                      urlTemplate:
                          'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&v=$_weekEpoch',
                      subdomains: const ['0', '1', '2', '3'],
                      userAgentPackageName: 'com.diusync.diusync_bus_tracker',
                      tileBuilder: (context, tileWidget, tile) {
                        return ColorFiltered(
                          colorFilter: _uberDarkFilter,
                          child: tileWidget,
                        );
                      },
                    ),
                    if (_polyline.isNotEmpty)
                      PolylineLayer(
                        polylines: [
                          Polyline(
                            points: _polyline,
                            strokeWidth: 5.5,
                            color: AppColors.emerald,
                          ),
                        ],
                      ),
                    MarkerLayer(
                      markers: [
                        Marker(
                          point: LatLng(dest.lat, dest.lng),
                          width: 36,
                          height: 36,
                          child: Container(
                            decoration: BoxDecoration(
                              color: AppColors.bg,
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 3),
                            ),
                            child: const Center(
                              child: Icon(
                                Icons.flag_rounded,
                                size: 16,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                        if (hasBus)
                          Marker(
                            point: LatLng(_busLat, _busLng),
                            width: 44,
                            height: 44,
                            child: Container(
                              decoration: BoxDecoration(
                                color: AppColors.emerald,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: Colors.white,
                                  width: 2.5,
                                ),
                              ),
                              child: const Icon(
                                Icons.directions_bus_filled_rounded,
                                color: Colors.white,
                                size: 22,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),

                // Floating Top Bar (Route Pill + Settings Button)
                SafeArea(
                  bottom: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                    child: Row(
                      children: [
                        Expanded(
                          child: GestureDetector(
                            onTap: widget.onOpenSettings,
                            child: Container(
                              height: 46,
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                              decoration: BoxDecoration(
                                color: AppColors.card,
                                borderRadius: BorderRadius.circular(99),
                                border: Border.all(color: AppColors.border),
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    width: 9,
                                    height: 9,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: (_isRunning || hasBus)
                                          ? AppColors.emerald
                                          : AppColors.muted,
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      r?.cleanName ?? 'No route assigned',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        color: AppColors.fg,
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  const Icon(
                                    Icons.lock_outline_rounded,
                                    size: 15,
                                    color: AppColors.muted,
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        GestureDetector(
                          onTap: widget.onOpenSettings,
                          child: Container(
                            width: 46,
                            height: 46,
                            decoration: BoxDecoration(
                              color: AppColors.card,
                              shape: BoxShape.circle,
                              border: Border.all(color: AppColors.border),
                            ),
                            child: const Icon(
                              Icons.tune_rounded,
                              color: AppColors.fg,
                              size: 20,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // Floating Re-center Button (Bottom Right of Map)
                Positioned(
                  right: 16,
                  bottom: 16,
                  child: GestureDetector(
                    onTap: _recenter,
                    child: Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: AppColors.card,
                        shape: BoxShape.circle,
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Icon(
                        Icons.my_location_rounded,
                        size: 21,
                        color: _followMode ? AppColors.emerald : AppColors.fg,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Bottom Uber / Pathao Control Sheet
          Container(
            width: double.infinity,
            decoration: const BoxDecoration(
              color: AppColors.card,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              border: Border(top: BorderSide(color: AppColors.border)),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 38,
                        height: 4,
                        decoration: BoxDecoration(
                          color: AppColors.border,
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Direction Toggle (To campus / From campus)
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        children: [
                          _dirButton('from_home', 'To campus', Icons.school_rounded),
                          _dirButton(
                            'from_campus',
                            'From campus',
                            Icons.swap_horiz_rounded,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Bus Number Selector Row (#1, #2, #3 + Custom Input)
                    Row(
                      children: [
                        for (final numStr in ['1', '2', '3']) ...[
                          _busChip(numStr),
                          const SizedBox(width: 8),
                        ],
                        Expanded(
                          child: SizedBox(
                            height: 42,
                            child: TextField(
                              controller: _busCtrl,
                              enabled: !_isRunning,
                              onChanged: (_) => setState(() {}),
                              style: const TextStyle(
                                color: AppColors.fg,
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                              decoration: InputDecoration(
                                hintText: 'Bus #',
                                hintStyle: const TextStyle(
                                  color: AppColors.muted,
                                  fontSize: 13,
                                ),
                                prefixIcon: const Icon(
                                  Icons.directions_bus_outlined,
                                  size: 16,
                                  color: AppColors.muted,
                                ),
                                filled: true,
                                fillColor: AppColors.surface,
                                contentPadding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 0,
                                ),
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(12),
                                  borderSide: BorderSide.none,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Live Status / ETA Summary Bar
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            _isRunning
                                ? Icons.sensors_rounded
                                : Icons.info_outline_rounded,
                            size: 18,
                            color: _isRunning
                                ? AppColors.emerald
                                : AppColors.muted,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              _isRunning
                                  ? _statusText
                                  : (_activeSlots.isNotEmpty
                                      ? '${_activeSlots.length} active bus sharing on this route'
                                      : 'Destination: ${dest.label}'),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: AppColors.fg,
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          if (_etaMins > 0)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: AppColors.emeraldSoft,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                '$_etaMins min',
                                style: const TextStyle(
                                  color: AppColors.emerald,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Primary Uber/Pathao Action CTA
                    SizedBox(
                      width: double.infinity,
                      height: 54,
                      child: ElevatedButton.icon(
                        onPressed: _isRunning ? _stopSharing : _startSharing,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _isRunning
                              ? AppColors.crimson
                              : AppColors.emerald,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        icon: Icon(
                          _isRunning
                              ? Icons.stop_circle_outlined
                              : Icons.my_location_rounded,
                          size: 20,
                        ),
                        label: Text(
                          _isRunning
                              ? 'Stop Sharing (Bus $_busNumber)'
                              : 'Start Sharing Location',
                          style: const TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _dirButton(String key, String label, IconData icon) {
    final active = _direction == key;
    return Expanded(
      child: GestureDetector(
        onTap: _isRunning
            ? null
            : () {
                setState(() {
                  _direction = key;
                  _fittedRouteOnce = false;
                  _polyline = [];
                });
                _pollLiveBuses();
              },
        child: Container(
          height: 40,
          decoration: BoxDecoration(
            color: active ? AppColors.ctaBg : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: active ? AppColors.ctaFg : AppColors.muted,
              ),
              const SizedBox(width: 7),
              Text(
                label,
                style: TextStyle(
                  color: active ? AppColors.ctaFg : AppColors.muted,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _busChip(String numStr) {
    final active = _busCtrl.text.trim() == numStr;
    return GestureDetector(
      onTap: _isRunning ? null : () => setState(() => _busCtrl.text = numStr),
      child: Container(
        width: 44,
        height: 42,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? AppColors.ctaBg : AppColors.surface,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Text(
          '#$numStr',
          style: TextStyle(
            color: active ? AppColors.ctaFg : AppColors.fg,
            fontSize: 13.5,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
    );
  }
}
