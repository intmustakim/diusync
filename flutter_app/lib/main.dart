import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'screens/home_screen.dart';
import 'screens/intro_screen.dart';
import 'screens/login_screen.dart';
import 'services/api_service.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const DiuSyncBusApp());
}

class DiuSyncBusApp extends StatefulWidget {
  const DiuSyncBusApp({super.key});

  @override
  State<DiuSyncBusApp> createState() => _DiuSyncBusAppState();
}

class _DiuSyncBusAppState extends State<DiuSyncBusApp> {
  bool _ready = false;
  bool _introSeen = false;
  bool _isLoggedIn = false;
  String _userEmail = '';
  String _sessionId = '';
  String _lockedRouteKey = '';
  List<RouteItem> _routes = [];

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final prefs = await SharedPreferences.getInstance();
    var sid = prefs.getString('sessionId') ?? '';
    if (sid.isEmpty) {
      final rnd = Random.secure();
      final hex = List.generate(12, (_) => rnd.nextInt(16).toRadixString(16)).join();
      sid = 'flt_$hex';
      await prefs.setString('sessionId', sid);
    }

    final routes = await ApiService.fetchRoutes();

    if (!mounted) return;
    setState(() {
      _sessionId = sid;
      _introSeen = prefs.getBool('introSeen') ?? false;
      _isLoggedIn = prefs.getBool('isLoggedIn') ?? false;
      _userEmail = prefs.getString('userEmail') ?? '';
      _lockedRouteKey = prefs.getString('lockedRouteKey') ?? '';
      _routes = routes;
      _ready = true;
    });
  }

  RouteItem? get _lockedRoute {
    if (_routes.isEmpty) return null;
    for (final r in _routes) {
      if (r.key == _lockedRouteKey) return r;
    }
    return _routes.first;
  }

  Future<void> _finishIntro() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('introSeen', true);
    if (mounted) setState(() => _introSeen = true);
  }

  Future<void> _onLogin(String email, RouteItem route) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('isLoggedIn', true);
    await prefs.setString('userEmail', email);
    await prefs.setString('lockedRouteKey', route.key);
    if (mounted) {
      setState(() {
        _isLoggedIn = true;
        _userEmail = email;
        _lockedRouteKey = route.key;
      });
    }
  }

  Future<void> _onChangeRoute(RouteItem route) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('lockedRouteKey', route.key);
    if (mounted) setState(() => _lockedRouteKey = route.key);
  }

  Future<void> _onLogout() async {
    try {
      const MethodChannel('com.diusync.bustracker/service')
          .invokeMethod('stopSharing');
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('isLoggedIn', false);
    await prefs.remove('userEmail');
    if (mounted) {
      setState(() {
        _isLoggedIn = false;
        _userEmail = '';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    if (!_ready) {
      body = Scaffold(
        backgroundColor: AppColors.bg,
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(18),
                child: Image.asset('assets/logo.png', width: 64, height: 64),
              ),
              const SizedBox(height: 16),
              const SizedBox(
                width: 22,
                height: 22,
                child: CircularProgressIndicator(
                  strokeWidth: 2.2,
                  color: AppColors.emerald,
                ),
              ),
            ],
          ),
        ),
      );
    } else if (!_introSeen) {
      body = IntroScreen(onFinished: _finishIntro);
    } else if (!_isLoggedIn) {
      body = LoginScreen(
        initialRoutes: _routes,
        onAuthenticated: _onLogin,
      );
    } else {
      body = HomeScreen(
        userEmail: _userEmail,
        sessionId: _sessionId,
        routes: _routes,
        lockedRoute: _lockedRoute,
        onChangeRoute: _onChangeRoute,
        onReplayIntro: () => setState(() => _introSeen = false),
        onLogout: _onLogout,
      );
    }

    return MaterialApp(
      title: 'DIU Sync',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: body,
      ),
    );
  }
}
