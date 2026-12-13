import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

class RouteItem {
  final String key;
  final String group;
  final String name;
  final String cleanName;

  RouteItem({
    required this.key,
    required this.group,
    required this.name,
    required this.cleanName,
  });

  String get displayLabel => '$group · $cleanName';
}

class DestPoint {
  final double lat;
  final double lng;
  final String label;

  const DestPoint(this.lat, this.lng, this.label);
}

class LiveBusItem {
  final String slotKey;
  final String routeKey;
  final String direction;
  final String busNumber;
  final double lat;
  final double lng;
  final int etaMinutes;
  final double distanceKm;
  final int speedKmh;

  LiveBusItem({
    required this.slotKey,
    required this.routeKey,
    required this.direction,
    required this.busNumber,
    required this.lat,
    required this.lng,
    required this.etaMinutes,
    required this.distanceKm,
    required this.speedKmh,
  });
}

class AnalyticsSummary {
  final int totalViews;
  final int totalVisitors;
  final int onlineNow;

  const AnalyticsSummary({
    required this.totalViews,
    required this.totalVisitors,
    required this.onlineNow,
  });
}

class ApiService {
  static const String baseUrl = 'https://www.diusync.com';
  static const String rtdbTransportUrl =
      'https://diusyncs-default-rtdb.firebaseio.com/transportData/transport.json';

