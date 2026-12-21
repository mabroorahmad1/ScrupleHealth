import 'package:flutter/foundation.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/storage/session_storage.dart';

/// Manages 24h JWT session lifecycle and organization context (1-user-to-1-org).
class AuthController extends ChangeNotifier {
  AuthController({required this.session, required this.api});

  final SessionStorage session;
  final ApiClient api;

  bool _initializing = true;
  bool _submitting = false;
  String? _error;
  UserProfile? _user;
  PharmacyInfo? _pharmacy;

  bool get isInitializing => _initializing;
  bool get isSubmitting => _submitting;
  bool get isAuthenticated => _user != null && _pharmacy != null;
  String? get error => _error;
  UserProfile? get user => _user;
  PharmacyInfo? get pharmacy => _pharmacy;

  Future<void> initialize() async {
    _initializing = true;
    notifyListeners();
    try {
      final restored = await session.restore();
      if (restored) {
        _user = session.cachedUser;
        _pharmacy = session.cachedPharmacy;
        await _loadSessionContext();
      }
    } on ApiException catch (error) {
      debugPrint('AuthController.initialize session error (${error.statusCode}): ${error.message}');
      if (error.statusCode == 401 || error.statusCode == 403) {
        await session.clear();
        _user = null;
        _pharmacy = null;
      } else if (_user == null || _pharmacy == null) {
        _error = error.message;
      }
    } on FormatException catch (error) {
      debugPrint('AuthController.initialize malformed session payload: $error');
      await session.clear();
      _user = null;
      _pharmacy = null;
    } finally {
      _initializing = false;
      notifyListeners();
    }
  }

  Future<bool> login({required String email, required String password}) async {
    _submitting = true;
    _error = null;
    notifyListeners();
    try {
      final data = await api.post(
        '/auth/login',
        body: {'email': email.trim(), 'password': password},
      ) as Map<String, dynamic>;

      final token = data['access_token'] as String;
      await session.save(
        token: token,
        pharmacyId: data['pharmacy_id'] as String,
        userId: SessionStorage.extractUserId(token),
      );
      await _loadSessionContext();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      return false;
    } on Exception catch (error) {
      debugPrint('AuthController.login unexpected error: $error');
      _error = 'Sign in failed. Try again.';
      return false;
    } finally {
      _submitting = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await session.clear();
    _user = null;
    _pharmacy = null;
    _error = null;
    notifyListeners();
  }

  Future<void> _loadSessionContext() async {
    final pid = session.pharmacyId;
    if (pid == null) {
      throw const ApiException(401, 'Session missing organization context.');
    }
    final results = await Future.wait([
      api.get('/auth/me'),
      api.get('/pharmacies/$pid'),
    ]);
    final loadedUser = UserProfile.fromJson(results[0] as Map<String, dynamic>);
    final loadedPharmacy = PharmacyInfo.fromJson(results[1] as Map<String, dynamic>);
    _user = loadedUser;
    _pharmacy = loadedPharmacy;
    await session.saveSessionContext(user: loadedUser, pharmacy: loadedPharmacy);
  }
}
