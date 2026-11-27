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
    public void parsesAlipayAndBankNotifications() {
        String alipayText = PaymentParser.extractNotificationPaymentText(
            "alipay",
            "支付宝交易提醒",
            "您向校门口煎饼摊付款 ¥2.00"
        );
        assertNotNull(alipayText);
        assertEquals("2.00", PaymentParser.extractAmountKey(alipayText));

        String bankText = PaymentParser.extractNotificationPaymentText(
            "bank",
            "招商银行",
            "您尾号6218储蓄卡在 滴滴出行 消费人民币35.00元"
        );
        assertNotNull(bankText);
        assertEquals("35.00", PaymentParser.extractAmountKey(bankText));
    }

    @Test
    public void ignoresWechatChatAndMarketingNoise() {
        // 普通微信好友聊天提到金额绝不误记
        assertNull(PaymentParser.extractNotificationPaymentText(
            "wechat",
            "张三",
            "今天午饭消费了 25.00 元"
        ));

        // 真实微信支付通知应正常识别
        String wechatPay = PaymentParser.extractNotificationPaymentText(
            "wechat",
            "微信支付",
            "微信支付凭证：向 瑞幸咖啡 付款 18.50 元"
        );
        assertNotNull(wechatPay);
        assertEquals("18.50", PaymentParser.extractAmountKey(wechatPay));

        // 验证码与优惠券营销通知应过滤
        assertNull(PaymentParser.extractNotificationPaymentText(
            "alipay",
            "支付宝安全提醒",
            "您的登录验证码为 882134，消费满 10 元送立减金待领取"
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

        // 非支付成功页面（如普通账单列表或商品页）不触发
        assertNull(PaymentParser.extractAccessibilityPaymentText(
            "alipay",
            "首页 扫一扫 付钱 余额 ¥128.00"
        ));
    }
}