  static String cleanRouteName(String raw) {
    return raw
        .replaceAll(RegExp(r'^(?:Shuttle|Friday Schedule)\s*:\s*', caseSensitive: false), '')
        .replaceAll(RegExp(r'\s*<>\s*'), ' ↔ ')
        .replaceAll(RegExp(r'\s*>\s*'), ' → ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
  }

  static Future<List<RouteItem>> fetchRoutes() async {
    for (final url in ['$baseUrl/api/transport', rtdbTransportUrl]) {
      try {
        final res = await http.get(Uri.parse(url)).timeout(const Duration(seconds: 8));
        if (res.statusCode == 200) {
          final jsonMap = jsonDecode(res.body) as Map<String, dynamic>;
          final data = jsonMap['data'] as Map<String, dynamic>?;
          if (data != null) {
            final list = <RouteItem>[];
            _addGroup(list, data['regular_road'] as List<dynamic>?, 'Regular');
            _addGroup(list, data['shuttle_road'] as List<dynamic>?, 'Shuttle');
            _addGroup(list, data['friday_road'] as List<dynamic>?, 'Friday');
            if (list.isNotEmpty) return list;
          }
        }
      } catch (_) {}
    }
    return [];
  }

  static void _addGroup(List<RouteItem> out, List<dynamic>? arr, String group) {
    if (arr == null) return;
    for (final item in arr) {
      if (item is Map<String, dynamic>) {
        final id = item['id'];
        final name = (item['name'] ?? '').toString();
        if (name.isEmpty) continue;
        out.add(RouteItem(
          key: '${group}_$id',
          group: group,
          name: name,
          cleanName: cleanRouteName(name),
        ));
      }
    }
  }

  static Future<AnalyticsSummary> fetchAnalyticsSummary() async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/api/analytics/summary'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final m = jsonDecode(res.body) as Map<String, dynamic>;
        return AnalyticsSummary(
          totalViews: (m['totalViews'] as num?)?.toInt() ?? 18000,
          totalVisitors: (m['totalVisitors'] as num?)?.toInt() ?? 3300,
          onlineNow: (m['onlineNow'] as num?)?.toInt() ?? 12,
        );
      }
    } catch (_) {}
    return const AnalyticsSummary(totalViews: 18500, totalVisitors: 3300, onlineNow: 15);
  }

  static Future<({bool ok, String message})> sendOtp(String email) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/api/transport/auth/send-otp'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'email': email}),
          )
          .timeout(const Duration(seconds: 12));
      final m = jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return (ok: true, message: (m['message'] ?? 'Code sent!').toString());
      }
      return (ok: false, message: (m['error'] ?? 'Failed to send code').toString());
    } catch (e) {
      return (ok: false, message: 'Network error. Please check your connection.');
    }
  }

  static Future<({bool ok, String message})> verifyOtp(String email, String otp) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/api/transport/auth/verify-otp'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'email': email, 'otp': otp}),
          )
          .timeout(const Duration(seconds: 12));
      final m = jsonDecode(res.body) as Map<String, dynamic>;
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return (ok: true, message: 'Verified');
      }
      return (ok: false, message: (m['error'] ?? 'Invalid code').toString());
    } catch (e) {
      return (ok: false, message: 'Network error. Please try again.');
    }
  }

  static Future<List<LiveBusItem>> fetchLiveBuses(String routeKey) async {
    try {
      final res = await http
          .get(Uri.parse('$baseUrl/api/transport/live?routeKey=${Uri.encodeComponent(routeKey)}'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final m = jsonDecode(res.body) as Map<String, dynamic>;
        final arr = m['buses'] as List<dynamic>? ?? [];
        return arr.whereType<Map<String, dynamic>>().map((b) {
          return LiveBusItem(
            slotKey: (b['slotKey'] ?? '').toString(),
            routeKey: (b['routeKey'] ?? '').toString(),
            direction: (b['direction'] ?? 'from_home').toString(),
            busNumber: (b['busNumber'] ?? '1').toString(),
            lat: (b['lat'] as num?)?.toDouble() ?? 0.0,
            lng: (b['lng'] as num?)?.toDouble() ?? 0.0,
            etaMinutes: (b['etaMinutes'] as num?)?.toInt() ?? -1,
            distanceKm: (b['distanceKm'] as num?)?.toDouble() ?? 0.0,
            speedKmh: (b['speedKmh'] as num?)?.toInt() ?? 24,
          );
        }).toList();
      }
    } catch (_) {}
    return [];
  }

  static Future<List<LatLng>> fetchBusCorridorPolyline({
    required double fromLat,
    required double fromLng,
    required double toLat,
    required double toLng,
    required String routeName,
    required String direction,
  }) async {
    try {
      final uri = Uri.parse(
        '$baseUrl/api/transport/route-eta?fromLat=$fromLat&fromLng=$fromLng'
        '&toLat=$toLat&toLng=$toLng'
        '&routeName=${Uri.encodeComponent(routeName)}'
        '&direction=${Uri.encodeComponent(direction)}',
      );
      final res = await http.get(uri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final m = jsonDecode(res.body) as Map<String, dynamic>;
        final pts = m['polyline'] as List<dynamic>? ?? [];
        return pts
            .whereType<List<dynamic>>()
            .where((p) => p.length >= 2)
            .map((p) => LatLng((p[0] as num).toDouble(), (p[1] as num).toDouble()))
            .toList();
      }
    } catch (_) {}
    return [];
  }

  static DestPoint resolveDestination(String routeName, String direction) {
    if (direction == 'from_home') {
      return const DestPoint(23.8768, 90.3204, 'DSC Campus');
    }
    final low = routeName.toLowerCase();
    if (low.contains('ecb')) return const DestPoint(23.82258, 90.39343, 'ECB Chattar');
    if (low.contains('dhanmondi')) return const DestPoint(23.75755, 90.37542, 'Dhanmondi');
    if (low.contains('uttara')) return const DestPoint(23.8682, 90.4004, 'Uttara');
    if (low.contains('mirpur 10') || low.contains('mirpur-10')) {
      return const DestPoint(23.8071, 90.3686, 'Mirpur 10');
    }
    if (low.contains('sony') || low.contains('mirpur')) {
      return const DestPoint(23.80049, 90.35539, 'Mirpur 1');
    }
    if (low.contains('technical')) return const DestPoint(23.7812, 90.3514, 'Technical');
    if (low.contains('baipail')) return const DestPoint(23.9475, 90.2683, 'Baipail');
    if (low.contains('nabinagar')) return const DestPoint(23.9134, 90.2591, 'Nabinagar');
    if (low.contains('dhamrai')) return const DestPoint(23.9108, 90.2148, 'Dhamrai');
    if (low.contains('c&b')) return const DestPoint(23.86977, 90.27080, 'C&B');
    if (low.contains('savar')) return const DestPoint(23.8583, 90.2667, 'Savar');
    if (low.contains('tongi')) return const DestPoint(23.8794, 90.4005, 'Tongi');
    if (low.contains('konabari') || low.contains('gazipur')) {
      return const DestPoint(24.0023, 90.3125, 'Konabari');
    }
    if (low.contains('narayanganj')) return const DestPoint(23.6617, 90.4718, 'Narayanganj');
    if (low.contains('mugha') || low.contains('mugda')) {
      return const DestPoint(23.7322, 90.4316, 'Mugda');
    }
    return const DestPoint(23.7808, 90.3760, 'Dhaka Drop-off');
  }
}
