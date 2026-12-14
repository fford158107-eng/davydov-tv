package ru.davydov.tv

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

class PlaybackService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val title = intent?.getStringExtra("title")?.ifBlank { null } ?: "Davydov TV"
        val url = intent?.getStringExtra("url")
        val mode = intent?.getStringExtra("mode") ?: "web"
        val note = note(title)
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(1, note)
        }
        when (mode) {
            "ijk" -> if (!url.isNullOrBlank()) IjkLive.play(this, url)
            "stop" -> {
                IjkLive.stop()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
            else -> IjkLive.stop()
        }
        return START_STICKY
    }

    override fun onDestroy() {
        IjkLive.stop()
        super.onDestroy()
    }

    private fun note(title: String): android.app.Notification {
        val manager = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, "Эфир", NotificationManager.IMPORTANCE_LOW),
            )
        }
        return NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("Davydov TV")
            .setContentText(title)
            .setOngoing(true)
            .build()
    }

    companion object {
        private const val CHANNEL = "davydov-live"
    }
}
