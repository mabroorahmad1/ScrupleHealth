import 'package:flutter/material.dart';

enum BrandVariant { primary, inverse, icon, mark }

/// Renders one of the four separated Scruple Health brand logo assets.
class BrandMark extends StatelessWidget {
  const BrandMark({
    super.key,
    this.variant = BrandVariant.primary,
    this.height = 32,
  });

  final BrandVariant variant;
  final double height;

  String get _assetPath {
    switch (variant) {
      case BrandVariant.primary:
        return 'assets/logos/scruple-logo-primary.png';
      case BrandVariant.inverse:
        return 'assets/logos/scruple-logo-inverse.png';
      case BrandVariant.icon:
        return 'assets/logos/scruple-icon.png';
      case BrandVariant.mark:
        return 'assets/logos/scruple-mark.png';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      _assetPath,
      height: height,
      fit: BoxFit.contain,
      semanticLabel: 'Scruple Health',
    );
  }
}
