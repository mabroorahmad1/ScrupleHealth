import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/network/idempotency.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/stock/stock_controller.dart';

const _reasonPresets = [
  'Supplier delivery',
  'Counter transfer',
  'Cycle count',
  'Damaged or expired',
];

/// Modal sheet to submit an idempotent stock movement (Task M3.2 - M3.4).
/// Keeps one UUIDv4 Idempotency-Key across retries so flaky mobile networks never double-apply.
class StockMovementSheet extends StatefulWidget {
  const StockMovementSheet({
    super.key,
    required this.stock,
    required this.product,
    required this.canCorrectStock,
  });

  final StockController stock;
  final ProductItem product;
  final bool canCorrectStock;

  @override
  State<StockMovementSheet> createState() => _StockMovementSheetState();
}

class _StockMovementSheetState extends State<StockMovementSheet> {
  final _formKey = GlobalKey<FormState>();
  final _qtyController = TextEditingController(text: '1');
  final _reasonController = TextEditingController();
  final _refController = TextEditingController();

  late final String _idempotencyKey = generateIdempotencyKey();
  String _type = 'receipt';
  String _direction = 'decrease';
  bool _submitting = false;
  String? _serverError;

  @override
  void dispose() {
    _qtyController.dispose();
    _reasonController.dispose();
    _refController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final quantity = int.tryParse(_qtyController.text.trim()) ?? 0;
    if (quantity <= 0) return;

    setState(() {
      _submitting = true;
      _serverError = null;
    });

    try {
      final movement = await widget.stock.recordMovement(
        productId: widget.product.id,
        type: _type,
        quantity: quantity,
        direction: _type == 'adjustment' ? _direction : null,
        reason: _reasonController.text,
        referenceId: _refController.text,
        idempotencyKey: _idempotencyKey,
      );
      unawaited(HapticFeedback.mediumImpact());
      if (!mounted) return;
      Navigator.of(context).pop(movement);
    } on ApiException catch (e) {
      setState(() => _serverError = e.message);
    } on Exception catch (error) {
      debugPrint('StockMovementSheet._submit unexpected error: $error');
      setState(() => _serverError = 'Could not record movement. Tap Submit to retry safely.');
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

    final typeChoices = <(String, String)>[
      ('receipt', 'Receipt (+)'),
      ('issue', 'Issue (-)'),
      ('return', 'Return (+)'),
      if (widget.canCorrectStock) ('adjustment', 'Adjustment'),
    ];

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
                  'Record movement',
                  style: theme.textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w600,
                    letterSpacing: -0.3,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${widget.product.name} · ${widget.product.quantityOnHand} on hand',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: AppColors.muted,
                    fontFeatures: AppTheme.tabularFigures,
                  ),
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
                  'Movement type',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final (value, label) in typeChoices)
                      ChoiceChip(
                        label: Text(label),
                        selected: _type == value,
                        showCheckmark: false,
                        selectedColor: AppColors.accent,
                        backgroundColor: AppColors.sunken,
                        labelStyle: theme.textTheme.labelMedium?.copyWith(
                          color: _type == value ? AppColors.onAccent : AppColors.ink,
                          fontWeight: FontWeight.w600,
                        ),
                        shape: const StadiumBorder(side: BorderSide.none),
                        onSelected: _submitting ? null : (_) => setState(() => _type = value),
                      ),
                  ],
                ),
                if (_type == 'adjustment') ...[
                  const SizedBox(height: 14),
                  Text(
                    'Direction',
                    style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final (dir, label) in [
                        ('increase', 'Increase stock'),
                        ('decrease', 'Decrease stock'),
                      ])
                        ChoiceChip(
                          label: Text(label),
                          selected: _direction == dir,
                          showCheckmark: false,
                          selectedColor: AppColors.deep,
                          backgroundColor: AppColors.sunken,
                          labelStyle: theme.textTheme.labelMedium?.copyWith(
                            color: _direction == dir ? Colors.white : AppColors.ink,
                            fontWeight: FontWeight.w600,
                          ),
                          shape: const StadiumBorder(side: BorderSide.none),
                          onSelected: _submitting
                              ? null
                              : (_) => setState(() => _direction = dir),
                        ),
                    ],
                  ),
                ],
                const SizedBox(height: 14),
                Text(
                  'Quantity',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _qtyController,
                  enabled: !_submitting,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  decoration: const InputDecoration(hintText: 'Whole units'),
                  validator: (v) {
                    final parsed = int.tryParse(v?.trim() ?? '');
                    if (parsed == null || parsed <= 0) return 'Enter a positive whole number';
                    return null;
                  },
                ),
                const SizedBox(height: 14),
                Text(
                  'Reason',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final preset in _reasonPresets)
                      ActionChip(
                        label: Text(preset),
                        backgroundColor: AppColors.sunken,
                        shape: const StadiumBorder(side: BorderSide.none),
                        labelStyle: theme.textTheme.labelSmall?.copyWith(
                          color: AppColors.ink,
                          fontWeight: FontWeight.w500,
                        ),
                        onPressed: _submitting
                            ? null
                            : () => _reasonController.text = preset,
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                TextFormField(
                  controller: _reasonController,
                  enabled: !_submitting,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(hintText: 'e.g. Supplier delivery PO-1001'),
                  validator: (v) {
                    if ((v?.trim().length ?? 0) < 3) return 'Enter at least 3 characters';
                    return null;
                  },
                ),
                const SizedBox(height: 14),
                Text(
                  'Reference ID (optional)',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w500),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _refController,
                  enabled: !_submitting,
                  textInputAction: TextInputAction.done,
                  decoration: const InputDecoration(hintText: 'PO-1001'),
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
                      : const Text('Submit movement'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
