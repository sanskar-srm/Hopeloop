package com.sanskar0810.Hopeloop

import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.PrintWriter
import java.net.ServerSocket
import java.net.Socket
import kotlin.concurrent.thread

class ChatModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    private var serverSocket: ServerSocket? = null
    private var socket: Socket? = null
    private var outStream: PrintWriter? = null
    private val PORT = 8888

    override fun getName(): String {
        return "ChatModule"
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    private fun sendEvent(eventName: String, message: String) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, message)
    }

    @ReactMethod
    fun startServer(promise: Promise) {
        thread {
            try {
                closeConnectionInternally()
                serverSocket = ServerSocket(PORT)
                Log.d("ChatModule", "Server started on port $PORT")
                promise.resolve("Server started")
                
                socket = serverSocket?.accept()
                Log.d("ChatModule", "Client connected")
                setupStreams()
            } catch (e: Exception) {
                Log.e("ChatModule", "Server error", e)
                promise.reject("SERVER_ERROR", e.message)
            }
        }
    }

    @ReactMethod
    fun connectToHost(hostAddress: String, promise: Promise) {
        thread {
            try {
                closeConnectionInternally()
                socket = Socket(hostAddress, PORT)
                Log.d("ChatModule", "Connected to host $hostAddress")
                promise.resolve("Connected to host")
                setupStreams()
            } catch (e: Exception) {
                Log.e("ChatModule", "Client error", e)
                promise.reject("CLIENT_ERROR", e.message)
            }
        }
    }

    private fun setupStreams() {
        try {
            val s = socket ?: return
            outStream = PrintWriter(s.getOutputStream(), true)
            val reader = BufferedReader(InputStreamReader(s.getInputStream()), 4096)
            
            while (!s.isClosed) {
                val message = reader.readLine()
                if (message != null && message.isNotEmpty()) {
                    Log.d("ChatModule", "Received message: $message")
                    sendEvent("MESSAGE_RECEIVED", message)
                } else if (message == null) {
                    break
                }
            }
        } catch (e: Exception) {
            Log.e("ChatModule", "Stream error", e)
        } finally {
            closeConnectionInternally()
        }
    }

    @ReactMethod
    fun sendMessage(message: String, promise: Promise) {
        if (message.isEmpty()) {
            promise.reject("EMPTY_MESSAGE", "Message is empty")
            return
        }
        thread {
            try {
                outStream?.println(message)
                Log.d("ChatModule", "Sent message: $message")
                promise.resolve("Message sent")
            } catch (e: Exception) {
                Log.e("ChatModule", "Send message error", e)
                promise.reject("SEND_ERROR", e.message)
            }
        }
    }

    @ReactMethod
    fun closeConnection(promise: Promise) {
        try {
            closeConnectionInternally()
            Log.d("ChatModule", "Connection closed")
            promise.resolve("Connection closed")
        } catch (e: Exception) {
            Log.e("ChatModule", "Close connection error", e)
            promise.reject("CLOSE_ERROR", e.message)
        }
    }

    private fun closeConnectionInternally() {
        try {
            outStream?.close()
            socket?.close()
            serverSocket?.close()
        } catch (e: Exception) {
            Log.e("ChatModule", "Error closing connections", e)
        } finally {
            outStream = null
            socket = null
            serverSocket = null
        }
    }
}
