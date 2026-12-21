import 'package:flutter/material.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/core/widgets/status_pill.dart';

/// Elevated 16px product row card for the staff stock inventory list.
class ProductStockCard extends StatelessWidget {
  const ProductStockCard({
    super.key,
    required this.product,
    required this.currency,
    required this.onTap,
  });

  final ProductItem product;
  final String currency;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (String statusLabel, PillTone tone) = product.isOutOfStock
        ? ('Out', PillTone.danger)
        : product.isLowStock
            ? ('Low', PillTone.warning)
            : ('In stock', PillTone.neutral);

    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.line),
        boxShadow: AppColors.cardShadow,
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      product.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '${product.sku} · ${formatCurrency(product.unitPrice, currency)}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: AppColors.muted,
                        fontFeatures: AppTheme.tabularFigures,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '${product.quantityOnHand}',
                    style: AppTheme.valueStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: AppColors.ink,
                    ),
                  ),
                  const SizedBox(height: 4),
                  StatusPill(label: statusLabel, tone: tone),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
