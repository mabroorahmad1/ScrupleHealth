import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:mobile/core/theme/app_colors.dart';

/// Builds the Scruple Health Material 3 theme:
/// Strict two-font system: Inter for headings/titles, Google Sans for body text,
/// labels, controls, IDs, and all numbers/values (tabular figures).
abstract final class AppTheme {
  static const List<FontFeature> tabularFigures = [FontFeature.tabularFigures()];

  /// Dedicated Google Sans tabular style for KPI values, prices, quantities, and IDs.
  static TextStyle valueStyle({
    double fontSize = 16,
    FontWeight fontWeight = FontWeight.w600,
    Color? color,
    double? letterSpacing,
  }) =>
      GoogleFonts.googleSans(
        fontSize: fontSize,
        fontWeight: fontWeight,
        color: color,
        letterSpacing: letterSpacing,
        fontFeatures: tabularFigures,
      );

  static ThemeData light() {
    final headingFontFamily = GoogleFonts.inter().fontFamily;
    final bodyFontFamily = GoogleFonts.googleSans().fontFamily;

    final base = ThemeData.light(useMaterial3: true).textTheme.apply(
          fontFamily: bodyFontFamily,
          bodyColor: AppColors.ink,
          displayColor: AppColors.ink,
        );

    final textTheme = base.copyWith(
      displayLarge: base.displayLarge?.copyWith(fontFamily: headingFontFamily),
      displayMedium: base.displayMedium?.copyWith(fontFamily: headingFontFamily),
      displaySmall: base.displaySmall?.copyWith(fontFamily: headingFontFamily),
      headlineLarge: base.headlineLarge?.copyWith(fontFamily: headingFontFamily),
      headlineMedium: base.headlineMedium?.copyWith(fontFamily: headingFontFamily),
      headlineSmall: base.headlineSmall?.copyWith(fontFamily: headingFontFamily),
      titleLarge: base.titleLarge?.copyWith(fontFamily: headingFontFamily),
      titleMedium: base.titleMedium?.copyWith(fontFamily: headingFontFamily),
      titleSmall: base.titleSmall?.copyWith(fontFamily: headingFontFamily),
      bodyLarge: base.bodyLarge?.copyWith(fontFamily: bodyFontFamily),
      bodyMedium: base.bodyMedium?.copyWith(fontFamily: bodyFontFamily),
      bodySmall: base.bodySmall?.copyWith(fontFamily: bodyFontFamily),
      labelLarge: base.labelLarge?.copyWith(fontFamily: bodyFontFamily),
      labelMedium: base.labelMedium?.copyWith(fontFamily: bodyFontFamily),
      labelSmall: base.labelSmall?.copyWith(fontFamily: bodyFontFamily),
    );

    final colorScheme = const ColorScheme.light(
      primary: AppColors.accent,
      onPrimary: AppColors.onAccent,
      primaryContainer: AppColors.accentSoft,
      onPrimaryContainer: AppColors.accentStrong,
      secondary: AppColors.deep,
      onSecondary: Colors.white,
      surface: AppColors.surface,
      onSurface: AppColors.ink,
      error: AppColors.danger,
      onError: Colors.white,
      outline: AppColors.lineStrong,
      outlineVariant: AppColors.line,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      fontFamily: bodyFontFamily,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.ground,
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: AppColors.deep,
        foregroundColor: Colors.white,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: GoogleFonts.inter(
          fontSize: 18,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.2,
          color: Colors.white,
        ),
      ),
      cardTheme: CardThemeData(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.line),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        hintStyle: GoogleFonts.googleSans(
          fontSize: 14,
          color: AppColors.muted,
        ),
        labelStyle: GoogleFonts.googleSans(
          fontSize: 14,
          fontWeight: FontWeight.w500,
          color: AppColors.muted,
        ),
        errorStyle: GoogleFonts.googleSans(
          fontSize: 12,
          color: AppColors.danger,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: AppColors.lineStrong),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: AppColors.accent, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(999),
          borderSide: const BorderSide(color: AppColors.danger, width: 2),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.accent,
          foregroundColor: AppColors.onAccent,
          minimumSize: const Size(44, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          shape: const StadiumBorder(),
          elevation: 0,
          textStyle: GoogleFonts.googleSans(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.ink,
          backgroundColor: AppColors.surface,
          minimumSize: const Size(44, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          shape: const StadiumBorder(),
          side: const BorderSide(color: AppColors.lineStrong),
          textStyle: GoogleFonts.googleSans(
            fontSize: 14,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppColors.accent,
          minimumSize: const Size(44, 44),
          shape: const StadiumBorder(),
          textStyle: GoogleFonts.googleSans(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        indicatorColor: AppColors.accentSoft,
        elevation: 0,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return GoogleFonts.googleSans(
            fontSize: 12,
            fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
            color: isSelected ? AppColors.accent : AppColors.muted,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return IconThemeData(
            size: 22,
            color: isSelected ? AppColors.accent : AppColors.muted,
          );
        }),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.deep,
        contentTextStyle: GoogleFonts.googleSans(
          fontSize: 14,
          color: Colors.white,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
      ),
    );
  }
}
