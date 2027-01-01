plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val nodeProjectAssets = layout.buildDirectory.dir("generated/nodejs-project")

android {
    namespace = "uz.rp.toshkentpoyga"
    compileSdk = 35
    ndkVersion = "27.0.12077973"

    defaultConfig {
        applicationId = "uz.rp.toshkentpoyga"
        minSdk = 23
        targetSdk = 35
        versionCode = 6
        versionName = "1.5"

        ndk {
            abiFilters += listOf("arm64-v8a")
        }

        externalNativeBuild {
            cmake {
                cppFlags += ""
                arguments += "-DANDROID_STL=c++_shared"
            }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("CMakeLists.txt")
            version = "3.22.1"
        }
    }

    sourceSets {
        getByName("main") {
            jniLibs.srcDir("libnode/bin")
            assets.srcDir(nodeProjectAssets)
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

val prepareNodeProject by tasks.registering(Copy::class) {
    from(rootProject.file("server.js"))
    from(rootProject.file("jang.js"))
    from(rootProject.file("package.json"))
    from(rootProject.file("web")) { into("web") }
    from(rootProject.file("umumiy")) { into("umumiy") }
    from(rootProject.file("modellar")) { into("modellar") }
    from(rootProject.file("ovozlar")) { into("ovozlar") }
    from(rootProject.file("node_modules")) { into("node_modules") }
    into(nodeProjectAssets.map { it.dir("nodejs-project") })
}

tasks.named("preBuild").configure {
    dependsOn(prepareNodeProject)
}
