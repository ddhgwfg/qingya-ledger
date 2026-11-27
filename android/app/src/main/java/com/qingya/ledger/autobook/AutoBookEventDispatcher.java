package com.qingya.ledger.autobook;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.qingya.ledger.MainActivity;

/**
 * 统一调度通知栏与无障碍捕获到的交易事件：
 * 去重 -> 持久化队列防丢 -> 若真在前台则实时推送，若在后台则弹桌面悬浮卡或高优提醒通知
 */
public final class AutoBookEventDispatcher {
    private static final String CHANNEL_ID = "qingya_autobook_channel";

    private AutoBookEventDispatcher() {}

    public static void dispatch(
        Context ctx,
        String channel,
        String rawText,
        String detectedVia
    ) {
        if (!AutoBookConfig.isEnabled(ctx)) return;
        if (!AutoBookConfig.isChannelEnabled(ctx, channel)) return;

        String amountKey = PaymentParser.extractAmountKey(rawText);
        if (amountKey == null) return;

        long now = System.currentTimeMillis();
        if (AutoBookConfig.shouldDeduplicate(ctx, channel, amountKey, now)) {
            return;
        }

        String mode = AutoBookConfig.getMode(ctx);
        boolean isSilentMode = "silent".equals(mode);

        String chName = "alipay".equals(channel)
            ? "支付宝"
            : ("wechat".equals(channel) ? "微信支付" : "银行/云闪付");
        AutoBookConfig.recordLastCaptureSummary(
            ctx,
            chName + " ¥" + amountKey + "（" + ("accessibility".equals(detectedVia) ? "读屏" : "通知") + "）"
        );

        // 先落盘到原生队列，防止 App 在后台冻结或被杀导致丢账
        String signalId = AutoBookConfig.enqueueSignal(
            ctx,
            channel,
            rawText,
            detectedVia,
            now,
            isSilentMode
        );

        // 仅当 MainActivity 真正处于 onResume 前台可见态时才实时派发给前端（由前端主动 drain 消费，绝不提前清空！）
        if (AutoBookPlugin.isForegroundResumed()) {
            AutoBookPlugin.notifyPendingSignalsAvailable();
            return;
        }

        // App 在后台时：
        // 1) 轻确认模式 + 已开悬浮窗权限 -> 直接在屏幕底部弹薄荷绿轻确认悬浮卡
        if (!isSilentMode && FloatingConfirmOverlay.canShow(ctx)) {
            FloatingConfirmOverlay.show(ctx, signalId, channel, amountKey, rawText);
        }

        // 2) 同时发一条本地通知（静默模式提示已记账；未开悬浮窗时作为降级入口点一下进 App 确认）
        showLocalReminderNotification(ctx, channel, amountKey, rawText, isSilentMode);
    }

    private static void showLocalReminderNotification(
        Context ctx,
        String channel,
        String amountKey,
        String rawText,
        boolean isSilentMode
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "青芽自动记账提醒",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("捕获到付款时提醒确认入账");
            nm.createNotificationChannel(ch);
        }

        String channelName = "alipay".equals(channel)
            ? "支付宝"
            : ("wechat".equals(channel) ? "微信支付" : "银行/云闪付");
        String title = isSilentMode
            ? "青芽已自动记账：" + channelName + " ¥" + amountKey
            : "点此确认记账：" + channelName + " ¥" + amountKey;

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            ctx,
            (int) (System.currentTimeMillis() & 0xFFFF),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(ctx.getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(rawText)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pi);

        NotificationManagerCompat.from(ctx).notify((int) (System.currentTimeMillis() & 0x7FFF), builder.build());
    }
}
