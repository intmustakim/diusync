import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class IntroScreen extends StatefulWidget {
  final VoidCallback onFinished;

  const IntroScreen({super.key, required this.onFinished});

  @override
  State<IntroScreen> createState() => _IntroScreenState();
}

class _IntroScreenState extends State<IntroScreen> {
  final PageController _controller = PageController();
  int _page = 0;
  AnalyticsSummary _stats = const AnalyticsSummary(
    totalViews: 18500,
    totalVisitors: 3300,
    onlineNow: 15,
  );

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  Future<void> _loadStats() async {
    final s = await ApiService.fetchAnalyticsSummary();
    if (mounted) setState(() => _stats = s);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _next() {
    if (_page < 3) {
      _controller.nextPage(
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeOutCubic,
      );
    } else {
      widget.onFinished();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          child: Column(
            children: [
              // Top bar: Logo + Skip
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: Image.asset('assets/logo.png', width: 32, height: 32),
                      ),
                      const SizedBox(width: 10),
                      const Text(
                        'DIU Sync',
                        style: TextStyle(
                          color: AppColors.fg,
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                        ),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: widget.onFinished,
                    style: TextButton.styleFrom(
                      foregroundColor: AppColors.muted,
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    ),
                    child: const Text(
                      'Skip',
                      style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 12),

              // 4 Intro Pages
              Expanded(
                child: PageView(
                  controller: _controller,
                  onPageChanged: (i) => setState(() => _page = i),
                  children: [
                    _buildPage1Welcome(),
                    _buildPage2Features(),
                    _buildPage3Community(),
                    _buildPage4LiveTracking(),
                  ],
                ),
              ),

              const SizedBox(height: 20),

              // Animated dots + Next / Get Started CTA
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: List.generate(4, (i) {
                      final active = i == _page;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 260),
                        curve: Curves.easeOut,
                        margin: const EdgeInsets.only(right: 8),
                        height: 8,
                        width: active ? 28 : 8,
                        decoration: BoxDecoration(
                          color: active ? AppColors.emerald : AppColors.border,
                          borderRadius: BorderRadius.circular(999),
                        ),
                      );
                    }),
                  ),
                  ElevatedButton(
                    onPressed: _next,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _page == 3 ? AppColors.emeraldCta : AppColors.fg,
                      foregroundColor: _page == 3 ? Colors.white : AppColors.bg,
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _page == 3 ? 'Get Started' : 'Next',
                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(width: 8),
                        const Icon(Icons.arrow_forward_rounded, size: 18),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPage1Welcome() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: AppColors.emeraldSoft,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: AppColors.emerald.withValues(alpha: 0.35)),
          ),
          child: const Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.bolt_rounded, color: AppColors.emerald, size: 15),
              SizedBox(width: 6),
              Text(
                'DAFFODIL INTERNATIONAL UNIVERSITY',
                style: TextStyle(
                  color: AppColors.emerald,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.8,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Container(
          width: 84,
          height: 84,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppColors.card,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppColors.border),
          ),
          child: Image.asset('assets/logo.png'),
        ),
        const SizedBox(height: 28),
        const Text(
          'Your Campus.\nAll in One Sync.',
          style: TextStyle(
            color: AppColors.fg,
            fontSize: 36,
            height: 1.08,
            fontWeight: FontWeight.w900,
            letterSpacing: -1.2,
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'DIU Sync brings live class routines, exam seat plans, question banks, hand notes, empty rooms, and live bus tracking together in one fast student platform.',
          style: TextStyle(
            color: AppColors.muted,
            fontSize: 15.5,
            height: 1.55,
          ),
        ),
      ],
    );
  }

  Widget _buildPage2Features() {
    final items = [
      (Icons.calendar_month_rounded, 'Class Routine', AppColors.sky, AppColors.skySoft),
      (Icons.event_seat_rounded, 'Seat Plan', AppColors.amber, AppColors.amberSoft),
      (Icons.directions_bus_rounded, 'Live Bus', AppColors.emerald, AppColors.emeraldSoft),
      (Icons.menu_book_rounded, 'Question Bank', AppColors.violet, AppColors.violetSoft),
      (Icons.meeting_room_rounded, 'Empty Rooms', AppColors.coral, AppColors.coralSoft),
      (Icons.calculate_rounded, 'CGPA Tools', AppColors.indigo, AppColors.indigoSoft),
    ];

    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'PACKED WITH TOOLS',
          style: TextStyle(
            color: AppColors.sky,
            fontSize: 11.5,
            fontWeight: FontWeight.w800,
            letterSpacing: 1.1,
          ),
        ),
        const SizedBox(height: 10),
        const Text(
          'Everything a DIU\nstudent needs.',
          style: TextStyle(
            color: AppColors.fg,
            fontSize: 32,
            height: 1.1,
            fontWeight: FontWeight.w900,
            letterSpacing: -1.0,
          ),
        ),
        const SizedBox(height: 24),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 1.45,
          children: items.map((e) {
            return Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.card,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: e.$4,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(e.$1, color: e.$3, size: 20),
                  ),
                  Text(
                    e.$2,
                    style: const TextStyle(
                      color: AppColors.fg,
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildPage3Community() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'LIVE COMMUNITY',
          style: TextStyle(
            color: AppColors.amber,
            fontSize: 11.5,
            fontWeight: FontWeight.w800,
            letterSpacing: 1.1,
          ),
        ),
        const SizedBox(height: 10),
        const Text(
          'Built for thousands\nof daily riders.',
          style: TextStyle(
            color: AppColors.fg,
            fontSize: 32,
            height: 1.1,
            fontWeight: FontWeight.w900,
            letterSpacing: -1.0,
          ),
        ),
        const SizedBox(height: 12),
        const Text(
          'Students across all DIU batches rely on DIU Sync every single day for real-time schedules and campus updates.',
          style: TextStyle(color: AppColors.muted, fontSize: 15, height: 1.5),
        ),
        const SizedBox(height: 24),
        _statTile(
          Icons.visibility_rounded,
          'Total Platform Visits',
          '${_stats.totalViews}+',
          AppColors.sky,
          AppColors.skySoft,
        ),
        const SizedBox(height: 12),
        _statTile(
          Icons.groups_rounded,
          'DIU Student Users',
          '${_stats.totalVisitors}+',
          AppColors.amber,
          AppColors.amberSoft,
        ),
        const SizedBox(height: 12),
        _statTile(
          Icons.radio_button_checked_rounded,
          'Active Online Now',
          '${_stats.onlineNow} students live',
          AppColors.emerald,
          AppColors.emeraldSoft,
        ),
      ],
    );
  }

  Widget _statTile(IconData icon, String label, String value, Color fg, Color bg) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: fg, size: 22),
          ),
          const SizedBox(width: 14),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 12.5)),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  color: AppColors.fg,
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPage4LiveTracking() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 72,
          height: 72,
          decoration: BoxDecoration(
            color: AppColors.emeraldSoft,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.emerald.withValues(alpha: 0.35)),
          ),
          child: const Icon(Icons.my_location_rounded, color: AppColors.emerald, size: 34),
        ),
        const SizedBox(height: 24),
        const Text(
          'Real-time Bus\nLocation & ETA.',
          style: TextStyle(
            color: AppColors.fg,
            fontSize: 34,
            height: 1.08,
            fontWeight: FontWeight.w900,
            letterSpacing: -1.1,
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'Sign in once with your @diu.edu.bd email, pick your bus route, and share live GPS in the background so your friends know the exact bus location and arrival time.',
          style: TextStyle(
            color: AppColors.muted,
            fontSize: 15.5,
            height: 1.55,
          ),
        ),
        const SizedBox(height: 24),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.border),
          ),
          child: const Row(
            children: [
              Icon(Icons.lock_outline_rounded, color: AppColors.sky, size: 18),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Route locks to your account for quick 1-tap sharing. You can change it anytime in Settings.',
                  style: TextStyle(color: AppColors.fg, fontSize: 12.5, height: 1.4),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
