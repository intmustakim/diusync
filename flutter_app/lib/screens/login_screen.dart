import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';

class LoginScreen extends StatefulWidget {
  final List<RouteItem> initialRoutes;
  final void Function(String email, RouteItem selectedRoute) onAuthenticated;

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
  bool _codeSent = false;
  bool _loading = false;
  String? _error;
  String? _info;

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
    final loaded = await ApiService.fetchRoutes();
    if (mounted && loaded.isNotEmpty) {
      setState(() {
        _routes = loaded;
        _selectedRoute ??= loaded.first;
      });
    }
  }

  Future<void> _sendCode() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    if (!email.endsWith('@diu.edu.bd') || email.length < 13) {
      setState(() {
        _error = 'Please enter a valid @diu.edu.bd student email.';
        _info = null;
      });
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
      _info = null;
    });

    final res = await ApiService.sendOtp(email);
    if (!mounted) return;

    setState(() {
      _loading = false;
      if (res.ok) {
        _codeSent = true;
        _info = res.message;
      } else {
        _error = res.message;
      }
    });
  }

  Future<void> _verifyAndLogin() async {
    final email = _emailCtrl.text.trim().toLowerCase();
    final otp = _otpCtrl.text.trim().toUpperCase();

    if (otp.length != 6) {
      setState(() => _error = 'Enter the 6-character code sent to your inbox.');
      return;
    }
    if (_selectedRoute == null) {
      setState(() => _error = 'Please select your bus route to continue.');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final res = await ApiService.verifyOtp(email, otp);
    if (!mounted) return;

    setState(() => _loading = false);
    if (res.ok) {
      widget.onAuthenticated(email, _selectedRoute!);
    } else {
      setState(() => _error = res.message);
    }
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 12),
              Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.asset('assets/logo.png', width: 42, height: 42),
                  ),
                  const SizedBox(width: 12),
                  const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'DIU Sync',
                        style: TextStyle(
                          color: AppColors.fg,
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ),
                      Text(
                        'Student Transport Access',
                        style: TextStyle(color: AppColors.muted, fontSize: 12.5),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 32),

              const Text(
                'Sign in with your\nDIU Student Email',
                style: TextStyle(
                  color: AppColors.fg,
                  fontSize: 30,
                  height: 1.12,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.9,
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'Verify your @diu.edu.bd email and lock your daily bus route. You can change your route anytime from Settings.',
                style: TextStyle(color: AppColors.muted, fontSize: 14, height: 1.5),
              ),
              const SizedBox(height: 28),

              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: AppColors.card,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'DIU STUDENT EMAIL',
                      style: TextStyle(
                        color: AppColors.muted,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.1,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _emailCtrl,
                      enabled: !_codeSent && !_loading,
                      keyboardType: TextInputType.emailAddress,
                      style: const TextStyle(
                        color: AppColors.fg,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                      ),
                      decoration: InputDecoration(
                        hintText: 'e.g. 242-35-XXX@diu.edu.bd',
                        hintStyle: const TextStyle(color: Color(0xFF6C6C67)),
                        filled: true,
                        fillColor: AppColors.surface,
                        prefixIcon: const Icon(Icons.alternate_email_rounded,
                            color: AppColors.sky, size: 20),
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16, vertical: 16),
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

                    if (_codeSent) ...[
                      const SizedBox(height: 18),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'VERIFICATION CODE',
                            style: TextStyle(
                              color: AppColors.muted,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1.1,
                            ),
                          ),
                          GestureDetector(
                            onTap: _loading
                                ? null
                                : () => setState(() {
                                      _codeSent = false;
                                      _otpCtrl.clear();
                                      _error = null;
                                      _info = null;
                                    }),
                            child: const Text(
                              'Change email',
                              style: TextStyle(
                                color: AppColors.sky,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _otpCtrl,
                        enabled: !_loading,
                        maxLength: 6,
                        textCapitalization: TextCapitalization.characters,
                        style: const TextStyle(
                          color: AppColors.fg,
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 6,
                        ),
                        decoration: InputDecoration(
                          counterText: '',
                          hintText: '••••••',
                          hintStyle: const TextStyle(
                              color: Color(0xFF6C6C67), letterSpacing: 6),
                          filled: true,
                          fillColor: AppColors.surface,
                          prefixIcon: const Icon(Icons.verified_user_rounded,
                              color: AppColors.emerald, size: 20),
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 16, vertical: 16),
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

                      const SizedBox(height: 18),
                      const Text(
                        'SELECT YOUR BUS ROUTE (LOCKED TO ACCOUNT)',
                        style: TextStyle(
                          color: AppColors.muted,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.1,
                        ),
                      ),
                      const SizedBox(height: 8),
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
                            value: _selectedRoute,
                            icon: const Icon(Icons.keyboard_arrow_down_rounded,
                                color: AppColors.muted),
                            items: _routes.map((r) {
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
                            onChanged: _loading
                                ? null
                                : (val) => setState(() => _selectedRoute = val),
                          ),
                        ),
                      ),
                    ],

                    if (_info != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.emeraldSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.check_circle_rounded,
                                color: AppColors.emerald, size: 18),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _info!,
                                style: const TextStyle(
                                    color: AppColors.emerald, fontSize: 12.5),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],

                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.coralSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.error_outline_rounded,
                                color: AppColors.coral, size: 18),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _error!,
                                style: const TextStyle(
                                    color: AppColors.coral, fontSize: 12.5),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],

                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: ElevatedButton(
                        onPressed: _loading
                            ? null
                            : (_codeSent ? _verifyAndLogin : _sendCode),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.emeraldCta,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: _loading
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                  color: Colors.white,
                                ),
                              )
                            : Text(
                                _codeSent
                                    ? 'Verify & Lock Route'
                                    : 'Send Verification Code',
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
