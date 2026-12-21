import 'package:flutter/material.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/features/auth/auth_controller.dart';
import 'package:mobile/features/scanner/barcode_capture_sheet.dart';
import 'package:mobile/features/scanner/scanner_screen.dart';
import 'package:mobile/features/stock/activity_screen.dart';
import 'package:mobile/features/stock/add_product_sheet.dart';
import 'package:mobile/features/stock/product_stock_sheet.dart';
import 'package:mobile/features/stock/stock_controller.dart';
import 'package:mobile/features/stock/stock_home_screen.dart';
import 'package:mobile/features/stock/stock_movement_sheet.dart';

/// Root authenticated bottom-navigation shell coordinating Stock, Scanner, and Activity tabs.
class StaffWorkspaceShell extends StatefulWidget {
  const StaffWorkspaceShell({
    super.key,
    required this.auth,
    required this.api,
    required this.enableCamera,
  });

  final AuthController auth;
  final ApiClient api;
  final bool enableCamera;

  @override
  State<StaffWorkspaceShell> createState() => _StaffWorkspaceShellState();
}

class _StaffWorkspaceShellState extends State<StaffWorkspaceShell> {
  int _tabIndex = 0;
  late final StockController _stock;

  @override
  void initState() {
    super.initState();
    _stock = StockController(
      api: widget.api,
      pharmacyId: widget.auth.pharmacy!.id,
    );
    _stock.refreshAll();
  }

  @override
  void dispose() {
    _stock.dispose();
    super.dispose();
  }

  Future<String?> _captureBarcodeForForm() {
    return showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (_) => BarcodeCaptureSheet(enableCamera: widget.enableCamera),
    );
  }

  Future<void> _openAddProductSheet({String? initialBarcode}) async {
    final pharmacy = widget.auth.pharmacy!;
    final created = await showModalBottomSheet<ProductItem>(
      context: context,
      isScrollControlled: true,
      builder: (_) => AddProductSheet(
        stock: _stock,
        currency: pharmacy.currency,
        initialBarcode: initialBarcode,
        onScanBarcode: _captureBarcodeForForm,
      ),
    );

    if (created != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${created.name} added to inventory')),
      );
      if (_tabIndex != 0) {
        setState(() => _tabIndex = 0);
      }
    }
  }

  Future<void> _openProductSheet(ProductItem product) async {
    final pharmacy = widget.auth.pharmacy!;
    final shouldRecord = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) => ProductStockSheet(
        product: product,
        currency: pharmacy.currency,
        canRecordMovements: pharmacy.canRecordMovements,
        onRecordMovement: () => Navigator.of(sheetCtx).pop(true),
      ),
    );

    if (shouldRecord != true || !mounted) return;

    final movement = await showModalBottomSheet<StockMovement>(
      context: context,
      isScrollControlled: true,
      builder: (_) => StockMovementSheet(
        stock: _stock,
        product: product,
        canCorrectStock: pharmacy.canCorrectStock,
      ),
    );

    if (movement != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '${movement.productName}: ${formatSignedInt(movement.quantityDelta)} '
            '(now ${movement.quantityAfter} on hand)',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final pharmacy = widget.auth.pharmacy!;
    final user = widget.auth.user!;

    final pages = [
      StockHomeScreen(
        pharmacy: pharmacy,
        stock: _stock,
        onSelectProduct: _openProductSheet,
        onOpenScanner: () => setState(() => _tabIndex = 1),
        canWriteProducts: pharmacy.canWriteProducts,
        onAddProduct: () => _openAddProductSheet(),
      ),
      ScannerScreen(
        isActive: _tabIndex == 1,
        onLookupBarcode: _stock.lookupByBarcode,
        enableCamera: widget.enableCamera,
        onProductFound: _openProductSheet,
        onCreateProductForBarcode: pharmacy.canWriteProducts
            ? (code) => _openAddProductSheet(initialBarcode: code)
            : null,
      ),
      ActivityScreen(
        user: user,
        pharmacy: pharmacy,
        stock: _stock,
        onLogout: widget.auth.logout,
      ),
    ];

    return Scaffold(
      backgroundColor: AppColors.ground,
      body: IndexedStack(index: _tabIndex, children: pages),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: AppColors.line)),
        ),
        child: NavigationBar(
          selectedIndex: _tabIndex,
          onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.inventory_2_outlined),
              selectedIcon: Icon(Icons.inventory_2_rounded),
              label: 'Stock',
            ),
            NavigationDestination(
              icon: Icon(Icons.qr_code_scanner_outlined),
              selectedIcon: Icon(Icons.qr_code_scanner_rounded),
              label: 'Scan',
            ),
            NavigationDestination(
              icon: Icon(Icons.receipt_long_outlined),
              selectedIcon: Icon(Icons.receipt_long_rounded),
              label: 'Activity',
            ),
          ],
        ),
      ),
    );
  }
}
