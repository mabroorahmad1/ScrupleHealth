import 'package:intl/intl.dart';

class UserProfile {
  const UserProfile({
    required this.id,
    required this.pharmacyId,
    required this.email,
    required this.fullName,
    required this.role,
  });

  final String id;
  final String pharmacyId;
  final String email;
  final String fullName;
  final String role;

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: json['id'] as String,
      pharmacyId: (json['pharmacy_id'] as String?) ?? '',
      email: json['email'] as String,
      fullName: json['full_name'] as String,
      role: (json['role'] as String?) ?? 'Technician',
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'pharmacy_id': pharmacyId,
        'email': email,
        'full_name': fullName,
        'role': role,
      };
}

class PharmacyInfo {
  const PharmacyInfo({
    required this.id,
    required this.name,
    required this.licenseNumber,
    required this.currency,
    required this.role,
    this.country,
    this.address,
  });

  final String id;
  final String name;
  final String licenseNumber;
  final String currency;
  final String role;
  final String? country;
  final String? address;

  bool get canCorrectStock => role == 'Owner' || role == 'Manager';
  bool get canWriteProducts =>
      role == 'Owner' || role == 'Manager' || role == 'Pharmacist';
  bool get canRecordMovements =>
      role == 'Owner' || role == 'Manager' || role == 'Pharmacist' || role == 'Technician';

  factory PharmacyInfo.fromJson(Map<String, dynamic> json) {
    return PharmacyInfo(
      id: json['id'] as String,
      name: json['name'] as String,
      licenseNumber: json['license_number'] as String,
      currency: (json['currency'] as String?) ?? 'USD',
      role: (json['role'] as String?) ?? 'Technician',
      country: json['country'] as String?,
      address: json['address'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'license_number': licenseNumber,
        'currency': currency,
        'role': role,
        if (country != null) 'country': country,
        if (address != null) 'address': address,
      };
}

class ProductItem {
  const ProductItem({
    required this.id,
    required this.pharmacyId,
    required this.name,
    required this.sku,
    required this.barcode,
    required this.category,
    required this.unitPrice,
    required this.quantityOnHand,
    required this.reorderThreshold,
    this.dosageForm,
    this.strength,
  });

  final String id;
  final String pharmacyId;
  final String name;
  final String sku;
  final String barcode;
  final String category;
  final double unitPrice;
  final int quantityOnHand;
  final int reorderThreshold;
  final String? dosageForm;
  final String? strength;

  bool get isOutOfStock => quantityOnHand == 0;
  bool get isLowStock => quantityOnHand > 0 && quantityOnHand <= reorderThreshold;
  bool get isInStock => quantityOnHand > reorderThreshold;
  double get stockValue => quantityOnHand * unitPrice;

  String get metaSummary =>
      [dosageForm, strength].whereType<String>().where((s) => s.isNotEmpty).join(' · ');

  factory ProductItem.fromJson(Map<String, dynamic> json) {
    return ProductItem(
      id: json['id'] as String,
      pharmacyId: json['pharmacy_id'] as String,
      name: json['name'] as String,
      sku: json['sku'] as String,
      barcode: json['barcode'] as String,
      category: (json['category'] as String?) ?? 'General',
      unitPrice: (json['unit_price'] as num).toDouble(),
      quantityOnHand: (json['quantity_on_hand'] as num).toInt(),
      reorderThreshold: (json['reorder_threshold'] as num).toInt(),
      dosageForm: json['dosage_form'] as String?,
      strength: json['strength'] as String?,
    );
  }
}

class StockMovement {
  const StockMovement({
    required this.id,
    required this.productId,
    required this.productName,
    required this.type,
    required this.quantityDelta,
    required this.quantityAfter,
    required this.reason,
    required this.createdAt,
    this.referenceId,
  });

  final String id;
  final String productId;
  final String productName;
  final String type;
  final int quantityDelta;
  final int quantityAfter;
  final String reason;
  final DateTime createdAt;
  final String? referenceId;

  factory StockMovement.fromJson(Map<String, dynamic> json) {
    return StockMovement(
      id: json['id'] as String,
      productId: json['product_id'] as String,
      productName: json['product_name'] as String,
      type: json['type'] as String,
      quantityDelta: (json['quantity_delta'] as num).toInt(),
      quantityAfter: (json['quantity_after'] as num).toInt(),
      reason: json['reason'] as String,
      referenceId: json['reference_id'] as String?,
      createdAt: DateTime.tryParse(json['created_at'] as String? ?? '')?.toLocal() ??
          DateTime.now(),
    );
  }
}

String formatCurrency(double value, String currencyCode) {
  final fmt = NumberFormat.currency(
    name: currencyCode.toUpperCase(),
    symbol: '${currencyCode.toUpperCase()} ',
    decimalDigits: 2,
  );
  return fmt.format(value);
}

String formatSignedInt(int value) => value > 0 ? '+$value' : value.toString();
