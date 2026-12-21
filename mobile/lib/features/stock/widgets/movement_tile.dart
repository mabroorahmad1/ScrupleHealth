import 'package:flutter/material.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/core/widgets/status_pill.dart';

/// Single stock movement ledger entry card in the Activity tab.
class MovementTile extends StatelessWidget {
  const MovementTile({super.key, required this.movement, required this.timeLabel});

  final StockMovement movement;
  final String timeLabel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isPositive = movement.quantityDelta > 0;
    final tone = switch (movement.type) {
      'receipt' || 'return' => PillTone.accent,
      'adjustment' => PillTone.warning,
      _ => PillTone.neutral,
    };

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.line),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  movement.productName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 2),
                Text(
                  movement.reason,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodySmall?.copyWith(color: AppColors.muted),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    StatusPill(
                      label: movement.type[0].toUpperCase() + movement.type.substring(1),
                      tone: tone,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      timeLabel,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: AppColors.muted,
                        fontFeatures: AppTheme.tabularFigures,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                formatSignedInt(movement.quantityDelta),
                style: AppTheme.valueStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: isPositive ? AppColors.accentStrong : AppColors.ink,
                ),
              ),
              Text(
                'After ${movement.quantityAfter}',
                style: theme.textTheme.labelSmall?.copyWith(
                  color: AppColors.muted,
                  fontFeatures: AppTheme.tabularFigures,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
