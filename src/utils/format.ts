import type { Category, Transaction, TransactionType } from '../types/ledger';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number): string {
  return roundMoney(value).toFixed(2);
}

export function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNowTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  return `${yStr}年${Number(mStr)}月`;
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function formatDateHeader(dateStr: string): { label: string; weekday: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    label: `${m}月${d}日`,
    weekday: WEEKDAYS[dt.getDay()] ?? '',
  };
}

export interface DayGroup {
  date: string;
  label: string;
  weekday: string;
  income: number;
  expense: number;
  items: Transaction[];
}

export function groupTransactionsByDay(transactions: Transaction[]): DayGroup[] {
  const map = new Map<string, Transaction[]>();
  const sorted = [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    if (a.time !== b.time) return b.time.localeCompare(a.time);
    return b.createdAt - a.createdAt;
  });

  for (const tx of sorted) {
    const list = map.get(tx.date) ?? [];
    list.push(tx);
    map.set(tx.date, list);
  }

  return Array.from(map.entries()).map(([date, items]) => {
    let income = 0;
    let expense = 0;
    for (const item of items) {
      if (item.type === 'income') income += item.amount;
      else expense += item.amount;
    }
    const { label, weekday } = formatDateHeader(date);
    return {
      date,
      label,
      weekday,
      income: roundMoney(income),
      expense: roundMoney(expense),
      items,
    };
  });
}

export function summarizeMonth(transactions: Transaction[], monthKey: string) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (!tx.date.startsWith(monthKey)) continue;
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;
  }
  const rIncome = roundMoney(income);
  const rExpense = roundMoney(expense);
  return {
    income: rIncome,
    expense: rExpense,
    balance: roundMoney(rIncome - rExpense),
  };
}

export interface CalendarCell {
  dateStr: string;
  day: number;
  inCurrentMonth: boolean;
  income: number;
  expense: number;
  count: number;
}

export function buildCalendarMatrix(
  monthKey: string,
  transactions: Transaction[],
): CalendarCell[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  // 周一作为第一列 (0=周一 .. 6=周日)
  const startOffset = (firstDay.getDay() + 6) % 7;

  const dailyTotals = new Map<string, { income: number; expense: number; count: number }>();
  for (const tx of transactions) {
    if (!tx.date.startsWith(monthKey)) continue;
    const prev = dailyTotals.get(tx.date) ?? { income: 0, expense: 0, count: 0 };
    if (tx.type === 'income') prev.income = roundMoney(prev.income + tx.amount);
    else prev.expense = roundMoney(prev.expense + tx.amount);
    prev.count += 1;
    dailyTotals.set(tx.date, prev);
  }

  const cells: CalendarCell[] = [];
  const prevMonthDays = new Date(y, m - 1, 0).getDate();

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const prevDate = new Date(y, m - 2, day);
    const dateStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ dateStr, day, inCurrentMonth: false, income: 0, expense: 0, count: 0 });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const totals = dailyTotals.get(dateStr) ?? { income: 0, expense: 0, count: 0 };
    cells.push({
      dateStr,
      day,
      inCurrentMonth: true,
      income: totals.income,
      expense: totals.expense,
      count: totals.count,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const fillCount = 7 - remainder;
    for (let day = 1; day <= fillCount; day++) {
      const nextDate = new Date(y, m, day);
      const dateStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ dateStr, day, inCurrentMonth: false, income: 0, expense: 0, count: 0 });
    }
  }

  return cells;
}

export interface CategoryStatItem {
  category: Category;
  total: number;
  percent: number;
  count: number;
  items: Transaction[];
}

export function buildCategoryStats(
  transactions: Transaction[],
  categories: Category[],
  type: TransactionType,
): { total: number; list: CategoryStatItem[] } {
  const filtered = transactions.filter((t) => t.type === type);
  const total = roundMoney(filtered.reduce((acc, item) => acc + item.amount, 0));
  const map = new Map<string, Transaction[]>();

  for (const tx of filtered) {
    const arr = map.get(tx.categoryId) ?? [];
    arr.push(tx);
    map.set(tx.categoryId, arr);
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const fallback: Category = {
    id: 'unknown',
    name: type === 'expense' ? '其他支出' : '其他收入',
    type,
    icon: 'sparkles',
    color: '#7D918B',
  };

  const list: CategoryStatItem[] = Array.from(map.entries())
    .map(([categoryId, items]) => {
      const sum = roundMoney(items.reduce((acc, tx) => acc + tx.amount, 0));
      return {
        category: catMap.get(categoryId) ?? fallback,
        total: sum,
        percent: total > 0 ? Math.round((sum / total) * 1000) / 10 : 0,
        count: items.length,
        items: items.sort((a, b) => b.date.localeCompare(a.date)),
      };
    })
    .sort((a, b) => b.total - a.total);

  return { total, list };
}

export interface TrendPoint {
  label: string;
  dateKey: string;
  amount: number;
}

export function buildTrendSeries(
  transactions: Transaction[],
  monthKey: string,
  period: 'month' | 'week',
  type: TransactionType,
): TrendPoint[] {
  if (period === 'week') {
    const today = new Date();
    const points: TrendPoint[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const amount = roundMoney(
        transactions
          .filter((tx) => tx.type === type && tx.date === dateStr)
          .reduce((acc, tx) => acc + tx.amount, 0),
      );
      points.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        dateKey: dateStr,
        amount,
      });
    }
    return points;
  }

  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const dailyMap = new Map<number, number>();
  for (const tx of transactions) {
    if (tx.type !== type || !tx.date.startsWith(monthKey)) continue;
    const day = Number(tx.date.slice(8, 10));
    dailyMap.set(day, roundMoney((dailyMap.get(day) ?? 0) + tx.amount));
  }

  const points: TrendPoint[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    points.push({
      label: `${day}日`,
      dateKey: `${monthKey}-${String(day).padStart(2, '0')}`,
      amount: dailyMap.get(day) ?? 0,
    });
  }
  return points;
}

/** 轻量安全算术表达式求值（仅支持数字、小数点、加、减），用于记账键盘 */
export function evaluateMoneyExpression(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned || !/^[0-9.+-]+$/.test(cleaned)) return null;
  const tokens = cleaned.match(/[+-]?[0-9]*\.?[0-9]+/g);
  if (!tokens) return null;
  let sum = 0;
  for (const token of tokens) {
    const num = Number(token);
    if (!Number.isFinite(num)) return null;
    sum += num;
  }
  const rounded = roundMoney(sum);
  if (rounded <= 0 || rounded > 9999999.99) return null;
  return rounded;
}
