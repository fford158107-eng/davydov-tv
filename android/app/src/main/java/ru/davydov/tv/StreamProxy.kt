package ru.davydov.tv

import android.net.Uri
import android.webkit.WebResourceResponse
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URL
import java.util.concurrent.TimeUnit

class StreamProxy {
    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .followRedirects(true)
        .build()

    fun intercept(uri: Uri): WebResourceResponse {
        val raw = uri.getQueryParameter("url") ?: return text(400, "Нет адреса")
        return try {
            when {
                uri.path?.startsWith("/api/playlist") == true -> playlist(raw)
                uri.path?.startsWith("/api/text") == true -> document(raw)
                uri.path?.startsWith("/api/media") == true -> media(raw, uri.getQueryParameter("probe") == "1")
                else -> text(404, "Нет пути")
            }
        } catch (error: Exception) {
            text(502, error.message ?: "Поток не открылся")
        }
    }

    private fun playlist(raw: String): WebResourceResponse {
        val target = assertPublic(raw)
        val request = Request.Builder().url(target).header("User-Agent", UA).header("Accept", "*/*").build()
        val response = client.newCall(request).execute()
        try {
            assertPublic(response.request.url.toString())
            if (!response.isSuccessful) return text(502, "Плейлист ответил ${response.code}")
            val body = response.body?.string() ?: return text(502, "Пустой плейлист")
            if (body.length > 2_000_000) return text(502, "Плейлист слишком большой")
            if (!body.contains("#EXTINF") && !body.contains("#EXTM3U")) return text(502, "Это не плейлист M3U")
            return text(200, body, "text/plain")
        } finally {
            response.close()
        }
    }

    private fun document(raw: String): WebResourceResponse {
        val target = assertPublic(raw)
        val request = Request.Builder().url(target).header("User-Agent", UA).header("Accept", "*/*").build()
        val response = client.newCall(request).execute()
        try {
            if (!response.isSuccessful) return text(502, "Файл ответил ${response.code}")
            val bytes = response.body?.bytes() ?: return text(502, "Пустой файл")
            if (bytes.size > 25_000_000) return text(502, "Файл слишком большой")
            val data = if (bytes.size > 2 && bytes[0] == 0x1f.toByte() && bytes[1] == 0x8b.toByte()) {
                java.util.zip.GZIPInputStream(bytes.inputStream()).readBytes()
            } else {
                bytes
            }
            return text(200, data.toString(Charsets.UTF_8), "text/xml")
        } finally {
            response.close()
        }
    }

    private fun media(raw: String, probe: Boolean): WebResourceResponse {
        val target = assertPublic(raw)
        val request = Request.Builder().url(target).header("User-Agent", UA).header("Accept", "*/*").build()
        val response = client.newCall(request).execute()
        if (!response.isSuccessful || response.body == null) {
            val code = response.code
            response.close()
            return text(502, "Поток ответил $code")
        }
        assertPublic(response.request.url.toString())
        val peeked = response.peekBody(512).bytes()
        val type = response.header("Content-Type").orEmpty()
        val kind = kindOf(peeked, type)
        if (probe) {
            response.close()
            return text(200, """{"kind":"$kind"}""", "application/json")
        }
        if (kind == "hls") {
            val text = response.body!!.string()
            response.close()
            val rewritten = rewrite(text, response.request.url.toString())
            return text(200, rewritten, "application/vnd.apple.mpegurl")
        }
        val mime = type.substringBefore(";").ifBlank { if (kind == "ts") "video/mp2t" else "application/octet-stream" }
        return WebResourceResponse(
            mime,
            null,
            200,
            "OK",
            mapOf("Cache-Control" to "no-store"),
            response.body!!.byteStream(),
        )
    }

    private fun kindOf(bytes: ByteArray, type: String): String {
        val head = bytes.decodeToString(0, minOf(24, bytes.size))
        if (head.startsWith("#EXT")) return "hls"
        if (bytes.isNotEmpty() && bytes[0] == 0x47.toByte()) return "ts"
        if (type.contains("mp4") || type.contains("webm")) return "file"
        return "bin"
    }

    private fun rewrite(text: String, base: String): String {
        return text.lineSequence().joinToString("\n") { line ->
            val trimmed = line.trim()
            if (trimmed.isEmpty()) line
            else if (trimmed.startsWith("#")) {
                line.replace(URI_ATTR) { match ->
                    val abs = publicResolve(match.groupValues[1], base)
                    if (abs == null) match.value else "URI=\"${proxy(abs)}\""
                }
            } else {
                publicResolve(trimmed, base)?.let(::proxy) ?: line
            }
        }
    }

    private fun proxy(absolute: String): String {
        return "$ORIGIN/api/media?url=" + java.net.URLEncoder.encode(absolute, "UTF-8")
    }

    private fun publicResolve(ref: String, base: String): String? {
        return try {
            assertPublic(URL(URL(base), ref).toString())
        } catch (_: Exception) {
            null
        }
    }

    private fun assertPublic(raw: String): String {
        val url = URL(raw)
        val protocol = url.protocol
        if (protocol != "http" && protocol != "https") throw IllegalArgumentException("Только http или https")
        if (url.userInfo != null) throw IllegalArgumentException("Адрес с паролем в ссылке не принимается")
        val host = url.host.lowercase().removePrefix("[").removeSuffix("]")
        if (
            host == "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
            host == "0.0.0.0" || host == "::1" || host == "appassets.androidplatform.net"
        ) {
            throw IllegalArgumentException("Этот адрес закрыт")
        }
        val parts = host.split(".")
        if (parts.size == 4 && parts.all { it.toIntOrNull() != null }) {
            val a = parts[0].toInt()
            val b = parts[1].toInt()
            val blocked = a == 10 || a == 127 || a == 0 ||
                (a == 169 && b == 254) ||
                (a == 192 && b == 168) ||
                (a == 172 && b in 16..31) ||
                (a == 100 && b in 64..127)
            if (blocked) throw IllegalArgumentException("Этот адрес закрыт")
        }
        return url.toString()
    }

    private fun text(status: Int, body: String, mime: String = "text/plain"): WebResourceResponse {
        val reason = if (status == 200) "OK" else "Error"
        return WebResourceResponse(
            "$mime; charset=utf-8",
            "utf-8",
            status,
            reason,
            mapOf("Cache-Control" to "no-store"),
            body.byteInputStream(Charsets.UTF_8),
        )
    }

    companion object {
        private const val ORIGIN = "https://appassets.androidplatform.net"
        private const val UA = "VLC/3.0.20 LibVLC/3.0.20"
        private val URI_ATTR = Regex("""URI="([^"]+)"""")
    }
}
