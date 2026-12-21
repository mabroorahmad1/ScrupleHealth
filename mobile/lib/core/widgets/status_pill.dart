import 'package:flutter/material.dart';
import 'package:mobile/core/theme/app_colors.dart';

enum PillTone { neutral, accent, warning, danger }

/// Functional data badge matching web StatusPill (pill shape, flat fill, WCAG AA contrast).
class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    this.tone = PillTone.neutral,
  });

  final String label;
  final PillTone tone;

  @override
  Widget build(BuildContext context) {
    final (Color bg, Color fg) = switch (tone) {
      PillTone.neutral => (AppColors.sunken, AppColors.muted),
      PillTone.accent => (AppColors.accentSoft, AppColors.accentStrong),
      PillTone.warning => (AppColors.warningSoft, AppColors.warning),
      PillTone.danger => (AppColors.dangerSoft, AppColors.danger),
    };

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: fg,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.1,
            ),
      ),
    );
  }
}
