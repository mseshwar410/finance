import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { configureApiClient } from '../services/api/apiClient';

const INITIAL_DASHBOARD = {
  todayTarget: 0,
  todayCollected: 0,
  cashBalance: 0,
  upiBalance: 0,
  activeLoans: 0,
  overdueCount: 0,
};

const useAppStore = create(
  persist(
    (set, get) => ({
      // ─── Auth ───────────────────────────────────────────────────────────────────
      token: null,
      user: null,
      clientId: null,
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
      biometricsEnabled: false,
      savedCredentials: null,

      setApiUrl: (url) => set({ apiUrl: url }),
      setBiometricsEnabled: (enabled) => set({ biometricsEnabled: enabled }),
      setSavedCredentials: (savedCredentials) => set({ savedCredentials }),

  setToken: (token) => {
    const { apiUrl } = get();
    configureApiClient(apiUrl, token);
    set({ token });
  },

  setUser: (user) => set({ user }),
  setClientId: (clientId) => set({ clientId }),

  logout: () => {
    const { apiUrl } = get();
    configureApiClient(apiUrl, null);
    set({
      token: null,
      user: null,
      clientId: null,
      lines: [],
      lineCustomers: {},
      vouchers: [],
      dashboard: INITIAL_DASHBOARD,
    });
  },

  // ─── Theme ──────────────────────────────────────────────────────────────────
  theme: 'light',
  setTheme: (theme) => set({ theme }),

  // ─── Operational Data ───────────────────────────────────────────────────────
  dashboard: INITIAL_DASHBOARD,
  lines: [],
  lineCustomers: {},
  vouchers: [],

  setDashboard: (dashboard) => set({ dashboard }),
  setLines: (lines) => set({ lines }),

  setLineCustomers: (lineNumber, customers) =>
    set((state) => ({ lineCustomers: { ...state.lineCustomers, [lineNumber]: customers } })),

  updateLineCustomer: (lineId, customerId, updates) =>
    set((state) => {
      const list = state.lineCustomers[lineId] || [];
      return {
        lineCustomers: {
          ...state.lineCustomers,
          [lineId]: list.map((c) => (c.id === customerId ? { ...c, ...updates } : c)),
        },
      };
    }),

  addCollection: (lineId, amountNum, mode, customer) =>
    set((state) => {
      const targetKey = Object.keys(state.lineCustomers).find((k) => String(k) === String(lineId)) || lineId;
      const list = state.lineCustomers[targetKey] || state.lineCustomers[lineId] || [];
      const newStatus = amountNum === 0 ? 'NOT_PAID' : 'PAID';

      const matchCust = (c) => {
        if (!c || !customer) return false;
        const cId = c.id !== undefined && c.id !== null ? String(c.id).trim() : '';
        const targetId = customer.id !== undefined && customer.id !== null ? String(customer.id).trim() : '';
        if (cId && targetId && cId === targetId) return true;

        const cAcc = c.accountNo !== undefined && c.accountNo !== null ? String(c.accountNo).trim().toLowerCase() : '';
        const targetAcc = customer.accountNo !== undefined && customer.accountNo !== null ? String(customer.accountNo).trim().toLowerCase() : '';
        if (cAcc && targetAcc && cAcc === targetAcc) return true;

        return false;
      };

      const todayStr = new Date().toISOString().split('T')[0];

      const updatedList = list.map((c) => {
        if (!matchCust(c)) return c;

        const newPaidAmount = (Number(c.paidAmount) || 0) + amountNum;
        const newBalanceAmount = Math.max(0, (Number(c.loanAmount) || 0) - newPaidAmount);
        const dueAmount = Number(c.dueAmount || 0);
        const newPaidDuesCount = dueAmount > 0 ? Math.floor(newPaidAmount / dueAmount) : (newStatus === 'PAID' ? 1 : 0);

        const newCollection = {
          id: Date.now(),
          collectionDate: todayStr,
          collectionAmount: c.dueAmount,
          collectedAmount: amountNum,
          paymentMode: mode,
        };

        const updatedCollections = [newCollection, ...(c.collections || c.weeklyCollections || [])];

        return {
          ...c,
          status: newStatus,
          collectedAmount: amountNum,
          paymentMode: mode,
          paidAmount: newPaidAmount,
          balanceAmount: newBalanceAmount,
          paidDuesCount: newPaidDuesCount,
          collections: updatedCollections,
          weeklyCollections: updatedCollections,
        };
      });

      return {
        dashboard: {
          ...state.dashboard,
          todayCollected: state.dashboard.todayCollected + amountNum,
          cashBalance: mode === 'CASH' ? state.dashboard.cashBalance + amountNum : state.dashboard.cashBalance,
          upiBalance: mode === 'UPI' ? state.dashboard.upiBalance + amountNum : state.dashboard.upiBalance,
        },
        lineCustomers: {
          ...state.lineCustomers,
          [targetKey]: updatedList,
          [lineId]: updatedList,
        },
        lines: state.lines.map((l) =>
          String(l.lineNumber) === String(lineId)
            ? { ...l, collectedCount: (l.collectedCount || 0) + (amountNum > 0 ? 1 : 0), totalCollected: (l.totalCollected || 0) + amountNum }
            : l
        ),
      };
    }),

  addVoucher: (voucher) =>
    set((state) => ({
      vouchers: [voucher, ...state.vouchers],
      dashboard: { ...state.dashboard, cashBalance: Math.max(0, state.dashboard.cashBalance - voucher.amount) },
    })),

  setVouchers: (vouchers) => set({ vouchers }),

  // ─── Form State (Voucher) ────────────────────────────────────────────────────
  expenseCategory: 'Fuel Expenses',
  expenseAmount: '',
  expenseLine: '1',
  expenseDesc: '',
  setExpenseCategory: (v) => set({ expenseCategory: v }),
  setExpenseAmount: (v) => set({ expenseAmount: v }),
  setExpenseLine: (v) => set({ expenseLine: v }),
  setExpenseDesc: (v) => set({ expenseDesc: v }),

  // ─── Cash Counter ────────────────────────────────────────────────────────────
  cashCounts: { 500: '0', 200: '0', 100: '0', 50: '0', 20: '0', 10: '0' },
  setCashCounts: (v) => set({ cashCounts: v }),

  // ─── Loading ─────────────────────────────────────────────────────────────────
  loading: false,
  setLoading: (loading) => set({ loading }),
}),
  {
    name: 'varavu-app-storage',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (state) => ({
      biometricsEnabled: state.biometricsEnabled,
      savedCredentials: state.savedCredentials,
      token: state.token,
      user: state.user,
      clientId: state.clientId,
    }),
    onRehydrateStorage: () => (state) => {
      const activeUrl = process.env.EXPO_PUBLIC_API_URL || state?.apiUrl;
      if (activeUrl) {
        configureApiClient(activeUrl, state?.token || null);
      }
    },
  }
));

export default useAppStore;
