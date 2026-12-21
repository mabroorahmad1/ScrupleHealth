import 'package:flutter/material.dart';
import 'package:mobile/app/staff_workspace_shell.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/storage/session_storage.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/auth_controller.dart';
import 'package:mobile/features/auth/login_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ScrupleMobileApp());
}

class ScrupleMobileApp extends StatefulWidget {
  const ScrupleMobileApp({
    super.key,
    this.sessionStorage,
    this.apiClient,
    this.enableCamera = true,
  });

  final SessionStorage? sessionStorage;
  final ApiClient? apiClient;
  final bool enableCamera;

  @override
  State<ScrupleMobileApp> createState() => _ScrupleMobileAppState();
}

class _ScrupleMobileAppState extends State<ScrupleMobileApp> {
  late final SessionStorage _session;
  late final ApiClient _api;
  late final AuthController _auth;

  @override
  void initState() {
    super.initState();
    _session = widget.sessionStorage ?? SessionStorage();
    _api = widget.apiClient ?? ApiClient(session: _session);
    _auth = AuthController(session: _session, api: _api);
    _auth.initialize();
  }

  @override
  void dispose() {
    _auth.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Scruple Health',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      home: ListenableBuilder(
        listenable: _auth,
        builder: (context, _) {
          if (_auth.isInitializing) {
            return const Scaffold(
              backgroundColor: AppColors.deep,
              body: Center(
                child: CircularProgressIndicator(color: AppColors.accentBright),
              ),
            );
          }

          if (!_auth.isAuthenticated) {
            return LoginScreen(auth: _auth);
          }

          return StaffWorkspaceShell(
            auth: _auth,
            api: _api,
            enableCamera: widget.enableCamera,
          );
        },
      ),
    );
  }
}
