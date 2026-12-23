plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
    namespace = "com.showme.phone"
    compileSdk = 34
    defaultConfig { applicationId = "com.showme.phone"; minSdk = 26; targetSdk = 34; versionCode = 10; versionName = "0.7.1" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    // For trying it on your own phone. The Play Store needs your own upload key instead.
    flavorDimensions += "kind"
    productFlavors {
        create("full") { dimension = "kind"; manifestPlaceholders["label"] = "ShowMe" }                 // finds the real buttons, needs Accessibility
        create("lite") { dimension = "kind"; applicationIdSuffix = ".easy"; manifestPlaceholders["label"] = "ShowMe Easy"; ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") } } // sees the screen with screen sharing
    }
    signingConfigs.getByName("debug") { enableV1Signing = true; enableV2Signing = true; enableV3Signing = true }
    buildTypes { release { signingConfig = signingConfigs.getByName("debug") } }
}
// Reads the words on the screen, on the phone itself. Its network parts are taken out in the manifest.
dependencies { "liteImplementation"("com.google.mlkit:text-recognition:16.0.1") }
