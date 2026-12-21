import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:mobile/core/storage/session_storage.dart';

class ApiException implements Exception {
  const ApiException(this.statusCode, this.message);
  final int statusCode;
  final String message;

  @override
  String toString() => message;
}

/// Shared HTTP client with JWT Bearer injection and Idempotency-Key support.
///
/// Connects directly to the unified Python FastAPI backend at
/// `https://scruple-health.vercel.app/api/v1` unless overridden via
/// `--dart-define=API_BASE_URL=...`.
class ApiClient {
  ApiClient({
    required this.session,
    http.Client? httpClient,
    String? baseUrl,
  })  : _http = httpClient ?? http.Client(),
        baseUrl = _resolveBaseUrl(
          baseUrl ?? const String.fromEnvironment('API_BASE_URL'),
        );

  static const String defaultBaseUrl = 'https://scruple-health.vercel.app/api/v1';
  static const Duration _requestTimeout = Duration(seconds: 15);
  static const int _maxRedirects = 3;

  static String _resolveBaseUrl(String raw) {
    final normalized = normalizeServerUrl(raw);
    return normalized.isNotEmpty ? normalized : defaultBaseUrl;
  }

  final SessionStorage session;
  final http.Client _http;
  final String baseUrl;

  static String normalizeServerUrl(String raw) {
    var trimmed = raw.trim();
    if (trimmed.isEmpty) return '';
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      trimmed = 'https://$trimmed';
    }
    while (trimmed.endsWith('/')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    if (!trimmed.endsWith('/api/v1')) {
      trimmed = '$trimmed/api/v1';
    }
    return trimmed;
  }

  Future<dynamic> get(String path) => _request('GET', path);

  Future<dynamic> post(
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? headers,
  }) =>
      _request('POST', path, body: body, headers: headers);

  Future<dynamic> _request(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? headers,
  }) async {
    final requestHeaders = <String, String>{
      'Content-Type': 'application/json',
      if (session.token != null) 'Authorization': 'Bearer ${session.token}',
      ...?headers,
    };

    var uri = Uri.parse('$baseUrl$path');

    try {
      late http.Response response;
      for (var attempt = 0; attempt <= _maxRedirects; attempt++) {
        response = await _send(method, uri, requestHeaders, body)
            .timeout(_requestTimeout);
        if ((response.statusCode == 307 || response.statusCode == 308) &&
            attempt < _maxRedirects) {
          final location = response.headers['location'];
          if (location != null && location.isNotEmpty) {
            uri = uri.resolve(location);
            continue;
          }
        }
        break;
      }

      if (response.statusCode >= 200 && response.statusCode < 300) {
        return response.body.isEmpty ? null : jsonDecode(response.body);
      }

      if (response.statusCode == 401) {
        await session.clear();
      }

      throw ApiException(
        response.statusCode,
        _extractDetail(response.body, response.statusCode),
      );
    } on ApiException {
      rethrow;
    } on Exception catch (error) {
      debugPrint('ApiClient request error ($method $uri): $error');
      throw const ApiException(
        0,
        'Cannot reach the pharmacy server. Check your connection and try again.',
      );
    }
  }

  Future<http.Response> _send(
    String method,
    Uri uri,
    Map<String, String> headers,
    Map<String, dynamic>? body,
  ) {
    final encoded = body == null ? null : jsonEncode(body);
    switch (method) {
      case 'POST':
        return _http.post(uri, headers: headers, body: encoded);
      case 'PATCH':
        return _http.patch(uri, headers: headers, body: encoded);
      case 'DELETE':
        return _http.delete(uri, headers: headers, body: encoded);
      default:
        return _http.get(uri, headers: headers);
    }
  }

  String _extractDetail(String body, int status) {
    try {
      final decoded = jsonDecode(body);
      if (decoded is Map<String, dynamic> && decoded['detail'] is String) {
        return decoded['detail'] as String;
      }
    } on FormatException catch (error) {
      debugPrint('ApiClient non-JSON error body ($status): $error');
    }
    return 'Request failed ($status). Try again.';
  }
}
