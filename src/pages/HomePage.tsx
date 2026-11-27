import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  PlusSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Category, Transaction } from '../types/ledger';
import { CHANNEL_META } from '../utils/autoBookParser';
import {
  formatMoney,
  groupTransactionsByDay,
  shiftMonthKey,
  summarizeMonth,
} from '../utils/format';
import { CategoryIcon } from '../components/CategoryIcon';
import { MintHeroCard } from '../components/MintHeroCard';

interface HomePageProps {
  ledgerName: string;
  monthKey: string;
  onChangeMonth: (next: string) => void;
  monthlyBudget: number | null;
  transactions: Transaction[];
  categories: Category[];
  onOpenAdd: () => void;
  onEditTx: (tx: Transaction) => void;
  onOpenBudget: () => void;
}

export function HomePage({
  ledgerName,
  monthKey,
  onChangeMonth,
  monthlyBudget,
  transactions,
  categories,
  onOpenAdd,
  onEditTx,
  onOpenBudget,
}: HomePageProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const monthTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(monthKey)),
    [transactions, monthKey],
  );

  const summary = useMemo(
    () => summarizeMonth(transactions, monthKey),
    [transactions, monthKey],
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return monthTransactions;
    return monthTransactions.filter((tx) => {
      const cat = categoryMap.get(tx.categoryId);
      return (
        tx.note.toLowerCase().includes(q) ||
        (cat?.name.toLowerCase().includes(q) ?? false) ||
        String(tx.amount).includes(q)
      );
    });
  }, [monthTransactions, keyword, categoryMap]);

  const dayGroups = useMemo(() => groupTransactionsByDay(filtered), [filtered]);

  return (
    <div className="px-4 pt-3 pb-28">
      {/* 清爽顶栏：无任何广告或好评弹窗，360px 窄屏也不截断不换行 */}
      <header className="flex items-center justify-between gap-2 h-11">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-[10px] bg-[#45AC8E] text-white flex items-center justify-center shadow-[0_3px_10px_rgba(69,172,142,0.28)] shrink-0">
            <BookOpen className="w-[17px] h-[17px]" strokeWidth={2.1} />
          </span>
          <h1 className="text-[17px] font-semibold text-[#1D2B27] tracking-tight whitespace-nowrap">
            {ledgerName}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center rounded-full bg-white border border-[#E6EFEA] px-0.5 py-0.5 text-[12px] text-[#455C55] shadow-[0_1px_6px_rgba(30,70,58,0.04)]">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
              aria-label="上一个月"
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#EEF6F3] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 font-medium tabular-nums whitespace-nowrap">
              {monthKey.replace('-', '.')}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
              aria-label="下一个月"
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#EEF6F3] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              if (searchOpen) setKeyword('');
            }}
            aria-label="搜索账单"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              searchOpen
                ? 'bg-[#45AC8E] text-white'
                : 'text-[#45AC8E] hover:bg-[#E9F5F1]'
            }`}
          >
            {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
          </button>
        </div>
      </header>

      {/* 可折叠搜索条 */}
      {searchOpen && (
        <div className="mt-2.5 flex items-center gap-2 px-3.5 h-10 rounded-[14px] bg-white border border-[#E2EEEA] shadow-[0_2px_10px_rgba(30,70,58,0.04)]">
          <Search className="w-4 h-4 text-[#8DA09A] shrink-0" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索分类、备注或金额..."
            autoFocus
            className="flex-1 bg-transparent text-[13px] text-[#1F2D29] placeholder:text-[#9AA9A4] outline-none"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              aria-label="清空搜索词"
              className="text-[#8DA09A] hover:text-[#4D635D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* 核心薄荷绿植物插画汇总卡片 */}
      <div className="mt-3.5">
        <MintHeroCard
          income={summary.income}
          expense={summary.expense}
          balance={summary.balance}
          monthlyBudget={monthlyBudget}
          onEditBudget={onOpenBudget}
        />
      </div>

      {/* 全宽清新记账主按钮（精准呼应参考截图） */}
      <button
        type="button"
        onClick={onOpenAdd}
        className="mt-3.5 w-full h-[50px] rounded-[16px] text-white text-[15px] font-medium flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(69,172,142,0.28)] active:scale-[0.985] transition cursor-pointer"
        style={{
          background: 'linear-gradient(90deg, #52B69A 0%, #3FA688 100%)',
        }}
      >
        <PlusSquare className="w-[18px] h-[18px]" strokeWidth={2} />
        <span>添加一条新记账</span>
      </button>

      {/* 按日分组流水明细 */}
      <section aria-label="每日账单流水" className="mt-5 space-y-4">
        {dayGroups.length === 0 ? (
          <div className="rounded-[22px] bg-white px-6 py-11 text-center shadow-[0_2px_14px_rgba(30,65,55,0.04)]">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#EAF7F2] text-[#45AC8E] flex items-center justify-center">
              <Sparkles className="w-7 h-7" strokeWidth={1.7} />
            </div>
            <p className="mt-3.5 text-[15px] font-medium text-[#2A3C36]">
              {keyword ? '没有找到匹配的账单' : '本月还没有记账记录'}
            </p>
            <p className="mt-1 text-[12px] text-[#8A9D97]">
              {keyword
                ? '换个关键词试试，或清空搜索框查看全部'
                : '点上方「添加一条新记账」记下第一笔吧'}
            </p>
          </div>
        ) : (
          dayGroups.map((group) => (
            <div key={group.date}>
              {/* 日期与当日收支小计 */}
              <div className="flex items-baseline justify-between px-1 mb-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-[14px] font-semibold text-[#1F2D29]">
                    {group.label}
                  </span>
                  <span className="text-[12px] text-[#899B95]">{group.weekday}</span>
                </div>
                <div className="flex items-center gap-3 text-[12px] tabular-nums">
                  <span className="text-[#899B95]">
                    收{' '}
                    <span className="text-[#35A585] font-medium">
                      {formatMoney(group.income)}
                    </span>
                  </span>
                  <span className="text-[#899B95]">
                    支{' '}
                    <span className="text-[#DF6259] font-medium">
                      {formatMoney(group.expense)}
                    </span>
                  </span>
                </div>
              </div>

              {/* 当日流水白色圆角卡 */}
              <div className="rounded-[18px] bg-white shadow-[0_2px_14px_rgba(28,64,53,0.045)] border border-[#EFF4F2] divide-y divide-[#F2F6F4] overflow-hidden">
                {group.items.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  const channelMeta = CHANNEL_META[tx.source];
                  const isExp = tx.type === 'expense';
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onEditTx(tx)}
                      className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-[#FAFDFC] active:bg-[#F2F8F6] transition cursor-pointer"
                    >
                      <span className="w-10 h-10 rounded-[14px] bg-[#F4F8F6] text-[#22332E] flex items-center justify-center shrink-0">
                        <CategoryIcon
                          name={cat?.icon ?? 'sparkles'}
                          className="w-[20px] h-[20px]"
                          strokeWidth={1.75}
                        />
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[14.5px] font-medium text-[#1F2D29] truncate">
                            {cat?.name ?? '其他'}
                          </span>
                          {tx.source !== 'manual' && (
                            <span
                              className={`px-1.5 py-[1px] rounded-[5px] text-[10px] font-medium shrink-0 ${channelMeta.badgeBg} ${channelMeta.badgeText}`}
                            >
                              {channelMeta.shortLabel}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#8E9F9A] truncate">
                          {tx.note || `${tx.time} · ${channelMeta.label}`}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-[16px] font-semibold tabular-nums ${
                            isExp ? 'text-[#DF6259]' : 'text-[#34A585]'
                          }`}
                        >
                          {isExp ? '-' : '+'}
                          {formatMoney(tx.amount)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
