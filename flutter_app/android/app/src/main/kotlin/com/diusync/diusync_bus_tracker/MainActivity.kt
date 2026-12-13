package com.diusync.diusync_bus_tracker

import android.content.Intent
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val CHANNEL = "com.diusync.bustracker/service"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "startSharing" -> {
                        val intent = Intent(this, LocationShareService::class.java).apply {
                            action = LocationShareService.ACTION_START
                            putExtra("slotKey", call.argument<String>("slotKey") ?: "")
                            putExtra("routeKey", call.argument<String>("routeKey") ?: "")
                            putExtra("routeName", call.argument<String>("routeName") ?: "")
                            putExtra("direction", call.argument<String>("direction") ?: "from_home")
                            putExtra("busNumber", call.argument<String>("busNumber") ?: "1")
                            putExtra("sessionId", call.argument<String>("sessionId") ?: "")
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            startForegroundService(intent)
                        } else {
                            startService(intent)
                        }
                        result.success(true)
                    }
                    "stopSharing" -> {
                        val intent = Intent(this, LocationShareService::class.java).apply {
                            action = LocationShareService.ACTION_STOP
                        }
                        startService(intent)
                        result.success(true)
                    }
                    "getStatus" -> {
                        val map = mapOf(
                            "isRunning" to LocationShareService.isRunning,
                            "status" to LocationShareService.lastStatusText,
                            "lat" to LocationShareService.lastLat,
                            "lng" to LocationShareService.lastLng,
                            "etaMinutes" to LocationShareService.lastEtaMins,
                            "distanceKm" to LocationShareService.lastDistKm,
                            "activeSlotKey" to LocationShareService.activeSlotKey
                        )
                        result.success(map)
                    }
                    else -> result.notImplemented()
                }
            }
    }
}
