import { create } from 'zustand';
import { configureApiClient } from '../services/api/apiClient';

const INITIAL_DASHBOARD = {
  todayTarget: 0,
  todayCollected: 0,
  cashBalance: 0,
  upiBalance: 0,
  activeLoans: 0,
  overdueCount: 0,
};

const useAppStore = create((set, get) => ({
  // ─── Auth ───────────────────────────────────────────────────────────────────
  token: null,
  user: null,
  clientId: null,
  demoMode: false,
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://fin-ser.up.railway.app',

  setApiUrl: (url) => set({ apiUrl: url }),
  setDemoMode: (val) => set({ demoMode: val }),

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
    set({ token: null, user: null, clientId: null });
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
      const list = state.lineCustomers[lineId] || [];
      return {
        dashboard: {
          ...state.dashboard,
          todayCollected: state.dashboard.todayCollected + amountNum,
          cashBalance: mode === 'CASH' ? state.dashboard.cashBalance + amountNum : state.dashboard.cashBalance,
          upiBalance: mode === 'UPI' ? state.dashboard.upiBalance + amountNum : state.dashboard.upiBalance,
        },
        lineCustomers: {
          ...state.lineCustomers,
          [lineId]: list.map((c) =>
            c.id === customer.id ? { ...c, status: 'PAID', collectedAmount: amountNum, paymentMode: mode } : c
          ),
        },
        lines: state.lines.map((l) =>
          l.lineNumber === lineId
            ? { ...l, collectedCount: (l.collectedCount || 0) + 1, totalCollected: (l.totalCollected || 0) + amountNum }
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
}));

export default useAppStore;
