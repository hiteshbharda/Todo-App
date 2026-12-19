import 'package:material_ui/material_ui.dart';

import 'data/api_client.dart';
import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const GetFlyTodoApp());
}

class GetFlyTodoApp extends StatefulWidget {
  const GetFlyTodoApp({super.key});

  @override
  State<GetFlyTodoApp> createState() => _GetFlyTodoAppState();
}

class _GetFlyTodoAppState extends State<GetFlyTodoApp> {
  final ApiClient _api = ApiClient();
  Map<String, dynamic>? _user;
  Object? _restoreError;
  bool _restoring = true;

  @override
  void initState() {
    super.initState();
    _restoreSession();
  }

  Future<void> _restoreSession() async {
    try {
      if (await _api.hasToken()) {
        final response = await _api.getProfile();
        _user = response['user'] as Map<String, dynamic>;
      }
    } on ApiException catch (error) {
      if (error.statusCode == 401) {
        await _api.clearSession();
      } else {
        _restoreError = error;
      }
    } catch (error) {
      _restoreError = error;
    }

    if (mounted) {
      setState(() => _restoring = false);
    }
  }

  void _authenticated(Map<String, dynamic> user) {
    setState(() {
      _user = user;
      _restoreError = null;
    });
  }

  void _loggedOut() {
    setState(() => _user = null);
  }

  @override
  Widget build(BuildContext context) {
    const seedColor = Color(0xFF246B60);

    return MaterialApp(
      title: 'GetFly To-Do',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: seedColor,
          surface: const Color(0xFFF7F8F6),
        ),
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF7F8F6),
        inputDecorationTheme: const InputDecorationTheme(
          border: OutlineInputBorder(),
        ),
      ),
      home: _restoring
          ? const _LoadingScreen()
          : _restoreError != null
          ? _RestoreErrorScreen(
              error: _restoreError.toString(),
              onRetry: () {
                setState(() {
                  _restoring = true;
                  _restoreError = null;
                });
                _restoreSession();
              },
            )
          : _user == null
          ? AuthScreen(api: _api, onAuthenticated: _authenticated)
          : HomeScreen(api: _api, user: _user!, onLoggedOut: _loggedOut),
    );
  }
}

class _LoadingScreen extends StatelessWidget {
  const _LoadingScreen();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(body: Center(child: CircularProgressIndicator()));
  }
}

class _RestoreErrorScreen extends StatelessWidget {
  const _RestoreErrorScreen({required this.error, required this.onRetry});

  final String error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off_outlined, size: 48),
              const SizedBox(height: 16),
              const Text(
                'Could not reconnect',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              Text(error, textAlign: TextAlign.center),
              const SizedBox(height: 20),
              FilledButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('Try again'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
