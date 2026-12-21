import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Persists the 24h JWT session token in secure storage and stores user ID,
/// pharmacy ID, profile metadata, and remembered email in SharedPreferences
/// so staff stay logged in across restarts and transient network disconnects.
class SessionStorage {
  SessionStorage({
    FlutterSecureStorage? secureStorage,
    SharedPreferences? sharedPreferences,
    bool useMemoryOnly = false,
  })  : _useMemoryOnly = useMemoryOnly,
        _secureStorage =
            useMemoryOnly ? null : (secureStorage ?? const FlutterSecureStorage()),
        _prefs = useMemoryOnly ? null : sharedPreferences;

  static const _tokenKey = 'scruple.jwt.token';
  static const _fallbackTokenKey = 'scruple.jwt.token.fallback';
  static const _userIdKey = 'scruple.user.id';
  static const _pharmacyKey = 'scruple.pharmacy.id';
  static const _lastEmailKey = 'scruple.user.email';
  static const _userProfileKey = 'scruple.user.profile';
  static const _pharmacyInfoKey = 'scruple.pharmacy.info';

  final bool _useMemoryOnly;
  final FlutterSecureStorage? _secureStorage;
  SharedPreferences? _prefs;

  String? _cachedToken;
  String? _cachedUserId;
  String? _cachedPharmacyId;
  String? _cachedLastEmail;
  UserProfile? _cachedUser;
  PharmacyInfo? _cachedPharmacy;

  String? get token => _cachedToken;
  String? get userId => _cachedUserId;
  String? get pharmacyId => _cachedPharmacyId;
  String? get lastEmail => _cachedLastEmail;
  UserProfile? get cachedUser => _cachedUser;
  PharmacyInfo? get cachedPharmacy => _cachedPharmacy;

  Future<SharedPreferences?> _ensurePrefs() async {
    if (_useMemoryOnly) return null;
    if (_prefs != null) return _prefs;
    try {
      _prefs = await SharedPreferences.getInstance();
    } on MissingPluginException catch (error) {
      debugPrint('SessionStorage SharedPreferences unavailable: ${error.message}');
    } on PlatformException catch (error) {
      debugPrint('SessionStorage SharedPreferences error: ${error.message}');
    }
    return _prefs;
  }

  Future<bool> restore() async {
    final prefs = await _ensurePrefs();
    if (prefs != null) {
      _cachedUserId = prefs.getString(_userIdKey);
      _cachedPharmacyId = prefs.getString(_pharmacyKey);
      _cachedLastEmail = prefs.getString(_lastEmailKey);
      _cachedUser = _decodeUser(prefs.getString(_userProfileKey));
      _cachedPharmacy = _decodePharmacy(prefs.getString(_pharmacyInfoKey));
    }

    if (_secureStorage != null) {
      try {
        _cachedToken = await _secureStorage.read(key: _tokenKey);
      } on PlatformException catch (error) {
        debugPrint('SessionStorage.restore platform error: ${error.message}');
        _cachedToken = prefs?.getString(_fallbackTokenKey);
      } on MissingPluginException catch (error) {
        debugPrint('SessionStorage.restore unavailable: ${error.message}');
        _cachedToken = prefs?.getString(_fallbackTokenKey);
      }
    }
    _cachedToken ??= prefs?.getString(_fallbackTokenKey);

    if (_cachedToken != null && isTokenExpired(_cachedToken!)) {
      await clear();
      return false;
    }

    if (_cachedToken != null) {
      _cachedPharmacyId ??= extractPharmacyId(_cachedToken!);
      _cachedUserId ??= extractUserId(_cachedToken!);
    }

    return _cachedToken != null && _cachedPharmacyId != null;
  }

