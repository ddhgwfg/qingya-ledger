import type {
  AutoBookSettings,
  Category,
  MerchantRule,
  Transaction,
} from '../types/ledger';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: '食品餐饮', type: 'expense', icon: 'utensils', color: '#3AA98B' },
  { id: 'drink', name: '饮料甜品', type: 'expense', icon: 'coffee', color: '#4B9FE1' },
  { id: 'transport', name: '出行交通', type: 'expense', icon: 'bus', color: '#5A8DEE' },
  { id: 'shopping', name: '购物消费', type: 'expense', icon: 'shopping-bag', color: '#E88B5A' },
  { id: 'daily', name: '居家日用', type: 'expense', icon: 'package', color: '#58B69A' },
  { id: 'housing', name: '房租水电', type: 'expense', icon: 'home', color: '#7A89C2' },
  { id: 'entertainment', name: '休闲娱乐', type: 'expense', icon: 'gamepad-2', color: '#B07CD8' },
  { id: 'medical', name: '医疗健康', type: 'expense', icon: 'heart-pulse', color: '#E06B74' },
  { id: 'other_exp', name: '其他支出', type: 'expense', icon: 'sparkles', color: '#7D918B' },
  { id: 'salary', name: '工资薪酬', type: 'income', icon: 'wallet', color: '#35A888' },
  { id: 'side_job', name: '兼职副业', type: 'income', icon: 'briefcase', color: '#4DA69B' },
  { id: 'red_packet', name: '红包礼金', type: 'income', icon: 'gift', color: '#E27A66' },
  { id: 'invest', name: '理财收益', type: 'income', icon: 'trending-up', color: '#5B9BD5' },
  { id: 'other_inc', name: '其他收入', type: 'income', icon: 'tag', color: '#7D918B' },
];

export const DEFAULT_MERCHANT_RULES: MerchantRule[] = [
  { id: 'rule-1', keyword: '美团', categoryId: 'food' },
  { id: 'rule-2', keyword: '饿了么', categoryId: 'food' },
  { id: 'rule-3', keyword: '麦当劳', categoryId: 'food' },
  { id: 'rule-4', keyword: '瑞幸', categoryId: 'drink' },
  { id: 'rule-5', keyword: '霸王茶姬', categoryId: 'drink' },
  { id: 'rule-6', keyword: '喜茶', categoryId: 'drink' },
  { id: 'rule-7', keyword: '福鹿家', categoryId: 'drink' },
  { id: 'rule-8', keyword: '滴滴', categoryId: 'transport' },
  { id: 'rule-9', keyword: '地铁', categoryId: 'transport' },
  { id: 'rule-10', keyword: '公交', categoryId: 'transport' },
  { id: 'rule-11', keyword: '淘宝', categoryId: 'shopping' },
  { id: 'rule-12', keyword: '京东', categoryId: 'shopping' },
  { id: 'rule-13', keyword: '盒马', categoryId: 'daily' },
  { id: 'rule-14', keyword: '便利店', categoryId: 'daily' },
  { id: 'rule-15', keyword: '药房', categoryId: 'medical' },
];

export const DEFAULT_AUTO_BOOK_SETTINGS: AutoBookSettings = {
  enabled: true,
  mode: 'confirm_card',
  channels: {
    alipay: true,
    wechat: true,
    bank: true,
  },
  permissions: {
    notificationListener: true,
    accessibilityService: true,
    overlayWindow: true,
    batteryOptimizationIgnored: false,
  },
};

function formatDateOffset(daysAgo: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - daysAgo));
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSampleTransactions(): Transaction[] {
  const baseTs = Date.now();
  return [
    {
      id: 'sample-1',
      type: 'expense',
      amount: 44.0,
      categoryId: 'food',
      note: '晚餐 · 和朋友吃拌面',
      date: formatDateOffset(0),
      time: '19:24',
      source: 'wechat',
      createdAt: baseTs - 1000 * 60 * 30,
    },
    {
      id: 'sample-2',
      type: 'expense',
      amount: 15.88,
      categoryId: 'food',
      note: '午餐 · 外卖轻食沙拉',
      date: formatDateOffset(1),
      time: '12:18',
      source: 'alipay',
      createdAt: baseTs - 1000 * 60 * 60 * 26,
    },
    {
      id: 'sample-3',
      type: 'expense',
      amount: 16.0,
      categoryId: 'drink',
      note: '福鹿家 · 冰柠茶',
      date: formatDateOffset(2),
      time: '15:40',
      source: 'alipay',
      createdAt: baseTs - 1000 * 60 * 60 * 48,
    },
    {
      id: 'sample-4',
      type: 'expense',
      amount: 12.5,
      categoryId: 'food',
      note: '早餐 · 豆浆包子',
      date: formatDateOffset(2),
      time: '08:25',
      source: 'wechat',
      createdAt: baseTs - 1000 * 60 * 60 * 55,
    },
    {
      id: 'sample-5',
      type: 'expense',
      amount: 28.5,
      categoryId: 'transport',
      note: '滴滴快车 · 通勤打车',
      date: formatDateOffset(3),
      time: '09:10',
      source: 'bank',
      createdAt: baseTs - 1000 * 60 * 60 * 78,
    },
    {
      id: 'sample-6',
      type: 'expense',
      amount: 69.9,
      categoryId: 'daily',
      note: '盒马鲜生 · 抽纸和水果',
      date: formatDateOffset(4),
      time: '20:05',
      source: 'alipay',
      createdAt: baseTs - 1000 * 60 * 60 * 96,
    },
    {
      id: 'sample-7',
      type: 'income',
      amount: 6800.0,
      categoryId: 'salary',
      note: '本月工资到账',
      date: formatDateOffset(5),
      time: '10:00',
      source: 'manual',
      createdAt: baseTs - 1000 * 60 * 60 * 120,
    },
  ];
}
