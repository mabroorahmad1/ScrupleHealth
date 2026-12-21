# Flutter engine, deferred components & plugins
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }
-dontwarn com.google.android.play.core.**

# mobile_scanner (MLKit Barcode + CameraX)
-keep class com.google.mlkit.** { *; }
-keep class androidx.camera.** { *; }
-dontwarn com.google.mlkit.**
-dontwarn com.google.android.gms.**

# flutter_secure_storage (Google Tink / EncryptedSharedPreferences)
-keep class com.google.crypto.tink.** { *; }
-keep class com.it_nomads.fluttersecurestorage.** { *; }
-dontwarn com.google.crypto.tink.**

# Strip verbose/debug Android logs in release
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
}
