package com.qingya.ledger.autobook;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 纯 Java 支付信号解析与白名单过滤器（无 Android Framework 依赖，便于 JUnit 自动化测试）
 */
public final class PaymentParser {
    public static final String PKG_ALIPAY = "com.eg.android.AlipayGphone";
    public static final String PKG_WECHAT = "com.tencent.mm";

    private static final Set<String> BANK_PACKAGES = new HashSet<>(Arrays.asList(
        "com.unionpay",                 // 云闪付
        "cmb.pb",                       // 招商银行
        "com.cmbchina.ccd.pluto.cmbActivity", // 掌上生活
        "com.icbc",                     // 工商银行
        "com.chinamworld.main",         // 建设银行
        "com.android.bankabc",          // 农业银行
        "com.chinamworld.bocmbci",      // 中国银行
        "com.bankcomm.Bankcomm",        // 交通银行
        "com.pingan.paces.ccms",        // 平安口袋银行
        "com.spdbccc.app",              // 浦发信用卡
        "com.cib.cibmb",                // 兴业银行
        "com.cebbank.mobile.cemb",      // 光大银行
        "com.ecitic.bank.mobile",       // 中信银行
        "com.psbc.mbank"                // 邮储银行
    ));

    // 明确交易行为关键词
    private static final Pattern TX_KEYWORDS = Pattern.compile(
        "(支付成功|付款成功|交易成功|交易提醒|已支付|消费|扣款|付款|支出|收款|到账|入账|转账|微信支付凭证|支付宝付款|一笔.*元)"
    );

    // 仅过滤明确的“纯安全验证 / 语音通话”噪音，绝不误杀在真交易尾部附带“领话费券/优惠券”的支付宝通知
    private static final Pattern HARD_NOISE_KEYWORDS = Pattern.compile(
        "(验证码|登录提醒|好友申请|语音通话|视频通话|邀请你加入)"
    );

    // 优先匹配紧贴交易词或货币符号的金额（防止被尾部“领1元话费券”抢走匹配）
    private static final Pattern PRIMARY_AMOUNT_PATTERN = Pattern.compile(
        "(?:[¥￥]\\s*|人民币\\s*|已支付\\s*[¥￥]?\\s*|付款\\s*[¥￥]?\\s*|支付\\s*[¥￥]?\\s*|消费\\s*[¥￥]?\\s*|支出\\s*[¥￥]?\\s*|收款\\s*[¥￥]?\\s*|入账\\s*[¥￥]?\\s*|一笔\\s*)(\\d{1,7}(?:\\.\\d{1,2})?)"
    );

    // 兜底匹配“XX元 / XX块”
    private static final Pattern FALLBACK_AMOUNT_PATTERN = Pattern.compile(
        "(\\d{1,7}(?:\\.\\d{1,2})?)\\s*(?:元|块)"
    );

    private PaymentParser() {}

    public static String resolveChannel(String packageName) {
        if (packageName == null) return null;
        if (PKG_ALIPAY.equals(packageName)) return "alipay";
        if (PKG_WECHAT.equals(packageName)) return "wechat";
        if (BANK_PACKAGES.contains(packageName)) return "bank";
        return null;
    }

    /**
     * 校验系统通知是否为真实支付/收款消息，若是则返回规范化后的文本，否则返回 null
     */
    public static String extractNotificationPaymentText(String channel, String title, String content) {
        if (channel == null) return null;
        String safeTitle = title == null ? "" : title.trim();
        String safeContent = content == null ? "" : content.trim();
        String combined = (safeTitle + " " + safeContent).trim();
        if (combined.isEmpty()) return null;

        // 微信通知额外保护：仅处理标题/内容包含“微信支付”或“收款助手”的支付消息，忽略普通好友聊天
        if ("wechat".equals(channel)) {
            boolean isWechatPayNotice = safeTitle.contains("微信支付")
                || safeContent.contains("微信支付")
                || safeTitle.contains("收款助手")
                || safeContent.contains("收款到账");
            if (!isWechatPayNotice) {
                return null;
            }
        }

        if (HARD_NOISE_KEYWORDS.matcher(combined).find()) {
            return null;
        }
        if (!TX_KEYWORDS.matcher(combined).find()) {
            return null;
        }
        if (extractAmountKey(combined) == null) {
            return null;
        }
        return combined;
    }

    /**
     * 校验无障碍读屏收集的页面文字是否属于“支付结果页”，避免日常浏览误触发
     */
    public static String extractAccessibilityPaymentText(String channel, String screenText) {
        if (channel == null || screenText == null) return null;
        String cleaned = screenText.replaceAll("\\s+", " ").trim();
        if (cleaned.isEmpty()) return null;
        if (HARD_NOISE_KEYWORDS.matcher(cleaned).find()) return null;

        boolean hasResultAnchor = cleaned.contains("支付成功")
            || cleaned.contains("付款成功")
            || cleaned.contains("交易成功")
            || cleaned.contains("付款给");
        if (!hasResultAnchor) return null;

        if (extractAmountKey(cleaned) == null) return null;
        return cleaned.length() > 180 ? cleaned.substring(0, 180) : cleaned;
    }

    /**
     * 提取规范化的两位小数金额字符串（例如 "1.94"、"10.00"），无效或 <= 0 返回 null
     */
    public static String extractAmountKey(String text) {
        if (text == null || text.isEmpty()) return null;
        String raw = null;
        Matcher m1 = PRIMARY_AMOUNT_PATTERN.matcher(text);
        if (m1.find()) {
            raw = m1.group(1);
        } else {
            Matcher m2 = FALLBACK_AMOUNT_PATTERN.matcher(text);
            if (m2.find()) {
                raw = m2.group(1);
            }
        }
        if (raw == null) return null;
        try {
            double val = Double.parseDouble(raw);
            if (val <= 0.0 || val > 9_999_999.99) return null;
            return String.format(Locale.US, "%.2f", val);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
