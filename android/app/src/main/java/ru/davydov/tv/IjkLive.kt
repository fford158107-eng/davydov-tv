package ru.davydov.tv

import android.content.Context
import android.view.SurfaceHolder
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory

@OptIn(UnstableApi::class)
object IjkLive {
    private var player: ExoPlayer? = null
    private var holder: SurfaceHolder? = null
    private var current = ""

    fun attach(surface: SurfaceHolder) {
        holder = surface
        player?.setVideoSurfaceHolder(surface)
    }

    fun detach() {
        val surface = holder
        holder = null
        if (surface != null) player?.clearVideoSurfaceHolder(surface)
    }

    fun play(context: Context, url: String) {
        try {
            val exo = player ?: create(context.applicationContext).also { player = it }
            holder?.let { exo.setVideoSurfaceHolder(it) }
            exo.volume = 1f
            exo.playWhenReady = true
            if (url == current) return
            current = url
            exo.setMediaItem(MediaItem.fromUri(url))
            exo.prepare()
        } catch (_: Exception) {
            releasePlayer()
        }
    }

    fun stop() {
        releasePlayer()
        current = ""
    }

    private fun create(context: Context): ExoPlayer {
        val http = DefaultHttpDataSource.Factory()
            .setUserAgent("VLC/3.0.20 LibVLC/3.0.20")
            .setAllowCrossProtocolRedirects(true)
            .setConnectTimeoutMs(15000)
            .setReadTimeoutMs(20000)
        val exo = ExoPlayer.Builder(context)
            .setMediaSourceFactory(DefaultMediaSourceFactory(context).setDataSourceFactory(http))
            .build()
        exo.setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(C.USAGE_MEDIA)
                .setContentType(C.AUDIO_CONTENT_TYPE_MOVIE)
                .build(),
            true,
        )
        exo.volume = 1f
        return exo
    }

    private fun releasePlayer() {
        val currentPlayer = player
        player = null
        try {
            currentPlayer?.release()
        } catch (_: Exception) {
        }
    }
}
