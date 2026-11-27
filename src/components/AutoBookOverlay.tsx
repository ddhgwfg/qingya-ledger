import { useEffect, useMemo, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { Category, PendingAutoRecord } from '../types/ledger';
import { CHANNEL_META } from '../utils/autoBookParser';
import { CategoryIcon } from './CategoryIcon';
import { ModalSheet } from './ModalSheet';

interface AutoBookOverlayProps {
  record: PendingAutoRecord | null;
  categories: Category[];
  onConfirm: (
    pendingId: string,
    payload: {
      amount: number;
      categoryId: string;
      note: string;
      type: 'expense' | 'income';
    },
  ) => void;
  onDismiss: (pendingId: string) => void;
}

export function AutoBookOverlay({
  record,
  categories,
  onConfirm,
  onDismiss,
}: AutoBookOverlayProps) {
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!record) return;
    setAmountInput(record.amount.toFixed(2));
    setCategoryId(record.categoryId);
    setNote(record.merchant);
  }, [record]);

  const matchingCategories = useMemo(
    () =>
      record ? categories.filter((c) => c.type === record.type) : [],
    [categories, record],
  );

  if (!record) return null;

  const meta = CHANNEL_META[record.channel];
  const viaLabel =
    record.detectedVia === 'accessibility' ? '无障碍读屏识别' : '系统通知栏识别';

  const handleConfirm = () => {
    const num = Number(amountInput);
    if (!Number.isFinite(num) || num <= 0) return;
    onConfirm(record.id, {
      amount: num,
      categoryId: categoryId || record.categoryId,
      note,
      type: record.type,
    });
  };

  return (
    <ModalSheet
      open={Boolean(record)}
      onClose={() => onDismiss(record.id)}
      title="自动记账确认"
      variant="bottom"
      hideHeader
    >
      <div className="px-5 pt-4 pb-5">
        {/* 顶条提示：来源渠道 + 识别方式 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E6F6F0] text-[#2C886E]">
              <Sparkles className="w-3 h-3" />
              捕获到一笔付款
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
            >
              {meta.label}
            </span>
          </div>
          <span className="text-[11px] text-[#8A9B95]">{viaLabel}</span>
        </div>

        {/* 核心金额与商户编辑卡 */}
        <div className="mt-3.5 p-4 rounded-[18px] bg-[#F5F9F7] border border-[#E6F1ED]">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-[#667B74]">
              {record.type === 'expense' ? '支出金额' : '收入金额'}
            </span>
            <div className="flex items-baseline gap-1">
              <span
                className={`text-[18px] font-semibold ${
                  record.type === 'expense' ? 'text-[#DF6259]' : 'text-[#34A585]'
                }`}
              >
                ¥
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                aria-label="调整自动识别金额"
                className={`w-28 text-right bg-transparent text-[26px] font-semibold tabular-nums outline-none border-b border-dashed border-[#C7DDD6] focus:border-[#45AC8E] ${
                  record.type === 'expense' ? 'text-[#DF6259]' : 'text-[#34A585]'
                }`}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span className="text-[12px] text-[#7D908A] shrink-0">备注</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={32}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[10px] bg-white text-[13px] text-[#1F2D29] outline-none border border-[#E5EFEA] focus:border-[#45AC8E]"
            />
          </div>

          <div className="mt-2.5 text-[11px] text-[#8C9E98] truncate">
            原文：{record.rawText}
          </div>
        </div>

        {/* 快速调整分类横条 */}
        <div className="mt-3.5">
          <div className="text-[12px] text-[#738781] mb-2">已自动匹配分类（可点选微调）</div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {matchingCategories.map((cat) => {
              const active = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#45AC8E] text-white shadow-[0_3px_10px_rgba(69,172,142,0.28)]'
                      : 'bg-[#F3F7F5] text-[#4E615B] hover:bg-[#E8F2EE]'
                  }`}
                >
                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="mt-4 grid grid-cols-5 gap-2.5">
          <button
            type="button"
            onClick={() => onDismiss(record.id)}
            className="col-span-2 h-12 rounded-[15px] bg-[#F2F6F4] hover:bg-[#E7EFEA] text-[#5F736C] text-[14px] font-medium flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
            忽略
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="col-span-3 h-12 rounded-[15px] bg-[#45AC8E] hover:bg-[#3A9A7E] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_5px_16px_rgba(69,172,142,0.3)] active:scale-[0.98] transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            确认入账
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
