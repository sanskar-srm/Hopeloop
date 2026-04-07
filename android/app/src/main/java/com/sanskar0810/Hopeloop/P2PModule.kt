package com.sanskar0810.Hopeloop

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.LocationManager
import android.net.wifi.WifiManager
import android.net.wifi.p2p.WifiP2pConfig
import android.net.wifi.p2p.WifiP2pDevice
import android.net.wifi.p2p.WifiP2pManager
import android.net.wifi.p2p.WifiP2pManager.ActionListener
import android.net.wifi.p2p.WifiP2pManager.Channel
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log

import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap

class P2PModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext),
    ActivityEventListener {

    private var manager: WifiP2pManager? = null
    private var channel: Channel? = null
    private var receiver: BroadcastReceiver? = null
    private val intentFilter = IntentFilter()
    
    // For looping requests
    private val handler = Handler(Looper.getMainLooper())
    private var isScanning = false

    init {
        reactContext.addActivityEventListener(this)
        
        val wifiP2pService = reactContext.getSystemService(Context.WIFI_P2P_SERVICE)
        if (wifiP2pService != null) {
            manager = wifiP2pService as WifiP2pManager
            channel = manager?.initialize(reactContext, Looper.getMainLooper(), null)
        }

        intentFilter.addAction(WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION)
        intentFilter.addAction(WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION)
        intentFilter.addAction(WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION)
        intentFilter.addAction(WifiP2pManager.WIFI_P2P_THIS_DEVICE_CHANGED_ACTION)

        receiver = object : BroadcastReceiver() {
            @SuppressLint("MissingPermission")
            override fun onReceive(context: Context, intent: Intent) {
                when (intent.action) {
                    WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION -> {
                        val state = intent.getIntExtra(WifiP2pManager.EXTRA_WIFI_STATE, -1)
                        val isEnabled = state == WifiP2pManager.WIFI_P2P_STATE_ENABLED
                        Log.d("P2PModule", "P2P state changed - enabled: $isEnabled")
                    }
                    WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION -> {
                        requestPeers()
                    }
                    WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION -> {
                        manager?.requestConnectionInfo(channel) { info ->
                            Log.d("P2PModule", "Connection changed - groupFormed: ${info.groupFormed}")
                            val params: WritableMap = Arguments.createMap()
                            params.putBoolean("connected", info.groupFormed)
                            params.putBoolean("isGroupOwner", info.isGroupOwner)
                            params.putString("ownerAddress", info.groupOwnerAddress?.hostAddress)
                            sendEvent("onConnectionInfo", params)
                        }
                    }
                    WifiP2pManager.WIFI_P2P_THIS_DEVICE_CHANGED_ACTION -> {
                        val device = intent.getParcelableExtra<WifiP2pDevice>(WifiP2pManager.EXTRA_WIFI_P2P_DEVICE)
                        Log.d("P2PModule", "This device changed: ${device?.deviceName}")
                    }
                }
            }
        }
        reactContext.registerReceiver(receiver, intentFilter)
    }

    override fun getName(): String {
        return "P2PModule"
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Keep: Required for RN built-in Event Emitter Calls.
    }

    private fun sendEvent(eventName: String, params: Any?) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, params)
    }

    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {}

    override fun onNewIntent(intent: Intent) {}

    fun onPermissionResult(
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray
    ) {
        if (requestCode == 1001) {
            if (grantResults.all { it == PackageManager.PERMISSION_GRANTED }) {
                Log.d("P2PModule", "Permissions granted")
                startScanning()
            } else {
                Log.e("P2PModule", "Permissions denied")
            }
        }
    }

    @ReactMethod
    fun checkBluetoothState(promise: Promise) {
        val bluetoothManager = reactApplicationContext.getSystemService(Context.BLUETOOTH_SERVICE) as android.bluetooth.BluetoothManager?
        val bluetoothAdapter = bluetoothManager?.adapter
        
        if (bluetoothAdapter == null) {
            promise.resolve("UNSUPPORTED")
            return
        }
        
        if (bluetoothAdapter.isEnabled) {
            promise.resolve("ENABLED")
        } else {
            promise.resolve("DISABLED")
        }
    }

    private fun isLocationEnabled(): Boolean {
        val lm = reactContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager?
        return lm?.isProviderEnabled(LocationManager.GPS_PROVIDER) == true ||
               lm?.isProviderEnabled(LocationManager.NETWORK_PROVIDER) == true
    }

    private fun hasPermissions(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(reactContext, Manifest.permission.NEARBY_WIFI_DEVICES) == PackageManager.PERMISSION_GRANTED
        } else {
            ContextCompat.checkSelfPermission(reactContext, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        }
    }

    private fun validateHardware(): Boolean {
        val wifiManager = reactContext.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager

        if (!wifiManager.isWifiEnabled) {
            sendEvent("ERROR", "WiFi is OFF")
            return false
        }
        
        // Removed Bluetooth dependency for WiFi Direct
        return true
    }

    @SuppressLint("MissingPermission")
    private fun requestPeers() {
        manager?.requestPeers(channel) { peers ->
            val uniqueDevices = HashMap<String, WifiP2pDevice>()
            for (device in peers.deviceList) {
                uniqueDevices[device.deviceAddress] = device
            }
            val cleanedList = uniqueDevices.values
            
            Log.d("P2PModule", "Peers Found: ${cleanedList.size}")

            val paramsJS: WritableArray = Arguments.createArray()
            val paramsPrompt: WritableArray = Arguments.createArray()
            
            for (device in cleanedList) {
                val name = if (device.deviceName.isNullOrEmpty()) {
                    "Device-${device.deviceAddress.takeLast(4)}"
                } else device.deviceName

                val mapJS: WritableMap = Arguments.createMap()
                mapJS.putString("id", device.deviceAddress)
                mapJS.putString("name", name)
                paramsJS.pushMap(mapJS)
                
                val mapPrompt: WritableMap = Arguments.createMap()
                mapPrompt.putString("address", device.deviceAddress)
                mapPrompt.putString("name", name)
                paramsPrompt.pushMap(mapPrompt)
            }
            
            // Emit both to prevent any mismatches with user's JS
            sendEvent("onWifiPeersDiscovered", paramsJS)
            sendEvent("PEERS_UPDATED", paramsPrompt)
        }
    }

    @ReactMethod
    fun startAdvertising(deviceName: String) {
        if (!validateHardware()) return
        if (!isLocationEnabled()) {
            sendEvent("ERROR", "Location services disabled")
            return
        }
        if (!hasPermissions()) {
            sendEvent("ERROR", "Permissions missing")
            return
        }
        sendEvent("onAdvertisingStarted", null)
        isScanning = true
        performDiscovery()
    }

    @ReactMethod
    fun stopAdvertising() {
        isScanning = false
        handler.removeCallbacks(discoveryRunnable)
        manager?.stopPeerDiscovery(channel, null)
        sendEvent("onAdvertisingStopped", null)
    }

    @ReactMethod
    fun startScanning() {
        if (!validateHardware()) return
        if (!isLocationEnabled()) {
            sendEvent("ERROR", "Location services disabled")
            return
        }
        if (!hasPermissions()) {
            sendEvent("ERROR", "Permissions missing")
            return
        }

        sendEvent("onDiscoveryStateChanged", true)
        isScanning = true
        performDiscovery()
    }

    private val discoveryRunnable = object : Runnable {
        @SuppressLint("MissingPermission")
        override fun run() {
            if (!isScanning) return
            
            manager?.discoverPeers(channel, object : ActionListener {
                override fun onSuccess() {
                    Log.d("P2PModule", "Discovery Started (Loop)")
                    
                    // Request peers right after starting discovery
                    handler.postDelayed({
                        if (isScanning) requestPeers()
                    }, 2000)
                }

                override fun onFailure(reasonCode: Int) {
                    Log.e("P2PModule", "Discovery Failed (Loop): $reasonCode")
                }
            })
            
            // Continuous discovery loop - restart discovery every 10 seconds
            // because Android stops it automatically
            handler.postDelayed(this, 10000)
        }
    }

    @SuppressLint("MissingPermission")
    private fun performDiscovery() {
        // Start the continuous discovery loop
        handler.removeCallbacks(discoveryRunnable)
        handler.post(discoveryRunnable)
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun stopP2P() {
        isScanning = false
        handler.removeCallbacks(discoveryRunnable)
        handler.removeCallbacksAndMessages(null)
        manager?.stopPeerDiscovery(channel, object : ActionListener {
            override fun onSuccess() {
                Log.d("P2PModule", "Discovery stopped")
            }

            override fun onFailure(reasonCode: Int) {
                Log.d("P2PModule", "Stop discovery failed: $reasonCode")
            }
        })
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun stopP2PWithPromise(promise: Promise) {
        isScanning = false
        handler.removeCallbacks(discoveryRunnable)
        handler.removeCallbacksAndMessages(null)
        manager?.stopPeerDiscovery(channel, object : ActionListener {
            override fun onSuccess() {
                Log.d("P2PModule", "Discovery stopped")
                promise.resolve("Discovery stopped successfully")
            }

            override fun onFailure(reasonCode: Int) {
                Log.d("P2PModule", "Stop discovery failed: $reasonCode")
                promise.reject("STOP_DISCOVERY_FAILED", "Failed stopping discovery. Reason: $reasonCode")
            }
        })
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun connectToPeer(deviceAddress: String) {
        val config = WifiP2pConfig().apply {
            this.deviceAddress = deviceAddress
        }
        manager?.connect(channel, config, null)
    }

    @SuppressLint("MissingPermission")
    @ReactMethod
    fun connectToDevice(deviceAddress: String, isGroupOwner: Boolean, promise: Promise) {
        val config = WifiP2pConfig().apply {
            this.deviceAddress = deviceAddress
        }
        manager?.connect(channel, config, object : ActionListener {
            override fun onSuccess() {
                Log.d("P2PModule", "Connect started to $deviceAddress")
                promise.resolve("Connect started")
            }
            override fun onFailure(reasonCode: Int) {
                Log.d("P2PModule", "Connect failed: $reasonCode")
                promise.reject("CONNECT_FAILED", "Connect failed. Reason: $reasonCode")
            }
        })
    }

    @ReactMethod
    fun disconnect(promise: Promise) {
        manager?.removeGroup(channel, object : ActionListener {
            override fun onSuccess() {
                Log.d("P2PModule", "Disconnected")
                promise.resolve("Disconnected successfully")
            }
            override fun onFailure(reasonCode: Int) {
                Log.d("P2PModule", "Disconnect failed: $reasonCode")
                promise.reject("DISCONNECT_FAILED", "Disconnect failed. Reason: $reasonCode")
            }
        })
    }
}
