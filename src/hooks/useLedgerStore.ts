import { useCallback, useEffect, useState } from 'react';
import {
  createSampleTransactions,
  DEFAULT_AUTO_BOOK_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_MERCHANT_RULES,
} from '../data/defaults';
import type {
  AutoBookSettings,
  Category,
  LedgerState,
  PendingAutoRecord,
  Transaction,
} from '../types/ledger';
import {
  consumePendingNativeSignals,
  fetchNativePermissions,
  isAndroidNative,
  subscribeNativeLifecycleAndSignals,
  syncNativeAutoBookConfig,
  type NativeDiagnostics,
} from '../native/autoBookBridge';
import { parsePaymentSignal, type RawPaymentSignal } from '../utils/autoBookParser';
import { getNowTimeStr, getTodayStr, roundMoney } from '../utils/format';

const STORAGE_KEY = 'qingya_ledger_local_v1';

export interface ToastNotice {
  id: string;
  message: string;
  undoTxId?: string;
}

function loadInitialState(): LedgerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LedgerState>;
      if (Array.isArray(parsed.transactions) && Array.isArray(parsed.categories)) {
        return {
          ledgerName: parsed.ledgerName || '日常账本',
          monthlyBudget:
            typeof parsed.monthlyBudget === 'number' ? parsed.monthlyBudget : null,
          transactions: parsed.transactions,
          categories:
            parsed.categories.length > 0 ? parsed.categories : DEFAULT_CATEGORIES,
          merchantRules: Array.isArray(parsed.merchantRules)
            ? parsed.merchantRules
            : DEFAULT_MERCHANT_RULES,
          autoBook: {
            ...DEFAULT_AUTO_BOOK_SETTINGS,
            ...(parsed.autoBook ?? {}),
            channels: {
              ...DEFAULT_AUTO_BOOK_SETTINGS.channels,
              ...(parsed.autoBook?.channels ?? {}),
            },
            permissions: {
              ...DEFAULT_AUTO_BOOK_SETTINGS.permissions,
              ...(parsed.autoBook?.permissions ?? {}),
            },
          },
        };
      }
    }
  } catch {
    // 忽略损坏的本地缓存并回退初始数据
  }

  return {
    ledgerName: '日常账本',
    monthlyBudget: null,
    transactions: createSampleTransactions(),
    categories: DEFAULT_CATEGORIES,
    merchantRules: DEFAULT_MERCHANT_RULES,
    autoBook: DEFAULT_AUTO_BOOK_SETTINGS,
  };
}

