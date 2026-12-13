import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class SettingsScreen extends StatelessWidget {
  final String userEmail;
  final List<RouteItem> routes;
  final RouteItem? lockedRoute;
  final bool isSharing;
  final ValueChanged<RouteItem> onChangeRoute;
  final VoidCallback onReplayIntro;
  final VoidCallback onLogout;

  const SettingsScreen({
    super.key,
    required this.userEmail,
    required this.routes,
    required this.lockedRoute,
    required this.isSharing,
    required this.onChangeRoute,
    required this.onReplayIntro,
    required this.onLogout,
  });

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      children: [
        const Text(
          'Settings',
          style: TextStyle(
            color: AppColors.fg,
            fontSize: 28,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.8,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Manage your locked bus route and student session',
          style: TextStyle(color: AppColors.muted, fontSize: 13.5),
        ),
        const SizedBox(height: 22),

        // Student Account Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: AppColors.emeraldSoft,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: const Icon(Icons.verified_user_rounded,
                    color: AppColors.emerald, size: 24),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'VERIFIED DIU STUDENT',
                      style: TextStyle(
                        color: AppColors.emerald,
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.9,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      userEmail,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: AppColors.fg,
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 16),

        // Locked Route Selector Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: AppColors.skySoft,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.alt_route_rounded,
                        color: AppColors.sky, size: 20),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'My Assigned Bus Route',
                          style: TextStyle(
                            color: AppColors.fg,
                            fontSize: 15.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          'Only changeable here in Settings',
                          style: TextStyle(color: AppColors.muted, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.border),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<RouteItem>(
                    isExpanded: true,
                    dropdownColor: AppColors.card,
                    value: lockedRoute,
                    icon: const Icon(Icons.keyboard_arrow_down_rounded,
                        color: AppColors.muted),
                    items: routes.map((r) {
                      return DropdownMenuItem<RouteItem>(
                        value: r,
                        child: Text(
                          r.displayLabel,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: AppColors.fg,
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      );
                    }).toList(),
                    onChanged: isSharing
                        ? null
                        : (val) {
                            if (val != null) {
                              onChangeRoute(val);
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Route updated to ${val.cleanName}'),
                                  backgroundColor: AppColors.emeraldCta,
                                ),
                              );
                            }
                          },
                  ),
                ),
              ),
              if (isSharing)
                const Padding(
                  padding: EdgeInsets.only(top: 10),
                  child: Text(
                    'Stop live sharing before switching your route.',
                    style: TextStyle(color: AppColors.amber, fontSize: 12),
                  ),
                ),
            ],
          ),
        ),

        const SizedBox(height: 16),

        // App Tour & Logout
        Container(
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.border),
          ),
          child: Column(
            children: [
              ListTile(
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
                leading: Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: AppColors.amberSoft,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.auto_awesome_rounded,
                      color: AppColors.amber, size: 20),
                ),
                title: const Text(
                  'View DIU Sync Intro',
                  style: TextStyle(
                      color: AppColors.fg,
                      fontSize: 14.5,
                      fontWeight: FontWeight.w600),
                ),
                trailing: const Icon(Icons.chevron_right_rounded,
                    color: AppColors.muted),
                onTap: onReplayIntro,
              ),
              const Divider(height: 1, color: AppColors.border),
              ListTile(
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 18, vertical: 6),
                leading: Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: AppColors.coralSoft,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.logout_rounded,
                      color: AppColors.coral, size: 20),
                ),
                title: const Text(
                  'Log Out',
                  style: TextStyle(
                      color: AppColors.coral,
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700),
                ),
                onTap: onLogout,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
