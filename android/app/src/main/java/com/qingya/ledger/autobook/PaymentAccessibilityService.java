package com.qingya.ledger.autobook;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

/**
 * 安卓无障碍读屏辅助服务（仅限定监听支付宝与微信支付结果页面，补齐无通知线下扫码付款场景）
 */
public class PaymentAccessibilityService extends AccessibilityService {
    private static final int MAX_NODE_VISIT = 120;
    private static volatile boolean connected = false;

    public static boolean isConnected() {
        return connected;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        connected = true;
    }

    @Override
    public boolean onUnbind(Intent intent) {
        connected = false;
        return super.onUnbind(intent);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || event.getPackageName() == null) return;
        String pkg = event.getPackageName().toString();
        String channel = PaymentParser.resolveChannel(pkg);
        if (!"alipay".equals(channel) && !"wechat".equals(channel)) {
            return;
        }
        if (!AutoBookConfig.isEnabled(this) || !AutoBookConfig.isChannelEnabled(this, channel)) {
            return;
        }

        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return;

        StringBuilder sb = new StringBuilder();
        int[] counter = new int[] { 0 };
        collectVisibleText(root, sb, counter);

        String validText = PaymentParser.extractAccessibilityPaymentText(channel, sb.toString());
        if (validText != null) {
            AutoBookEventDispatcher.dispatch(this, channel, validText, "accessibility");
        }
    }

    private void collectVisibleText(AccessibilityNodeInfo node, StringBuilder sb, int[] counter) {
        if (node == null || counter[0] >= MAX_NODE_VISIT) return;
        counter[0]++;

        // 严格跳过密码输入框，保护隐私安全
        if (node.isPassword()) return;

        CharSequence text = node.getText();
        if (text != null && text.length() > 0) {
            sb.append(text).append(' ');
        }

        int childCount = node.getChildCount();
        for (int i = 0; i < childCount && counter[0] < MAX_NODE_VISIT; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                collectVisibleText(child, sb, counter);
            }
        }
    }

    @Override
    public void onInterrupt() {
        // 系统中断服务时静默等待恢复
    }
}
