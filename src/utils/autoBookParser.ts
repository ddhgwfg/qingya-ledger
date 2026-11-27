import type {
  MerchantRule,
  PaymentChannel,
  PendingAutoRecord,
  TransactionType,
} from '../types/ledger';
import { roundMoney } from './format';

export interface RawPaymentSignal {
  channel: Exclude<PaymentChannel, 'manual'>;
  rawText: string;
  detectedVia: 'notification' | 'accessibility';
  autoConfirmed?: boolean;
}

export const CHANNEL_META: Record<
  PaymentChannel,
  { label: string; shortLabel: string; badgeBg: string; badgeText: string }
> = {
  alipay: {
    label: '支付宝',
    shortLabel: '支',
    badgeBg: 'bg-[#E8F4FD]',
    badgeText: 'text-[#1677FF]',
  },
  wechat: {
    label: '微信支付',
    shortLabel: '微',
    badgeBg: 'bg-[#E9F7EF]',
    badgeText: 'text-[#07C160]',
  },
  bank: {
    label: '银行 / 云闪付',
    shortLabel: '银',
    badgeBg: 'bg-[#FEF3E6]',
    badgeText: 'text-[#D97706]',
  },
  manual: {
    label: '手动记账',
    shortLabel: '手',
    badgeBg: 'bg-[#EDF5F2]',
    badgeText: 'text-[#3AA98B]',
  },
};

export function matchCategoryByMerchant(
  merchant: string,
  type: TransactionType,
  rules: MerchantRule[],
): string {
  const normalized = merchant.trim().toLowerCase();
  if (type === 'income') {
    if (/工资|薪资|发薪/.test(normalized)) return 'salary';
    if (/红包|转账|收款/.test(normalized)) return 'red_packet';
    if (/理财|利息|分红/.test(normalized)) return 'invest';
    return 'other_inc';
  }

  for (const rule of rules) {
    const kw = rule.keyword.trim().toLowerCase();
    if (kw && normalized.includes(kw)) {
      return rule.categoryId;
    }
  }

  if (/餐|饭|面|粉|煎饼|包子|饺子|米线|汉堡|炸鸡|烧烤|火锅|麻辣烫|食堂|面包|外卖|肯德基|早餐|午餐|晚餐/.test(normalized)) {
    return 'food';
  }
  if (/咖啡|奶茶|茶饮|星巴克|蜜雪|饮品|果汁/.test(normalized)) {
    return 'drink';
  }
  if (/打车|出行|停车|高速|加油|充电|高铁|火车|骑行/.test(normalized)) {
    return 'transport';
  }
  if (/超市|百货|生鲜|菜场|蔬果/.test(normalized)) {
    return 'daily';
  }
  if (/电影|游戏|视频|会员|音乐|景点/.test(normalized)) {
    return 'entertainment';
  }
  if (/医院|诊所|药店|体检/.test(normalized)) {
    return 'medical';
  }
  return 'other_exp';
}

export function parsePaymentSignal(
  signal: RawPaymentSignal,
  rules: MerchantRule[],
): PendingAutoRecord | null {
  const text = signal.rawText.trim();
  if (!text) return null;

  // 优先提取紧贴货币符号/交易词/“一笔”的真实交易额，避免尾部“领1元话费券”抢走匹配
  const primaryAmountRegex =
    /(?:[¥￥]\s*|人民币\s*|已支付\s*[¥￥]?\s*|付款\s*[¥￥]?\s*|支付\s*[¥￥]?\s*|消费\s*[¥￥]?\s*|支出\s*[¥￥]?\s*|收款\s*[¥￥]?\s*|入账\s*[¥￥]?\s*|转出\s*[¥￥]?\s*|一笔\s*)(\d{1,7}(?:\.\d{1,2})?)/;
  const fallbackAmountRegex = /(\d{1,7}(?:\.\d{1,2})?)\s*(?:元|块)/;
  const match = text.match(primaryAmountRegex) ?? text.match(fallbackAmountRegex);
  const rawNum = match?.[1];
  if (!rawNum) return null;

  const amount = roundMoney(Number(rawNum));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  // 判断收入还是支出
  const isIncome =
    /(收款|到账|入账|退款成功|转入|收到.*红包)/.test(text) &&
    !/(向.*付款|支付成功|已支付|消费|扣款)/.test(text);
  const type: TransactionType = isIncome ? 'income' : 'expense';

  // 提取商户名称
  let merchant = '';
  const merchantPatterns = [
    /(?:向|给|在)\s*([^\s，,。：:¥￥]{2,20}?)\s*(?:付款|支付|消费|转账|下单)/,
    /(?:商户|商家|收款方)[：:]\s*([^\s，,。；;]{2,20})/,
    /([^\s，,。：:¥￥]{2,16})\s*(?:支付成功|付款成功)/,
  ];
  for (const pattern of merchantPatterns) {
    const m = text.match(pattern);
    if (m?.[1]) {
      merchant = m[1].replace(/^(支付宝|微信支付|云闪付)/, '').trim();
      if (merchant) break;
    }
  }

  if (!merchant) {
    merchant = `${CHANNEL_META[signal.channel].label}${type === 'expense' ? '消费' : '收款'}`;
  }

  const categoryId = matchCategoryByMerchant(merchant + ' ' + text, type, rules);

  return {
    id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel: signal.channel,
    type,
    amount,
    merchant,
    categoryId,
    rawText: text,
    detectedVia: signal.detectedVia,
    detectedAt: Date.now(),
  };
}

