import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'live_track_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatefulWidget {
  final String userEmail;
  final String sessionId;
  final List<RouteItem> routes;
  final RouteItem? lockedRoute;
  final ValueChanged<RouteItem> onChangeRoute;
  final VoidCallback onReplayIntro;
  final VoidCallback onLogout;

  const HomeScreen({
    super.key,
    required this.userEmail,
    required this.sessionId,
    required this.routes,
    required this.lockedRoute,
    required this.onChangeRoute,
    required this.onReplayIntro,
    required this.onLogout,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  bool _isSharing = false;

  void _openSettings() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => SettingsScreen(
          userEmail: widget.userEmail,
          routes: widget.routes,
          lockedRoute: widget.lockedRoute,
          isSharing: _isSharing,
          onChangeRoute: widget.onChangeRoute,
          onReplayIntro: widget.onReplayIntro,
          onLogout: widget.onLogout,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return LiveTrackScreen(
      lockedRoute: widget.lockedRoute,
      sessionId: widget.sessionId,
      onSharingChanged: (v) => setState(() => _isSharing = v),
      onOpenSettings: _openSettings,
    );
  }
}
