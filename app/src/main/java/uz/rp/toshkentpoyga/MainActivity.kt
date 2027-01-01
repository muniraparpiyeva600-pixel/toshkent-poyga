package uz.rp.toshkentpoyga

import android.app.Activity
import android.app.AlertDialog
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var progress: ProgressBar
    private val prefs by lazy { getSharedPreferences("toshkent_poyga", MODE_PRIVATE) }
    private var serverUrl: String
        get() = prefs.getString("server_url", "") ?: ""
        set(value) { prefs.edit().putString("server_url", value).apply() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN
            or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN)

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
                val currentHost = android.net.Uri.parse(serverUrl).host
                return host != currentHost
            }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    Toast.makeText(this@MainActivity, "Serverga ulanib bo‘lmadi. Server manzilini tekshiring.", Toast.LENGTH_LONG).show()
                    showServerDialog()
                }
            }
        }

        if (serverUrl.isBlank()) showServerDialog() else loadGame()
    }

    private fun showServerDialog() {
        val input = EditText(this).apply {
            hint = "https://server-manzili.onrender.com"
            setSingleLine(true)
            setText(serverUrl)
            textSize = 16f
        }
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 8, 28, 0)
            addView(TextView(this@MainActivity).apply {
                text = "O‘yinni internetdagi serverga ulash uchun server manzilini kiriting. Masalan: https://toshkent-poyga.onrender.com"
                textSize = 14f
            })
            addView(input)
        }
        AlertDialog.Builder(this)
            .setTitle("Toshkent Poyga — server")
            .setView(box)
            .setCancelable(false)
            .setPositiveButton("Ulanish") { _, _ ->
                var value = input.text.toString().trim().trimEnd('/')
                if (!value.startsWith("https://") && !value.startsWith("http://")) value = "https://$value"
                if (android.net.Uri.parse(value).host.isNullOrBlank()) {
                    Toast.makeText(this, "Server manzili noto‘g‘ri", Toast.LENGTH_LONG).show()
                    showServerDialog()
                } else {
                    serverUrl = value
                    loadGame()
                }
            }
            .setNegativeButton("Chiqish") { _, _ -> finish() }
            .show()
    }

    private fun loadGame() {
        if (serverUrl.isNotBlank()) web.loadUrl(serverUrl)
    }

    @Deprecated("Deprecated in Android API")
    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else showServerDialog()
    }

    override fun onDestroy() {
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }
}