  Future<void> save({
    required String token,
    required String pharmacyId,
    String? userId,
  }) async {
    final resolvedUserId = userId ?? extractUserId(token);
    _cachedToken = token;
    _cachedPharmacyId = pharmacyId;
    if (resolvedUserId != null) {
      _cachedUserId = resolvedUserId;
    }

    final prefs = await _ensurePrefs();
    var wroteSecure = false;
    if (_secureStorage != null) {
      try {
        await _secureStorage.write(key: _tokenKey, value: token);
        wroteSecure = true;
      } on PlatformException catch (error) {
        debugPrint('SessionStorage.save platform error: ${error.message}');
      } on MissingPluginException catch (error) {
        debugPrint('SessionStorage.save unavailable: ${error.message}');
      }
    }

    if (prefs != null) {
      await prefs.setString(_pharmacyKey, pharmacyId);
      if (resolvedUserId != null) {
        await prefs.setString(_userIdKey, resolvedUserId);
      }
      if (!wroteSecure && _secureStorage != null) {
        await prefs.setString(_fallbackTokenKey, token);
      }
    }
  }

  Future<void> saveSessionContext({
    required UserProfile user,
    required PharmacyInfo pharmacy,
  }) async {
    _cachedUser = user;
    _cachedPharmacy = pharmacy;
    _cachedUserId = user.id;
    _cachedPharmacyId = pharmacy.id;
    _cachedLastEmail = user.email;

    final prefs = await _ensurePrefs();
    if (prefs == null) return;

    await prefs.setString(_userIdKey, user.id);
    await prefs.setString(_pharmacyKey, pharmacy.id);
    await prefs.setString(_lastEmailKey, user.email);
    await prefs.setString(_userProfileKey, jsonEncode(user.toJson()));
    await prefs.setString(_pharmacyInfoKey, jsonEncode(pharmacy.toJson()));
  }

  Future<void> clear() async {
    _cachedToken = null;
    _cachedUserId = null;
    _cachedPharmacyId = null;
    _cachedUser = null;
    _cachedPharmacy = null;

    if (_secureStorage != null) {
      try {
        await _secureStorage.delete(key: _tokenKey);
      } on PlatformException catch (error) {
        debugPrint('SessionStorage.clear platform error: ${error.message}');
      } on MissingPluginException catch (error) {
        debugPrint('SessionStorage.clear unavailable: ${error.message}');
      }
    }

    final prefs = await _ensurePrefs();
    if (prefs != null) {
      await prefs.remove(_fallbackTokenKey);
      await prefs.remove(_userIdKey);
      await prefs.remove(_pharmacyKey);
      await prefs.remove(_userProfileKey);
      await prefs.remove(_pharmacyInfoKey);
    }
  }

  static bool isTokenExpired(String token) {
    final payload = _decodePayload(token);
    final exp = payload?['exp'];
    if (exp is! num) return true;
    return exp.toInt() * 1000 <= DateTime.now().millisecondsSinceEpoch;
  }

  static String? extractPharmacyId(String token) {
    final payload = _decodePayload(token);
    final pid = payload?['pharmacy_id'];
    return pid is String && pid.isNotEmpty ? pid : null;
  }

  static String? extractUserId(String token) {
    final payload = _decodePayload(token);
    final sub = payload?['sub'];
    return sub is String && sub.isNotEmpty ? sub : null;
  }

  static UserProfile? _decodeUser(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      return decoded is Map<String, dynamic> ? UserProfile.fromJson(decoded) : null;
    } on FormatException catch (error) {
      debugPrint('SessionStorage malformed cached user: $error');
      return null;
    }
  }

  static PharmacyInfo? _decodePharmacy(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      return decoded is Map<String, dynamic> ? PharmacyInfo.fromJson(decoded) : null;
    } on FormatException catch (error) {
      debugPrint('SessionStorage malformed cached pharmacy: $error');
      return null;
    }
  }

  static Map<String, dynamic>? _decodePayload(String token) {
    try {
      final parts = token.split('.');
      if (parts.length < 2) return null;
      final normalized = base64Url.normalize(parts[1]);
      final decoded = utf8.decode(base64Url.decode(normalized));
      final map = jsonDecode(decoded);
      return map is Map<String, dynamic> ? map : null;
    } on FormatException catch (error) {
      debugPrint('SessionStorage malformed JWT payload: $error');
      return null;
    }
  }
}
