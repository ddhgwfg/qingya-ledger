import { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type { AutoBookSettings, Category, MerchantRule } from '../types/ledger';
import {
  isAndroidNative,
  openNativePermissionSettings,
  type AndroidPermissionKey,
  type NativeDiagnostics,
} from '../native/autoBookBridge';
import { formatMoney } from '../utils/format';

interface ProfilePageProps {
  monthlyBudget: number | null;
  autoBook: AutoBookSettings;
  nativeDiagnostics: NativeDiagnostics;
  categories: Category[];
  merchantRules: MerchantRule[];
  txCount: number;
  onUpdateAutoBook: (updater: (prev: AutoBookSettings) => AutoBookSettings) => void;
  onAddRule: (keyword: string, categoryId: string) => boolean;
  onRemoveRule: (ruleId: string) => void;
  onOpenBudget: () => void;
  onClearAll: () => void;
  onRestoreSamples: () => void;
}

export function ProfilePage({
  monthlyBudget,
  autoBook,
  nativeDiagnostics,
  categories,
  merchantRules,
  txCount,
  onUpdateAutoBook,
  onAddRule,
  onRemoveRule,
  onOpenBudget,
  onClearAll,
  onRestoreSamples,
}: ProfilePageProps) {
  const [newKeyword, setNewKeyword] = useState('');
  const [newRuleCat, setNewRuleCat] = useState('food');

  const nativeAndroid = isAndroidNative();
  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const handlePermissionAction = async (key: AndroidPermissionKey) => {
    if (nativeAndroid) {
      await openNativePermissionSettings(key);
      return;
    }
    onUpdateAutoBook((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: !prev.permissions[key],
      },
    }));
  };

  const permList: Array<{
    key: AndroidPermissionKey;
    title: string;
    desc: string;
    icon: typeof BellRing;
  }> = [
    {
      key: 'notificationListener',
      title: '通知使用权',
      desc: '监听支付宝/微信/银行扣款通知（不碰短信）',
      icon: BellRing,
    },
    {
      key: 'accessibilityService',
      title: '无障碍读屏服务',
      desc: '无通知的线下扫码付款，识别支付成功页面',
      icon: Eye,
    },
    {
      key: 'overlayWindow',
      title: '悬浮窗权限',
      desc: '付款后弹出轻确认卡片，未开则降级通知确认',
      icon: Layers,
    },
    {
      key: 'batteryOptimizationIgnored',
      title: '忽略电池优化',
      desc: '防止国产手机后台误杀自动记账服务',
      icon: ShieldCheck,
    },
  ];

  const handleAddRule = () => {
    if (onAddRule(newKeyword, newRuleCat)) {
      setNewKeyword('');
    }
  };

  return (
    <div className="px-4 pt-3 pb-28 space-y-4">
      <header className="flex items-center justify-between h-11">
        <h1 className="text-[18px] font-semibold text-[#1D2B27]">我的与自动记账</h1>
      </header>

      {/* 纯净本地隐私名片 */}
      <section
        className="rounded-[22px] p-4 text-[#1E312B] shadow-[0_6px_20px_rgba(52,145,118,0.08)] border border-white"
        style={{
          background: 'linear-gradient(135deg, #ECF8F4 0%, #DAF0E9 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[17px] font-semibold">青芽记账</div>
            <div className="mt-0.5 text-[12px] text-[#4E6D64]">
              已记录 {txCount} 笔 · 100% 手机本地离线存储
            </div>
          </div>
          <span className="w-11 h-11 rounded-[15px] bg-white/80 text-[#3AA385] flex items-center justify-center shadow-xs">
            <ShieldCheck className="w-6 h-6" />
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-white/80 text-[#2E7F68] font-medium">
            零广告零弹窗
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/80 text-[#2E7F68] font-medium">
            默认仅存本地
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/80 text-[#2E7F68] font-medium">
            不读手机短信
          </span>
        </div>
      </section>

      {/* 自动记账核心设置 */}
      <section className="rounded-[20px] bg-white p-4 shadow-[0_2px_14px_rgba(30,65,55,0.045)] border border-[#EFF4F2] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1F2D29]">自动记账总开关</h2>
            <p className="text-[12px] text-[#839690]">
              通知栏 + 无障碍读屏双保险
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoBook.enabled}
            onClick={() =>
              onUpdateAutoBook((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            className={`w-12 h-7 rounded-full p-0.5 transition cursor-pointer ${
              autoBook.enabled ? 'bg-[#45AC8E]' : 'bg-[#D6E0DC]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                autoBook.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 识别后入账模式 */}
        <div className="pt-3 border-t border-[#F2F6F4]">
          <div className="text-[12px] font-medium text-[#60746E] mb-2">
            捕获到付款后的动作
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {
                  id: 'confirm_card',
                  title: '弹轻确认卡片',
                  sub: '点一下入账，防误记',
                },
                {
                  id: 'silent',
                  title: '静默自动入账',
                  sub: '直接记账，可点撤销',
                },
              ] as const
            ).map((opt) => {
              const active = autoBook.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateAutoBook((prev) => ({ ...prev, mode: opt.id }))
                  }
                  className={`p-3 rounded-[14px] text-left border transition cursor-pointer ${
                    active
                      ? 'bg-[#EBF7F3] border-[#45AC8E] text-[#1F2D29]'
                      : 'bg-[#F8FBFA] border-[#ECF2F0] text-[#5C706A]'
                  }`}
                >
                  <div className="text-[13px] font-semibold">{opt.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#7B8E88]">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 监听渠道 */}
        <div className="pt-3 border-t border-[#F2F6F4]">
          <div className="text-[12px] font-medium text-[#60746E] mb-2">
            监听支付渠道
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'alipay', label: '支付宝' },
                { key: 'wechat', label: '微信支付' },
                { key: 'bank', label: '银行 / 云闪付 App' },
              ] as const
            ).map((ch) => {
              const on = autoBook.channels[ch.key];
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() =>
                    onUpdateAutoBook((prev) => ({
                      ...prev,
                      channels: { ...prev.channels, [ch.key]: !prev.channels[ch.key] },
                    }))
                  }
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition cursor-pointer ${
                    on
                      ? 'bg-[#45AC8E] text-white'
                      : 'bg-[#F2F6F4] text-[#7A8D87]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 安卓双保险权限检查清单 */}
      <section className="rounded-[20px] bg-white p-4 shadow-[0_2px_14px_rgba(30,65,55,0.045)] border border-[#EFF4F2]">
        <h2 className="text-[15px] font-semibold text-[#1F2D29]">
          安卓自动记账权限清单
        </h2>
        <p className="mt-1 text-[11.5px] text-[#839690]">
          {nativeAndroid
            ? '点击对应条目可直接打开手机系统设置页授权，返回后自动刷新状态。'
            : '安装到安卓手机后，点击可直接跳转系统设置页授权。'}
        </p>

        <div className="mt-3 divide-y divide-[#F2F6F4]">
          {permList.map((item) => {
            const Icon = item.icon;
            const granted = autoBook.permissions[item.key];
            return (
              <div
                key={item.key}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-[10px] bg-[#F2F8F6] text-[#3AA385] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#1F2D29]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#879A94] truncate">
                      {item.desc}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handlePermissionAction(item.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 cursor-pointer transition ${
                    granted
                      ? 'bg-[#E6F6F0] text-[#2D8A6F]'
                      : 'bg-[#FFF2EC] text-[#D8744B]'
                  }`}
                >
                  {granted ? '已开启' : '去授权'}
                </button>
              </div>
            );
          })}
        </div>

        {nativeAndroid && (
          <div className="mt-3 pt-2.5 border-t border-[#F2F6F4] text-[11px] text-[#7A8E88] space-y-1">
            <div>
              实时运行状态：通知服务
              <span
                className={
                  nativeDiagnostics.notificationServiceBound
                    ? 'text-[#2D8A6F] font-medium'
                    : 'text-[#D8744B] font-medium'
                }
              >
                {nativeDiagnostics.notificationServiceBound ? '已连接' : '未连接'}
              </span>
              {' · '}无障碍服务
              <span
                className={
                  nativeDiagnostics.accessibilityServiceBound
                    ? 'text-[#2D8A6F] font-medium'
                    : 'text-[#D8744B] font-medium'
                }
              >
                {nativeDiagnostics.accessibilityServiceBound ? '已连接' : '未连接'}
              </span>
            </div>
            {nativeDiagnostics.lastCaptureSummary && (
              <div className="truncate">
                最近捕获：{nativeDiagnostics.lastCaptureSummary}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 商户自动归类关键词 */}
      <section className="rounded-[20px] bg-white p-4 shadow-[0_2px_14px_rgba(30,65,55,0.045)] border border-[#EFF4F2]">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#45AC8E]" />
          <h2 className="text-[15px] font-semibold text-[#1F2D29]">
            商户关键词自动分类
          </h2>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            placeholder="商户名（如 蜜雪）"
            maxLength={14}
            className="flex-1 min-w-0 h-9 px-3 rounded-[11px] bg-[#F5F8F7] text-[12px] outline-none border border-[#E6EFEC] focus:border-[#45AC8E]"
          />
          <select
            value={newRuleCat}
            onChange={(e) => setNewRuleCat(e.target.value)}
            aria-label="选择目标分类"
            className="h-9 px-2 rounded-[11px] bg-[#F5F8F7] text-[12px] text-[#2D403A] border border-[#E6EFEC] outline-none"
          >
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddRule}
            aria-label="添加规则"
            className="w-9 h-9 rounded-[11px] bg-[#45AC8E] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {merchantRules.map((r) => (
            <span
              key={r.id}
              className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-[#F3F8F6] text-[11.5px] text-[#354B44]"
            >
              <span className="font-medium">{r.keyword}</span>
              <span className="text-[#8DA09A]">→</span>
              <span className="text-[#2E8C71]">
                {catMap.get(r.categoryId)?.name ?? '其他'}
              </span>
              <button
                type="button"
                onClick={() => onRemoveRule(r.id)}
                aria-label={`删除规则 ${r.keyword}`}
                className="w-4 h-4 rounded-full hover:bg-[#E1ECE8] flex items-center justify-center text-[#8B9D97] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* 常用设置与账本管理 */}
      <section className="rounded-[20px] bg-white p-2 shadow-[0_2px_14px_rgba(30,65,55,0.045)] border border-[#EFF4F2] divide-y divide-[#F2F6F4]">
        <button
          type="button"
          onClick={onOpenBudget}
          className="w-full px-3 py-3 flex items-center justify-between text-left hover:bg-[#FAFDFC] rounded-[14px] cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#1F2D29]">
            <Wallet className="w-4 h-4 text-[#45AC8E]" />
            每月支出预算
          </span>
          <span className="text-[12.5px] text-[#7D918B] tabular-nums">
            {monthlyBudget ? `¥${formatMoney(monthlyBudget)}` : '未设置'}
          </span>
        </button>

        <button
          type="button"
          onClick={onRestoreSamples}
          className="w-full px-3 py-3 flex items-center justify-between text-left hover:bg-[#FAFDFC] rounded-[14px] cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#1F2D29]">
            <RotateCcw className="w-4 h-4 text-[#45AC8E]" />
            恢复示例账单
          </span>
          <span className="text-[12px] text-[#8A9D97]">重置示范流水</span>
        </button>

        <button
          type="button"
          onClick={onClearAll}
          className="w-full px-3 py-3 flex items-center justify-between text-left hover:bg-[#FFF9F8] rounded-[14px] cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#D85A51]">
            <Trash2 className="w-4 h-4" />
            清空全部账单
          </span>
          <span className="text-[12px] text-[#B48A87]">开始记录真账</span>
        </button>
      </section>
    </div>
  );
}
