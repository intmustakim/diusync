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
  String _statusText = 'Idle · Ready to share';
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
      final status = (res['status'] ?? 'Idle · Ready to share').toString();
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
      _mapCtrl.move(LatLng(lat, lng), _mapCtrl.camera.zoom < 14.2 ? 15.0 : _mapCtrl.camera.zoom);
    } catch (_) {}
  }

  Future<void> _maybeFetchRoute(double lat, double lng) async {
    final now = DateTime.now();
    if (now.difference(_lastRouteFetch).inSeconds < 10) return;
    _lastRouteFetch = now;

    final dest = _destination;
    final pts = await ApiService.fetchBusCorridorPolyline(
      fromLat: lat,
      fromLng: lng,
      toLat: dest.lat,
      toLng: dest.lng,
      routeName: widget.lockedRoute?.name ?? '',
      direction: _direction,
    );
    if (!mounted || pts.isEmpty) return;

    setState(() => _polyline = pts);
    if (!_fittedRouteOnce && _followMode && pts.length >= 2) {
      _fittedRouteOnce = true;
      try {
        _mapCtrl.fitCamera(
          CameraFit.bounds(
            bounds: LatLngBounds.fromPoints(pts),
            padding: const EdgeInsets.all(42),
            maxZoom: 15.0,
          ),
        );
      } catch (_) {}
    }
  }

  Future<void> _toggleSharing() async {
    if (_isRunning) {
      await _svc.invokeMethod('stopSharing');
      widget.onSharingChanged(false);
      setState(() {
        _isRunning = false;
        _statusText = 'Stopped';
      });
      return;
    }

    final route = widget.lockedRoute;
    if (route == null) {
      _showMsg('Loading your assigned route…');
      return;
    }

    final locStatus = await Permission.locationWhenInUse.request();
    if (!locStatus.isGranted) {
      _showMsg('Location permission is required to share live bus GPS.');
      return;
    }
    await Permission.notification.request();

    if (_activeSlots.contains(_slotKey)) {
      _showMsg('Bus $_busNumber is already booked by another passenger!');
      return;
    }

    await _svc.invokeMethod('startSharing', {
      'slotKey': _slotKey,
      'routeKey': route.key,
      'routeName': route.name,
      'direction': _direction,
      'busNumber': _busNumber,
      'sessionId': widget.sessionId,
    });
    widget.onSharingChanged(true);
    setState(() {
      _isRunning = true;
      _followMode = true;
      _statusText = 'Starting GPS…';
    });
  }

  void _recenter() {
    setState(() => _followMode = true);
    if (_busLat != 0.0 && _busLng != 0.0) {
      _mapCtrl.move(LatLng(_busLat, _busLng), 15.0);
    } else {
      final d = _destination;
      _mapCtrl.move(LatLng(d.lat, d.lng), 14.0);
    }
  }

  void _showMsg(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg), backgroundColor: AppColors.surface),
    );
  }

  @override
  Widget build(BuildContext context) {
    final dest = _destination;
    final areaShort = ApiService.resolveDestination(
      widget.lockedRoute?.name ?? '',
      'from_campus',
    ).label;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
      children: [
        // 1. Header with Locked Route Pill + Live Badge
        Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(11),
              child: Image.asset('assets/logo.png', width: 38, height: 38),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'DIU Sync',
                    style: TextStyle(
                      color: AppColors.fg,
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -0.4,
                    ),
                  ),
                  GestureDetector(
                    onTap: () {
                      _showMsg('Route is locked. Change it anytime in Settings.');
                    },
                    child: Row(
                      children: [
                        const Icon(Icons.lock_rounded,
                            color: AppColors.sky, size: 12),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            widget.lockedRoute?.cleanName ?? 'Loading route…',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: AppColors.muted,
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              decoration: BoxDecoration(
                color: _isRunning ? AppColors.emeraldSoft : AppColors.surface,
                borderRadius: BorderRadius.circular(999),
                border: Border.all(
                  color: _isRunning
                      ? AppColors.emerald.withValues(alpha: 0.4)
                      : AppColors.border,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: _isRunning ? AppColors.emerald : AppColors.muted,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    _isRunning ? 'LIVE' : 'READY',
                    style: TextStyle(
                      color: _isRunning ? AppColors.emerald : AppColors.muted,
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.8,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        const SizedBox(height: 14),

        // 2. Live Map Card at the Top
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppColors.border),
          ),
          child: SizedBox(
            height: 300,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Stack(
                children: [
                  FlutterMap(
                    mapController: _mapCtrl,
                    options: MapOptions(
                      initialCenter: LatLng(dest.lat, dest.lng),
                      initialZoom: 14.0,
                      minZoom: 10.0,
                      maxZoom: 20.0,
                      cameraConstraint: CameraConstraint.contain(
                        bounds: LatLngBounds(
                          const LatLng(23.0, 89.6),
                          const LatLng(24.6, 91.15),
                        ),
                      ),
                      onPositionChanged: (pos, hasGesture) {
                        if (hasGesture && _followMode) {
                          setState(() => _followMode = false);
                        }
                      },
                    ),
                    children: [
                      ColorFiltered(
                        colorFilter: _uberDarkFilter,
                        child: TileLayer(
                          urlTemplate:
                              'https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}&v=$_weekEpoch',
                          subdomains: const ['0', '1', '2', '3'],
                          userAgentPackageName: 'com.diusync.diusync_bus_tracker',
                        ),
                      ),
                      if (_polyline.length >= 2)
                        PolylineLayer(
                          polylines: [
                            Polyline(
                              points: _polyline,
                              color: AppColors.emerald.withValues(alpha: 0.28),
                              strokeWidth: 10,
                            ),
                            Polyline(
                              points: _polyline,
                              color: AppColors.emerald,
                              strokeWidth: 4.2,
                            ),
                          ],
                        ),
                      MarkerLayer(
                        markers: [
                          // Destination Marker
                          Marker(
                            point: LatLng(dest.lat, dest.lng),
                            width: 120,
                            height: 46,
                            alignment: Alignment.topCenter,
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 9, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: AppColors.bg,
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                        color: Colors.white.withValues(alpha: 0.28)),
                                  ),
                                  child: Text(
                                    dest.label,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Container(
                                  width: 12,
                                  height: 12,
                                  decoration: BoxDecoration(
                                    color: AppColors.bg,
                                    shape: BoxShape.circle,
                                    border: Border.all(color: Colors.white, width: 2.5),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // Live Bus Marker
                          if (_busLat != 0.0 && _busLng != 0.0)
                            Marker(
                              point: LatLng(_busLat, _busLng),
                              width: 120,
                              height: 52,
                              alignment: Alignment.topCenter,
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 9, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: AppColors.emerald,
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(color: Colors.white, width: 1.8),
                                    ),
                                    child: Text(
                                      'Bus $_busNumber${_etaMins > 0 ? ' · ${_etaMins}m' : ''}',
                                      maxLines: 1,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Container(
                                    width: 15,
                                    height: 15,
                                    decoration: BoxDecoration(
                                      color: AppColors.emerald,
                                      shape: BoxShape.circle,
                                      border: Border.all(color: Colors.white, width: 2.5),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),

                  // Top-left HUD Notch
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: AppColors.bg.withValues(alpha: 0.90),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              color: AppColors.emerald,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 7),
                          Text(
                            _busLat != 0.0
                                ? 'Bus $_busNumber${_etaMins > 0 ? ' · ~${_etaMins}m → ${dest.label}' : ' · Live → ${dest.label}'}'
                                : dest.label,
                            style: const TextStyle(
                              color: AppColors.fg,
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Bottom-right Icon-Only Re-center Button when dragged
                  if (!_followMode)
                    Positioned(
                      bottom: 10,
                      right: 10,
                      child: GestureDetector(
                        onTap: _recenter,
                        child: Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: AppColors.card.withValues(alpha: 0.95),
                            shape: BoxShape.circle,
                            border: Border.all(color: AppColors.border),
                          ),
                          child: const Icon(
                            Icons.my_location_rounded,
                            color: AppColors.emerald,
                            size: 19,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),

        const SizedBox(height: 14),

        // 3. Controls Card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Segmented Direction Switch
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.border),
                ),
                child: Row(
                  children: [
                    _dirBtn('To campus (→ DSC)', 'from_home'),
                    const SizedBox(width: 4),
                    _dirBtn('From campus (DSC → $areaShort)', 'from_campus'),
                  ],
                ),
              ),

              const SizedBox(height: 14),

              // Locked Route Info Row (links to Settings if user wants to change)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'ASSIGNED ROUTE (LOCKED)',
                    style: TextStyle(
                      color: AppColors.muted,
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.0,
                    ),
                  ),
                  GestureDetector(
                    onTap: widget.onOpenSettings,
                    child: const Text(
                      'Change in Settings →',
                      style: TextStyle(
                        color: AppColors.sky,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.border),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.lock_rounded, color: AppColors.muted, size: 16),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        widget.lockedRoute?.displayLabel ?? 'Loading route…',
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.fg,
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              // Bus Number Input + Quick Chips
              const Text(
                'BUS NUMBER / CODE',
                style: TextStyle(
                  color: AppColors.muted,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.0,
                ),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _busCtrl,
                enabled: !_isRunning,
                onChanged: (_) => setState(() {}),
                style: const TextStyle(
                  color: AppColors.fg,
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                ),
                decoration: InputDecoration(
                  hintText: 'e.g. 1, 2, 12, Surjomukhi',
                  hintStyle: const TextStyle(color: Color(0xFF6C6C67)),
                  filled: true,
                  fillColor: AppColors.surface,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: AppColors.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: AppColors.emerald),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: ['1', '2', '3'].map((numStr) {
                  final active = _busNumber == numStr;
                  return Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(right: numStr == '3' ? 0 : 8),
                      child: GestureDetector(
                        onTap: _isRunning
                            ? null
                            : () => setState(() => _busCtrl.text = numStr),
                        child: Container(
                          height: 38,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: active ? AppColors.fg : AppColors.surface,
                            borderRadius: BorderRadius.circular(11),
                            border: Border.all(
                              color: active ? AppColors.fg : AppColors.border,
                            ),
                          ),
                          child: Text(
                            'Bus #$numStr',
                            style: TextStyle(
                              color: active ? AppColors.bg : AppColors.fg,
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),

              const SizedBox(height: 16),

              // Primary CTA
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: _toggleSharing,
                  style: ElevatedButton.styleFrom(
                    backgroundColor:
                        _isRunning ? AppColors.coral : AppColors.emeraldCta,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(15),
                    ),
                  ),
                  child: Text(
                    _isRunning
                        ? 'Stop Live Sharing'
                        : 'Start Live Sharing · Bus $_busNumber',
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Center(
                child: Text(
                  _statusText,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: _isRunning ? AppColors.emerald : AppColors.muted,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _dirBtn(String label, String val) {
    final active = _direction == val;
    return Expanded(
      child: GestureDetector(
        onTap: _isRunning
            ? null
            : () {
                setState(() {
                  _direction = val;
                  _fittedRouteOnce = false;
                  _polyline = [];
                });
                _pollLiveBuses();
              },
        child: Container(
          height: 38,
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          decoration: BoxDecoration(
            color: active ? AppColors.fg : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: active ? AppColors.bg : AppColors.muted,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
    );
  }
}
