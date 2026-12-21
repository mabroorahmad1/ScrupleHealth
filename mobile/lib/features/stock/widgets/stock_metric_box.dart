import 'package:flutter/material.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';

/// Metric cell used in the product stock detail bottom sheet.
class StockMetricBox extends StatelessWidget {
  const StockMetricBox({
    super.key,
    required this.label,
    required this.value,
    this.highlighted = false,
  });

  final String label;
  final String value;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: highlighted ? AppColors.accent : AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: highlighted ? null : Border.all(color: AppColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: theme.textTheme.labelSmall?.copyWith(
              color: highlighted ? Colors.white.withValues(alpha: 0.8) : AppColors.muted,
            ),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: AppTheme.valueStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: highlighted ? AppColors.onAccent : AppColors.ink,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
