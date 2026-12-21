import 'package:flutter/material.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/core/widgets/brand_mark.dart';
import 'package:mobile/features/stock/stock_controller.dart';
import 'package:mobile/features/stock/widgets/product_stock_card.dart';
import 'package:mobile/features/stock/widgets/stock_header_stat.dart';

/// Main staff stock screen with deep navy organization summary, search, status filter chips,
/// and 16px elevated product cards.
class StockHomeScreen extends StatefulWidget {
  const StockHomeScreen({
    super.key,
    required this.pharmacy,
    required this.stock,
    required this.onSelectProduct,
    required this.onOpenScanner,
    this.canWriteProducts = false,
    this.onAddProduct,
  });

  final PharmacyInfo pharmacy;
  final StockController stock;
  final ValueChanged<ProductItem> onSelectProduct;
  final VoidCallback onOpenScanner;
  final bool canWriteProducts;
  final VoidCallback? onAddProduct;

  @override
  State<StockHomeScreen> createState() => _StockHomeScreenState();
}

class _StockHomeScreenState extends State<StockHomeScreen> {
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return ListenableBuilder(
      listenable: widget.stock,
      builder: (context, _) {
        final products = widget.stock.filteredProducts;

        return RefreshIndicator(
          color: AppColors.accent,
          onRefresh: widget.stock.refreshAll,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Container(
                  decoration: const BoxDecoration(
                    color: AppColors.deep,
                    borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
                  ),
                  child: SafeArea(
                    bottom: false,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(20, 14, 20, 22),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const BrandMark(variant: BrandVariant.inverse, height: 24),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  widget.pharmacy.role,
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            widget.pharmacy.name,
                            style: theme.textTheme.titleLarge?.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.w600,
                              letterSpacing: -0.3,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            widget.pharmacy.licenseNumber,
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: Colors.white.withValues(alpha: 0.6),
                              fontFeatures: AppTheme.tabularFigures,
                            ),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                flex: 2,
                                child: StockHeaderStat(
                                  label: 'Stock value',
                                  value: formatCurrency(
                                    widget.stock.totalStockValue,
                                    widget.pharmacy.currency,
                                  ),
                                  accent: true,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: StockHeaderStat(
                                  label: 'Low',
                                  value: '${widget.stock.lowStockCount}',
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: StockHeaderStat(
                                  label: 'Out',
                                  value: '${widget.stock.outOfStockCount}',
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextField(
                        controller: _searchController,
                        onChanged: widget.stock.setSearchQuery,
                        textInputAction: TextInputAction.search,
                        decoration: InputDecoration(
                          hintText: 'Search name, SKU, or barcode',
                          prefixIcon: const Icon(Icons.search_rounded, size: 20, color: AppColors.muted),
                          suffixIcon: _searchController.text.isNotEmpty
                              ? IconButton(
                                  tooltip: 'Clear search',
                                  icon: const Icon(Icons.close_rounded, size: 18),
                                  onPressed: () {
                                    _searchController.clear();
                                    widget.stock.setSearchQuery('');
                                  },
                                )
                              : IconButton(
                                  tooltip: 'Scan barcode',
                                  icon: const Icon(
                                    Icons.qr_code_scanner_rounded,
                                    size: 20,
                                    color: AppColors.accent,
                                  ),
                                  onPressed: widget.onOpenScanner,
                                ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: widget.onOpenScanner,
                              icon: const Icon(Icons.qr_code_scanner_rounded, size: 18),
                              label: const Text('Scan barcode'),
                            ),
                          ),
                          if (widget.canWriteProducts && widget.onAddProduct != null) ...[
                            const SizedBox(width: 10),
                            Expanded(
                              child: FilledButton.icon(
                                onPressed: widget.onAddProduct,
                                icon: const Icon(Icons.add_rounded, size: 18),
                                label: const Text('Add product'),
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 12),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            for (final (filter, label) in [
                              (StockStatusFilter.all, 'All stock'),
                              (StockStatusFilter.inStock, 'In stock'),
                              (StockStatusFilter.lowStock, 'Low stock'),
                              (StockStatusFilter.outOfStock, 'Out of stock'),
                            ]) ...[
                              ChoiceChip(
                                label: Text(label),
                                selected: widget.stock.statusFilter == filter,
                                showCheckmark: false,
                                selectedColor: AppColors.accent,
                                backgroundColor: AppColors.surface,
                                side: BorderSide(
                                  color: widget.stock.statusFilter == filter
                                      ? AppColors.accent
                                      : AppColors.lineStrong,
                                ),
                                shape: const StadiumBorder(),
                                labelStyle: theme.textTheme.labelMedium?.copyWith(
                                  color: widget.stock.statusFilter == filter
                                      ? AppColors.onAccent
                                      : AppColors.ink,
                                  fontWeight: FontWeight.w500,
                                ),
                                onSelected: (_) => widget.stock.setStatusFilter(filter),
                              ),
                              const SizedBox(width: 8),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (widget.stock.isLoading && widget.stock.allProducts.isEmpty)
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (widget.stock.error != null && widget.stock.allProducts.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          widget.stock.error!,
                          textAlign: TextAlign.center,
                          style: theme.textTheme.bodyMedium?.copyWith(color: AppColors.muted),
                        ),
                        const SizedBox(height: 16),
                        OutlinedButton(
                          onPressed: widget.stock.refreshAll,
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  ),
                )
              else if (products.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text(
                        'No products match this filter.',
                        style: theme.textTheme.bodyMedium?.copyWith(color: AppColors.muted),
                      ),
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  sliver: SliverList.separated(
                    itemCount: products.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 10),
                    itemBuilder: (context, index) {
                      final product = products[index];
                      return ProductStockCard(
                        product: product,
                        currency: widget.pharmacy.currency,
                        onTap: () => widget.onSelectProduct(product),
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
