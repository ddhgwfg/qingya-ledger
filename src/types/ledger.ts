export type TransactionType = 'expense' | 'income';

export type PaymentChannel = 'alipay' | 'wechat' | 'bank' | 'manual';

export type ActiveTab = 'home' | 'calendar' | 'stats' | 'profile';

export type AutoBookMode = 'confirm_card' | 'silent';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconName;
  color: string;
}

export type CategoryIconName =
  | 'utensils'
  | 'coffee'
  | 'bus'
  | 'shopping-bag'
  | 'home'
  | 'gamepad-2'
  | 'heart-pulse'
  | 'package'
  | 'sparkles'
  | 'wallet'
  | 'briefcase'
  | 'gift'
  | 'trending-up'
  | 'tag';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // 单位：元，最多保留两位小数
  categoryId: string;
  note: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  source: PaymentChannel;
  createdAt: number;
}

export interface MerchantRule {
  id: string;
  keyword: string;
  categoryId: string;
}

export interface AutoBookSettings {
  enabled: boolean;
  mode: AutoBookMode;
  channels: {
    alipay: boolean;
    wechat: boolean;
    bank: boolean;
  };
  permissions: {
    notificationListener: boolean;
    accessibilityService: boolean;
    overlayWindow: boolean;
    batteryOptimizationIgnored: boolean;
  };
}

export interface PendingAutoRecord {
  id: string;
  channel: Exclude<PaymentChannel, 'manual'>;
  type: TransactionType;
  amount: number;
  merchant: string;
  categoryId: string;
  rawText: string;
  detectedVia: 'notification' | 'accessibility';
  detectedAt: number;
}

export interface LedgerState {
  ledgerName: string;
  monthlyBudget: number | null; // null 表示未设置
  transactions: Transaction[];
  categories: Category[];
  merchantRules: MerchantRule[];
  autoBook: AutoBookSettings;
}
