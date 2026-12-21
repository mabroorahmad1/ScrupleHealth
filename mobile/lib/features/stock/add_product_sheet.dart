import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/features/stock/stock_controller.dart';

/// Modal sheet to add a new pharmacy product with inline barcode scanning.
class AddProductSheet extends StatefulWidget {
  const AddProductSheet({
    super.key,
    required this.stock,
    required this.currency,
    this.initialBarcode,
    this.onScanBarcode,
  });

  final StockController stock;
  final String currency;
  final String? initialBarcode;
  final Future<String?> Function()? onScanBarcode;

  @override
  State<AddProductSheet> createState() => _AddProductSheetState();
}

class _AddProductSheetState extends State<AddProductSheet> {
  static const List<String> _strengthUnits = [
    'mg',
    'ml',
    'g',
    'mcg',
    'l',
    '%',
    'IU',
    'tablet',
    'capsule',
  ];

  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _skuController = TextEditingController();
  late final TextEditingController _barcodeController =
      TextEditingController(text: widget.initialBarcode ?? '');
  final _categoryController = TextEditingController(text: 'General');
  final _priceController = TextEditingController();
  final _initialStockController = TextEditingController(text: '0');
  final _reorderController = TextEditingController(text: '10');
  final _dosageFormController = TextEditingController();
  final _strengthValueController = TextEditingController();

  String _selectedStrengthUnit = 'mg';
  bool _submitting = false;
  String? _serverError;

  @override
  void dispose() {
    _nameController.dispose();
    _skuController.dispose();
    _barcodeController.dispose();
    _categoryController.dispose();
    _priceController.dispose();
    _initialStockController.dispose();
    _reorderController.dispose();
    _dosageFormController.dispose();
    _strengthValueController.dispose();
    super.dispose();
  }

  Future<void> _scanIntoField() async {
    final scanner = widget.onScanBarcode;
    if (scanner == null) return;
    final code = await scanner();
    if (code != null && code.trim().isNotEmpty && mounted) {
      setState(() => _barcodeController.text = code.trim());
    }
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final price = double.tryParse(_priceController.text.trim()) ?? -1;
    final initialQty = int.tryParse(_initialStockController.text.trim()) ?? -1;
    final threshold = int.tryParse(_reorderController.text.trim()) ?? -1;
    if (price < 0 || initialQty < 0 || threshold < 0) return;

    final rawStrength = _strengthValueController.text.trim();
    final combinedStrength =
        rawStrength.isEmpty ? null : '$rawStrength$_selectedStrengthUnit';

    setState(() {
      _submitting = true;
      _serverError = null;
    });

    try {
      final created = await widget.stock.createProduct(
        name: _nameController.text,
        sku: _skuController.text,
        barcode: _barcodeController.text,
        category: _categoryController.text,
        unitPrice: price,
        reorderThreshold: threshold,
        initialQuantity: initialQty,
        dosageForm: _dosageFormController.text,
        strength: combinedStrength,
      );
      unawaited(HapticFeedback.mediumImpact());
      if (!mounted) return;
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      setState(() => _serverError = e.message);
    } on Exception catch (error) {
      debugPrint('AddProductSheet._submit unexpected error: $error');
      setState(() => _serverError = 'Could not add product. Check details and try again.');
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.fromLTRB(20, 12, 20, 20 + bottomInset),
        child: SingleChildScrollView(
          child: Form(
            key: _formKey,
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
                const SizedBox(height: 16),
                Text(
                  'Add product',
                  style: theme.textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w600,
                    letterSpacing: -0.3,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Create a catalog item with barcode and reorder level.',
                  style: theme.textTheme.bodySmall?.copyWith(color: AppColors.muted),
                ),
                const SizedBox(height: 16),
                if (_serverError != null) ...[
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: AppColors.dangerSoft,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Text(
                      _serverError!,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: AppColors.danger,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                ],
                Text(
                  'Barcode',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _barcodeController,
                  enabled: !_submitting,
                  textInputAction: TextInputAction.next,
                  decoration: InputDecoration(
                    hintText: 'Scan or enter barcode',
                    suffixIcon: widget.onScanBarcode != null
                        ? IconButton(
                            tooltip: 'Scan barcode with camera',
                            icon: const Icon(
                              Icons.qr_code_scanner_rounded,
                              size: 20,
                              color: AppColors.accent,
                            ),
                            onPressed: _submitting ? null : _scanIntoField,
                          )
                        : null,
                  ),
                  validator: (v) {
                    if ((v?.trim().length ?? 0) < 3) return 'Enter at least 3 characters';
                    return null;
                  },
                ),
                const SizedBox(height: 14),
                Text(
                  'Product name',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _nameController,
                  enabled: !_submitting,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(hintText: 'e.g. Amoxicillin 500mg'),
                  validator: (v) {
                    if ((v?.trim().length ?? 0) < 2) return 'Enter at least 2 characters';
                    return null;
                  },
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'SKU',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _skuController,
                            enabled: !_submitting,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: 'AMOX-500'),
                            validator: (v) {
                              if ((v?.trim().length ?? 0) < 3) return 'Min 3 chars';
                              return null;
                            },
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Category',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _categoryController,
                            enabled: !_submitting,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: 'General'),
                            validator: (v) {
                              if ((v?.trim().isEmpty ?? true)) return 'Required';
                              return null;
                            },
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Unit price (${widget.currency})',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _priceController,
                            enabled: !_submitting,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: '0.00'),
                            validator: (v) {
                              final parsed = double.tryParse(v?.trim() ?? '');
                              if (parsed == null || parsed < 0) return 'Enter price';
                              return null;
                            },
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Initial stock',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _initialStockController,
                            enabled: !_submitting,
                            keyboardType: TextInputType.number,
                            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: '0'),
                            validator: (v) {
                              final parsed = int.tryParse(v?.trim() ?? '');
                              if (parsed == null || parsed < 0) return 'Whole >= 0';
                              return null;
                            },
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Reorder at',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _reorderController,
                            enabled: !_submitting,
                            keyboardType: TextInputType.number,
                            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: '10'),
                            validator: (v) {
                              final parsed = int.tryParse(v?.trim() ?? '');
                              if (parsed == null || parsed < 0) return 'Whole >= 0';
                              return null;
                            },
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Dosage form',
                            style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _dosageFormController,
                            enabled: !_submitting,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(hintText: 'Tablet (opt)'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  'Strength',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 6),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      flex: 3,
                      child: TextFormField(
                        controller: _strengthValueController,
                        enabled: !_submitting,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        inputFormatters: [
                          FilteringTextInputFormatter.allow(RegExp(r'[0-9.]')),
                        ],
                        textInputAction: TextInputAction.done,
                        decoration: const InputDecoration(hintText: 'e.g. 50 (opt)'),
                        validator: (v) {
                          final trimmed = v?.trim() ?? '';
                          if (trimmed.isEmpty) return null;
                          final parsed = double.tryParse(trimmed);
                          if (parsed == null || parsed <= 0) return 'Positive number';
                          return null;
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      flex: 2,
                      child: DropdownButtonFormField<String>(
                        initialValue: _selectedStrengthUnit,
                        decoration: const InputDecoration(
                          contentPadding: EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                        ),
                        items: _strengthUnits
                            .map(
                              (unit) => DropdownMenuItem<String>(
                                value: unit,
                                child: Text(unit),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (value) {
                                if (value != null) {
                                  setState(() => _selectedStrengthUnit = value);
                                }
                              },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                FilledButton(
                  onPressed: _submitting ? null : _submit,
                  child: _submitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppColors.onAccent,
                          ),
                        )
                      : const Text('Save product'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
