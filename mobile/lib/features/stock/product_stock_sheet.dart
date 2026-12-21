import 'package:flutter/material.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/widgets/status_pill.dart';
import 'package:mobile/features/stock/widgets/stock_meta_pair.dart';
import 'package:mobile/features/stock/widgets/stock_metric_box.dart';

/// Modal bottom sheet showing scanned/selected product details & stock status (Task M3.1).
class ProductStockSheet extends StatelessWidget {
  const ProductStockSheet({
    super.key,
    required this.product,
    required this.currency,
    required this.canRecordMovements,
    required this.onRecordMovement,
  });

  final ProductItem product;
  final String currency;
  final bool canRecordMovements;
  final VoidCallback onRecordMovement;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (String statusLabel, PillTone tone) = product.isOutOfStock
        ? ('Out of stock', PillTone.danger)
        : product.isLowStock
            ? ('Low stock', PillTone.warning)
            : ('In stock', PillTone.accent);

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.lineStrong,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        product.name,
                        style: theme.textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w600,
                          letterSpacing: -0.3,
                        ),
                      ),
                      if (product.metaSummary.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          '${product.category} · ${product.metaSummary}',
                          style: theme.textTheme.bodySmall?.copyWith(color: AppColors.muted),
                        ),
                      ] else ...[
                        const SizedBox(height: 2),
                        Text(
                          product.category,
                          style: theme.textTheme.bodySmall?.copyWith(color: AppColors.muted),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                StatusPill(label: statusLabel, tone: tone),
              ],
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: StockMetricBox(
                    label: 'On hand',
                    value: '${product.quantityOnHand}',
                    highlighted: true,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: StockMetricBox(
                    label: 'Reorder at',
                    value: '${product.reorderThreshold}',
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: StockMetricBox(
                    label: 'Unit price',
                    value: formatCurrency(product.unitPrice, currency),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.sunken,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: StockMetaPair(label: 'SKU', value: product.sku),
                  ),
                  Expanded(
                    child: StockMetaPair(label: 'Barcode', value: product.barcode),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            if (canRecordMovements)
              FilledButton.icon(
                onPressed: onRecordMovement,
                icon: const Icon(Icons.swap_vert_rounded, size: 18),
                label: const Text('Record stock movement'),
              ),
          ],
        ),
      ),
    );
  }
}
