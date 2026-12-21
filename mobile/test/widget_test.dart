import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/network/idempotency.dart';
import 'package:mobile/core/storage/session_storage.dart';
import 'package:mobile/features/auth/auth_controller.dart';
import 'package:mobile/features/stock/activity_screen.dart';
import 'package:mobile/features/stock/stock_controller.dart';
import 'package:mobile/features/stock/stock_home_screen.dart';
import 'package:mobile/features/stock/stock_movement_sheet.dart';
import 'package:mobile/main.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  test('generateIdempotencyKey produces valid unique UUIDv4 keys', () {
    final k1 = generateIdempotencyKey();
    final k2 = generateIdempotencyKey();
    final uuidV4 = RegExp(
      r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
    );
    expect(uuidV4.hasMatch(k1), isTrue);
    expect(uuidV4.hasMatch(k2), isTrue);
    expect(k1, isNot(equals(k2)));
  });

  testWidgets('Login screen authenticates via API, loads stock list, and resolves manual barcode',
      (WidgetTester tester) async {
    final session = SessionStorage(useMemoryOnly: true);
    final mockProduct = {
      'id': 'prod-1',
      'pharmacy_id': 'pharm-1',
      'name': 'Amoxicillin 500mg',
      'sku': 'AMOX-500',
      'barcode': '100000000001',
      'category': 'Antibiotics',
      'unit_price': 12.5,
      'quantity_on_hand': 24,
      'reorder_threshold': 15,
    };

    final mockClient = MockClient((request) async {
      final path = request.url.path;
      if (request.method == 'POST' && path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'access_token': 'header.payload.sig',
            'token_type': 'bearer',
            'expires_in_seconds': 86400,
            'pharmacy_id': 'pharm-1',
          }),
          200,
        );
      }
      if (path.endsWith('/auth/me')) {
        return http.Response(
          jsonEncode({
            'id': 'user-1',
            'pharmacy_id': 'pharm-1',
            'email': 'pharmacist@beacon.example',
            'full_name': 'Jane Pharmacist',
            'role': 'Owner',
          }),
          200,
        );
      }
      if (path.endsWith('/pharmacies/pharm-1')) {
        return http.Response(
          jsonEncode({
            'id': 'pharm-1',
            'name': 'Beacon Health Pharmacy',
            'license_number': 'LIC-BEACON-01',
            'currency': 'USD',
            'role': 'Owner',
          }),
          200,
        );
      }
      if (path.endsWith('/pharmacies/pharm-1/products')) {
        return http.Response(jsonEncode([mockProduct]), 200);
      }
      if (path.endsWith('/pharmacies/pharm-1/products/barcode/100000000001')) {
        return http.Response(jsonEncode(mockProduct), 200);
      }
      if (path.endsWith('/pharmacies/pharm-1/inventory/movements')) {
        return http.Response('[]', 200);
      }
      return http.Response(jsonEncode({'detail': 'Not found'}), 404);
    });

    final api = ApiClient(session: session, httpClient: mockClient);

    await tester.pumpWidget(
      ScrupleMobileApp(
        sessionStorage: session,
        apiClient: api,
        enableCamera: false,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Skip login (dev)'), findsNothing);

    await tester.enterText(
      find.widgetWithText(TextFormField, 'staff@pharmacy.com'),
      'pharmacist@beacon.example',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Enter password'),
      'StrongPassword123!',
    );
    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();

    expect(find.text('Beacon Health Pharmacy'), findsOneWidget);
    expect(find.text('Amoxicillin 500mg'), findsOneWidget);

    await tester.tap(find.text('Scan'));
    await tester.pumpAndSettle();

    final barcodeField = find.widgetWithText(TextField, 'Enter barcode (e.g. 100000000001)');
    expect(barcodeField, findsOneWidget);
    await tester.enterText(barcodeField, '100000000001');
    await tester.tap(find.text('Find'));
    await tester.pumpAndSettle();

    expect(find.text('Record stock movement'), findsOneWidget);
    expect(find.text('AMOX-500'), findsOneWidget);
  });

  testWidgets('StockMovementSheet hides Adjustment for Technician and reuses Idempotency-Key on retry',
      (WidgetTester tester) async {
    final capturedKeys = <String>[];
    var movementPostCount = 0;

    final mockClient = MockClient((request) async {
      if (request.method == 'POST' && request.url.path.endsWith('/inventory/movements')) {
        movementPostCount += 1;
        capturedKeys.add(request.headers['Idempotency-Key'] ?? '');
        if (movementPostCount == 1) {
          return http.Response(
            jsonEncode({'detail': 'Insufficient stock for issue'}),
            409,
          );
        }
        return http.Response(
          jsonEncode({
            'id': 'mov-100',
            'product_id': 'prod-1',
            'product_name': 'Amoxicillin 500mg',
            'type': 'receipt',
            'quantity_delta': 10,
            'quantity_after': 34,
            'reason': 'Supplier delivery',
            'created_at': DateTime.now().toIso8601String(),
          }),
          201,
        );
      }
      return http.Response('[]', 200);
    });

    final session = SessionStorage(useMemoryOnly: true);
    final futureExp = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600;
    final payloadB64 = base64Url
        .encode(utf8.encode(jsonEncode({'sub': 'user-1', 'pharmacy_id': 'pharm-1', 'exp': futureExp})))
        .replaceAll('=', '');
    await session.save(token: 'eyJhbGciOiJIUzI1NiJ9.$payloadB64.sig', pharmacyId: 'pharm-1');
    final api = ApiClient(session: session, httpClient: mockClient);
    final stock = StockController(api: api, pharmacyId: 'pharm-1');
    const product = ProductItem(
      id: 'prod-1',
      pharmacyId: 'pharm-1',
      name: 'Amoxicillin 500mg',
      sku: 'AMOX-500',
      barcode: '100000000001',
      category: 'Antibiotics',
      unitPrice: 12.50,
      quantityOnHand: 24,
      reorderThreshold: 15,
    );

    Future<void> openSheet(bool canCorrect) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (ctx) => Center(
                child: ElevatedButton(
                  onPressed: () {
                    showModalBottomSheet<StockMovement>(
                      context: ctx,
                      isScrollControlled: true,
                      builder: (_) => StockMovementSheet(
                        stock: stock,
                        product: product,
                        canCorrectStock: canCorrect,
                      ),
                    );
                  },
                  child: const Text('Open sheet'),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Open sheet'));
      await tester.pumpAndSettle();
    }

    // Technician role must not see Adjustment chip
    await openSheet(false);
    expect(find.text('Adjustment'), findsNothing);

    await tester.tap(find.text('Supplier delivery'));
    await tester.pump();
    final submitBtn = find.text('Submit movement');
    await tester.ensureVisible(submitBtn);
    await tester.pumpAndSettle();
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(find.text('Insufficient stock for issue'), findsOneWidget);

    await tester.ensureVisible(submitBtn);
    await tester.pumpAndSettle();
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    expect(capturedKeys, hasLength(2));
    expect(capturedKeys[0], isNotEmpty);
    expect(capturedKeys[1], equals(capturedKeys[0]));

    // Owner/Manager role sees Adjustment chip
    await openSheet(true);
    expect(find.text('Adjustment'), findsOneWidget);
  });

  testWidgets('ActivityScreen displays staff profile card and recent movements',
      (WidgetTester tester) async {
    final session = SessionStorage(useMemoryOnly: true);
    await session.save(token: 'live-token', pharmacyId: 'pharm-1');
    final mockClient = MockClient((request) async {
      if (request.url.path.endsWith('/inventory/movements')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'mov-1',
              'product_id': 'prod-1',
              'product_name': 'Amoxicillin 500mg',
              'type': 'receipt',
              'quantity_delta': 24,
              'quantity_after': 24,
              'reason': 'Supplier delivery PO-1001',
              'created_at': DateTime.now().toIso8601String(),
            },
          ]),
          200,
        );
      }
      return http.Response('[]', 200);
    });
    final api = ApiClient(session: session, httpClient: mockClient);
    final stock = StockController(api: api, pharmacyId: 'pharm-1');
    await stock.refreshAll();

    const user = UserProfile(
      id: 'user-1',
      pharmacyId: 'pharm-1',
      email: 'pharmacist@beacon.example',
      fullName: 'Jane Pharmacist',
      role: 'Owner',
    );
    const pharmacy = PharmacyInfo(
      id: 'pharm-1',
      name: 'Beacon Health Pharmacy',
      licenseNumber: 'LIC-BEACON-01',
      currency: 'USD',
      role: 'Owner',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: ActivityScreen(
          user: user,
          pharmacy: pharmacy,
          stock: stock,
          onLogout: () {},
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Jane Pharmacist'), findsOneWidget);
    expect(find.text('Beacon Health Pharmacy · USD'), findsOneWidget);
    expect(find.text('Recent movements'), findsOneWidget);
    expect(find.text('Amoxicillin 500mg'), findsOneWidget);
  });

  testWidgets('Stock tab shows Scan barcode and Add product for Owner and creates product via API',
      (WidgetTester tester) async {
    final products = <Map<String, dynamic>>[];

    final mockClient = MockClient((request) async {
      final path = request.url.path;
      if (request.method == 'POST' && path.endsWith('/auth/login')) {
        return http.Response(
          jsonEncode({
            'access_token': 'header.payload.sig',
            'token_type': 'bearer',
            'expires_in_seconds': 86400,
            'pharmacy_id': 'pharm-1',
          }),
          200,
        );
      }
      if (path.endsWith('/auth/me')) {
        return http.Response(
          jsonEncode({
            'id': 'user-1',
            'pharmacy_id': 'pharm-1',
            'email': 'owner@beacon.example',
            'full_name': 'Jane Owner',
            'role': 'Owner',
          }),
          200,
        );
      }
      if (path.endsWith('/pharmacies/pharm-1')) {
        return http.Response(
          jsonEncode({
            'id': 'pharm-1',
            'name': 'Beacon Health Pharmacy',
            'license_number': 'LIC-BEACON-01',
            'currency': 'USD',
            'role': 'Owner',
          }),
          200,
        );
      }
      if (request.method == 'POST' && path.endsWith('/pharmacies/pharm-1/products')) {
        final payload = jsonDecode(request.body) as Map<String, dynamic>;
        final initialQty = (payload['initial_quantity'] as num?)?.toInt() ?? 0;
        final created = {
          'id': 'prod-99',
          'pharmacy_id': 'pharm-1',
          'name': payload['name'],
          'sku': payload['sku'],
          'barcode': payload['barcode'],
          'category': payload['category'],
          'strength': payload['strength'],
          'unit_price': payload['unit_price'],
          'quantity_on_hand': initialQty,
          'reorder_threshold': payload['reorder_threshold'],
        };
        products.add(created);
        return http.Response(jsonEncode(created), 201);
      }
      if (path.endsWith('/pharmacies/pharm-1/products')) {
        return http.Response(jsonEncode(products), 200);
      }
      if (path.endsWith('/pharmacies/pharm-1/inventory/movements')) {
        return http.Response('[]', 200);
      }
      return http.Response(jsonEncode({'detail': 'Not found'}), 404);
    });

    final session = SessionStorage(useMemoryOnly: true);
    final futureExp = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600;
    final payloadB64 = base64Url
        .encode(utf8.encode(jsonEncode({'sub': 'user-1', 'pharmacy_id': 'pharm-1', 'exp': futureExp})))
        .replaceAll('=', '');
    await session.save(token: 'eyJhbGciOiJIUzI1NiJ9.$payloadB64.sig', pharmacyId: 'pharm-1');
    final api = ApiClient(session: session, httpClient: mockClient);

    await tester.pumpWidget(
      ScrupleMobileApp(
        sessionStorage: session,
        apiClient: api,
        enableCamera: false,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Scan barcode'), findsOneWidget);
    expect(find.text('Add product'), findsOneWidget);

    await tester.tap(find.text('Add product'));
    await tester.pumpAndSettle();

    expect(find.byTooltip('Scan barcode with camera'), findsOneWidget);

    await tester.enterText(find.widgetWithText(TextFormField, 'Scan or enter barcode'), '889900112233');
    await tester.enterText(find.widgetWithText(TextFormField, 'e.g. Amoxicillin 500mg'), 'Cetirizine 50ml');
    await tester.enterText(find.widgetWithText(TextFormField, 'AMOX-500'), 'CET-50');
    await tester.enterText(find.widgetWithText(TextFormField, '0.00'), '6.75');
    await tester.enterText(find.widgetWithText(TextFormField, '0'), '18');
    await tester.enterText(find.widgetWithText(TextFormField, 'e.g. 50 (opt)'), '50');

    final unitDropdown = find.byType(DropdownButtonFormField<String>);
    await tester.ensureVisible(unitDropdown);
    await tester.pumpAndSettle();
    await tester.tap(unitDropdown);
    await tester.pumpAndSettle();
    await tester.tap(find.text('ml').last);
    await tester.pumpAndSettle();

    final saveBtn = find.text('Save product');
    await tester.ensureVisible(saveBtn);
    await tester.pumpAndSettle();
    await tester.tap(saveBtn);
    await tester.pumpAndSettle();

    expect(find.text('Cetirizine 50ml'), findsOneWidget);
    expect(products, hasLength(1));
    expect(products.first['quantity_on_hand'], equals(18));
    expect(products.first['strength'], equals('50ml'));

    // Technician role must NOT see Add product button
    final techStock = StockController(api: api, pharmacyId: 'pharm-1');
    const techPharmacy = PharmacyInfo(
      id: 'pharm-1',
      name: 'Beacon Health Pharmacy',
      licenseNumber: 'LIC-BEACON-01',
      currency: 'USD',
      role: 'Technician',
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StockHomeScreen(
            pharmacy: techPharmacy,
            stock: techStock,
            onSelectProduct: (_) {},
            onOpenScanner: () {},
            canWriteProducts: techPharmacy.canWriteProducts,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Scan barcode'), findsOneWidget);
    expect(find.text('Add product'), findsNothing);
  });

  test('SessionStorage persists IDs, context, and email via SharedPreferences', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();

    final futureExp = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600;
    final payloadB64 = base64Url
        .encode(utf8.encode(jsonEncode({'sub': 'user-42', 'pharmacy_id': 'pharm-9', 'exp': futureExp})))
        .replaceAll('=', '');
    final jwt = 'eyJhbGciOiJIUzI1NiJ9.$payloadB64.sig';

    final s1 = SessionStorage(sharedPreferences: prefs);
    await s1.save(token: jwt, pharmacyId: 'pharm-9');
    await s1.saveSessionContext(
      user: const UserProfile(
        id: 'user-42',
        pharmacyId: 'pharm-9',
        email: 'staff@beacon.example',
        fullName: 'Saved Staff',
        role: 'Pharmacist',
      ),
      pharmacy: const PharmacyInfo(
        id: 'pharm-9',
        name: 'Beacon Central',
        licenseNumber: 'LIC-09',
        currency: 'USD',
        role: 'Pharmacist',
      ),
    );

    // Fresh SessionStorage instance backed by the same SharedPreferences
    final s2 = SessionStorage(sharedPreferences: prefs);
    final restored = await s2.restore();
    expect(restored, isTrue);
    expect(s2.userId, equals('user-42'));
    expect(s2.pharmacyId, equals('pharm-9'));
    expect(s2.lastEmail, equals('staff@beacon.example'));
    expect(s2.cachedUser?.fullName, equals('Saved Staff'));
    expect(s2.cachedPharmacy?.name, equals('Beacon Central'));

    // Logout clears session credentials while retaining lastEmail
    await s2.clear();
    expect(s2.token, isNull);
    expect(s2.userId, isNull);
    expect(s2.pharmacyId, isNull);
    expect(s2.lastEmail, equals('staff@beacon.example'));
  });

  test('ApiClient defaults to HTTPS scruple-health.vercel.app and follows 308 redirects on POST', () async {
    var calls = 0;
    final redirectClient = MockClient((request) async {
      calls++;
      if (calls == 1) {
        return http.Response(
          '',
          308,
          headers: {'location': 'https://scruple-health.vercel.app/api/v1/auth/login'},
        );
      }
      expect(request.method, equals('POST'));
      expect(request.url.toString(), equals('https://scruple-health.vercel.app/api/v1/auth/login'));
      return http.Response(jsonEncode({'ok': true}), 200);
    });

    final api = ApiClient(
      session: SessionStorage(useMemoryOnly: true),
      httpClient: redirectClient,
    );
    expect(api.baseUrl, equals('https://scruple-health.vercel.app/api/v1'));

    final result = await api.post('/auth/login', body: {'email': 'a@b.com', 'password': 'secret'});
    expect(result, equals({'ok': true}));
    expect(calls, equals(2));
  });

  test('AuthController keeps cached SharedPreferences login when server is unreachable, clears on 401',
      () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();

    final futureExp = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 3600;
    final payloadB64 = base64Url
        .encode(utf8.encode(jsonEncode({'sub': 'user-42', 'pharmacy_id': 'pharm-9', 'exp': futureExp})))
        .replaceAll('=', '');
    final jwt = 'eyJhbGciOiJIUzI1NiJ9.$payloadB64.sig';

    final seedSession = SessionStorage(sharedPreferences: prefs);
    await seedSession.save(token: jwt, pharmacyId: 'pharm-9');
    await seedSession.saveSessionContext(
      user: const UserProfile(
        id: 'user-42',
        pharmacyId: 'pharm-9',
        email: 'staff@beacon.example',
        fullName: 'Saved Staff',
        role: 'Pharmacist',
      ),
      pharmacy: const PharmacyInfo(
        id: 'pharm-9',
        name: 'Beacon Central',
        licenseNumber: 'LIC-09',
        currency: 'USD',
        role: 'Pharmacist',
      ),
    );

    // 1. Offline / SocketException: session & cached context must remain authenticated
    final offlineClient = MockClient((_) async {
      throw http.ClientException('Connection refused');
    });
    final offlineSession = SessionStorage(sharedPreferences: prefs);
    final offlineAuth = AuthController(
      session: offlineSession,
      api: ApiClient(session: offlineSession, httpClient: offlineClient),
    );
    await offlineAuth.initialize();
    expect(offlineAuth.isAuthenticated, isTrue);
    expect(offlineAuth.user?.id, equals('user-42'));
    expect(offlineAuth.pharmacy?.name, equals('Beacon Central'));

    // 2. Explicit 401 from server: session must be cleared
    final unauthorizedClient = MockClient((_) async {
      return http.Response(jsonEncode({'detail': 'Invalid or expired token'}), 401);
    });
    final revokingSession = SessionStorage(sharedPreferences: prefs);
    final revokingAuth = AuthController(
      session: revokingSession,
      api: ApiClient(session: revokingSession, httpClient: unauthorizedClient),
    );
    await revokingAuth.initialize();
    expect(revokingAuth.isAuthenticated, isFalse);
    expect(revokingSession.token, isNull);
  });
}
