package com.qingya.ledger.autobook;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class PaymentParserTest {

    @Test
    public void resolvesWhitelistedChannelsOnly() {
        assertEquals("alipay", PaymentParser.resolveChannel("com.eg.android.AlipayGphone"));
        assertEquals("wechat", PaymentParser.resolveChannel("com.tencent.mm"));
        assertEquals("bank", PaymentParser.resolveChannel("cmb.pb"));
        assertEquals("bank", PaymentParser.resolveChannel("com.unionpay"));
        assertNull(PaymentParser.resolveChannel("com.unknown.socialapp"));
    }

    @Test
    public void parsesRealCapturedWechatAndAlipayNotifications() {
        // 真实微信锁屏通知样本
        String realWechat = PaymentParser.extractNotificationPaymentText(
            "wechat",
            "微信支付",
            "[2条]微信支付: 已支付¥10.00"
        );
        assertNotNull(realWechat);
        assertEquals("10.00", PaymentParser.extractAmountKey(realWechat));

        // 真实支付宝带话费券尾词的通知样本
        String realAlipay = PaymentParser.extractNotificationPaymentText(
            "alipay",
            "交易提醒",
            "你有一笔1.94元的支出，点击领1元话费券。使用花呗支付，请及时还款。"
        );
        assertNotNull(realAlipay);
        assertEquals("1.94", PaymentParser.extractAmountKey(realAlipay));

        // 招商银行通知样本
        String bankText = PaymentParser.extractNotificationPaymentText(
            "bank",
            "招商银行",
            "您尾号6218储蓄卡在 滴滴出行 消费人民币35.00元"
        );
        assertNotNull(bankText);
        assertEquals("35.00", PaymentParser.extractAmountKey(bankText));
    }

    @Test
    public void ignoresWechatChatAndVerificationCodeNoise() {
        // 普通微信好友聊天提到金额绝不误记
        assertNull(PaymentParser.extractNotificationPaymentText(
            "wechat",
            "张三",
            "今天午饭消费了 25.00 元"
        ));

        // 验证码登录提醒过滤
        assertNull(PaymentParser.extractNotificationPaymentText(
            "alipay",
            "支付宝安全提醒",
            "您的登录验证码为 882134，切勿泄露给他人"
        ));
    }

    @Test
    public void parsesAccessibilityPaymentSuccessPageOnly() {
        String successScreen = PaymentParser.extractAccessibilityPaymentText(
            "alipay",
            "支付成功 ¥2.00 付款给 校门口煎饼摊 完成"
        );
        assertNotNull(successScreen);
        assertEquals("2.00", PaymentParser.extractAmountKey(successScreen));

        // 非支付成功页面不触发
        assertNull(PaymentParser.extractAccessibilityPaymentText(
            "alipay",
            "首页 扫一扫 付钱 余额 ¥128.00"
        ));
    }
}
