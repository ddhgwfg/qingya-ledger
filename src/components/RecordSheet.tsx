import { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Delete, Trash2 } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types/ledger';
import { evaluateMoneyExpression, getNowTimeStr, getTodayStr } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';
import { ModalSheet } from './ModalSheet';

interface RecordSheetProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  initialDate?: string;
  editingTx?: Transaction | null;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    categoryId: string;
    note: string;
    date: string;
    time: string;
  }) => void;
  onDelete?: (id: string) => void;
}

export function RecordSheet({
  open,
  onClose,
  categories,
  initialDate,
  editingTx,
  onSave,
  onDelete,
}: RecordSheetProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [expr, setExpr] = useState('0');
  const [categoryId, setCategoryId] = useState('food');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayStr());
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setConfirmDelete(false);
    if (editingTx) {
      setType(editingTx.type);
      setExpr(String(editingTx.amount));
      setCategoryId(editingTx.categoryId);
      setNote(editingTx.note);
      setDate(editingTx.date);
    } else {
      setType('expense');
      setExpr('0');
      setCategoryId('food');
      setNote('');
      setDate(initialDate || getTodayStr());
    }
  }, [open, editingTx, initialDate]);

  // 切换支出/收入时自动匹配该类型下第一个分类
  const handleSwitchType = (nextType: TransactionType) => {
    setType(nextType);
    const first = categories.find((c) => c.type === nextType);
    if (first) setCategoryId(first.id);
    setErrorMsg('');
  };

  const handleKeyPress = (key: string) => {
    setErrorMsg('');
    if (key === 'BACKSPACE') {
      setExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === 'CLEAR') {
      setExpr('0');
      return;
    }
    if (key === '+' || key === '-') {
      setExpr((prev) => {
        if (prev === '0') return prev;
        if (/[+-]$/.test(prev)) return prev.slice(0, -1) + key;
        return prev + key;
      });
      return;
    }
    if (key === '.') {
      setExpr((prev) => {
        const lastPart = prev.split(/[+-]/).pop() ?? '';
        if (lastPart.includes('.')) return prev;
        if (lastPart === '') return prev + '0.';
        return prev + '.';
      });
      return;
    }
    // 数字键
    setExpr((prev) => {
      if (prev.length >= 16) return prev;
      const lastPart = prev.split(/[+-]/).pop() ?? '';
      if (lastPart.includes('.') && lastPart.split('.')[1].length >= 2) {
        return prev;
      }
      if (prev === '0') return key;
      return prev + key;
    });
  };

  const hasOperator = /[+-]/.test(expr.slice(1));

  const handleSubmit = () => {
    const val = evaluateMoneyExpression(expr);
    if (val === null) {
      setErrorMsg('请输入大于 0 的有效金额');
      return;
    }
    if (hasOperator) {
      setExpr(String(val));
      return;
    }
    onSave({
      id: editingTx?.id,
      type,
      amount: val,
      categoryId,
      note: note.trim(),
      date,
      time: editingTx?.time ?? getNowTimeStr(),
    });
    onClose();
  };

  const keypadRows = [
    ['7', '8', '9', '+'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', 'BACKSPACE'],
    ['.', '0', 'CLEAR', 'CONFIRM'],
  ];

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingTx ? '编辑账单' : '记一笔'}
      variant="bottom"
      hideHeader
    >
      <div className="px-4 pt-3.5 pb-4">
        {/* 顶部栏：支出/收入切换 + 关闭/删除 */}
        <div className="flex items-center justify-between">
          <div className="inline-flex p-1 rounded-full bg-[#F1F6F4]">
            {(['expense', 'income'] as const).map((tab) => {
              const active = type === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleSwitchType(tab)}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white text-[#2E8E73] shadow-[0_2px_8px_rgba(30,70,58,0.08)]'
                      : 'text-[#738680]'
                  }`}
                >
                  {tab === 'expense' ? '支出' : '收入'}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {editingTx && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                    return;
                  }
                  onDelete(editingTx.id);
                  onClose();
                }}
                className={`h-9 px-3 rounded-full text-[12px] font-medium flex items-center gap-1 transition cursor-pointer ${
                  confirmDelete
                    ? 'bg-[#DF6259] text-white'
                    : 'bg-[#FDF1F0] text-[#D85A51]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {confirmDelete ? '确认删除' : '删除'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-full text-[13px] text-[#738680] hover:bg-[#F2F6F4] cursor-pointer"
            >
              取消
            </button>
          </div>
        </div>

        {/* 金额大显 */}
        <div className="mt-3 px-4 py-3 rounded-[18px] bg-[#F5F9F7] flex items-baseline justify-between">
          <span className="text-[13px] text-[#768A84]">
            {type === 'expense' ? '支出金额' : '收入金额'}
          </span>
          <div className="flex items-baseline gap-1 min-w-0">
            <span
              className={`text-[18px] font-semibold ${
                type === 'expense' ? 'text-[#DF6259]' : 'text-[#34A585]'
              }`}
            >
              ¥
            </span>
            <span
              className={`text-[28px] font-semibold tabular-nums truncate ${
                type === 'expense' ? 'text-[#DF6259]' : 'text-[#34A585]'
              }`}
            >
              {expr}
            </span>
          </div>
        </div>
        {errorMsg && (
          <p className="mt-1.5 px-1 text-[12px] text-[#D85A51]">{errorMsg}</p>
        )}

        {/* 分类网格 */}
        <div className="mt-3 grid grid-cols-5 gap-2 max-h-[148px] overflow-y-auto no-scrollbar py-0.5">
          {visibleCategories.map((cat) => {
            const selected = cat.id === categoryId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-[14px] transition cursor-pointer ${
                  selected
                    ? 'bg-[#E5F5F0] text-[#2B8A6F] ring-1 ring-[#45AC8E]/45'
                    : 'bg-transparent text-[#596D67] hover:bg-[#F5F8F7]'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    selected ? 'bg-[#45AC8E] text-white' : 'bg-[#F2F6F4] text-[#354641]'
                  }`}
                >
                  <CategoryIcon name={cat.icon} className="w-[18px] h-[18px]" />
                </span>
                <span className="mt-1 text-[11px] font-medium truncate w-full text-center">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* 日期 + 备注输入行 */}
        <div className="mt-3 flex items-center gap-2">
          <label className="relative flex items-center gap-1.5 px-3 h-10 rounded-[12px] bg-[#F4F8F6] text-[12px] text-[#455A54] shrink-0 cursor-pointer">
            <Calendar className="w-3.5 h-3.5 text-[#45AC8E]" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="选择账单日期"
              className="bg-transparent text-[12px] font-medium text-[#2F423C] outline-none cursor-pointer w-[98px]"
            />
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="写点备注（如：瑞幸冰美式）"
            maxLength={32}
            className="flex-1 min-w-0 h-10 px-3 rounded-[12px] bg-[#F4F8F6] text-[13px] text-[#1F2D29] placeholder:text-[#9AA9A4] outline-none focus:ring-2 focus:ring-[#45AC8E]/30"
          />
        </div>

        {/* 清新自定义数字小键盘 */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          {keypadRows.flat().map((key) => {
            if (key === 'CONFIRM') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleSubmit}
                  className="h-12 rounded-[14px] bg-[#45AC8E] hover:bg-[#3B9B7F] active:scale-[0.97] text-white font-semibold text-[15px] flex items-center justify-center gap-1 shadow-[0_4px_14px_rgba(69,172,142,0.28)] transition cursor-pointer"
                >
                  {hasOperator ? (
                    '='
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      完成
                    </>
                  )}
                </button>
              );
            }
            if (key === 'BACKSPACE') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeyPress(key)}
                  aria-label="退格"
                  className="h-12 rounded-[14px] bg-[#F2F6F4] hover:bg-[#E7F0EC] active:scale-[0.97] text-[#354943] flex items-center justify-center transition cursor-pointer"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            if (key === 'CLEAR') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeyPress(key)}
                  className="h-12 rounded-[14px] bg-[#F2F6F4] hover:bg-[#E7F0EC] active:scale-[0.97] text-[13px] font-medium text-[#647872] transition cursor-pointer"
                >
                  清空
                </button>
              );
            }
            const isOp = key === '+' || key === '-';
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleKeyPress(key)}
                className={`h-12 rounded-[14px] text-[18px] font-medium tabular-nums active:scale-[0.97] transition cursor-pointer ${
                  isOp
                    ? 'bg-[#E9F5F1] text-[#2F8D72] hover:bg-[#DCF0E9]'
                    : 'bg-[#F7FAF9] text-[#1F2D29] hover:bg-[#ECF3F0]'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>
    </ModalSheet>
  );
}
