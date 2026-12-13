import 'dart:async';
import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../widgets/route_picker_sheet.dart';

class LoginScreen extends StatefulWidget {
  final List<RouteItem> initialRoutes;
  final void Function(String email, RouteItem route) onAuthenticated;

  const LoginScreen({
    super.key,
    required this.initialRoutes,
    required this.onAuthenticated,
  });

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final TextEditingController _emailCtrl = TextEditingController();
  final TextEditingController _otpCtrl = TextEditingController();

  List<RouteItem> _routes = [];
  RouteItem? _selectedRoute;
  bool _loadingRoutes = false;
  bool _sendingOtp = false;
  bool _verifyingOtp = false;
  bool _otpStep = false;
  int _resendCooldown = 0;
  Timer? _timer;
  String? _error;

  @override
  void initState() {
    super.initState();
    _routes = widget.initialRoutes;
    if (_routes.isNotEmpty) {
      _selectedRoute = _routes.first;
    } else {
      _loadRoutes();
    }
  }

  Future<void> _loadRoutes() async {
    setState(() => _loadingRoutes = true);
    final list = await ApiService.fetchRoutes();
    if (!mounted) return;
    setState(() {
      _routes = list;
      if (_selectedRoute == null && list.isNotEmpty) {
        _selectedRoute = list.first;
      }
      _loadingRoutes = false;
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _emailCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  void _startCooldown() {
    _timer?.cancel();
    setState(() => _resendCooldown = 45);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_resendCooldown <= 1) {
        t.cancel();
        setState(() => _resendCooldown = 0);
      } else {
        setState(() => _resendCooldown -= 1);
      }
    });
  }

  Future<void> _pickRoute() async {
    if (_routes.isEmpty) return;
    final picked = await showRoutePickerSheet(
      context: context,
      routes: _routes,
      selectedRoute: _selectedRoute,
      title: 'Lock your bus route',
    );
    if (picked != null && mounted) {
      setState(() {
        _selectedRoute = picked;
        _error = null;
      });
    }
  }

  Future<void> _sendOtp() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    if (!email.endsWith('@diu.edu.bd') || email.length < 13) {
      setState(() => _error = 'Enter a valid @diu.edu.bd email address.');
      return;
    }
    if (_selectedRoute == null) {
      setState(() => _error = 'Please select your bus route.');
      return;
    }
    setState(() {
      _sendingOtp = true;
      _error = null;
    });

    final res = await ApiService.sendOtp(email);
    if (!mounted) return;
    setState(() => _sendingOtp = false);

