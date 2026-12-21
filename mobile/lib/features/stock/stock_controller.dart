import 'package:flutter/foundation.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';

enum StockStatusFilter { all, inStock, lowStock, outOfStock }

/// ViewModel for inventory products, barcode lookup (<1.5s), and idempotent stock movements.
class StockController extends ChangeNotifier {
  StockController({required this.api, required this.pharmacyId});

  final ApiClient api;
  final String pharmacyId;

  List<ProductItem> _products = const [];
  List<StockMovement> _movements = const [];
  bool _loading = false;
  String? _error;
  String _searchQuery = '';
  StockStatusFilter _statusFilter = StockStatusFilter.all;

  List<ProductItem> get allProducts => _products;
  List<StockMovement> get movements => _movements;
  bool get isLoading => _loading;
  String? get error => _error;
  String get searchQuery => _searchQuery;
  StockStatusFilter get statusFilter => _statusFilter;

  double get totalStockValue =>
      _products.fold<double>(0, (sum, p) => sum + p.stockValue);
  int get lowStockCount => _products.where((p) => p.isLowStock).length;
  int get outOfStockCount => _products.where((p) => p.isOutOfStock).length;

  List<ProductItem> get filteredProducts {
    final q = _searchQuery.trim().toLowerCase();
    return _products.where((p) {
      final matchesStatus = switch (_statusFilter) {
        StockStatusFilter.all => true,
        StockStatusFilter.inStock => p.isInStock,
        StockStatusFilter.lowStock => p.isLowStock,
        StockStatusFilter.outOfStock => p.isOutOfStock,
      };
      if (!matchesStatus) return false;
      if (q.isEmpty) return true;
      return p.name.toLowerCase().contains(q) ||
          p.sku.toLowerCase().contains(q) ||
          p.barcode.toLowerCase().contains(q);
    }).toList();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void setStatusFilter(StockStatusFilter filter) {
    _statusFilter = filter;
    notifyListeners();
  }

  Future<void> refreshAll() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final results = await Future.wait([
        api.get('/pharmacies/$pharmacyId/products?limit=100'),
        api.get('/pharmacies/$pharmacyId/inventory/movements?limit=50'),
      ]);
      final rawProducts = (results[0] as List<dynamic>? ?? const []);
      final rawMovements = (results[1] as List<dynamic>? ?? const []);
      _products = rawProducts
          .map((e) => ProductItem.fromJson(e as Map<String, dynamic>))
          .toList();
      _movements = rawMovements
          .map((e) => StockMovement.fromJson(e as Map<String, dynamic>))
          .toList();
    } on ApiException catch (e) {
      _error = e.message;
    } on Exception catch (error) {
      debugPrint('StockController.refreshAll failed: $error');
      _error = 'Unable to load pharmacy stock.';
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  /// Rapid barcode resolution endpoint (REQ-05: <1.5s target).
  Future<ProductItem?> lookupByBarcode(String barcode) async {
    final trimmed = barcode.trim();
    if (trimmed.isEmpty) return null;
    try {
      final encoded = Uri.encodeComponent(trimmed);
      final data = await api.get('/pharmacies/$pharmacyId/products/barcode/$encoded');
      if (data is Map<String, dynamic>) {
        return ProductItem.fromJson(data);
      }
      return null;
    } on ApiException catch (e) {
      if (e.statusCode == 404) return null;
      rethrow;
    }
  }

  /// Submits an idempotent stock movement (BR-11: UUIDv4 Idempotency-Key prevents double-apply).
  Future<StockMovement> recordMovement({
    required String productId,
    required String type,
    required int quantity,
    required String reason,
    required String idempotencyKey,
    String? direction,
    String? referenceId,
  }) async {
    final data = await api.post(
      '/pharmacies/$pharmacyId/inventory/movements',
      headers: {'Idempotency-Key': idempotencyKey},
      body: {
        'product_id': productId,
        'type': type,
        'quantity': quantity,
        'direction': type == 'adjustment' ? (direction ?? 'decrease') : null,
        'reason': reason.trim(),
        'reference_id': (referenceId?.trim().isNotEmpty ?? false) ? referenceId!.trim() : null,
      },
    ) as Map<String, dynamic>;

    final movement = StockMovement.fromJson(data);
    await refreshAll();
    return movement;
  }

  /// Creates a new catalog product for this pharmacy and refreshes stock state.
  Future<ProductItem> createProduct({
    required String name,
    required String sku,
    required String barcode,
    required String category,
    required double unitPrice,
    required int reorderThreshold,
    int initialQuantity = 0,
    String? dosageForm,
    String? strength,
  }) async {
    final cleanDosage = dosageForm?.trim();
    final cleanStrength = strength?.trim();
    final data = await api.post(
      '/pharmacies/$pharmacyId/products',
      body: {
        'name': name.trim(),
        'sku': sku.trim(),
        'barcode': barcode.trim(),
        'category': category.trim().isEmpty ? 'General' : category.trim(),
        'dosage_form': (cleanDosage != null && cleanDosage.isNotEmpty) ? cleanDosage : null,
        'strength': (cleanStrength != null && cleanStrength.isNotEmpty) ? cleanStrength : null,
        'unit_price': unitPrice,
        'reorder_threshold': reorderThreshold,
        'initial_quantity': initialQuantity,
      },
    ) as Map<String, dynamic>;

    final created = ProductItem.fromJson(data);
    await refreshAll();
    return created;
  }
}
