import { useEffect, useState } from 'react';
import { ModalSheet } from './ModalSheet';

interface BudgetModalProps {
  open: boolean;
  currentBudget: number | null;
  onClose: () => void;
  onSave: (budget: number | null) => void;
}

const PRESETS = [1500, 2500, 3500, 5000];

export function BudgetModal({
  open,
  currentBudget,
  onClose,
  onSave,
}: BudgetModalProps) {
  const [value, setValue] = useState('');

  useEffect(() => {
    if (open) {
      setValue(currentBudget ? String(currentBudget) : '');
    }
  }, [open, currentBudget]);

  const handleConfirm = () => {
    const num = Number(value);
    if (!value.trim()) {
      onSave(null);
      onClose();
      return;
    }
    if (!Number.isFinite(num) || num <= 0) return;
    onSave(num);
    onClose();
  };

  return (
    <ModalSheet open={open} onClose={onClose} title="设置每月预算" variant="center">
      <div className="p-5">
        <p className="text-[13px] text-[#6B8079]">
          设置后，首页薄荷卡片会实时展示剩余预算和进度条，超支时会柔和提醒。
        </p>

        <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-[16px] bg-[#F5F9F7] border border-[#E4F0EC] focus-within:border-[#45AC8E]">
          <span className="text-[20px] font-semibold text-[#3BA285]">¥</span>
          <input
            type="number"
            min="1"
            step="50"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="例如 3000"
            autoFocus
            className="w-full bg-transparent text-[22px] font-semibold text-[#1F2D29] tabular-nums outline-none placeholder:text-[#B2C0BB] placeholder:font-normal placeholder:text-[16px]"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setValue(String(preset))}
              className="px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#EDF7F3] text-[#2F8B70] hover:bg-[#DCF0E9] transition cursor-pointer tabular-nums"
            >
              ¥{preset}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          {currentBudget !== null && (
            <button
              type="button"
              onClick={() => {
                onSave(null);
                onClose();
              }}
              className="h-11 px-4 rounded-[14px] bg-[#F3F7F5] text-[#667A73] text-[13px] font-medium hover:bg-[#E8F0EC] cursor-pointer"
            >
              清除预算
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 h-11 rounded-[14px] bg-[#45AC8E] hover:bg-[#3A9A7E] text-white text-[14px] font-semibold shadow-[0_4px_14px_rgba(69,172,142,0.28)] active:scale-[0.98] transition cursor-pointer"
          >
            保存预算
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
