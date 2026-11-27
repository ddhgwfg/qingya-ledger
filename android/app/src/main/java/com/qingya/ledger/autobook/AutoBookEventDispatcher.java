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
 * 统一调度通知栏与无障碍捕获到的交易事件：去重 -> 持久化防丢 -> 通知前台或弹本地轻提醒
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

        // 先落盘到原生队列，防止 App 在后台被回收导致漏记
        AutoBookConfig.enqueueSignal(ctx, channel, rawText, detectedVia, now);

        // 若 WebView 正在前台运行，直接实时派发给前端并清空队列
        boolean deliveredLive = AutoBookPlugin.emitPaymentIfActive(channel, rawText, detectedVia, now);
        if (deliveredLive) {
            AutoBookConfig.drainSignals(ctx);
            return;
        }

        // App 在后台时发送高可读本地通知，点击后立刻拉起青芽记账展示轻确认卡片或完成入账
        showLocalReminderNotification(ctx, channel, amountKey, rawText);
    }

    private static void showLocalReminderNotification(
        Context ctx,
        String channel,
        String amountKey,
        String rawText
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
            ch.setDescription("捕获到付款时提醒一键确认入账");
            nm.createNotificationChannel(ch);
        }

        String channelName = "alipay".equals(channel)
            ? "支付宝"
            : ("wechat".equals(channel) ? "微信支付" : "银行/云闪付");
        String mode = AutoBookConfig.getMode(ctx);
        String title = "silent".equals(mode)
            ? "已记录 " + channelName + " ¥" + amountKey
            : "点此确认入账：" + channelName + " ¥" + amountKey;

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