export function useLedgerStore() {
  const [state, setState] = useState<LedgerState>(loadInitialState);
  const [pendingAutoQueue, setPendingAutoQueue] = useState<PendingAutoRecord[]>([]);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [nativeDiagnostics, setNativeDiagnostics] = useState<NativeDiagnostics>({
    notificationServiceBound: false,
    accessibilityServiceBound: false,
    lastCaptureSummary: '',
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 存储满时静默兜底
    }
  }, [state]);

  // 将自动记账开关与监听渠道同步到安卓原生层（供后台服务读取）
  useEffect(() => {
    void syncNativeAutoBookConfig(state.autoBook);
  }, [state.autoBook.enabled, state.autoBook.mode, state.autoBook.channels]);

  const showToast = useCallback((message: string, undoTxId?: string) => {
    const id = `toast-${Date.now()}`;
    setToast({ id, message, undoTxId });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
  }, []);

  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const created: Transaction = {
        ...input,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        amount: roundMoney(input.amount),
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions],
      }));
      return created;
    },
    [],
  );

  const updateTransaction = useCallback((updated: Transaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) =>
        tx.id === updated.id ? { ...updated, amount: roundMoney(updated.amount) } : tx,
      ),
    }));
  }, []);

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));
      showToast('已删除该笔记录');
    },
    [showToast],
  );

  const setMonthlyBudget = useCallback(
    (budget: number | null) => {
      setState((prev) => ({
        ...prev,
        monthlyBudget: budget !== null && budget > 0 ? roundMoney(budget) : null,
      }));
      showToast(budget ? `月预算已设为 ¥${budget.toFixed(2)}` : '已清除月预算');
    },
    [showToast],
  );

  const setLedgerName = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({ ...prev, ledgerName: trimmed.slice(0, 12) }));
  }, []);

  const updateAutoBook = useCallback(
    (updater: (prev: AutoBookSettings) => AutoBookSettings) => {
      setState((prev) => ({
        ...prev,
        autoBook: updater(prev.autoBook),
      }));
    },
    [],
  );

  const addMerchantRule = useCallback(
    (keyword: string, categoryId: string) => {
      const cleaned = keyword.trim();
      if (!cleaned) return false;
      setState((prev) => ({
        ...prev,
        merchantRules: [
          {
            id: `rule-${Date.now()}`,
            keyword: cleaned.slice(0, 16),
            categoryId,
          },
          ...prev.merchantRules,
        ],
      }));
      showToast(`已添加关键词「${cleaned}」`);
      return true;
    },
    [showToast],
  );

  const removeMerchantRule = useCallback((ruleId: string) => {
    setState((prev) => ({
      ...prev,
      merchantRules: prev.merchantRules.filter((r) => r.id !== ruleId),
    }));
  }, []);

  const addCategory = useCallback(
    (cat: Omit<Category, 'id'>) => {
      const cleaned = cat.name.trim();
      if (!cleaned) return;
      setState((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          { ...cat, id: `cat-${Date.now()}`, name: cleaned.slice(0, 8) },
        ],
      }));
      showToast(`已新增分类「${cleaned}」`);
    },
    [showToast],
  );

  const triggerPaymentSignal = useCallback(
    (signal: RawPaymentSignal) => {
      if (!state.autoBook.enabled) {
        showToast('自动记账总开关未开启');
        return false;
      }
      if (!state.autoBook.channels[signal.channel]) {
        showToast('该支付渠道监听已在设置中关闭');
        return false;
      }
      const parsed = parsePaymentSignal(signal, state.merchantRules);
      if (!parsed) {
        showToast('未能从该条文案中识别出有效金额');
        return false;
      }

      if (state.autoBook.mode === 'silent' || signal.autoConfirmed) {
        const tx = addTransaction({
          type: parsed.type,
          amount: parsed.amount,
          categoryId: parsed.categoryId,
          note: parsed.merchant,
          date: getTodayStr(),
          time: getNowTimeStr(),
          source: parsed.channel,
        });
        const cat = state.categories.find((c) => c.id === parsed.categoryId);
        const sign = parsed.type === 'expense' ? '-' : '+';
        showToast(
          `已自动入账 · ${cat?.name ?? '其他'} ${sign}${parsed.amount.toFixed(2)}`,
          tx.id,
        );
      } else {
        setPendingAutoQueue((prev) => [...prev, parsed]);
      }
      return true;
    },
    [state.autoBook, state.categories, state.merchantRules, addTransaction, showToast],
  );

  const confirmPendingAuto = useCallback(
    (
      pendingId: string,
      overrides: {
        amount: number;
        categoryId: string;
        note: string;
        type: 'expense' | 'income';
      },
    ) => {
      const item = pendingAutoQueue.find((p) => p.id === pendingId);
      if (!item) return;
      addTransaction({
        type: overrides.type,
        amount: overrides.amount,
        categoryId: overrides.categoryId,
        note: overrides.note.trim() || item.merchant,
        date: getTodayStr(),
        time: getNowTimeStr(),
        source: item.channel,
      });
      setPendingAutoQueue((prev) => prev.filter((p) => p.id !== pendingId));
      showToast(`已入账 ¥${overrides.amount.toFixed(2)}`);
    },
    [pendingAutoQueue, addTransaction, showToast],
  );

  const dismissPendingAuto = useCallback((pendingId: string) => {
    setPendingAutoQueue((prev) => prev.filter((p) => p.id !== pendingId));
  }, []);

  const clearAllTransactions = useCallback(() => {
    setState((prev) => ({ ...prev, transactions: [] }));
    showToast('已清空所有账单，可体验干净空态');
  }, [showToast]);

  const restoreSampleTransactions = useCallback(() => {
    setState((prev) => ({ ...prev, transactions: createSampleTransactions() }));
    showToast('已恢复体验示例账单');
  }, [showToast]);

  // 安卓原生端：启动及切回前台时，自动刷新真实系统权限状态并消费后台缓存的自动记账队列
  useEffect(() => {
    if (!isAndroidNative()) return;

    const refreshNativeState = async () => {
      const perms = await fetchNativePermissions();
      if (perms) {
        setState((prev) => ({
          ...prev,
          autoBook: {
            ...prev.autoBook,
            permissions: {
              notificationListener: perms.notificationListener,
              accessibilityService: perms.accessibilityService,
              overlayWindow: perms.overlayWindow,
              batteryOptimizationIgnored: perms.batteryOptimizationIgnored,
            },
          },
        }));
        setNativeDiagnostics({
          notificationServiceBound: Boolean(perms.notificationServiceBound),
          accessibilityServiceBound: Boolean(perms.accessibilityServiceBound),
          lastCaptureSummary: perms.lastCaptureSummary ?? '',
        });
      }
      const queued = await consumePendingNativeSignals();
      for (const sig of queued) {
        triggerPaymentSignal(sig);
      }
    };

    void refreshNativeState();

    let unsubscribe = () => {};
    void subscribeNativeLifecycleAndSignals(() => {
      void refreshNativeState();
    }).then((fn) => {
      unsubscribe = fn;
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshNativeState();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [triggerPaymentSignal]);

  return {
    state,
    nativeDiagnostics,
    pendingAuto: pendingAutoQueue[0] ?? null,
    toast,
    dismissToast: () => setToast(null),
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthlyBudget,
    setLedgerName,
    updateAutoBook,
    addMerchantRule,
    removeMerchantRule,
    addCategory,
    triggerPaymentSignal,
    confirmPendingAuto,
    dismissPendingAuto,
    clearAllTransactions,
    restoreSampleTransactions,
    showToast,
  };
}
