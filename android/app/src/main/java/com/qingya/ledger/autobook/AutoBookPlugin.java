package com.qingya.ledger.autobook;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.TextUtils;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.lang.ref.WeakReference;
import java.util.List;
import java.util.Set;

/**
 * Capacitor 原生插件：严格追踪前台生命周期、暴露真实系统权限、系统设置直达、配置同步与待记账队列消费
 */
@CapacitorPlugin(name = "AutoBook")
public class AutoBookPlugin extends Plugin {
    private static volatile WeakReference<AutoBookPlugin> activeInstance = new WeakReference<>(null);
    private static volatile boolean foregroundResumed = false;

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        foregroundResumed = false;
        activeInstance = new WeakReference<>(null);
        super.handleOnDestroy();
    }

    public static void setForegroundResumed(boolean resumed) {
        foregroundResumed = resumed;
        if (resumed) {
            notifyAppResumed();
        }
    }

    public static boolean isForegroundResumed() {
        return foregroundResumed && activeInstance.get() != null;
    }

    public static void notifyPendingSignalsAvailable() {
        AutoBookPlugin plugin = activeInstance.get();
        if (plugin == null || plugin.getBridge() == null) return;
        JSObject payload = new JSObject();
        payload.put("ts", System.currentTimeMillis());
        plugin.notifyListeners("pendingSignalsAvailable", payload, false);
    }

    public static void notifyAppResumed() {
        AutoBookPlugin plugin = activeInstance.get();
        if (plugin == null || plugin.getBridge() == null) return;
        JSObject payload = new JSObject();
        payload.put("ts", System.currentTimeMillis());
        plugin.notifyListeners("appResumed", payload, false);
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        ret.put("notificationListener", isNotificationListenerEnabled(ctx));
        ret.put("accessibilityService", isAccessibilityServiceEnabled(ctx));
        ret.put("overlayWindow", isOverlayPermissionGranted(ctx));
        ret.put("batteryOptimizationIgnored", isBatteryOptimizationIgnored(ctx));
        ret.put("notificationServiceBound", PaymentNotificationService.isConnected());
        ret.put("accessibilityServiceBound", PaymentAccessibilityService.isConnected());
        ret.put("lastCaptureSummary", AutoBookConfig.getLastCaptureSummary(ctx));
        call.resolve(ret);
    }

    @PluginMethod
    public void openPermissionSettings(PluginCall call) {
        String permission = call.getString("permission", "");
        Context ctx = getContext();
        Intent intent;
        switch (permission) {
            case "notificationListener":
                intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                break;
            case "accessibilityService":
                intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                break;
            case "overlayWindow":
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                } else {
                    intent = new Intent(
                        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                }
                break;
            case "batteryOptimizationIgnored":
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    intent = new Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                } else {
                    intent = new Intent(Settings.ACTION_SETTINGS);
                }
                break;
            default:
                intent = new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                break;
        }

        try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            Intent fallback = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + ctx.getPackageName())
            );
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(fallback);
            call.resolve();
        }
    }

    @PluginMethod
    public void syncConfig(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        String mode = call.getString("mode", "confirm_card");
        boolean alipay = Boolean.TRUE.equals(call.getBoolean("alipay", true));
        boolean wechat = Boolean.TRUE.equals(call.getBoolean("wechat", true));
        boolean bank = Boolean.TRUE.equals(call.getBoolean("bank", true));

        AutoBookConfig.saveConfig(getContext(), enabled, mode, alipay, wechat, bank);
        call.resolve();
    }

    @PluginMethod
    public void drainPendingSignals(PluginCall call) {
        List<JSONObject> list = AutoBookConfig.drainSignals(getContext());
        JSArray arr = new JSArray();
        for (JSONObject obj : list) {
            arr.put(obj);
        }
        JSObject ret = new JSObject();
        ret.put("signals", arr);
        call.resolve(ret);
    }

    private boolean isNotificationListenerEnabled(Context ctx) {
        Set<String> enabledPackages = NotificationManagerCompat.getEnabledListenerPackages(ctx);
        return enabledPackages != null && enabledPackages.contains(ctx.getPackageName());
    }

    private boolean isAccessibilityServiceEnabled(Context ctx) {
        String enabledServices = Settings.Secure.getString(
            ctx.getContentResolver(),
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );
        if (TextUtils.isEmpty(enabledServices)) return false;

        ComponentName expected = new ComponentName(ctx, PaymentAccessibilityService.class);
        String flatName = expected.flattenToString();
        String shortName = expected.flattenToShortString();
        TextUtils.SimpleStringSplitter splitter = new TextUtils.SimpleStringSplitter(':');
        splitter.setString(enabledServices);
        while (splitter.hasNext()) {
            String item = splitter.next();
            if (flatName.equalsIgnoreCase(item) || shortName.equalsIgnoreCase(item)) {
                return true;
            }
        }
        return false;
    }

    private boolean isOverlayPermissionGranted(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(ctx);
        }
        return true;
    }

    private boolean isBatteryOptimizationIgnored(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            return pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }
        return true;
    }
}
