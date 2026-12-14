package ru.davydov.tv

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private val pickFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val uri = if (result.resultCode == Activity.RESULT_OK) result.data?.data else null
        fileCallback?.onReceiveValue(if (uri == null) emptyArray() else arrayOf(uri))
        fileCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val assets = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        val proxy = StreamProxy()
        web = WebView(this)
        val surface = SurfaceView(this)
        val root = android.widget.FrameLayout(this)
        root.addView(surface, android.widget.FrameLayout.LayoutParams(-1, -1))
        root.addView(web, android.widget.FrameLayout.LayoutParams(-1, -1))
        setContentView(root)
        surface.holder.addCallback(object : SurfaceHolder.Callback {
            override fun surfaceCreated(holder: SurfaceHolder) {
                IjkLive.attach(holder)
            }
            override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
                IjkLive.attach(holder)
            }
            override fun surfaceDestroyed(holder: SurfaceHolder) {
                IjkLive.detach()
            }
        })
        web.setBackgroundColor(0)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?,
            ): Boolean {
                fileCallback?.onReceiveValue(emptyArray())
                fileCallback = callback
                val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    type = "*/*"
                    addCategory(Intent.CATEGORY_OPENABLE)
                }
                pickFile.launch(intent)
                return true
            }
        }
        web.webViewClient = object : android.webkit.WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url
                if (url.host == "appassets.androidplatform.net" && url.path?.startsWith("/api/") == true) {
                    return proxy.intercept(url)
                }
                return assets.shouldInterceptRequest(url)
            }
        }
        web.addJavascriptInterface(SystemPlayer(this), "Davydov")
        web.requestFocus()
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val name = when (event.keyCode) {
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_CHANNEL_UP -> "ArrowUp"
            KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_CHANNEL_DOWN -> "ArrowDown"
            KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
            KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER -> "Enter"
            KeyEvent.KEYCODE_BACK -> "Escape"
            KeyEvent.KEYCODE_MENU -> "m"
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> " "
            in KeyEvent.KEYCODE_0..KeyEvent.KEYCODE_9 -> (event.keyCode - KeyEvent.KEYCODE_0).toString()
            else -> null
        }
        if (name == null) return super.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN) {
            val quoted = if (name == " ") " " else name
            web.evaluateJavascript(
                "window.dispatchEvent(new KeyboardEvent('keydown',{key:'$quoted',bubbles:true}))",
                null,
            )
        }
        return true
    }

    override fun onDestroy() {
        if (this::web.isInitialized) web.destroy()
        super.onDestroy()
    }
}

class SystemPlayer(private val activity: Activity) {
    @JavascriptInterface
    fun open(url: String): String {
        val uri = Uri.parse(url)
        val intents = listOf(
            Intent(Intent.ACTION_VIEW).setDataAndType(uri, "video/*"),
            Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.apple.mpegurl"),
            Intent(Intent.ACTION_VIEW, uri),
        )
        val match = intents.firstOrNull { activity.packageManager.resolveActivity(it, 0) != null } ?: return "fail"
        match.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.runOnUiThread {
            try {
                activity.startActivity(match)
            } catch (_: Exception) {
            }
        }
        return "ok"
    }

    @JavascriptInterface
    fun playIjk(url: String, title: String) {
        start("ijk", url, title)
    }

    @JavascriptInterface
    fun keep(title: String) {
        start("web", "", title)
    }

    @JavascriptInterface
    fun stopIjk() {
        start("stop", "", "")
    }

    private fun start(mode: String, url: String, title: String) {
        val intent = Intent(activity, PlaybackService::class.java)
            .putExtra("mode", mode)
            .putExtra("url", url)
            .putExtra("title", title)
        activity.runOnUiThread {
            if (mode == "stop") activity.stopService(intent) else ContextCompat.startForegroundService(activity, intent)
        }
    }
}
