pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "ShowMe"
include(":app")
include(":practicechat") // a pretend chat app, only for testing in the emulator
