# GetFly Personal To-Do App

A multi-user task manager built for the GetFly Technologies internship assignment. The Flutter mobile client uses a Node.js/Express API and MongoDB. Users sign in to a personal account; task access is authorized by the backend and scoped to the signed-in user.

## Features

- Register, sign in and log out.
- Create, view, edit, complete/reopen and delete tasks.
- Store a title, description, priority and optional due date/time for each task.
- Search and filter tasks by status and priority; view pending, completed, overdue and upcoming totals.
- View and update profile details and change the account password.
- Store the session token in platform secure storage.

## Technologies

- Flutter / Dart mobile application
- Node.js with Express.js
- MongoDB with Mongoose
- JWT authentication and bcrypt password hashing

## Project structure

```text
backend/
  config/          MongoDB connection
  controllers/     Authentication, task and profile operations
  middleware/     JWT authentication
  models/          User and task schemas
  routes/          API routes
mobile/
  lib/             Flutter application
screenshots/       Optional application screenshots
```

## Run the backend

Requirements: Node.js and a MongoDB instance (local MongoDB or MongoDB Atlas).

1. Open a terminal in `backend`.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env` and set your MongoDB connection string and a long, random `JWT_SECRET`. Keep `.env` private; never commit credentials.
4. Start the server:

   ```sh
   npm run dev
   ```

The API listens on port `5000` by default. Check `http://localhost:5000/api/health` to confirm it is running.

## Run the Flutter app

Requirements: Flutter SDK and Android Studio with the Android SDK and an emulator or device. On Windows, install Flutter using the [official Windows setup](https://docs.flutter.dev/get-started/install/windows/mobile), complete the Android Studio SDK setup, then run `flutter doctor` and `flutter doctor --android-licenses`. An iOS simulator or device build requires macOS and Xcode.

1. Open a terminal in `mobile` and run:

   ```sh
   flutter pub get
   ```

2. Start the backend and MongoDB first.
3. Run the app with an API URL reachable from your device:

   ```sh
   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
   ```

`10.0.2.2` is the Android emulator alias for the development computer. For an iOS simulator, use `http://localhost:5000/api`; for a physical device, use the computer's LAN IP and ensure both devices can reach it. The API URL can be overridden at build/run time with `API_BASE_URL`. Development uses plain HTTP (allowed for Android debug builds only); production deployments should use HTTPS and a production API URL.

For a browser preview, run `flutter run -d chrome`; its default API URL is `http://localhost:5000/api`.

## API and account privacy

Authentication endpoints are under `/api/auth`; task endpoints are under `/api/tasks`; profile endpoints are under `/api/users`. Send the JWT as `Authorization: Bearer <token>` for protected requests.

The task controller derives the owner from the authenticated request, not from client-supplied task data. Every task lookup, update, completion, deletion, dashboard count and list query includes the authenticated user ID. A task belonging to another account therefore cannot be accessed through the task API. Passwords are hashed before storage, and the password field is excluded from normal user queries.

## Screenshots

Add screenshots of the running application to `screenshots/` when available.