    if (!res.ok) {
      setState(() => _error = res.message);
      return;
    }
    _otpCtrl.clear();
    setState(() => _otpStep = true);
    _startCooldown();
  }

  Future<void> _verifyOtp() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    final code = _otpCtrl.text.trim().toUpperCase();
    if (code.length != 6) {
      setState(() => _error = 'Enter the 6-character code from your email.');
      return;
    }
    if (_selectedRoute == null) {
      setState(() => _error = 'Please select your bus route.');
      return;
    }

    setState(() {
      _verifyingOtp = true;
      _error = null;
    });

    final res = await ApiService.verifyOtp(email, code);
    if (!mounted) return;
    setState(() => _verifyingOtp = false);

    if (!res.ok) {
      setState(() => _error = res.message);
      return;
    }
    widget.onAuthenticated(email, _selectedRoute!);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  if (_otpStep)
                    GestureDetector(
                      onTap: () => setState(() {
                        _otpStep = false;
                        _error = null;
                      }),
                      child: Container(
                        width: 40,
                        height: 40,
                        decoration: const BoxDecoration(
                          color: AppColors.surface,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.arrow_back_rounded,
                          color: AppColors.fg,
                          size: 20,
                        ),
                      ),
                    )
                  else
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: Image.asset(
                        'assets/logo.png',
                        width: 34,
                        height: 34,
                      ),
                    ),
                  const SizedBox(width: 12),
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
              const SizedBox(height: 32),
              Text(
                _otpStep
                    ? 'Enter your 6-character\nverification code'
                    : 'Sign in with your\nDIU student email',
                style: const TextStyle(
                  color: AppColors.fg,
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                  height: 1.15,
                  letterSpacing: -0.8,
                ),
              ),
              const SizedBox(height: 10),
              Text(
                _otpStep
                    ? 'We sent a code to ${_emailCtrl.text.trim().toLowerCase()}'
                    : 'Verify once and lock your regular bus route. You can switch routes later in Settings.',
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 14.5,
                  height: 1.45,
                ),
              ),
              const SizedBox(height: 28),

              if (!_otpStep) ...[
                const Text(
                  'STUDENT EMAIL',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.2,
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  style: const TextStyle(
                    color: AppColors.fg,
                    fontSize: 15.5,
                    fontWeight: FontWeight.w600,
                  ),
                  decoration: InputDecoration(
                    hintText: 'student@diu.edu.bd',
                    hintStyle: const TextStyle(color: AppColors.muted),
                    prefixIcon: const Icon(
                      Icons.alternate_email_rounded,
                      color: AppColors.muted,
                      size: 20,
                    ),
                    filled: true,
                    fillColor: AppColors.surface,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 18,
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(
                        color: AppColors.fg,
                        width: 1.4,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 22),
                const Text(
                  'ASSIGNED BUS ROUTE',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.2,
                  ),
                ),
                const SizedBox(height: 8),
                InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: _loadingRoutes ? null : _pickRoute,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 15,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            color: AppColors.emeraldSoft,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(
                            Icons.directions_bus_rounded,
                            color: AppColors.emerald,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _loadingRoutes
                              ? const Text(
                                  'Loading DIU bus routes...',
                                  style: TextStyle(
                                    color: AppColors.muted,
                                    fontSize: 14.5,
                                  ),
                                )
                              : Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      _selectedRoute?.cleanName ??
                                          'Select a route',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        color: AppColors.fg,
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    if (_selectedRoute != null)
                                      Text(
                                        _selectedRoute!.group,
                                        style: const TextStyle(
                                          color: AppColors.emerald,
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                  ],
                                ),
                        ),
                        const Icon(
                          Icons.keyboard_arrow_down_rounded,
                          color: AppColors.muted,
                        ),
                      ],
                    ),
                  ),
                ),
              ] else ...[
                TextField(
                  controller: _otpCtrl,
                  maxLength: 6,
                  textCapitalization: TextCapitalization.characters,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AppColors.fg,
                    fontSize: 26,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 10,
                  ),
                  decoration: InputDecoration(
                    counterText: '',
                    hintText: '••••••',
                    hintStyle: const TextStyle(
                      color: AppColors.muted,
                      letterSpacing: 10,
                    ),
                    filled: true,
                    fillColor: AppColors.surface,
                    contentPadding: const EdgeInsets.symmetric(vertical: 20),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide.none,
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: const BorderSide(
                        color: AppColors.emerald,
                        width: 1.6,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Center(
                  child: TextButton(
                    onPressed: _resendCooldown > 0 || _sendingOtp
                        ? null
                        : _sendOtp,
                    child: Text(
                      _resendCooldown > 0
                          ? 'Resend code in ${_resendCooldown}s'
                          : 'Resend verification code',
                      style: TextStyle(
                        color: _resendCooldown > 0
                            ? AppColors.muted
                            : AppColors.emerald,
                        fontSize: 13.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],

              if (_error != null) ...[
                const SizedBox(height: 16),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.crimsonSoft,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: AppColors.crimson.withValues(alpha: 0.45),
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.error_outline_rounded,
                        color: AppColors.crimson,
                        size: 18,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          _error!,
                          style: const TextStyle(
                            color: AppColors.fg,
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                height: 56,
                child: ElevatedButton(
                  onPressed: _otpStep
                      ? (_verifyingOtp ? null : _verifyOtp)
                      : (_sendingOtp ? null : _sendOtp),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.ctaBg,
                    foregroundColor: AppColors.ctaFg,
                    disabledBackgroundColor: AppColors.surfaceAlt,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: (_sendingOtp || _verifyingOtp)
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.2,
                            color: AppColors.ctaFg,
                          ),
                        )
                      : Text(
                          _otpStep ? 'Verify & Continue' : 'Continue',
                          style: const TextStyle(
                            fontSize: 16,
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
    );
  }
}
