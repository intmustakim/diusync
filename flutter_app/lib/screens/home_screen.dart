import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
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
  int _tab = 0;
  bool _isSharing = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        child: IndexedStack(
          index: _tab,
          children: [
            LiveTrackScreen(
              lockedRoute: widget.lockedRoute,
              sessionId: widget.sessionId,
              onSharingChanged: (v) => setState(() => _isSharing = v),
              onOpenSettings: () => setState(() => _tab = 1),
            ),
            SettingsScreen(
              userEmail: widget.userEmail,
              routes: widget.routes,
              lockedRoute: widget.lockedRoute,
              isSharing: _isSharing,
              onChangeRoute: widget.onChangeRoute,
              onReplayIntro: widget.onReplayIntro,
              onLogout: widget.onLogout,
            ),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: AppColors.card,
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 62,
            child: Row(
              children: [
                _navItem(0, Icons.my_location_rounded, 'Live Track'),
                _navItem(1, Icons.tune_rounded, 'Settings'),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _navItem(int idx, IconData icon, String label) {
    final active = _tab == idx;
    return Expanded(
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => setState(() => _tab = idx),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 22,
              color: active ? AppColors.emerald : AppColors.muted,
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                color: active ? AppColors.fg : AppColors.muted,
                fontSize: 11.5,
                fontWeight: active ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
