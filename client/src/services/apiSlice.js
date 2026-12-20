import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Custom base query that handles auth token insertion, expiration checks, and token refreshes
const customBaseQuery = async (args, api, extraOptions) => {
  let savedTokens = localStorage.getItem("tokens");
  let token = null;

  if (savedTokens) {
    try {
      const parsed = JSON.parse(savedTokens);
      token = parsed.accessToken;

      if (token) {
        // Parse token expiration
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          const isExpired = payload.exp * 1000 <= Date.now();
          if (isExpired) {
            // Token is expired, try to refresh
            const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
            const apiVersion = import.meta.env.VITE_API_VERSION || 'v1';
            const refreshResponse = await fetch(
              `${apiBaseUrl}/api/${apiVersion}/auth/refresh`,
              {
                method: 'POST',
                credentials: 'include',
              }
            );
            const refreshData = await refreshResponse.json();
            if (refreshResponse.ok && refreshData.statusCode === 200) {
              const newTokens = refreshData.data;
              localStorage.setItem("tokens", JSON.stringify(newTokens));
              token = newTokens.accessToken;
            } else {
              // Refresh failed, clean up storage and redirect to login
              localStorage.removeItem("tokens");
              localStorage.removeItem("user");
              localStorage.removeItem("originalTokens");
              localStorage.removeItem("originalUser");
              window.location.href = '/login';
              return { error: { status: 401, data: { message: 'Session expired' } } };
            }
          }
        }
      }
    } catch (e) {
      console.error('Error verifying token in RTK Query:', e);
    }
  }

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
  const apiVersion = import.meta.env.VITE_API_VERSION || 'v1';
  const baseUrl = `${apiBaseUrl}/api/${apiVersion}`;
  const rawBaseQuery = fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers) => {
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  });

  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const url = typeof args === 'string' ? args : args?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/check-unique-code');

    if (!isAuthEndpoint) {
      const errorMsg = result.error.data?.message || 'Session expired';
      localStorage.removeItem("tokens");
      localStorage.removeItem("user");
      localStorage.removeItem("originalTokens");
      localStorage.removeItem("originalUser");
      api.dispatch(apiSlice.util.resetApiState());
      sessionStorage.setItem("loginError", errorMsg);
      window.location.href = '/login';
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: customBaseQuery,
  tagTypes: ['Address', 'Line', 'Client', 'ClientStats', 'LoanAccount', 'ExpenseMaster', 'CashInHand', 'User', 'Voucher', 'Chit', 'ChitEntry'],
  endpoints: (builder) => ({
    // Auth endpoints
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    sendOtp: builder.mutation({
      query: (body) => ({
        url: '/auth/send-otp',
        method: 'POST',
        body,
      }),
    }),
    verifyResetPassword: builder.mutation({
      query: (body) => ({
        url: '/auth/verify-reset-password',
        method: 'POST',
        body,
      }),
    }),
    registerUser: builder.mutation({
      query: (userData) => ({
        url: '/auth/register',
        method: 'POST',
        body: userData,
      }),
    }),
    getProfile: builder.query({
      query: () => '/auth/profile',
    }),
    checkUniqueCode: builder.mutation({
      query: (body) => ({
        url: '/auth/check-unique-code',
        method: 'POST',
        body,
      }),
    }),

    // Address endpoints
    getAddresses: builder.query({
      query: () => '/addresses',
      providesTags: ['Address'],
    }),
    getAddressById: builder.query({
      query: (id) => `/addresses/${id}`,
      providesTags: (result, error, id) => [{ type: 'Address', id }],
    }),
    createAddress: builder.mutation({
      query: (body) => ({
        url: '/addresses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Address'],
    }),
    updateAddress: builder.mutation({
      query: ({ id, body }) => ({
        url: `/addresses/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { id }) => ['Address', { type: 'Address', id }],
    }),
    updateAddressGps: builder.mutation({
      query: ({ id, address }) => ({
        url: `/addresses/${id}/gps`,
        method: 'PATCH',
        body: { address },
      }),
      invalidatesTags: (result, error, { id }) => [
        'Address',
        { type: 'Address', id },
        'LoanAccount'
      ],
    }),

    // Line endpoints
    getLines: builder.query({
      query: () => '/lines',
      providesTags: ['Line'],
    }),
    getNextLineNumber: builder.query({
      query: () => '/lines/next-number',
      keepUnusedDataFor: 0,
    }),
    getThittamReport: builder.query({
      query: ({ lineNumber, date }) => `/thittam/report?lineNumber=${lineNumber}&date=${date}`,
      keepUnusedDataFor: 0,
    }),
    getDailyThittamMonthly: builder.query({
      query: ({ month, fromDate, toDate, lineNumber }) => {
        const params = [];
        if (fromDate && toDate) {
          params.push(`fromDate=${encodeURIComponent(fromDate)}`);
          params.push(`toDate=${encodeURIComponent(toDate)}`);
        } else if (month) {
          params.push(`month=${encodeURIComponent(month)}`);
        }
        if (lineNumber && lineNumber !== 'all') params.push(`lineNumber=${lineNumber}`);
        return `/thittam/monthly?${params.join('&')}`;
      },
      keepUnusedDataFor: 0,
    }),
    createLine: builder.mutation({
      query: (body) => ({
        url: '/lines',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Line'],
    }),
    updateLineSettings: builder.mutation({
      query: ({ lineNumber, ...body }) => ({
        url: `/lines/${lineNumber}/settings`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Line'],
    }),
    getLineAreas: builder.query({
      query: () => '/addresses/line-areas',
      providesTags: ['Address'],
      keepUnusedDataFor: 0,
    }),
    createLineArea: builder.mutation({
      query: (body) => ({
        url: '/addresses/line-areas',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Address'],
    }),
    toggleLineArea: builder.mutation({
      query: (id) => ({
        url: `/addresses/line-areas/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Address'],
    }),

    // Client / Organizations endpoints
    getClients: builder.query({
      query: () => '/clients',
      providesTags: ['Client'],
    }),
    getClientStats: builder.query({
      query: () => '/clients/stats',
      providesTags: ['ClientStats'],
    }),
    createClient: builder.mutation({
      query: (body) => ({
        url: '/clients',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Client', 'ClientStats'],
    }),
    toggleClientStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/clients/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Client', 'ClientStats'],
    }),
    impersonateClient: builder.mutation({
      query: (id) => ({
        url: `/clients/${id}/impersonate`,
        method: 'POST',
      }),
    }),

    // Loan Account endpoints
    checkCustomer: builder.query({
      query: (customerCode) => `/accounts/check-customer/${customerCode}`,
      keepUnusedDataFor: 0,
    }),
    searchAccountByNumber: builder.query({
      query: (arg) => {
        if (arg && typeof arg === 'object') {
          const { accountNo, lineNumber } = arg;
          let url = `/accounts/search?accountNo=${accountNo}`;
          if (lineNumber) url += `&lineNumber=${lineNumber}`;
          return url;
        }
        return `/accounts/search?accountNo=${arg}`;
      },
      keepUnusedDataFor: 0,
    }),
    checkAccountAvailability: builder.query({
      query: (arg) => {
        if (arg && typeof arg === 'object') {
          const { accountNo, lineNumber } = arg;
          let url = `/accounts/check-availability?accountNo=${accountNo}`;
          if (lineNumber) url += `&lineNumber=${lineNumber}`;
          return url;
        }
        return `/accounts/check-availability?accountNo=${arg}`;
      },
      keepUnusedDataFor: 0,
    }),
    getLineViewReport: builder.query({
      query: (arg) => {
        const { lineNumber, repType, fromRange, toRange } = arg || {};
        let url = `/accounts/line-view?lineNumber=${lineNumber}&repType=${encodeURIComponent(repType || '')}`;
        if (fromRange !== undefined && fromRange !== null) {
          url += `&fromRange=${fromRange}`;
        }
        if (toRange !== undefined && toRange !== null) {
          url += `&toRange=${toRange}`;
        }
        return url;
      },
      keepUnusedDataFor: 0,
    }),
    getAccounts: builder.query({
      query: ({ status, lineNumber, fromDate, toDate } = {}) => {
        let url = '/accounts';
        const params = [];
        if (status) params.push(`status=${status}`);
        if (lineNumber) params.push(`lineNumber=${lineNumber}`);
        if (fromDate) params.push(`fromDate=${fromDate}`);
        if (toDate) params.push(`toDate=${toDate}`);
        if (params.length > 0) {
          url += `?${params.join('&')}`;
        }
        return url;
      },
      providesTags: ['LoanAccount'],
    }),
    createLoanAccount: builder.mutation({
      query: (body) => ({
        url: '/accounts',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LoanAccount', 'Line'],
    }),
    getLoanAccountById: builder.query({
      query: (id) => `/accounts/${id}`,
      providesTags: (result, error, id) => [{ type: 'LoanAccount', id }],
    }),
    updateLoanAccount: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/accounts/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { id }) => ['LoanAccount', { type: 'LoanAccount', id }],
    }),
    importAccounts: builder.mutation({
      query: (body) => ({
        url: '/accounts/import',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LoanAccount', 'Line'],
    }),
    getAccountCollectionsHistory: builder.query({
      query: (loanAccountId) => `/collections/account/${loanAccountId}`,
    }),
    getCollectionsByDate: builder.query({
      query: (arg) => {
        if (typeof arg === 'string') {
          return `/collections/date?date=${arg}`;
        }
        const { date, lineNumber } = arg || {};
        let url = `/collections/date?date=${date}`;
        if (lineNumber) {
          url += `&lineNumber=${lineNumber}`;
        }
        return url;
      },
    }),
    saveCollectionEntry: builder.mutation({
      query: (body) => ({
        url: '/collections',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LoanAccount'],
    }),
    saveBulkCollectionEntries: builder.mutation({
      query: (body) => ({
        url: '/collections/bulk',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LoanAccount'],
    }),
    closeLoanAccount: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/accounts/${id}/close`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['LoanAccount'],
    }),
    reopenLoanAccount: builder.mutation({
      query: (id) => ({
        url: `/accounts/${id}/reopen`,
        method: 'PATCH',
      }),
      invalidatesTags: ['LoanAccount'],
    }),
    searchAccountDetails: builder.query({
      query: ({ type, query, lineNumber }) => {
        let url = `/accounts/search-details?type=${type}&query=${query}`;
        if (lineNumber) url += `&lineNumber=${lineNumber}`;
        return url;
      },
      keepUnusedDataFor: 0,
    }),
    getNextAccountNumber: builder.query({
      query: (lineNumber) => `/accounts/next-number?lineNumber=${lineNumber}`,
      keepUnusedDataFor: 0,
    }),
    getCollectionOrder: builder.query({
      query: (lineNumber) => {
        let url = '/collection/order';
        if (lineNumber) {
          url += `?lineNumber=${lineNumber}`;
        }
        return url;
      },
      providesTags: ['LoanAccount'],
    }),
    saveCollectionOrder: builder.mutation({
      query: (body) => ({
        url: '/collection/order',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LoanAccount'],
    }),
    // Expense Master endpoints
    getExpenseMasters: builder.query({
      query: () => '/expense-masters',
      providesTags: ['ExpenseMaster'],
    }),
    createExpenseMaster: builder.mutation({
      query: (body) => ({
        url: '/expense-masters',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ExpenseMaster'],
    }),
    updateExpenseMaster: builder.mutation({
      query: ({ id, body }) => ({
        url: `/expense-masters/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['ExpenseMaster'],
    }),
    getCashInHand: builder.query({
      query: ({ lineNumber, date }) => `/cash-in-hand?lineNumber=${lineNumber}&date=${date}`,
      providesTags: (result, error, { lineNumber, date }) => [{ type: 'CashInHand', id: `${lineNumber}_${date}` }],
    }),
    saveCashInHand: builder.mutation({
      query: (body) => ({
        url: '/cash-in-hand',
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, body) => ['CashInHand', { type: 'CashInHand', id: `${body.lineNumber}_${body.date}` }],
    }),
    getUsers: builder.query({
      query: () => '/users',
      providesTags: ['User'],
    }),
    createUser: builder.mutation({
      query: (body) => ({
        url: '/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    changePassword: builder.mutation({
      query: ({ id, password }) => ({
        url: `/users/${id}/password`,
        method: 'PATCH',
        body: { password },
      }),
      invalidatesTags: ['User'],
    }),
    updateUserRole: builder.mutation({
      query: ({ id, roleId }) => ({
        url: `/users/${id}/role`,
        method: 'PATCH',
        body: { roleId },
      }),
      invalidatesTags: ['User'],
    }),
    toggleUserStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/users/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['User'],
    }),
    deleteUser: builder.mutation({
      query: (id) => ({
        url: `/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),
    getRoles: builder.query({
      query: () => '/roles?limit=100',
    }),
    getVouchers: builder.query({
      query: (params) => {
        let url = '/vouchers';
        const queryParams = [];
        if (params?.dateFrom) queryParams.push(`dateFrom=${params.dateFrom}`);
        if (params?.dateTo) queryParams.push(`dateTo=${params.dateTo}`);
        if (params?.lineNumber !== undefined && params?.lineNumber !== null && params?.lineNumber !== '') {
          queryParams.push(`lineNumber=${params.lineNumber}`);
        }
        if (params?.voucherType) queryParams.push(`voucherType=${params.voucherType}`);
        if (params?.category) queryParams.push(`category=${params.category}`);
        if (queryParams.length > 0) {
          url += `?${queryParams.join('&')}`;
        }
        return url;
      },
      providesTags: ['Voucher'],
    }),
    createVoucher: builder.mutation({
      query: (body) => ({
        url: '/vouchers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Voucher'],
    }),
    updateVoucher: builder.mutation({
      query: ({ id, body }) => ({
        url: `/vouchers/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Voucher'],
    }),
    deleteVoucher: builder.mutation({
      query: (id) => ({
        url: `/vouchers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Voucher'],
    }),
    getChits: builder.query({
      query: (params) => ({
        url: '/chits',
        params
      }),
      providesTags: ['Chit'],
    }),
    createChit: builder.mutation({
      query: (body) => ({
        url: '/chits',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Chit'],
    }),
    updateChit: builder.mutation({
      query: ({ id, body }) => ({
        url: `/chits/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Chit'],
    }),
    createChitEntry: builder.mutation({
      query: (body) => ({
        url: '/chits/entries',
        method: 'POST',
        body,
      }),
    }),
    getNextChitDueNo: builder.query({
      query: (chitId) => `/chits/${chitId}/next-due`,
    }),
    getChitEntries: builder.query({
      query: (chitId) => `/chits/${chitId}/entries`,
      providesTags: ['ChitEntry'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterUserMutation,
  useGetProfileQuery,
  useCheckUniqueCodeMutation,
  useGetAddressesQuery,
  useGetAddressByIdQuery,
  useLazyGetAddressByIdQuery,
  useCreateAddressMutation,
  useSaveCollectionOrderMutation,
  useUpdateAddressMutation,
  useUpdateAddressGpsMutation,
  useGetLinesQuery,
  useGetNextLineNumberQuery,
  useLazyGetNextLineNumberQuery,
  useCreateLineMutation,
  useUpdateLineSettingsMutation,
  useGetLineAreasQuery,
  useCreateLineAreaMutation,
  useToggleLineAreaMutation,
  useGetClientsQuery,
  useGetClientStatsQuery,
  useCreateClientMutation,
  useToggleClientStatusMutation,
  useImpersonateClientMutation,
  useCheckCustomerQuery,
  useLazyCheckCustomerQuery,
  useSearchAccountByNumberQuery,
  useLazySearchAccountByNumberQuery,
  useCheckAccountAvailabilityQuery,
  useLazyCheckAccountAvailabilityQuery,
  useCreateLoanAccountMutation,
  useGetLoanAccountByIdQuery,
  useLazyGetLoanAccountByIdQuery,
  useUpdateLoanAccountMutation,
  useGetLineViewReportQuery,
  useLazyGetLineViewReportQuery,
  useGetAccountsQuery,
  useLazyGetAccountsQuery,
  useGetAccountCollectionsHistoryQuery,
  useLazyGetAccountCollectionsHistoryQuery,
  useGetCollectionsByDateQuery,
  useLazyGetCollectionsByDateQuery,
  useSaveCollectionEntryMutation,
  useSaveBulkCollectionEntriesMutation,
  useCloseLoanAccountMutation,
  useReopenLoanAccountMutation,
  useImportAccountsMutation,
  useSearchAccountDetailsQuery,
  useLazySearchAccountDetailsQuery,
  useGetNextAccountNumberQuery,
  useLazyGetNextAccountNumberQuery,
  useGetCollectionOrderQuery,
  useLazyGetCollectionOrderQuery,
  useGetExpenseMastersQuery,
  useLazyGetExpenseMastersQuery,
  useCreateExpenseMasterMutation,
  useUpdateExpenseMasterMutation,
  useGetCashInHandQuery,
  useLazyGetCashInHandQuery,
  useSaveCashInHandMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useChangePasswordMutation,
  useUpdateUserRoleMutation,
  useToggleUserStatusMutation,
  useDeleteUserMutation,
  useGetRolesQuery,
  useGetVouchersQuery,
  useLazyGetVouchersQuery,
  useCreateVoucherMutation,
  useUpdateVoucherMutation,
  useDeleteVoucherMutation,
  useGetChitsQuery,
  useLazyGetChitsQuery,
  useCreateChitMutation,
  useUpdateChitMutation,
  useCreateChitEntryMutation,
  useGetNextChitDueNoQuery,
  useLazyGetNextChitDueNoQuery,
  useGetChitEntriesQuery,
  useLazyGetChitEntriesQuery,
  useGetThittamReportQuery,
  useLazyGetThittamReportQuery,
  useGetDailyThittamMonthlyQuery,
  useLazyGetDailyThittamMonthlyQuery,
  useSendOtpMutation,
  useVerifyResetPasswordMutation,
} = apiSlice;

