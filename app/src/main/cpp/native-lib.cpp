#include <jni.h>
#include <string>
#include <vector>
#include "node.h"

extern "C"
JNIEXPORT jint JNICALL
Java_uz_rp_toshkentpoyga_MainActivity_startNodeWithArguments(
        JNIEnv *env,
        jobject,
        jobjectArray arguments) {
    const jsize argc = env->GetArrayLength(arguments);
    std::vector<std::string> values;
    values.reserve(static_cast<size_t>(argc));

    for (jsize i = 0; i < argc; ++i) {
        auto item = static_cast<jstring>(env->GetObjectArrayElement(arguments, i));
        const char *value = env->GetStringUTFChars(item, nullptr);
        values.emplace_back(value ? value : "");
        if (value) env->ReleaseStringUTFChars(item, value);
        env->DeleteLocalRef(item);
    }

    std::vector<char *> argv;
    argv.reserve(static_cast<size_t>(argc));
    for (auto &value : values) argv.push_back(value.data());

    return static_cast<jint>(node::Start(static_cast<int>(argc), argv.data()));
}
