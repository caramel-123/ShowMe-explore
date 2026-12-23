plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
// Keep build files out of the iCloud-synced Desktop.
subprojects { layout.buildDirectory.set(file(System.getProperty("user.home") + "/ShowMe-builds/android/" + name)) }
