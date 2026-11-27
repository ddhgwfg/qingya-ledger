package com.qingya.ledger.autobook;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * 原生侧自动记账配置、持久化防丢队列、10 秒双保险去重与服务诊断状态
 */
public final class AutoBookConfig {
    private static final String PREF_NAME = "qingya_autobook_prefs";
    private static final String KEY_ENABLED = "enabled";
    private static final String KEY_MODE = "mode";
    private static final String KEY_CH_ALIPAY = "ch_alipay";
    private static final String KEY_CH_WECHAT = "ch_wechat";
    private static final String KEY_CH_BANK = "ch_bank";
    private static final String KEY_PENDING_QUEUE = "pending_signals_json";
    private static final String KEY_LAST_FP = "last_dedup_fp";
    private static final String KEY_LAST_TS = "last_dedup_ts";
    private static final String KEY_LAST_CAPTURE_SUMMARY = "last_capture_summary";

    public static final long DEDUP_WINDOW_MS = 10_000L;
    private static final int MAX_QUEUE_SIZE = 50;

    private static final Object LOCK = new Object();

    private AutoBookConfig() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    public static void saveConfig(
        Context ctx,
        boolean enabled,
        String mode,
        boolean alipay,
        boolean wechat,
        boolean bank
    ) {
        prefs(ctx)
            .edit()
            .putBoolean(KEY_ENABLED, enabled)
            .putString(KEY_MODE, "silent".equals(mode) ? "silent" : "confirm_card")
            .putBoolean(KEY_CH_ALIPAY, alipay)
            .putBoolean(KEY_CH_WECHAT, wechat)
            .putBoolean(KEY_CH_BANK, bank)
            .apply();
    }

    public static boolean isEnabled(Context ctx) {
        return prefs(ctx).getBoolean(KEY_ENABLED, true);
    }

    public static String getMode(Context ctx) {
        return prefs(ctx).getString(KEY_MODE, "confirm_card");
    }

    public static boolean isChannelEnabled(Context ctx, String channel) {
        SharedPreferences sp = prefs(ctx);
        if ("alipay".equals(channel)) return sp.getBoolean(KEY_CH_ALIPAY, true);
        if ("wechat".equals(channel)) return sp.getBoolean(KEY_CH_WECHAT, true);
        if ("bank".equals(channel)) return sp.getBoolean(KEY_CH_BANK, true);
        return false;
    }

    public static void recordLastCaptureSummary(Context ctx, String summary) {
        prefs(ctx).edit().putString(KEY_LAST_CAPTURE_SUMMARY, summary).apply();
    }

    public static String getLastCaptureSummary(Context ctx) {
        return prefs(ctx).getString(KEY_LAST_CAPTURE_SUMMARY, "");
    }

    /**
     * 双保险防重：10 秒内同渠道 + 同金额视为同一笔交易，避免通知栏和无障碍重复记账
     */
    public static boolean shouldDeduplicate(Context ctx, String channel, String amountKey, long nowMs) {
        synchronized (LOCK) {
            SharedPreferences sp = prefs(ctx);
            String fp = channel + ":" + amountKey;
            String lastFp = sp.getString(KEY_LAST_FP, "");
            long lastTs = sp.getLong(KEY_LAST_TS, 0L);
            if (fp.equals(lastFp) && Math.abs(nowMs - lastTs) < DEDUP_WINDOW_MS) {
                return true;
            }
            sp.edit().putString(KEY_LAST_FP, fp).putLong(KEY_LAST_TS, nowMs).apply();
            return false;
        }
    }

    public static String enqueueSignal(
        Context ctx,
        String channel,
        String rawText,
        String detectedVia,
        long timestamp,
        boolean autoConfirmed
    ) {
        String id = "sig-" + timestamp + "-" + (int) (Math.random() * 10000);
        synchronized (LOCK) {
            SharedPreferences sp = prefs(ctx);
            String existing = sp.getString(KEY_PENDING_QUEUE, "[]");
            try {
                JSONArray arr = new JSONArray(existing);
                JSONObject item = new JSONObject();
                item.put("id", id);
                item.put("channel", channel);
                item.put("rawText", rawText);
                item.put("detectedVia", detectedVia);
                item.put("timestamp", timestamp);
                item.put("autoConfirmed", autoConfirmed);
                arr.put(item);

                JSONArray trimmed = new JSONArray();
                int start = Math.max(0, arr.length() - MAX_QUEUE_SIZE);
                for (int i = start; i < arr.length(); i++) {
                    trimmed.put(arr.get(i));
                }
                sp.edit().putString(KEY_PENDING_QUEUE, trimmed.toString()).apply();
            } catch (JSONException ignored) {
                JSONArray fresh = new JSONArray();
                try {
                    JSONObject item = new JSONObject();
                    item.put("id", id);
                    item.put("channel", channel);
                    item.put("rawText", rawText);
                    item.put("detectedVia", detectedVia);
                    item.put("timestamp", timestamp);
                    item.put("autoConfirmed", autoConfirmed);
                    fresh.put(item);
                    sp.edit().putString(KEY_PENDING_QUEUE, fresh.toString()).apply();
                } catch (JSONException ignored2) {}
            }
        }
        return id;
    }

    public static void markSignalAutoConfirmed(Context ctx, String signalId) {
        if (signalId == null) return;
        synchronized (LOCK) {
            SharedPreferences sp = prefs(ctx);
            String existing = sp.getString(KEY_PENDING_QUEUE, "[]");
            try {
                JSONArray arr = new JSONArray(existing);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject item = arr.optJSONObject(i);
                    if (item != null && signalId.equals(item.optString("id"))) {
                        item.put("autoConfirmed", true);
                    }
                }
                sp.edit().putString(KEY_PENDING_QUEUE, arr.toString()).apply();
            } catch (JSONException ignored) {}
        }
    }

    public static void removeSignalById(Context ctx, String signalId) {
        if (signalId == null) return;
        synchronized (LOCK) {
            SharedPreferences sp = prefs(ctx);
            String existing = sp.getString(KEY_PENDING_QUEUE, "[]");
            try {
                JSONArray arr = new JSONArray(existing);
                JSONArray kept = new JSONArray();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject item = arr.optJSONObject(i);
                    if (item != null && !signalId.equals(item.optString("id"))) {
                        kept.put(item);
                    }
                }
                sp.edit().putString(KEY_PENDING_QUEUE, kept.toString()).apply();
            } catch (JSONException ignored) {}
        }
    }

    public static List<JSONObject> drainSignals(Context ctx) {
        synchronized (LOCK) {
            SharedPreferences sp = prefs(ctx);
            String existing = sp.getString(KEY_PENDING_QUEUE, "[]");
            List<JSONObject> out = new ArrayList<>();
            try {
                JSONArray arr = new JSONArray(existing);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) out.add(obj);
                }
            } catch (JSONException ignored) {}
            sp.edit().putString(KEY_PENDING_QUEUE, "[]").apply();
            return out;
        }
    }
}
