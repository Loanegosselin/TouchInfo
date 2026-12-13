package com.touchinfo.companion

import android.app.Notification
import android.content.pm.PackageManager
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONObject
import java.time.LocalDateTime

class NotificationService : NotificationListenerService() {

    override fun onListenerConnected() {
        super.onListenerConnected()
        updateListenerStatus("Listening for Android notifications")
    }

    override fun onListenerDisconnected() {
        updateListenerStatus("Android notification listener disconnected")
        super.onListenerDisconnected()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName == packageName) {
            updateListenerStatus("Ignored a TouchInfo Companion notification")
            return
        }

        val notification = sbn.notification
        if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) {
            updateListenerStatus("Ignored a grouped summary notification")
            return
        }
        if (notification.flags and Notification.FLAG_ONGOING_EVENT != 0) {
            updateListenerStatus("Ignored an ongoing notification")
            return
        }

        val prefs = getSharedPreferences(Prefs.NAME, MODE_PRIVATE)
        val server = prefs.getString(Prefs.SERVER, "") ?: ""
        val token = prefs.getString(Prefs.TOKEN, "") ?: ""
        if (server.isBlank()) {
            updateListenerStatus("Relay URL is missing")
            return
        }
        if (token.isBlank()) {
            updateListenerStatus("Relay token is missing")
            return
        }

        val title = notification.extras
            .getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = notification.extras
            .getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""

        val type = when (notification.category) {
            Notification.CATEGORY_MESSAGE, Notification.CATEGORY_EMAIL -> "message"
            Notification.CATEGORY_CALL, "missed_call" -> "call"
            else -> "alert"
        }

        val payload = JSONObject()
            .put("id", "${sbn.packageName}-${sbn.postTime}")
            .put("type", type)
            .put("app", appLabel(sbn.packageName))
            .put("sender", title)
            .put("text", text)
            .put("receivedAt", LocalDateTime.now().toString())

        updateListenerStatus("Sending notification to relay")
        Relay.send(server, token, payload) { ok, detail ->
            updateListenerStatus(
                if (ok) "Notification sent ($detail)" else "Relay error ($detail)"
            )
        }
    }

    private fun updateListenerStatus(status: String) {
        getSharedPreferences(Prefs.NAME, MODE_PRIVATE)
            .edit()
            .putString(Prefs.LISTENER_STATUS, status)
            .apply()
    }

    private fun appLabel(packageName: String): String =
        try {
            packageManager
                .getApplicationLabel(packageManager.getApplicationInfo(packageName, 0))
                .toString()
        } catch (e: PackageManager.NameNotFoundException) {
            packageName
        }
}
