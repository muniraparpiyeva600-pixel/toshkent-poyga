package uz.rp.toshkentpoyga

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.net.InetSocketAddress
import java.net.Socket

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var progress: ProgressBar
    private val prefs by lazy { getSharedPreferences("toshkent_poyga", MODE_PRIVATE) }
    private val localUrl = "http://127.0.0.1:3200/"

    private external fun startNodeWithArguments(arguments: Array<String>): Int

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        )

        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            visibility = View.GONE
        }
        web = WebView(this)
        root.addView(progress, LinearLayout.LayoutParams(-1, 4))
        root.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)

        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.databaseEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false

        web.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
            }
        }

        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val host = request.url.host ?: return true
                return host != "127.0.0.1" &&
                    host != "localhost" &&
                    !isPrivateLanHost(host)
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    Toast.makeText(
                        this@MainActivity,
                        "O‘yin serveriga ulanib bo‘lmadi: ${error.description}",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }

        try {
            val version = packageManager.getPackageInfo(packageName, 0).versionCode
            if (prefs.getInt("assets_version", -1) != version) {
                File(filesDir, "nodejs-project").deleteRecursively()
                copyAssetTree("nodejs-project", File(filesDir, "nodejs-project"))
                prefs.edit().putInt("assets_version", version).apply()
            }
        } catch (e: Exception) {
            Toast.makeText(this, "O‘yin fayllarini tayyorlab bo‘lmadi: ${e.message}", Toast.LENGTH_LONG).show()
            finish()
            return
        }

        // Tanlov oynasi olib tashlandi: ilova ochilishi bilan mahalliy o‘yin serveri
        // avtomatik ishga tushadi va o‘yin kontenti darhol WebView'ga yuklanadi.
        if (loadNodeLibraries()) {
            startLocalNode()
            waitForLocalServer()
        }
    }

    private fun isPrivateLanHost(host: String): Boolean {
        val parts = host.substringBefore(":").split(".").mapNotNull { it.toIntOrNull() }
        if (parts.size != 4) return false
        return parts[0] == 10 ||
            (parts[0] == 172 && parts[1] in 16..31) ||
            (parts[0] == 192 && parts[1] == 168)
    }

    private fun copyAssetTree(assetPath: String, target: File) {
        val children = assets.list(assetPath) ?: emptyArray()
        if (children.isNotEmpty()) {
            target.mkdirs()
            children.forEach { child -> copyAssetTree("$assetPath/$child", File(target, child)) }
        } else {
            target.parentFile?.mkdirs()
            try {
                assets.open(assetPath).use { input ->
                    target.outputStream().use { output -> input.copyTo(output) }
                }
            } catch (_: Exception) {
                target.mkdirs()
            }
        }
    }

    private fun loadNodeLibraries(): Boolean {
        return try {
            System.loadLibrary("native-lib")
            System.loadLibrary("node")
            true
        } catch (e: UnsatisfiedLinkError) {
            Log.e("ToshkentPoyga", "Node.js native libraries could not be loaded", e)
            AlertDialog.Builder(this)
                .setTitle("Xona serverini ishga tushirib bo‘lmadi")
                .setMessage("Node.js native kutubxonasi yuklanmadi. Tafsilot: ${e.message}")
                .setPositiveButton("OK", null)
                .show()
            false
        } catch (e: SecurityException) {
            Log.e("ToshkentPoyga", "Native library loading was blocked", e)
            Toast.makeText(this, "Node.js kutubxonasiga ruxsat berilmadi: ${e.message}", Toast.LENGTH_LONG).show()
            false
        }
    }

    private fun startLocalNode() {
        if (nodeStarted) return
        nodeStarted = true
        val script = File(filesDir, "nodejs-project/server.js").absolutePath

        Thread({
            try {
                val result = startNodeWithArguments(arrayOf("node", script))
                Log.e("ToshkentPoyga", "Node.js server stopped with code $result")
                nodeStarted = false
                runOnUiThread {
                    Toast.makeText(this, "O‘yin serveri to‘xtadi (kod: $result).", Toast.LENGTH_LONG).show()
                }
            } catch (e: Throwable) {
                Log.e("ToshkentPoyga", "Node.js server failed to start", e)
                nodeStarted = false
                runOnUiThread {
                    AlertDialog.Builder(this)
                        .setTitle("O‘yin serveri xatosi")
                        .setMessage(e.toString())
                        .setPositiveButton("Yopish", null)
                        .show()
                }
            }
        }, "ToshkentPoyga-Node").start()
    }

    private fun waitForLocalServer() {
        Thread {
            var ready = false
            for (attempt in 0 until 60) {
                try {
                    Socket().use { socket ->
                        socket.connect(InetSocketAddress("127.0.0.1", 3200), 500)
                    }
                    ready = true
                    break
                } catch (_: Exception) {
                    Thread.sleep(250)
                }
            }
            runOnUiThread {
                if (ready) web.loadUrl(localUrl)
                else {
                    Toast.makeText(this, "O‘yin serveri ishga tushmadi.", Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun showConnectionDialog() {
        val density = resources.displayMetrics.density
        fun dp(value: Int): Int = (value * density + 0.5f).toInt()

        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), dp(16))
        }

        val info = TextView(this).apply {
            text = "Internet yoki tashqi server kerak emas. O‘yin bir xil Wi-Fi orqali ishlaydi."
            textSize = 16f
            setPadding(0, 0, 0, 20)
        }

        val hostButton = Button(this).apply {
            text = "🏠  Shu telefon — xona ochish / botlar"
            textSize = 15f
            isAllCaps = false
            minHeight = 60
        }

        val clientButton = Button(this).apply {
            text = "📱  Boshqa telefonga ulanish"
            textSize = 15f
            isAllCaps = false
            minHeight = 60
        }

        box.addView(info, LinearLayout.LayoutParams(-1, -2))
        box.addView(hostButton, LinearLayout.LayoutParams(-1, dp(56)).apply {
            bottomMargin = dp(12)
        })
        box.addView(clientButton, LinearLayout.LayoutParams(-1, dp(56)))

        val dialog = AlertDialog.Builder(this)
            .setTitle("Toshkent Poyga")
            .setView(box)
            .setCancelable(false)
            .create()

        hostButton.setOnClickListener {
            dialog.dismiss()
            if (loadNodeLibraries()) {
                startLocalNode()
                waitForLocalServer()
            }
        }

        clientButton.setOnClickListener {
            dialog.dismiss()
            showHostIpDialog()
        }

        dialog.show()
    }

    private fun showHostIpDialog() {
        val input = EditText(this).apply {
            hint = "Masalan: 192.168.1.100"
            setSingleLine(true)
            textSize = 16f
            setText(prefs.getString("lan_host", "") ?: "")
        }

        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 8, 28, 0)
            addView(TextView(this@MainActivity).apply {
                text = "Xona egasining Wi-Fi IP manzilini kiriting. Ikkala telefon bir xil Wi-Fi’da bo‘lishi kerak."
                textSize = 14f
            })
            addView(input)
        }

        AlertDialog.Builder(this)
            .setTitle("Wi-Fi xona manzili")
            .setView(box)
            .setCancelable(false)
            .setPositiveButton("Ulanish") { _, _ ->
                val ip = input.text.toString().trim()
                val valid = ip.matches(Regex("^(?:[0-9]{1,3}\\.){3}[0-9]{1,3}$")) &&
                    ip.split(".").all { part ->
                        val number = part.toIntOrNull()
                        number != null && number in 0..255
                    }

                if (!valid || !isPrivateLanHost(ip)) {
                    Toast.makeText(this, "Faqat bir xil Wi-Fi’dagi mahalliy IP manzil kiriting.", Toast.LENGTH_LONG).show()
                    showHostIpDialog()
                } else {
                    prefs.edit().putString("lan_host", ip).apply()
                    // Client telefonida Node.js serverni ishga tushirmaymiz.
                    web.loadUrl("http://$ip:3200/")
                }
            }
            .setNegativeButton("Ortga") { _, _ -> showConnectionDialog() }
            .show()
    }

    @Deprecated("Deprecated in Android API")
    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else finish()
    }

    override fun onDestroy() {
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }

    companion object {
        @Volatile private var nodeStarted = false
    }
}
