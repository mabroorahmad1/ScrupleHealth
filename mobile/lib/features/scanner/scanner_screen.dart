import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

/// High-performance barcode scanner (Task M2):
/// Activates the camera strictly while this Scan tab is open (`isActive`),
/// releasing camera hardware immediately when switching to another tab.
class ScannerScreen extends StatefulWidget {
  const ScannerScreen({
    super.key,
    required this.onLookupBarcode,
    required this.onProductFound,
    this.isActive = true,
    this.enableCamera = true,
    this.onCreateProductForBarcode,
  });

  final Future<ProductItem?> Function(String barcode) onLookupBarcode;
  final Future<void> Function(ProductItem product) onProductFound;
  final bool isActive;
  final bool enableCamera;
  final ValueChanged<String>? onCreateProductForBarcode;

  @override
  State<ScannerScreen> createState() => _ScannerScreenState();
}

class _ScannerScreenState extends State<ScannerScreen> {
  final _manualController = TextEditingController();
  MobileScannerController? _cameraController;

  bool _isResolving = false;
  bool _torchOn = false;
  String? _lastScannedCode;
  DateTime? _lastScannedAt;
  String? _statusMessage;
  String? _notFoundBarcode;

  @override
  void initState() {
    super.initState();
    _syncCameraLifecycle();
  }

  @override
  void didUpdateWidget(covariant ScannerScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.isActive != widget.isActive || oldWidget.enableCamera != widget.enableCamera) {
      _syncCameraLifecycle();
    }
  }

  void _syncCameraLifecycle() {
    final shouldRunCamera = widget.enableCamera && widget.isActive;
    if (shouldRunCamera) {
      _cameraController ??= MobileScannerController(
        detectionSpeed: DetectionSpeed.normal,
        facing: CameraFacing.back,
      );
    } else {
      _cameraController?.dispose();
      _cameraController = null;
      _torchOn = false;
    }
  }

  @override
  void dispose() {
    _manualController.dispose();
    _cameraController?.dispose();
    super.dispose();
  }

  Future<void> _handleBarcode(String rawCode) async {
    final code = rawCode.trim();
    if (code.isEmpty || _isResolving) return;

    // Debounce identical rapid scans within 2 seconds
    final now = DateTime.now();
    if (_lastScannedCode == code &&
        _lastScannedAt != null &&
        now.difference(_lastScannedAt!) < const Duration(seconds: 2)) {
      return;
    }

    _lastScannedCode = code;
    _lastScannedAt = now;

    setState(() {
      _isResolving = true;
      _notFoundBarcode = null;
      _statusMessage = 'Looking up $code...';
    });

    await _cameraController?.stop();

    try {
      final product = await widget.onLookupBarcode(code);
      if (!mounted) return;

      if (product == null) {
        HapticFeedback.lightImpact();
        setState(() {
          _isResolving = false;
          _notFoundBarcode = code;
          _statusMessage = 'No product found for barcode "$code".';
        });
      } else {
        HapticFeedback.selectionClick();
        setState(() {
          _isResolving = false;
          _notFoundBarcode = null;
          _statusMessage = null;
        });
        await widget.onProductFound(product);
      }
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _isResolving = false;
          _notFoundBarcode = null;
          _statusMessage = e.message;
        });
      }
    } on Exception catch (error) {
      if (mounted) {
        setState(() {
          _isResolving = false;
          _notFoundBarcode = null;
          _statusMessage = 'Lookup failed: $error';
        });
      }
    } finally {
      if (mounted) {
        if (_isResolving) {
          setState(() => _isResolving = false);
        }
        if (widget.isActive) {
          await _cameraController?.start();
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      backgroundColor: AppColors.deep,
      appBar: AppBar(
        title: const Text('Scan barcode'),
        actions: [
          if (_cameraController != null && widget.isActive) ...[
            IconButton(
              tooltip: _torchOn ? 'Turn off flashlight' : 'Turn on flashlight',
              icon: Icon(_torchOn ? Icons.flash_on_rounded : Icons.flash_off_rounded),
              onPressed: () async {
                await _cameraController?.toggleTorch();
                setState(() => _torchOn = !_torchOn);
              },
            ),
            IconButton(
              tooltip: 'Switch camera',
              icon: const Icon(Icons.cameraswitch_rounded),
              onPressed: () => _cameraController?.switchCamera(),
            ),
          ],
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: Stack(
              fit: StackFit.expand,
              children: [
                if (_cameraController != null && widget.isActive)
                  MobileScanner(
                    controller: _cameraController!,
                    onDetect: (capture) {
                      final code = capture.barcodes.firstOrNull?.rawValue;
                      if (code != null) {
                        _handleBarcode(code);
                      }
                    },
                    errorBuilder: (context, error) {
                      return Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.no_photography_outlined,
                                size: 44,
                                color: Colors.white70,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                'Camera unavailable or permission denied.',
                                textAlign: TextAlign.center,
                                style: theme.textTheme.titleSmall?.copyWith(color: Colors.white),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'Use manual barcode entry below to look up any product.',
                                textAlign: TextAlign.center,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: Colors.white70,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  )
                else
                  Center(
                    child: Text(
                      widget.enableCamera ? 'Camera paused' : 'Camera preview disabled',
                      style: theme.textTheme.bodyMedium?.copyWith(color: Colors.white70),
                    ),
                  ),
                IgnorePointer(
                  child: Center(
                    child: Container(
                      width: 240,
                      height: 160,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: _isResolving ? AppColors.accentBright : Colors.white,
                          width: 2.5,
                        ),
                      ),
                    ),
                  ),
                ),
                if (_isResolving)
                  const Center(
                    child: CircularProgressIndicator(color: AppColors.accentBright),
                  ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            decoration: const BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_statusMessage != null) ...[
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: AppColors.warningSoft,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _statusMessage!,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: AppColors.warning,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        if (_notFoundBarcode != null && widget.onCreateProductForBarcode != null) ...[
                          const SizedBox(height: 4),
                          TextButton.icon(
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: const Size(0, 32),
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: () => widget.onCreateProductForBarcode!(_notFoundBarcode!),
                            icon: const Icon(Icons.add_circle_outline_rounded, size: 16),
                            label: const Text('Add product with this barcode'),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                Text(
                  'Manual barcode lookup',
                  style: theme.textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _manualController,
                        enabled: !_isResolving,
                        textInputAction: TextInputAction.search,
                        onSubmitted: _handleBarcode,
                        decoration: const InputDecoration(
                          hintText: 'Enter barcode (e.g. 100000000001)',
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    FilledButton(
                      onPressed: _isResolving
                          ? null
                          : () => _handleBarcode(_manualController.text),
                      child: const Text('Find'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
