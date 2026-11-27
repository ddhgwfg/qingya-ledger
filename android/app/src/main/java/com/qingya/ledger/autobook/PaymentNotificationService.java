package com.qingya.ledger.autobook;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * 安卓系统通知栏监听服务（仅过滤白名单支付与银行 App 通知，不读取短信或聊天内容）
 */
public class PaymentNotificationService extends NotificationListenerService {
    private static volatile boolean connected = false;

    public static boolean isConnected() {
        return connected;
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        connected = true;
    }

    @Override
    public void onListenerDisconnected() {
        connected = false;
        super.onListenerDisconnected();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        String channel = PaymentParser.resolveChannel(pkg);
        if (channel == null) return;

        Notification notification = sbn.getNotification();
        if (notification == null || notification.extras == null) return;

        Bundle extras = notification.extras;
        CharSequence titleSeq = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textSeq = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigTextSeq = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);

        String title = titleSeq != null ? titleSeq.toString() : "";
        String content = bigTextSeq != null
            ? bigTextSeq.toString()
            : (textSeq != null ? textSeq.toString() : "");

        String validText = PaymentParser.extractNotificationPaymentText(channel, title, content);
        if (validText != null) {
            AutoBookEventDispatcher.dispatch(this, channel, validText, "notification");
        }
    }
}
