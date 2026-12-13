package com.touchinfo.companion

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

object Relay {
    /** Envoie une notification au relais (sur un thread séparé). */
    fun send(
        server: String,
        token: String,
        payload: JSONObject,
        onResult: ((Boolean, String) -> Unit)? = null
    ) {
        thread {
            try {
                val url = URL(server.trimEnd('/') + "/notify")
                val connection = url.openConnection() as HttpURLConnection
                connection.requestMethod = "POST"
                connection.connectTimeout = 3000
                connection.readTimeout = 3000
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.setRequestProperty("X-Token", token)

                connection.outputStream.use { it.write(payload.toString().toByteArray()) }

                val code = connection.responseCode
                connection.disconnect()
                onResult?.invoke(code == 200, "HTTP $code")
            } catch (e: Exception) {
                onResult?.invoke(false, e.message ?: "erreur réseau")
            }
        }
    }
}
