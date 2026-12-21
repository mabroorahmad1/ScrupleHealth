import 'package:flutter/material.dart';

/// Scruple Health color tokens mirrored from DESIGN.md & web/src/styles/tokens.css.
/// Hue 264 (royal blue) tints every neutral slightly. Light theme only.
abstract final class AppColors {
  static const Color ground = Color(0xFFF8F9FC);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color sunken = Color(0xFFF1F3F9);
  static const Color deep = Color(0xFF10172A);

  static const Color ink = Color(0xFF0D111C);
  static const Color muted = Color(0xFF555D70);
  static const Color line = Color(0x170D111C);
  static const Color lineStrong = Color(0x2E0D111C);

  static const Color accent = Color(0xFF1D4ED8);
  static const Color accentStrong = Color(0xFF1E40AF);
  static const Color accentSoft = Color(0xFFE8EEFC);
  static const Color accentBright = Color(0xFF60A5FA);
  static const Color onAccent = Color(0xFFFCFDFF);

  static const Color warning = Color(0xFF9A5B13);
  static const Color warningSoft = Color(0xFFFEF3DC);
  static const Color danger = Color(0xFFC82829);
  static const Color dangerSoft = Color(0xFFFDECEC);

  static const List<BoxShadow> cardShadow = [
    BoxShadow(
      color: Color(0x0A000000),
      blurRadius: 6,
      offset: Offset(0, 2),
    ),
    BoxShadow(
      color: Color(0x06000000),
      blurRadius: 2,
      offset: Offset(0, 1),
    ),
  ];

  static const List<BoxShadow> floatShadow = [
    BoxShadow(
      color: Color(0x14000000),
      blurRadius: 24,
      offset: Offset(0, 12),
    ),
    BoxShadow(
      color: Color(0x0A000000),
      blurRadius: 6,
      offset: Offset(0, 4),
    ),
  ];
}
