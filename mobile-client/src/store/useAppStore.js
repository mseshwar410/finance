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

const getTodayIso = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const useAppStore = create(
  persist(
    (set, get) => ({
      // ─── Auth ───────────────────────────────────────────────────────────────────
      token: null,
      sessionExpiresAt: null,
      user: null,
      clientId: null,
      apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.36:5050',
      _hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ _hasHydrated: hasHydrated }),
      biometricsEnabled: false,
      savedCredentials: null,

      setApiUrl: (url) => set({ apiUrl: url }),
      setBiometricsEnabled: (enabled) => set({ biometricsEnabled: enabled }),
      setSavedCredentials: (savedCredentials) => set({ savedCredentials }),

      // ─── Line Areas ─────────────────────────────────────────────────────────────
      lineAreas: {},
      disabledLineAreas: {},
      addLineArea: (lineNumber, areaName) => {
        const key = String(lineNumber);
        const clean = String(areaName || '').trim();
        if (!key || !clean) return;
        const current = get().lineAreas || {};
        const existing = current[key] || [];
        if (existing.some((a) => a.toLowerCase() === clean.toLowerCase())) return;
        set({
          lineAreas: {
            ...current,
            [key]: [...existing, clean].sort((a, b) => a.localeCompare(b)),
          },
        });
      },
      toggleLineAreaDisabled: (lineNumber, areaName) => {
        const key = String(lineNumber);
        const current = get().disabledLineAreas || {};
        const existing = current[key] || [];
        const isDisabled = existing.includes(areaName);
        set({
          disabledLineAreas: {
            ...current,
            [key]: isDisabled ? existing.filter((a) => a !== areaName) : [...existing, areaName],
          },
        });
      },

      setToken: (token) => {
        const { apiUrl } = get();
        configureApiClient(apiUrl, token);
        const sessionExpiresAt = token ? Date.now() + 24 * 60 * 60 * 1000 : null;
        set({ token, sessionExpiresAt });
      },

      setUser: (user) => set({ user }),
      setClientId: (clientId) => set({ clientId }),

      logout: () => {
        const { apiUrl } = get();
        configureApiClient(apiUrl, null);
        set({
          token: null,
          sessionExpiresAt: null,
          user: null,
          clientId: null,
          lines: [],
          lineCustomers: {},
          vouchers: [],
          dashboard: INITIAL_DASHBOARD,
          selectedDate: getTodayIso(),
        });
      },

      // ─── Theme & Language ────────────────────────────────────────────────────────
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      language: 'ta',
      setLanguage: (language) => set({ language }),

      // ─── Collection Modal Preferences ───────────────────────────────────────────
      quickAmounts: [100, 200, 500, 1000],
      setQuickAmounts: (amounts) => {
        const sanitized = Array.from(
          new Set(
            (Array.isArray(amounts) ? amounts : [])
              .map((n) => Math.round(Number(n)))
              .filter((n) => Number.isFinite(n) && n > 0)
          )
        ).sort((a, b) => a - b);
        set({ quickAmounts: sanitized });
      },
      showCustomerBalanceInModal: true,
      setShowCustomerBalanceInModal: (enabled) => set({ showCustomerBalanceInModal: Boolean(enabled) }),

      // ─── Operational Data ───────────────────────────────────────────────────────
      dashboard: INITIAL_DASHBOARD,
      selectedDate: getTodayIso(),
      setSelectedDate: (selectedDate) => set({ selectedDate }),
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

      addCollection: (lineId, amountNum, mode, customer, collectionDate = null, apiResult = null, splitAmounts = null) =>
        set((state) => {
          const targetKey = Object.keys(state.lineCustomers).find((k) => String(k) === String(lineId)) || lineId;
          const list = state.lineCustomers[targetKey] || state.lineCustomers[lineId] || [];
          const newStatus = amountNum === 0 ? 'NOT_PAID' : 'PAID';

          const matchCust = (c) => {
            if (!c || !customer) return false;
            const cId = c.id !== undefined && c.id !== null ? String(c.id).trim() : '';
            const targetId = customer.id !== undefined && customer.id !== null ? String(customer.id).trim() : '';
            if (cId && targetId) {
              return cId === targetId;
            }

            const cAcc = c.accountNo !== undefined && c.accountNo !== null ? String(c.accountNo).trim().toLowerCase() : '';
            const targetAcc = customer.accountNo !== undefined && customer.accountNo !== null ? String(customer.accountNo).trim().toLowerCase() : '';
            if (cAcc && targetAcc) {
              return cAcc === targetAcc;
            }

            return false;
          };

          const targetDate = collectionDate || new Date().toISOString().split('T')[0];
          let todayDelta = 0;
          let cashDelta = 0;
          let upiDelta = 0;
          let collectedCountDelta = 0;

          const updatedList = list.map((c) => {
            if (!matchCust(c)) return c;

            // 1. Identify previous entry for target date to REPLACE it instead of accumulating
            const existingCols = c.collections || c.weeklyCollections || [];
            const existingEntry = existingCols.find((col) => {
              const d = (col.collectionDate || col.date || col.createdAt || '').split('T')[0];
              return d === targetDate;
            });

            const prevAmount = Number(
              existingEntry?.collectedAmount !== undefined
                ? existingEntry.collectedAmount
                : (c.collectedAmount !== undefined ? c.collectedAmount : (customer?.collectedAmount || 0))
            ) || 0;

            const prevMode = existingEntry?.paymentMode || c.paymentMode || customer?.paymentMode || 'CASH';

            // Derive previous Cash & UPI breakdown accurately (including legacy non-split records)
            const rawPrevCash = Number(
              existingEntry?.cashAmount !== undefined
                ? existingEntry.cashAmount
                : (c.cashAmount !== undefined ? c.cashAmount : (customer?.cashAmount || 0))
            ) || 0;
            const rawPrevUpi = Number(
              existingEntry?.upiAmount !== undefined
                ? existingEntry.upiAmount
                : (c.upiAmount !== undefined ? c.upiAmount : (customer?.upiAmount || 0))
            ) || 0;
            const hasPrevSplit = rawPrevCash > 0 || rawPrevUpi > 0;
            const prevCash = hasPrevSplit ? rawPrevCash : ((prevAmount > 0 && prevMode === 'CASH') ? prevAmount : 0);
            const prevUpi = hasPrevSplit ? rawPrevUpi : ((prevAmount > 0 && prevMode === 'UPI') ? prevAmount : 0);

            // Derive new Cash, UPI & PaymentMode from splitAmounts or server response
            const serverCol = apiResult?.collection || apiResult?.data?.collection;
            const newCash = splitAmounts?.cashAmount !== undefined
              ? (Number(splitAmounts.cashAmount) || 0)
              : (serverCol?.cashAmount !== undefined && (Number(serverCol.cashAmount) > 0 || Number(serverCol.upiAmount) > 0)
                ? (Number(serverCol.cashAmount) || 0)
                : ((amountNum > 0 && mode === 'CASH') ? amountNum : 0));
            const newUpi = splitAmounts?.upiAmount !== undefined
              ? (Number(splitAmounts.upiAmount) || 0)
              : (serverCol?.upiAmount !== undefined && (Number(serverCol.cashAmount) > 0 || Number(serverCol.upiAmount) > 0)
                ? (Number(serverCol.upiAmount) || 0)
                : ((amountNum > 0 && mode === 'UPI') ? amountNum : 0));
            const effectiveMode = serverCol?.paymentMode || (newCash > 0 && newUpi > 0 ? 'SPLIT' : (newUpi > 0 ? 'UPI' : (mode || 'CASH')));

            // 2. Authoritative server amounts if apiResult provided
            const serverPaid = apiResult?.paidAmount ?? apiResult?.data?.paidAmount;
            const serverBalance = apiResult?.collection?.balanceAmount ?? apiResult?.data?.collection?.balanceAmount;
            const serverPaidDues = apiResult?.paidDues ?? apiResult?.data?.paidDues;

            // 3. Recalculate total paid & balance by replacing previous entry (delta = amountNum - prevAmount)
            const delta = amountNum - prevAmount;
            const totalLoan = Number(c.loanAmount) || 0;
            const newPaidAmount = serverPaid !== undefined
              ? Number(serverPaid)
              : Math.max(0, (Number(c.paidAmount) || 0) + delta);

            const newBalanceAmount = serverBalance !== undefined
              ? Number(serverBalance)
              : Math.max(0, totalLoan - newPaidAmount);

            const dueAmount = Number(c.dueAmount || 0);
            const newPaidDuesCount = serverPaidDues !== undefined
              ? Number(serverPaidDues)
              : (dueAmount > 0 && newPaidAmount > 0 ? Math.floor(newPaidAmount / dueAmount) : (newStatus === 'PAID' ? 1 : 0));

            // 4. Update collections list: replace existing entry for targetDate in place
            let found = false;
            const updatedCollections = existingCols.map((col) => {
              const d = (col.collectionDate || col.date || col.createdAt || '').split('T')[0];
              if (d === targetDate) {
                found = true;
                return {
                  ...col,
                  collectionAmount: c.dueAmount,
                  collectedAmount: amountNum,
                  cashAmount: newCash,
                  upiAmount: newUpi,
                  balanceAmount: newBalanceAmount,
                  paymentMode: effectiveMode,
                  collectionDate: targetDate,
                };
              }
              return col;
            });

            if (!found && amountNum > 0) {
              updatedCollections.unshift({
                id: Date.now(),
                collectionDate: targetDate,
                collectionAmount: c.dueAmount,
                collectedAmount: amountNum,
                cashAmount: newCash,
                upiAmount: newUpi,
                balanceAmount: newBalanceAmount,
                paymentMode: effectiveMode,
              });
            }

            // 5. Calculate deltas for dashboard and line summary
            todayDelta = amountNum - prevAmount;
            cashDelta = newCash - prevCash;
            upiDelta = newUpi - prevUpi;
            collectedCountDelta = (amountNum > 0 ? 1 : 0) - (prevAmount > 0 ? 1 : 0);

            return {
              ...c,
              status: newStatus,
              collectedAmount: amountNum,
              cashAmount: newCash,
              upiAmount: newUpi,
              paymentMode: effectiveMode,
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
              todayCollected: Math.max(0, (state.dashboard.todayCollected || 0) + todayDelta),
              cashBalance: Math.max(0, (state.dashboard.cashBalance || 0) + cashDelta),
              upiBalance: Math.max(0, (state.dashboard.upiBalance || 0) + upiDelta),
            },
            lineCustomers: {
              ...state.lineCustomers,
              [targetKey]: updatedList,
              [lineId]: updatedList,
            },
            lines: state.lines.map((l) =>
              String(l.lineNumber) === String(lineId)
                ? {
                    ...l,
                    collectedCount: Math.max(0, (l.collectedCount || 0) + collectedCountDelta),
                    totalCollected: Math.max(0, (l.totalCollected || 0) + todayDelta),
                  }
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
        sessionExpiresAt: state.sessionExpiresAt,
        user: state.user,
        clientId: state.clientId,
        theme: state.theme,
        language: state.language,
        quickAmounts: state.quickAmounts,
        showCustomerBalanceInModal: state.showCustomerBalanceInModal,
      }),
      onRehydrateStorage: () => (state) => {
        // Enforce strict 24-hour re-authentication policy
        if (state?.sessionExpiresAt && Date.now() > state.sessionExpiresAt) {
          state.logout();
          state.setHasHydrated(true);
          return;
        }
        const activeUrl = process.env.EXPO_PUBLIC_API_URL || state?.apiUrl || 'http://192.168.1.36:5050';
        if (activeUrl) {
          configureApiClient(activeUrl, state?.token || null);
        }
        state?.setHasHydrated?.(true);
      },
    }
  ));

export default useAppStore;
