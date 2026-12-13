package com.touchinfo.companion

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject
import java.time.LocalDateTime

class MainActivity : Activity() {
    private lateinit var listenerStatus: TextView

    override fun onResume() {
        super.onResume()
        if (::listenerStatus.isInitialized) {
            val savedStatus = getSharedPreferences(Prefs.NAME, MODE_PRIVATE)
                .getString(Prefs.LISTENER_STATUS, "Waiting for Android notification listener")
            listenerStatus.text = "Listener status: $savedStatus"
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences(Prefs.NAME, MODE_PRIVATE)
        val padding = (16 * resources.displayMetrics.density).toInt()

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(padding, padding, padding, padding)
        }

        val intro = TextView(this).apply {
            text = "1. Lance « npm run relay » sur le PC.\n" +
                "2. Saisis l'URL et le token affichés par le relais.\n" +
                "3. Autorise l'accès aux notifications.\n" +
                "Téléphone et PC doivent être sur le même Wi-Fi."
        }

        val serverInput = EditText(this).apply {
            hint = "http://192.168.0.10:8787"
            inputType = InputType.TYPE_TEXT_VARIATION_URI
            setText(prefs.getString(Prefs.SERVER, ""))
        }

        val tokenInput = EditText(this).apply {
            hint = "Token du relais"
            setText(prefs.getString(Prefs.TOKEN, ""))
        }

        val status = TextView(this)
        listenerStatus = TextView(this)

        fun save() {
            prefs.edit()
                .putString(Prefs.SERVER, serverInput.text.toString().trim())
                .putString(Prefs.TOKEN, tokenInput.text.toString().trim())
                .apply()
        }

        val saveButton = Button(this).apply {
            text = "Enregistrer"
            setOnClickListener {
                save()
                status.text = "Enregistré."
            }
        }

        val testButton = Button(this).apply {
            text = "Envoyer une notification de test"
            setOnClickListener {
                save()
                val payload = JSONObject()
                    .put("id", "test-${System.currentTimeMillis()}")
                    .put("type", "message")
                    .put("app", "TouchInfo")
                    .put("sender", "Test")
                    .put("text", "Hello from my phone")
                    .put("receivedAt", LocalDateTime.now().toString())

                status.text = "Envoi…"
                Relay.send(
                    prefs.getString(Prefs.SERVER, "") ?: "",
                    prefs.getString(Prefs.TOKEN, "") ?: "",
                    payload
                ) { ok, detail ->
                    runOnUiThread {
                        status.text = if (ok) "Test envoyé ✔" else "Échec : $detail"
                    }
                }
            }
        }

        val accessButton = Button(this).apply {
            text = "Autoriser l'accès aux notifications"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        }

        listOf(intro, serverInput, tokenInput, saveButton, testButton, accessButton, status, listenerStatus)
            .forEach { layout.addView(it) }

        setContentView(layout)
    }
}
