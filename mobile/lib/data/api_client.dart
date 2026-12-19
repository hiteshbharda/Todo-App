import 'dart:convert';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import '../models/todo_task.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({http.Client? client})
    : _client = client ?? http.Client(),
      _storage = const FlutterSecureStorage();

  static final String _baseUrl = const String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: kIsWeb
        ? 'http://localhost:5000/api'
        : 'http://10.0.2.2:5000/api',
  ).replaceAll(RegExp(r'/$'), '');
  static const _tokenKey = 'getfly_auth_token';

  final http.Client _client;
  final FlutterSecureStorage _storage;

  Future<bool> hasToken() async =>
      (await _storage.read(key: _tokenKey)) != null;

  Future<void> clearSession() => _storage.delete(key: _tokenKey);

  Future<Map<String, dynamic>> register({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final response = await _send(
      'POST',
      '/auth/register',
      authenticated: false,
      body: {'fullName': fullName, 'email': email, 'password': password},
    );
    await _saveToken(response);
    return response['user'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final response = await _send(
      'POST',
      '/auth/login',
      authenticated: false,
      body: {'email': email, 'password': password},
    );
    await _saveToken(response);
    return response['user'] as Map<String, dynamic>;
  }

  Future<void> _saveToken(Map<String, dynamic> response) async {
    final token = response['token'];
    if (token is! String || token.isEmpty) {
      throw const ApiException(
        'The server did not return an authentication token.',
      );
    }
    await _storage.write(key: _tokenKey, value: token);
  }

  Future<void> logout() async {
    try {
      await _send('POST', '/auth/logout');
    } finally {
      await clearSession();
    }
  }

  Future<Map<String, dynamic>> getProfile() => _send('GET', '/users/profile');

  Future<Map<String, dynamic>> updateProfile({
    required String fullName,
    required String email,
  }) => _send(
    'PUT',
    '/users/profile',
    body: {'fullName': fullName, 'email': email},
  );

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _send(
      'PUT',
      '/users/change-password',
      body: {'currentPassword': currentPassword, 'newPassword': newPassword},
    );
  }

  Future<List<TodoTask>> getTasks({
    String? search,
    String status = 'all',
    String? priority,
  }) async {
    final query = <String, String>{};
    if (search != null && search.trim().isNotEmpty) {
      query['search'] = search.trim();
    }
    if (status != 'all') query['status'] = status;
    if (priority != null) query['priority'] = priority;

    final response = await _send('GET', '/tasks', query: query);
    final tasks = response['tasks'];
    if (tasks is! List) {
      throw const ApiException('The server returned an invalid task list.');
    }
    return tasks
        .map((task) => TodoTask.fromJson(task as Map<String, dynamic>))
        .toList();
  }

  Future<Map<String, dynamic>> getDashboard() =>
      _send('GET', '/tasks/dashboard');

  Future<TodoTask> createTask(Map<String, dynamic> task) async {
    final response = await _send('POST', '/tasks', body: task);
    return TodoTask.fromJson(response['task'] as Map<String, dynamic>);
  }

  Future<TodoTask> updateTask(String id, Map<String, dynamic> task) async {
    final response = await _send('PUT', '/tasks/$id', body: task);
    return TodoTask.fromJson(response['task'] as Map<String, dynamic>);
  }

  Future<TodoTask> toggleTask(String id) async {
    final response = await _send('PATCH', '/tasks/$id/complete');
    return TodoTask.fromJson(response['task'] as Map<String, dynamic>);
  }

  Future<void> deleteTask(String id) async {
    await _send('DELETE', '/tasks/$id');
  }

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    bool authenticated = true,
    Map<String, dynamic>? body,
    Map<String, String>? query,
  }) async {
    final uri = Uri.parse(
      '$_baseUrl$path',
    ).replace(queryParameters: query == null || query.isEmpty ? null : query);
    final headers = <String, String>{'Accept': 'application/json'};
    if (body != null) headers['Content-Type'] = 'application/json';
    if (authenticated) {
      final token = await _storage.read(key: _tokenKey);
      if (token != null) headers['Authorization'] = 'Bearer $token';
    }

    final encodedBody = body == null ? null : jsonEncode(body);
    final response = switch (method) {
      'GET' => await _client.get(uri, headers: headers),
      'POST' => await _client.post(uri, headers: headers, body: encodedBody),
      'PUT' => await _client.put(uri, headers: headers, body: encodedBody),
      'PATCH' => await _client.patch(uri, headers: headers, body: encodedBody),
      'DELETE' => await _client.delete(uri, headers: headers),
      _ => throw ArgumentError.value(
        method,
        'method',
        'Unsupported HTTP method',
      ),
    };

    final dynamic decoded;
    try {
      decoded = jsonDecode(response.body);
    } on FormatException {
      throw ApiException(
        'The server returned an invalid response (${response.statusCode}).',
        statusCode: response.statusCode,
      );
    }

    if (decoded is! Map<String, dynamic>) {
      throw ApiException(
        'The server returned an invalid response (${response.statusCode}).',
        statusCode: response.statusCode,
      );
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        decoded['message'] as String? ??
            'Request failed (${response.statusCode}).',
        statusCode: response.statusCode,
      );
    }
    return decoded;
  }
}
