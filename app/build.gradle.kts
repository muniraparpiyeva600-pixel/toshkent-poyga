plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val gameAssets = layout.buildDirectory.dir("generated/game-assets")

android {
    namespace = "uz.rp.toshkentpoyga"
    compileSdk = 35

    defaultConfig {
        applicationId = "uz.rp.toshkentpoyga"
        minSdk = 23
        targetSdk = 35
        versionCode = 9
        versionName = "1.8"
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(gameAssets)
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

val prepareGameAssets by tasks.registering(Copy::class) {
    from(rootProject.file("web")) { into("web") }
    from(rootProject.file("umumiy")) { into("umumiy") }
    from(rootProject.file("modellar")) { into("modellar") }
    from(rootProject.file("ovozlar")) { into("ovozlar") }

    from(rootProject.file("node_modules/three/build/three.module.min.js")) {
        into("three")
        rename { "three.js" }
    }
    from(rootProject.file("node_modules/three/examples/jsm/loaders/GLTFLoader.js")) {
        into("three/loaders")
    }
    from(rootProject.file("node_modules/three/examples/jsm/utils/BufferGeometryUtils.js")) {
        into("three/utils")
    }
    from(rootProject.file("node_modules/three/examples/jsm/libs/meshopt_decoder.module.js")) {
        into("three/libs")
    }

    into(gameAssets)
}

tasks.named("preBuild").configure {
    dependsOn(prepareGameAssets)
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
}
