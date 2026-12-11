# StreamNova Android app (Flutter)
Only `lib/` and `pubspec.yaml` are included. Generate the Android project files once:

    flutter create . --platforms=android --org com.streamnova
    flutter pub get
    flutter run --dart-define=API=http://10.0.2.2:4000

Build a release APK: `flutter build apk --release --dart-define=API=https://your-api-url`
