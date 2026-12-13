import 'package:flutter/material.dart';

class AppColors {
  static const Color bg = Color(0xFF000000);
  static const Color card = Color(0xFF121212);
  static const Color surface = Color(0xFF1E1E20);
  static const Color surfaceAlt = Color(0xFF27272A);
  static const Color border = Color(0xFF2A2A2D);
  static const Color fg = Color(0xFFFFFFFF);
  static const Color muted = Color(0xFF9CA3AF);

  static const Color ctaBg = Color(0xFFFFFFFF);
  static const Color ctaFg = Color(0xFF000000);

  static const Color emerald = Color(0xFF05A660);
  static const Color emeraldSoft = Color(0xFF0D261B);

  static const Color blue = Color(0xFF276EF1);
  static const Color blueSoft = Color(0xFF101E36);

  static const Color amber = Color(0xFFFFC043);
  static const Color amberSoft = Color(0xFF29200C);

  static const Color crimson = Color(0xFFE11900);
  static const Color crimsonSoft = Color(0xFF2B110E);
}

ThemeData buildAppTheme() {
  return ThemeData(
    brightness: Brightness.dark,
    scaffoldBackgroundColor: AppColors.bg,
    colorScheme: const ColorScheme.dark(
      surface: AppColors.card,
      primary: AppColors.emerald,
      secondary: AppColors.blue,
      error: AppColors.crimson,
    ),
    fontFamily: 'sans-serif',
    useMaterial3: true,
    splashFactory: InkRipple.splashFactory,
  );
}
