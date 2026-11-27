import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Category, Transaction } from '../types/ledger';
import {
  buildCalendarMatrix,
  formatDateHeader,
  formatMoney,
  formatMonthLabel,
  getTodayStr,
  shiftMonthKey,
  summarizeMonth,
} from '../utils/format';
import { CategoryIcon } from '../components/CategoryIcon';

interface CalendarPageProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  transactions: Transaction[];
  categories: Category[];
  onAddForDate: (dateStr: string) => void;
  onEditTx: (tx: Transaction) => void;
}

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export function CalendarPage({
  monthKey,
  onChangeMonth,
  transactions,
  categories,
  onAddForDate,
  onEditTx,
}: CalendarPageProps) {
  const todayStr = getTodayStr();
  const [selectedDate, setSelectedDate] = useState(
    todayStr.startsWith(monthKey) ? todayStr : `${monthKey}-01`,
  );

  const cells = useMemo(
    () => buildCalendarMatrix(monthKey, transactions),
    [monthKey, transactions],
  );
  const summary = useMemo(
    () => summarizeMonth(transactions, monthKey),
    [transactions, monthKey],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const selectedItems = useMemo(
    () =>
      transactions
        .filter((tx) => tx.date === selectedDate)
        .sort((a, b) => b.time.localeCompare(a.time)),
    [transactions, selectedDate],
  );

  const selectedHeader = formatDateHeader(selectedDate);

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    onChangeMonth(next);
    setSelectedDate(todayStr.startsWith(next) ? todayStr : `${next}-01`);
  };

  return (
    <div className="px-4 pt-3 pb-28">
      {/* 顶部月份切换 */}
      <header className="flex items-center justify-between h-11">
        <h1 className="text-[18px] font-semibold text-[#1D2B27]">收支日历</h1>
        <div className="inline-flex items-center rounded-full bg-white border border-[#E6EFEA] px-1 py-0.5 text-[13px] text-[#354B44] shadow-[0_2px_8px_rgba(30,70,58,0.04)]">
          <button
            type="button"
            onClick={() => handleShiftMonth(-1)}
            aria-label="上个月"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFF7F4] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-semibold tabular-nums">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => handleShiftMonth(1)}
            aria-label="下个月"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#EFF7F4] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 当月三栏简明摘要 */}
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-[18px] bg-white p-3.5 shadow-[0_2px_12px_rgba(30,65,55,0.04)] border border-[#EFF4F2]">
        <div className="text-center">
          <div className="text-[11px] text-[#839690]">月支出</div>
          <div className="mt-0.5 text-[15px] font-semibold text-[#DF6259] tabular-nums">
            {formatMoney(summary.expense)}
          </div>
        </div>
        <div className="text-center border-x border-[#F0F5F3]">
          <div className="text-[11px] text-[#839690]">月收入</div>
          <div className="mt-0.5 text-[15px] font-semibold text-[#34A585] tabular-nums">
            {formatMoney(summary.income)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[11px] text-[#839690]">月结余</div>
          <div className="mt-0.5 text-[15px] font-semibold text-[#1F2D29] tabular-nums">
            {formatMoney(summary.balance)}
          </div>
        </div>
      </div>

      {/* 7 列月历网格卡 */}
      <section
        aria-label="月历网格"
        className="mt-3.5 rounded-[22px] bg-white p-3.5 shadow-[0_4px_18px_rgba(30,65,55,0.05)] border border-[#EFF4F2]"
      >
        <div className="grid grid-cols-7 mb-2">
          {WEEK_LABELS.map((w) => (
            <div
              key={w}
              className="text-center text-[11px] font-medium text-[#8B9E98] py-1"
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5">
          {cells.map((cell) => {
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === todayStr;
            return (
              <button
                key={cell.dateStr}
                type="button"
                disabled={!cell.inCurrentMonth}
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`min-h-[54px] rounded-[13px] px-0.5 py-1 flex flex-col items-center justify-start transition ${
                  !cell.inCurrentMonth
                    ? 'opacity-25 cursor-default'
                    : isSelected
                      ? 'bg-[#45AC8E] text-white shadow-[0_4px_12px_rgba(69,172,142,0.3)] cursor-pointer'
                      : isToday
                        ? 'bg-[#EBF7F3] text-[#287D64] ring-1 ring-[#45AC8E]/40 cursor-pointer'
                        : 'hover:bg-[#F5F9F7] text-[#24342F] cursor-pointer'
                }`}
              >
                <span className="text-[13px] font-medium tabular-nums">
                  {cell.day}
                </span>
                {cell.inCurrentMonth && (
                  <div className="mt-0.5 flex flex-col items-center leading-[1.15] text-[9px] tabular-nums w-full overflow-hidden">
                    {cell.expense > 0 && (
                      <span
                        className={`truncate max-w-full ${
                          isSelected ? 'text-white/95' : 'text-[#DF6259]'
                        }`}
                      >
                        -{cell.expense >= 1000 ? `${(cell.expense / 1000).toFixed(1)}k` : cell.expense.toFixed(0)}
                      </span>
                    )}
                    {cell.income > 0 && (
                      <span
                        className={`truncate max-w-full ${
                          isSelected ? 'text-white/90' : 'text-[#34A585]'
                        }`}
                      >
                        +{cell.income >= 1000 ? `${(cell.income / 1000).toFixed(1)}k` : cell.income.toFixed(0)}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 选中日期当日明细 */}
      <section aria-label="选中日期明细" className="mt-4">
        <div className="flex items-center justify-between px-1 mb-2.5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[15px] font-semibold text-[#1F2D29]">
              {selectedHeader.label}
            </h2>
            <span className="text-[12px] text-[#889B95]">
              {selectedHeader.weekday} · {selectedItems.length} 笔
            </span>
          </div>
          <button
            type="button"
            onClick={() => onAddForDate(selectedDate)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E8F6F1] hover:bg-[#D9EFE7] text-[#2E8C71] text-[12px] font-medium transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            补记一笔
          </button>
        </div>

        {selectedItems.length === 0 ? (
          <div className="rounded-[18px] bg-white px-5 py-7 text-center text-[13px] text-[#8A9D97] shadow-[0_2px_12px_rgba(30,65,55,0.035)] border border-[#EFF4F2]">
            这一天没有消费或收入记录
          </div>
        ) : (
          <div className="rounded-[18px] bg-white shadow-[0_2px_12px_rgba(30,65,55,0.04)] border border-[#EFF4F2] divide-y divide-[#F2F6F4] overflow-hidden">
            {selectedItems.map((tx) => {
              const cat = categoryMap.get(tx.categoryId);
              const isExp = tx.type === 'expense';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onEditTx(tx)}
                  className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-[#FAFDFC] transition cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-[12px] bg-[#F4F8F6] text-[#22332E] flex items-center justify-center shrink-0">
                    <CategoryIcon name={cat?.icon ?? 'sparkles'} className="w-[18px] h-[18px]" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium text-[#1F2D29] truncate">
                      {cat?.name ?? '其他'}
                    </div>
                    <div className="text-[12px] text-[#8C9E98] truncate">
                      {tx.note || tx.time}
                    </div>
                  </div>
                  <span
                    className={`text-[15px] font-semibold tabular-nums ${
                      isExp ? 'text-[#DF6259]' : 'text-[#34A585]'
                    }`}
                  >
                    {isExp ? '-' : '+'}
                    {formatMoney(tx.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
