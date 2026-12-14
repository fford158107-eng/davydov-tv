package ru.davydov.tv

import android.media.AudioManager
import android.view.SurfaceHolder
import tv.danmaku.ijk.media.player.IjkMediaPlayer

object IjkLive {
    private var player: IjkMediaPlayer? = null
    private var holder: SurfaceHolder? = null
    private var current = ""

    fun attach(surface: SurfaceHolder) {
        holder = surface
        player?.setDisplay(surface)
    }

    fun detach() {
        holder = null
        player?.setDisplay(null)
    }

    fun play(url: String) {
        try {
            if (url == current && player != null) {
                holder?.let { player?.setDisplay(it) }
                return
            }
            releasePlayer()
            IjkMediaPlayer.loadLibrariesOnce(null)
            val next = IjkMediaPlayer()
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "mediacodec", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "mediacodec-auto-rotate", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "opensles", 0)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "overlay-format", IjkMediaPlayer.SDL_FCC_RV32.toLong())
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "framedrop", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "start-on-prepared", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_PLAYER, "packet-buffering", 0)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_FORMAT, "analyzemaxduration", 100)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_FORMAT, "analyzeduration", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_FORMAT, "probesize", 10240)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_FORMAT, "reconnect", 1)
            next.setOption(IjkMediaPlayer.OPT_CATEGORY_FORMAT, "timeout", 10_000_000)
            next.setAudioStreamType(AudioManager.STREAM_MUSIC)
            next.setVolume(1f, 1f)
            holder?.let { next.setDisplay(it) }
            next.dataSource = url
            next.prepareAsync()
            player = next
            current = url
        } catch (_: Exception) {
            releasePlayer()
        }
    }

    fun stop() {
        releasePlayer()
        current = ""
    }

    private fun releasePlayer() {
        val currentPlayer = player
        player = null
        if (currentPlayer == null) return
        try {
            currentPlayer.setDisplay(null)
        } catch (_: Exception) {
        }
        try {
            currentPlayer.stop()
        } catch (_: Exception) {
        }
        try {
            currentPlayer.release()
        } catch (_: Exception) {
        }
    }
}
