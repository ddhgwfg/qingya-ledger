import { useState } from 'react';
import { CalendarDays, Home, PieChart, Smile } from 'lucide-react';
import type { ActiveTab, Transaction } from './types/ledger';
import { getCurrentMonthKey } from './utils/format';
import { useLedgerStore } from './hooks/useLedgerStore';
import { AutoBookOverlay } from './components/AutoBookOverlay';
import { BudgetModal } from './components/BudgetModal';
import { RecordSheet } from './components/RecordSheet';
import { CalendarPage } from './pages/CalendarPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { StatsPage } from './pages/StatsPage';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'calendar', label: '日历', icon: CalendarDays },
  { id: 'stats', label: '统计', icon: PieChart },
  { id: 'profile', label: '我的', icon: Smile },
];

export default function App() {
  const store = useLedgerStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordInitialDate, setRecordInitialDate] = useState<string | undefined>(
    undefined,
  );
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  const openNewRecord = (dateStr?: string) => {
    setEditingTx(null);
    setRecordInitialDate(dateStr);
    setRecordOpen(true);
  };

  const openEditRecord = (tx: Transaction) => {
    setEditingTx(tx);
    setRecordInitialDate(undefined);
    setRecordOpen(true);
  };

  const handleSaveRecord = (payload: {
    id?: string;
    type: 'expense' | 'income';
    amount: number;
    categoryId: string;
    note: string;
    date: string;
    time: string;
  }) => {
    if (payload.id && editingTx) {
      store.updateTransaction({
        ...editingTx,
        type: payload.type,
        amount: payload.amount,
        categoryId: payload.categoryId,
        note: payload.note,
        date: payload.date,
        time: payload.time,
      });
      store.showToast('账单已更新');
    } else {
      store.addTransaction({
        type: payload.type,
        amount: payload.amount,
        categoryId: payload.categoryId,
        note: payload.note,
        date: payload.date,
        time: payload.time,
        source: 'manual',
      });
      store.showToast('已记下一笔');
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#EAF1EE] sm:py-6 flex justify-center">
      {/* 手机竖屏自适应容器：桌面预览呈现真实手机比例，真机满屏贴合 */}
      <div className="relative w-full max-w-[420px] min-h-dvh sm:min-h-[820px] sm:max-h-[900px] sm:rounded-[34px] bg-[#F5F8F7] sm:shadow-[0_24px_70px_rgba(24,62,50,0.14)] sm:border sm:border-white/90 flex flex-col overflow-hidden">
        {/* 顶部轻提示胶囊（静默入账支持一键撤销） */}
        {store.toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed sm:absolute top-4 left-1/2 -translate-x-1/2 z-40 max-w-[360px] w-[calc(100%-32px)] flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#1F352E]/92 text-white text-[13px] shadow-[0_8px_24px_rgba(18,45,36,0.24)] backdrop-blur-md animate-pop-in"
          >
            <span className="truncate">{store.toast.message}</span>
            {store.toast.undoTxId && (
              <button
                type="button"
                onClick={() => {
                  if (store.toast?.undoTxId) {
                    store.deleteTransaction(store.toast.undoTxId);
                  }
                  store.dismissToast();
                }}
                className="text-[#8CE6CB] font-semibold shrink-0 cursor-pointer hover:underline"
              >
                撤销
              </button>
            )}
          </div>
        )}

        {/* 主内容滚动区 */}
        <main className="flex-1 overflow-y-auto no-scrollbar pt-[env(safe-area-inset-top)]">
          {activeTab === 'home' && (
            <HomePage
              ledgerName={store.state.ledgerName}
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              monthlyBudget={store.state.monthlyBudget}
              transactions={store.state.transactions}
              categories={store.state.categories}
              onOpenAdd={() => openNewRecord()}
              onEditTx={openEditRecord}
              onOpenBudget={() => setBudgetOpen(true)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarPage
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              transactions={store.state.transactions}
              categories={store.state.categories}
              onAddForDate={(dateStr) => openNewRecord(dateStr)}
              onEditTx={openEditRecord}
            />
          )}

          {activeTab === 'stats' && (
            <StatsPage
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              transactions={store.state.transactions}
              categories={store.state.categories}
              onEditTx={openEditRecord}
            />
          )}

          {activeTab === 'profile' && (
            <ProfilePage
              monthlyBudget={store.state.monthlyBudget}
              autoBook={store.state.autoBook}
              nativeDiagnostics={store.nativeDiagnostics}
              categories={store.state.categories}
              merchantRules={store.state.merchantRules}
              txCount={store.state.transactions.length}
              onUpdateAutoBook={store.updateAutoBook}
              onAddRule={store.addMerchantRule}
              onRemoveRule={store.removeMerchantRule}
              onOpenBudget={() => setBudgetOpen(true)}
              onClearAll={store.clearAllTransactions}
              onRestoreSamples={store.restoreSampleTransactions}
            />
          )}
        </main>

        {/* 底部悬浮圆角 4 栏胶囊导航（呼应参考截图风格） */}
        <nav
          aria-label="主导航栏"
          className="fixed sm:absolute bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-32px)] max-w-[388px] rounded-[28px] bg-white/94 backdrop-blur-md shadow-[0_8px_30px_rgba(24,68,55,0.11)] border border-white px-2 py-1.5"
        >
          <div className="grid grid-cols-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[20px] transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#45AC8E]/50"
                >
                  <span
                    className={`w-9 h-7 rounded-full flex items-center justify-center transition ${
                      active
                        ? 'bg-[#E4F6F0] text-[#3AA486]'
                        : 'text-[#6A7D77]'
                    }`}
                  >
                    <Icon
                      className="w-[20px] h-[20px]"
                      strokeWidth={active ? 2.2 : 1.8}
                    />
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      active ? 'text-[#359F81]' : 'text-[#6A7D77]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* 记账 / 编辑抽屉 */}
        <RecordSheet
          open={recordOpen}
          onClose={() => setRecordOpen(false)}
          categories={store.state.categories}
          initialDate={recordInitialDate}
          editingTx={editingTx}
          onSave={handleSaveRecord}
          onDelete={store.deleteTransaction}
        />

        {/* 月预算设置弹窗 */}
        <BudgetModal
          open={budgetOpen}
          currentBudget={store.state.monthlyBudget}
          onClose={() => setBudgetOpen(false)}
          onSave={store.setMonthlyBudget}
        />

        {/* 自动记账悬浮轻确认卡片 */}
        <AutoBookOverlay
          record={store.pendingAuto}
          categories={store.state.categories}
          onConfirm={store.confirmPendingAuto}
          onDismiss={store.dismissPendingAuto}
        />
      </div>
    </div>
  );
}
