plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "ru.davydov.tv"
    compileSdk = 35

    defaultConfig {
        applicationId = "ru.davydov.tv"
        minSdk = 24
        targetSdk = 35
        versionCode = 3
        versionName = "1.2.0"
        ndk {
            abiFilters += listOf("armeabi-v7a", "arm64-v8a")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.github.Lon-Bon.ijkplayer-android:ijkplayer-java:0.8.8_202512081235")
    implementation("com.github.Lon-Bon.ijkplayer-android:ijkplayer-armv7a:0.8.8_202512081235")
    implementation("com.github.Lon-Bon.ijkplayer-android:ijkplayer-arm64:0.8.8_202512081235")
}
