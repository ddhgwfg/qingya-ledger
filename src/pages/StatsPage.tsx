import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types/ledger';
import {
  buildCategoryStats,
  buildTrendSeries,
  formatMoney,
  formatMonthLabel,
  roundMoney,
  shiftMonthKey,
} from '../utils/format';
import { CategoryIcon } from '../components/CategoryIcon';

interface StatsPageProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  transactions: Transaction[];
  categories: Category[];
  onEditTx: (tx: Transaction) => void;
}

export function StatsPage({
  monthKey,
  onChangeMonth,
  transactions,
  categories,
  onEditTx,
}: StatsPageProps) {
  const [period, setPeriod] = useState<'month' | 'week'>('month');
  const [type, setType] = useState<TransactionType>('expense');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  const trend = useMemo(
    () => buildTrendSeries(transactions, monthKey, period, type),
    [transactions, monthKey, period, type],
  );

  const periodTransactions = useMemo(() => {
    if (period === 'week') {
      const dateSet = new Set(trend.map((p) => p.dateKey));
      return transactions.filter((tx) => dateSet.has(tx.date));
    }
    return transactions.filter((tx) => tx.date.startsWith(monthKey));
  }, [transactions, monthKey, period, trend]);

  const catStats = useMemo(
    () => buildCategoryStats(periodTransactions, categories, type),
    [periodTransactions, categories, type],
  );

  const activeDays = trend.filter((p) => p.amount > 0).length;
  const avgPerDay =
    trend.length > 0 ? roundMoney(catStats.total / trend.length) : 0;

  // 计算趋势折线坐标
  const maxTrend = Math.max(...trend.map((p) => p.amount), 10);
  const svgW = 330;
  const svgH = 128;
  const padX = 14;
  const padY = 16;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const coords = trend.map((pt, idx) => {
    const x =
      trend.length <= 1
        ? padX + plotW / 2
        : padX + (idx / (trend.length - 1)) * plotW;
    const y = padY + plotH - (pt.amount / maxTrend) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  const highlightedPoint =
    selectedPointIdx !== null && coords[selectedPointIdx]
      ? coords[selectedPointIdx]
      : coords.reduce(
          (best, curr) => (curr.amount > (best?.amount ?? -1) ? curr : best),
          coords[0],
        );

  // 环形图圆弧计算
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  let runningOffset = 0;
  const ringSegments = catStats.list.map((item) => {
    const segLen = (item.percent / 100) * ringCircumference;
    const seg = {
      id: item.category.id,
      color: item.category.color,
      dashArray: `${Math.max(segLen - 2, 0)} ${ringCircumference}`,
      dashOffset: -runningOffset,
    };
    runningOffset += segLen;
    return seg;
  });

  const accentStroke = type === 'expense' ? '#45AC8E' : '#35A888';

  return (
    <div className="px-4 pt-3 pb-28">
      {/* 顶栏 */}
      <header className="flex items-center justify-between h-11">
        <h1 className="text-[18px] font-semibold text-[#1D2B27]">收支统计</h1>
        <div className="inline-flex p-1 rounded-full bg-white border border-[#E6EFEA]">
          {(['expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setSelectedPointIdx(null);
                setExpandedCatId(null);
              }}
              className={`px-3.5 py-1 rounded-full text-[12px] font-medium transition cursor-pointer ${
                type === t
                  ? 'bg-[#45AC8E] text-white shadow-[0_2px_8px_rgba(69,172,142,0.28)]'
                  : 'text-[#6D817B]'
              }`}
            >
              {t === 'expense' ? '支出' : '收入'}
            </button>
          ))}
        </div>
      </header>

      {/* 月/周切换 + 月份选择 */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="inline-flex p-0.5 rounded-[12px] bg-[#EBF3F0]">
          {(['month', 'week'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPeriod(p);
                setSelectedPointIdx(null);
              }}
              className={`px-3.5 py-1.5 rounded-[10px] text-[12px] font-medium transition cursor-pointer ${
                period === p
                  ? 'bg-white text-[#233530] shadow-[0_1px_5px_rgba(25,60,50,0.08)]'
                  : 'text-[#6E827C]'
              }`}
            >
              {p === 'month' ? '按月' : '近7天'}
            </button>
          ))}
        </div>

        {period === 'month' ? (
          <div className="inline-flex items-center rounded-full bg-white border border-[#E6EFEA] px-1 py-0.5 text-[12px] text-[#354B44]">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
              aria-label="上个月"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#EFF7F4] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 font-semibold tabular-nums">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
              aria-label="下个月"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#EFF7F4] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-[12px] text-[#7D908A]">最近 7 天实时走势</span>
        )}
      </div>

      {/* 汇总卡 + 折线趋势图 */}
      <section className="mt-3.5 rounded-[22px] bg-white p-4 shadow-[0_4px_18px_rgba(30,65,55,0.05)] border border-[#EFF4F2]">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[12px] text-[#7D918B]">
              {period === 'month' ? '本月' : '近 7 天'}总
              {type === 'expense' ? '支出' : '收入'}
            </div>
            <div className="mt-0.5 text-[28px] font-semibold text-[#1E2E29] tabular-nums">
              ¥{formatMoney(catStats.total)}
            </div>
          </div>
          <div className="text-right text-[11px] text-[#7D918B] tabular-nums space-y-0.5">
            <div>日均 ¥{formatMoney(avgPerDay)}</div>
            <div>有账 {activeDays} 天</div>
          </div>
        </div>

        {/* 趋势图 */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-[#839690] mb-1">
            <span>每日走势（点选节点看明细）</span>
            {highlightedPoint && (
              <span className="font-medium text-[#2E8C71] tabular-nums">
                {highlightedPoint.label} · ¥{formatMoney(highlightedPoint.amount)}
              </span>
            )}
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[132px] overflow-visible"
            role="img"
            aria-label="收支每日趋势折线图"
          >
            <defs>
              <linearGradient id="mintAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#45AC8E" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#45AC8E" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* 柔虚线辅助线 */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padY + plotH * ratio;
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={svgW - padX}
                  y1={y}
                  y2={y}
                  stroke="#ECF2F0"
                  strokeDasharray="3 3"
                />
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#mintAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={accentStroke}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((pt, idx) => {
              const isSelected = highlightedPoint?.dateKey === pt.dateKey;
              if (pt.amount <= 0 && !isSelected && period === 'month') return null;
              return (
                <g
                  key={pt.dateKey}
                  onClick={() => setSelectedPointIdx(idx)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? '4.5' : '3'}
                    fill={isSelected ? '#FFFFFF' : accentStroke}
                    stroke={accentStroke}
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                  />
                </g>
              );
            })}
          </svg>
          <div className="flex justify-between text-[10px] text-[#95A6A0] px-2 tabular-nums">
            <span>{trend[0]?.label}</span>
            <span>{trend[Math.floor(trend.length / 2)]?.label}</span>
            <span>{trend[trend.length - 1]?.label}</span>
          </div>
        </div>
      </section>

      {/* 分类占比环形图 + 排行 */}
      <section className="mt-4 rounded-[22px] bg-white p-4 shadow-[0_4px_18px_rgba(30,65,55,0.05)] border border-[#EFF4F2]">
        <h2 className="text-[15px] font-semibold text-[#1F2D29]">分类占比</h2>

        {catStats.list.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-[#8B9E98]">
            当前时间段暂无{type === 'expense' ? '支出' : '收入'}数据
          </div>
        ) : (
          <>
            <div className="mt-3 flex items-center gap-4">
              <div className="relative w-[112px] h-[112px] shrink-0">
                <svg
                  viewBox="0 0 112 112"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="分类占比环形图"
                >
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="#F0F5F3"
                    strokeWidth="14"
                  />
                  {ringSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-[#859892]">分类数</span>
                  <span className="text-[16px] font-semibold text-[#1F2D29] tabular-nums">
                    {catStats.list.length}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                {catStats.list.slice(0, 4).map((item) => (
                  <div
                    key={item.category.id}
                    className="flex items-center justify-between text-[12px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.category.color }}
                      />
                      <span className="text-[#334640] truncate">
                        {item.category.name}
                      </span>
                    </div>
                    <span className="text-[#6F847E] font-medium tabular-nums ml-2">
                      {item.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 分类排行明细（点击可下钻展开） */}
            <div className="mt-5 space-y-2.5">
              {catStats.list.map((item) => {
                const expanded = expandedCatId === item.category.id;
                return (
                  <div
                    key={item.category.id}
                    className="rounded-[15px] bg-[#F8FBFA] border border-[#EEF4F1] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCatId(expanded ? null : item.category.id)
                      }
                      className="w-full px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="w-9 h-9 rounded-[11px] flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: item.category.color }}
                      >
                        <CategoryIcon
                          name={item.category.icon}
                          className="w-[17px] h-[17px]"
                        />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-medium text-[#1F2D29] truncate">
                            {item.category.name}
                            <span className="ml-1.5 text-[11px] font-normal text-[#8A9C96]">
                              {item.count} 笔
                            </span>
                          </span>
                          <span className="text-[14px] font-semibold text-[#1F2D29] tabular-nums shrink-0">
                            ¥{formatMoney(item.total)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8F0ED] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(item.percent, 3)}%`,
                              backgroundColor: item.category.color,
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-[#8DA09A] shrink-0">
                        {expanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {expanded && (
                      <div className="px-3.5 pb-2.5 pt-1 border-t border-[#EDF3F0] space-y-1.5">
                        {item.items.map((tx) => (
                          <button
                            key={tx.id}
                            type="button"
                            onClick={() => onEditTx(tx)}
                            className="w-full py-1.5 px-2 rounded-[10px] hover:bg-white flex items-center justify-between text-[12px] cursor-pointer"
                          >
                            <span className="text-[#566A64] truncate">
                              {tx.date.slice(5)} · {tx.note || item.category.name}
                            </span>
                            <span className="font-medium text-[#2A3B36] tabular-nums ml-2 shrink-0">
                              ¥{formatMoney(tx.amount)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
