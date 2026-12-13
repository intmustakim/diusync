import 'package:flutter/material.dart';

class AppColors {
  static const Color bg = Color(0xFF0E0E0D);
  static const Color card = Color(0xFF161615);
  static const Color surface = Color(0xFF222220);
  static const Color border = Color(0xFF2A2A28);
  static const Color fg = Color(0xFFF3F3F0);
  static const Color muted = Color(0xFF9B9B95);

  static const Color emerald = Color(0xFF10B981);
  static const Color emeraldCta = Color(0xFF16A34A);
  static const Color emeraldSoft = Color(0xFF16281E);

  static const Color sky = Color(0xFF38BDF8);
  static const Color skySoft = Color(0xFF16232C);

  static const Color amber = Color(0xFFF59E0B);
  static const Color amberSoft = Color(0xFF2B2314);

  static const Color coral = Color(0xFFE11D48);
  static const Color coralSoft = Color(0xFF2B151B);

  static const Color violet = Color(0xFF8B5CF6);
  static const Color violetSoft = Color(0xFF211B2E);

  static const Color indigo = Color(0xFF6366F1);
  static const Color indigoSoft = Color(0xFF1B1D2E);
}

ThemeData buildAppTheme() {
  return ThemeData(
    brightness: Brightness.dark,
    scaffoldBackgroundColor: AppColors.bg,
    colorScheme: const ColorScheme.dark(
      surface: AppColors.card,
      primary: AppColors.emeraldCta,
      secondary: AppColors.sky,
      error: AppColors.coral,
    ),
    fontFamily: 'sans-serif',
    useMaterial3: true,
  );
}
