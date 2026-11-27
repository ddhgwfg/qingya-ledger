import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, DEFAULT_MERCHANT_RULES } from '../data/defaults';
import { parsePaymentSignal } from './autoBookParser';
import {
  buildCalendarMatrix,
  buildCategoryStats,
  evaluateMoneyExpression,
  summarizeMonth,
} from './format';

describe('自动记账解析引擎', () => {
  it('能准确解析支付宝 2 元付款并按餐饮归类', () => {
    const parsed = parsePaymentSignal(
      {
        channel: 'alipay',
        rawText: '支付宝支付成功 向 校门口煎饼摊 付款 ¥2.00',
        detectedVia: 'accessibility',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(2);
    expect(parsed?.type).toBe('expense');
    expect(parsed?.merchant).toBe('校门口煎饼摊');
    expect(parsed?.categoryId).toBe('food');
  });

  it('能解析微信瑞幸咖啡通知并命中商户规则自动分类为饮料甜品', () => {
    const parsed = parsePaymentSignal(
      {
        channel: 'wechat',
        rawText: '微信支付：商户：瑞幸咖啡 付款 18.50 元',
        detectedVia: 'notification',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(18.5);
    expect(parsed?.merchant).toBe('瑞幸咖啡');
    expect(parsed?.categoryId).toBe('drink');
  });

  it('能解析招商银行滴滴打车通知并自动分类为出行交通', () => {
    const parsed = parsePaymentSignal(
      {
        channel: 'bank',
        rawText: '招商银行：您尾号6218储蓄卡在 滴滴出行 消费人民币35.00元',
        detectedVia: 'notification',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(35);
    expect(parsed?.merchant).toBe('滴滴出行');
    expect(parsed?.categoryId).toBe('transport');
  });

  it('能正确识别收款/入账为收入类型', () => {
    const parsed = parsePaymentSignal(
      {
        channel: 'wechat',
        rawText: '微信支付：收到转账收款 120.00 元',
        detectedVia: 'notification',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.type).toBe('income');
    expect(parsed?.amount).toBe(120);
  });

  it('能精准解析真机微信 [2条] 通知与支付宝带话费券尾词通知', () => {
    const realWechat = parsePaymentSignal(
      {
        channel: 'wechat',
        rawText: '微信支付 [2条]微信支付: 已支付¥10.00',
        detectedVia: 'notification',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(realWechat).not.toBeNull();
    expect(realWechat?.amount).toBe(10);
    expect(realWechat?.type).toBe('expense');

    const realAlipay = parsePaymentSignal(
      {
        channel: 'alipay',
        rawText:
          '交易提醒 你有一笔1.94元的支出，点击领1元话费券。使用花呗支付，请及时还款。',
        detectedVia: 'notification',
      },
      DEFAULT_MERCHANT_RULES,
    );
    expect(realAlipay).not.toBeNull();
    expect(realAlipay?.amount).toBe(1.94);
    expect(realAlipay?.type).toBe('expense');
  });

  it('无效文本返回 null', () => {
    expect(
      parsePaymentSignal(
        {
          channel: 'alipay',
          rawText: '系统升级公告，点击查看详情',
          detectedVia: 'notification',
        },
        DEFAULT_MERCHANT_RULES,
      ),
    ).toBeNull();
  });
});

describe('账本聚合与数字键盘计算', () => {
  it('安全求值记账表达式并避免浮点精度漂移', () => {
    expect(evaluateMoneyExpression('12.1+0.2')).toBe(12.3);
    expect(evaluateMoneyExpression('50-15.88')).toBe(34.12);
    expect(evaluateMoneyExpression('0')).toBeNull();
    expect(evaluateMoneyExpression('-5')).toBeNull();
  });

  it('准确汇总月度收支、日历网格与分类占比', () => {
    const txs = [
      {
        id: '1',
        type: 'expense' as const,
        amount: 44,
        categoryId: 'food',
        note: '晚餐',
        date: '2026-11-26',
        time: '19:00',
        source: 'alipay' as const,
        createdAt: 1,
      },
      {
        id: '2',
        type: 'expense' as const,
        amount: 16,
        categoryId: 'drink',
        note: '奶茶',
        date: '2026-11-26',
        time: '15:00',
        source: 'wechat' as const,
        createdAt: 2,
      },
      {
        id: '3',
        type: 'income' as const,
        amount: 1000,
        categoryId: 'salary',
        note: '兼职',
        date: '2026-11-20',
        time: '10:00',
        source: 'manual' as const,
        createdAt: 3,
      },
    ];

    const summary = summarizeMonth(txs, '2026-11');
    expect(summary).toEqual({ income: 1000, expense: 60, balance: 940 });

    const stats = buildCategoryStats(txs, DEFAULT_CATEGORIES, 'expense');
    expect(stats.total).toBe(60);
    expect(stats.list[0].category.id).toBe('food');
    expect(stats.list[0].percent).toBeCloseTo(73.3, 1);

    const matrix = buildCalendarMatrix('2026-11', txs);
    const day26 = matrix.find((c) => c.dateStr === '2026-11-26');
    expect(day26?.expense).toBe(60);
    expect(day26?.count).toBe(2);
  });
});
