import axios from 'axios';

// Production backend (Railway). Overridden by EXPO_PUBLIC_API_URL from .env / .env.production
const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.36:5050';

let clientInstance = null;
let currentBaseUrl = DEFAULT_API_URL;
let currentToken = null;

// In-Flight Request Deduplication & Short-Lived Caching
const inFlightRequests = new Map();
const responseCache = new Map();
const CACHE_TTL_MS = 2500;
let cacheGeneration = 0;

const safeClone = (data) => {
  if (data === undefined || data === null) return data;
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (_) {
    return data;
  }
};

export const invalidateApiCache = () => {
  cacheGeneration += 1;
  responseCache.clear();
  console.log('🧹 [API CACHE] Response cache cleared (gen=' + cacheGeneration + ').');
};

export const formatApiErrorMessage = (error, customUrl = null) => {
  const targetUrl = customUrl || currentBaseUrl || DEFAULT_API_URL;
  if (!error) return 'An unknown error occurred.';
  if (error.response?.data?.message) {
    const msg = error.response.data.message;
    return Array.isArray(msg) ? msg.join(', ') : String(msg);
  }
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return `Connection timed out while reaching ${targetUrl}. Please check your connection.`;
  }
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || error.message?.includes('Network Error')) {
    return `Unable to connect to server at ${targetUrl}. Please ensure the server is active and your device is on the same Wi-Fi network (192.168.1.36).`;
  }
  return error.message || 'Network communication failure.';
};

export const checkServerConnectivity = async (customUrl = null) => {
  const url = customUrl || currentBaseUrl || DEFAULT_API_URL;
  try {
    const res = await axios.get(`${url}/hc`, { timeout: 6000 });
    return { ok: true, data: res.data, url };
  } catch (err) {
    return { ok: false, error: formatApiErrorMessage(err, url), url };
  }
};

export const configureApiClient = (url, token = null) => {
  const targetUrl = url || DEFAULT_API_URL;
  currentBaseUrl = targetUrl;
  currentToken = token;
  invalidateApiCache();

  clientInstance = axios.create({
    baseURL: `${targetUrl}/api/v1`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 30000
  });

  // API Call Debug Logging & Token Synchronization Interceptors
  clientInstance.interceptors.request.use((config) => {
    if (!config.headers) config.headers = {};
    if (!config.headers.Authorization) {
      let activeToken = currentToken;
      if (!activeToken) {
        try {
          const useAppStore = require('../../store/useAppStore').default;
          activeToken = useAppStore.getState().token;
          if (activeToken) currentToken = activeToken;
        } catch (_) { }
      }
      if (activeToken) {
        config.headers.Authorization = `Bearer ${activeToken}`;
      }
    }
    console.log(`🌐 [API REQ] ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`, config.params || '');
    return config;
  }, (error) => {
    console.log(`❌ [API REQ ERR]`, error);
    return Promise.reject(error);
  });

  clientInstance.interceptors.response.use((response) => {
    console.log(`✅ [API RES] ${response.status} ${response.config.url}`);
    return response;
  }, async (error) => {
    const config = error.config;
    console.log(`❌ [API RES ERR] ${config?.url || ''}`, error.response?.data || error.message);

    // Auto-retry once for idempotent GET requests on transient network errors
    if (config && config.method?.toLowerCase() === 'get' && !config._retryAttempted && (!error.response || error.code === 'ECONNABORTED')) {
      config._retryAttempted = true;
      console.log(`🔄 [API RETRY] Retrying ${config.url}...`);
      await new Promise((r) => setTimeout(r, 1000));
      return clientInstance(config);
    }

    if (error.response?.status === 401) {
      try {
        const useAppStore = require('../../store/useAppStore').default;
        useAppStore.getState().logout();
      } catch (_) { }
    }
    return Promise.reject(error);
  });

  // Transport Adapter-level In-Flight Request Deduplication & Short-Lived Caching
  const origAdapter = axios.getAdapter(clientInstance.defaults.adapter);
  clientInstance.defaults.adapter = async (config) => {
    const method = (config.method || 'get').toLowerCase();

    // Any mutation invalidates cache
    if (method !== 'get') {
      try {
        const response = await origAdapter(config);
        invalidateApiCache();
        return response;
      } catch (err) {
        throw err;
      }
    }

    const skipCache = config.skipCache || config.headers?.['x-skip-cache'] === 'true';
    const paramsStr = config.params ? JSON.stringify(config.params) : '';
    const reqGeneration = cacheGeneration;
    const authScope = currentToken ? 'auth' : 'anon';
    const dedupeKey = `GET:${reqGeneration}:${currentBaseUrl}:${authScope}:${config.url || ''}:${paramsStr}`;

    if (!skipCache) {
      // 1. Check short-lived cache (absorbs dual mounts/focus)
      const cached = responseCache.get(dedupeKey);
      if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
        console.log(`⚡ [API CACHE] Returning cached data for: ${config.url}`);
        return {
          ...cached.response,
          data: safeClone(cached.response.data),
          config: { ...config, _fromCache: true }
        };
      }

      // 2. Check pending in-flight request (shares identical promise)
      if (inFlightRequests.has(dedupeKey)) {
        console.log(`⚡ [API DEDUP] Reusing in-flight promise for: ${config.url}`);
        return inFlightRequests.get(dedupeKey);
      }
    }

    // 3. Initiate request and share promise
    const requestPromise = (async () => {
      try {
        const response = await origAdapter(config);
        if (!skipCache && reqGeneration === cacheGeneration && response && response.status >= 200 && response.status < 300) {
          responseCache.set(dedupeKey, {
            timestamp: Date.now(),
            response: {
              ...response,
              data: safeClone(response.data)
            }
          });
        }
        return response;
      } finally {
        inFlightRequests.delete(dedupeKey);
      }
    })();

    if (!skipCache) {
      inFlightRequests.set(dedupeKey, requestPromise);
    }

    return requestPromise;
  };
};

// Initial config
configureApiClient(currentBaseUrl);

export const getApiClient = () => {
  if (!clientInstance) {
    configureApiClient(currentBaseUrl, currentToken);
  }
  return clientInstance;
};

// Authentication Services
export const loginRequest = async (identifier, password) => {
  const api = getApiClient();
  const res = await api.post('/auth/login', { identifier, password });
  return res.data; // Expects { statusCode: 200, data: { accessToken } }
};

export const fetchProfileRequest = async (token, options = {}) => {
  const api = axios.create({
    baseURL: `${currentBaseUrl}/api/v1`,
    headers: { Authorization: `Bearer ${token}` }
  });
  const res = await api.get('/auth/profile', options);
  return res.data;
};

// Lines Services
export const fetchLinesRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/lines', options);
  return res.data;
};

// Mirrors NestJS: PATCH /lines/:lineNumber/settings
export const updateLineSettingsRequest = async (lineNumber, payload) => {
  const api = getApiClient();
  const res = await api.patch(`/lines/${lineNumber}/settings`, payload);
  return res.data;
};

// Mirrors NestJS: GET /thittam/report?lineNumber={n}&date=YYYY-MM-DD
export const fetchThittamReportRequest = async (lineNumber, date, options = {}) => {
  const api = getApiClient();
  const res = await api.get('/thittam/report', { params: { lineNumber, date }, ...options });
  return res.data;
};

// Mirrors NestJS: GET /thittam/monthly?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD&lineNumber={n}
export const fetchDailyThittamMonthlyRequest = async ({ month, fromDate, toDate, lineNumber }, options = {}) => {
  const api = getApiClient();
  const params = {};
  if (fromDate && toDate) {
    params.fromDate = fromDate;
    params.toDate = toDate;
  } else if (month) {
    params.month = month;
  }
  if (lineNumber && lineNumber !== 'all') params.lineNumber = lineNumber;
  const res = await api.get('/thittam/monthly', { params, ...options });
  return res.data;
};

// Mirrors NestJS: GET /accounts/line-view?lineNumber={n}&repType={t}&fromRange={f}&toRange={to}
export const fetchLineViewReportRequest = async ({ lineNumber, repType, fromRange, toRange }, options = {}) => {
  const api = getApiClient();
  const params = { lineNumber, repType: repType || 'ALL LIST' };
  if (fromRange !== undefined && fromRange !== null && fromRange !== '') params.fromRange = fromRange;
  if (toRange !== undefined && toRange !== null && toRange !== '') params.toRange = toRange;
  const res = await api.get('/accounts/line-view', { params, ...options });
  return res.data;
};

// Collections Services
export const recordCollectionRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/collections', payload);
  return res.data;
};

// Fetch accounts for a given line number (defaults to ACTIVE status to match web version)
// Mirrors: GET /accounts?lineNumber={lineNumber}&status=ACTIVE
export const fetchAccountsByLine = async (lineNumber, status = 'ACTIVE', options = {}) => {
  const api = getApiClient();
  const params = { lineNumber };
  if (status) params.status = status;
  const res = await api.get('/accounts', { params, ...options });
  return res.data; // { statusCode, data: [...accounts] }
};

export const fetchAccountsReportRequest = async ({ status, lineNumber, fromDate, toDate } = {}, options = {}) => {
  const api = getApiClient();
  const params = {};
  if (status) params.status = status;
  if (lineNumber !== undefined && lineNumber !== null && lineNumber !== '' && lineNumber !== 'all') {
    params.lineNumber = lineNumber;
  }
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const res = await api.get('/accounts', { params, ...options });
  return res.data;
};

// Fetch today's (or any date's) collections for a line
// Mirrors: GET /collections/date?date=YYYY-MM-DD&lineNumber={n}
export const fetchCollectionsByDate = async (date, lineNumber, options = {}) => {
  const api = getApiClient();
  const params = { date };
  if (lineNumber !== undefined && lineNumber !== null && lineNumber !== '' && lineNumber !== 'all') {
    params.lineNumber = lineNumber;
  }
  const res = await api.get('/collections/date', { params, ...options });
  return res.data; // { statusCode, data: [...collections] }
};

// Save multiple collection entries at once
// Mirrors: POST /collections/bulk  (array of payloads)
export const saveBulkCollectionRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/collections/bulk', payload);
  return res.data;
};

// Fetch collection receipts history for a specific loan account ID
// Mirrors NestJS: GET /collections/account/:loanAccountId
export const fetchCollectionsByAccount = async (loanAccountId, options = {}) => {
  const api = getApiClient();
  const res = await api.get(`/collections/account/${loanAccountId}`, options);
  return res.data;
};

// Fetch the ordered account list for a line (custom collection route)
// Mirrors: GET /collection/order?lineNumber={n}
export const fetchCollectionOrder = async (lineNumber, options = {}) => {
  const api = getApiClient();
  const res = await api.get('/collection/order', { params: { lineNumber }, ...options });
  return res.data; // { statusCode, data: [...accountNumbers] }
};

export const saveCollectionOrder = async (accounts, lineNumber) => {
  const api = getApiClient();
  const payload = { accounts };
  if (lineNumber !== undefined && lineNumber !== null) {
    payload.lineNumber = Number(lineNumber);
  }
  const res = await api.post('/collection/order', payload);
  invalidateApiCache('/collection/order');
  invalidateApiCache('/accounts');
  return res.data;
};

// Search a single account by account number (optionally scoped to a line)
// Mirrors: GET /accounts/search?accountNo={a}&lineNumber={n}
export const searchAccountRequest = async (accountNo, lineNumber, options = {}) => {
  const api = getApiClient();
  const params = { accountNo };
  if (lineNumber) params.lineNumber = lineNumber;
  const res = await api.get('/accounts/search', { params, ...options });
  return res.data; // { statusCode, data: { ...accountDetails } }
};

// Mirrors: GET /accounts/search-details?type={type}&query={query}&lineNumber={n}
export const searchAccountDetailsRequest = async ({ type, query, lineNumber }, options = {}) => {
  const api = getApiClient();
  const params = { type, query };
  if (lineNumber) params.lineNumber = lineNumber;
  const res = await api.get('/accounts/search-details', { params, ...options });
  return res.data;
};

// Customer addresses
export const fetchAddressesRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/addresses', options);
  return res.data;
};

// Mirrors NestJS: POST /addresses
export const createAddressRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/addresses', payload);
  return res.data;
};

// Mirrors NestJS: PUT /addresses/:id
export const updateAddressRequest = async (id, payload) => {
  const api = getApiClient();
  const res = await api.put(`/addresses/${id}`, payload);
  return res.data;
};

// Mirrors NestJS: GET /addresses/:id
export const fetchAddressByIdRequest = async (id, options = {}) => {
  const api = getApiClient();
  const res = await api.get(`/addresses/${id}`, options);
  return res.data;
};

// Mirrors NestJS: GET /addresses/areas
export const fetchStoredAreasRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/addresses/areas', options);
  return res.data;
};

// Mirrors NestJS: GET /addresses/line-areas
export const fetchLineAreasRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/addresses/line-areas', options);
  return res.data;
};

// Mirrors NestJS: POST /addresses/line-areas
export const createLineAreaRequest = async (name, lineNumber = null) => {
  const api = getApiClient();
  const res = await api.post('/addresses/line-areas', { name, lineNumber });
  return res.data;
};

// Mirrors NestJS: PATCH /addresses/line-areas/:id/toggle
export const toggleLineAreaRequest = async (id) => {
  const api = getApiClient();
  const res = await api.patch(`/addresses/line-areas/${id}/toggle`);
  return res.data;
};

// Update customer address with embedded GPS coords
// Mirrors: PATCH /addresses/:customerCode/gps  { address }
export const updateCustomerGpsRequest = async (customerCode, address) => {
  const api = getApiClient();
  const res = await api.patch(`/addresses/${customerCode}/gps`, { address });
  return res.data;
};

// Fetch customer details including creditLimit
// Mirrors: GET /accounts/check-customer/:customerCode
export const fetchCustomerDetailsRequest = async (customerCode, options = {}) => {
  const api = getApiClient();
  const res = await api.get(`/accounts/check-customer/${customerCode}`, options);
  return res.data;
};

// Update customer credit limit inline and persist
// Mirrors: PATCH /addresses/:customerCode/credit-limit
export const updateCustomerCreditLimitRequest = async (customerCode, creditLimit) => {
  const api = getApiClient();
  const res = await api.patch(`/addresses/${customerCode}/credit-limit`, { creditLimit: Number(creditLimit) });
  return res.data;
};

// Vouchers / Expenses Services
export const fetchVouchersRequest = async (params = {}, options = {}) => {
  const api = getApiClient();
  const res = await api.get('/vouchers', { params, ...options });
  return res.data;
};

export const addVoucherRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/vouchers', payload);
  return res.data;
};

export const updateVoucherRequest = async (id, payload) => {
  const api = getApiClient();
  const res = await api.patch(`/vouchers/${id}`, payload);
  return res.data;
};

export const deleteVoucherRequest = async (id) => {
  const api = getApiClient();
  const res = await api.delete(`/vouchers/${id}`);
  return res.data;
};

export const fetchExpenseMastersRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/expense-masters', options);
  return res.data;
};

export const createExpenseMasterRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/expense-masters', payload);
  return res.data;
};

export const updateExpenseMasterRequest = async (id, payload) => {
  const api = getApiClient();
  const res = await api.patch(`/expense-masters/${id}`, payload);
  return res.data;
};

export const fetchCashInHandRequest = async (lineNumber, date, options = {}) => {
  const api = getApiClient();
  const res = await api.get('/cash-in-hand', { params: { lineNumber, date }, ...options });
  return res.data;
};

export const saveCashInHandRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/cash-in-hand', payload);
  return res.data;
};

export const fetchUsersRequest = async (options = {}) => {
  const api = getApiClient();
  const res = await api.get('/users', options);
  return res.data;
};

// Close loan account
// Mirrors NestJS: PATCH /accounts/:id/close
export const closeLoanAccountRequest = async (id, payload) => {
  const api = getApiClient();
  const body = typeof payload === 'string' ? { closedDate: payload } : payload;
  const res = await api.patch(`/accounts/${id}/close`, body);
  return res.data;
};

// Mirrors NestJS: PATCH /accounts/:id/reopen
export const reopenLoanAccountRequest = async (id) => {
  const api = getApiClient();
  const res = await api.patch(`/accounts/${id}/reopen`);
  return res.data;
};

// Mirrors NestJS: POST /accounts
export const createLoanAccountRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/accounts', payload);
  return res.data;
};

// Mirrors NestJS: PATCH /accounts/:id
export const updateLoanAccountRequest = async (id, payload) => {
  const api = getApiClient();
  const res = await api.patch(`/accounts/${id}`, payload);
  return res.data;
};

// Mirrors NestJS: GET /accounts/next-number?lineNumber={n}
export const getNextAccountNumberRequest = async (lineNumber, options = {}) => {
  const api = getApiClient();
  const res = await api.get('/accounts/next-number', { params: { lineNumber }, ...options });
  return res.data;
};

// Mirrors NestJS: GET /accounts/check-availability?accountNo={a}&lineNumber={n}
export const checkAccountAvailabilityRequest = async (accountNo, lineNumber, options = {}) => {
  const api = getApiClient();
  const params = { accountNo };
  if (lineNumber) params.lineNumber = lineNumber;
  const res = await api.get('/accounts/check-availability', { params, ...options });
  return res.data;
};

// --- Mock Data Fallbacks for Offline/Demo Mode ---
export const MOCK_DASHBOARD = {
  todayTarget: 100,
  todayCollected: 100,
  cashBalance: 1,
  upiBalance: 1,
  activeLoans: 1,
  overdueCount: 1,

};

export const MOCK_LINES = [
  { id: 1, lineNumber: 1, lineName: 'Town Daily Line 1', lineType: 'DAILY', borrowersCount: 15, collectedCount: 0, totalDue: 7500, totalCollected: 0 },
  { id: 2, lineNumber: 2, lineName: 'East Market Route', lineType: 'WEEKLY', borrowersCount: 10, collectedCount: 0, totalDue: 5000, totalCollected: 0 },
  { id: 3, lineNumber: 3, lineName: 'West Bazar Line', lineType: 'DAILY', borrowersCount: 12, collectedCount: 0, totalDue: 6000, totalCollected: 0 },
];

export const MOCK_LINE_CUSTOMERS = {
  1: [
    { id: 101, name: 'Ramesh Kumar', accountNo: 'LA-10024', areaName: 'Main Bazaar', lineId: 1, loanAmount: 25000, dueAmount: 500, collectedAmount: 0, status: 'PENDING', phone: '9876543210', openDate: '2026-06-01' },
    { id: 102, name: 'Sanjay Dutt', accountNo: 'LA-10036', areaName: 'Gandhi Nagar', lineId: 1, loanAmount: 15000, dueAmount: 300, collectedAmount: 0, status: 'PENDING', phone: '9812345678', openDate: '2026-06-10' },
    { id: 103, name: 'Anil Gupta', accountNo: 'LA-10018', areaName: 'Station Road', lineId: 1, loanAmount: 20000, dueAmount: 350, collectedAmount: 0, status: 'PENDING', phone: '9922334455', openDate: '2026-05-15' },
    { id: 104, name: 'Meena Kumari', accountNo: 'LA-10052', areaName: 'Temple Street', lineId: 1, loanAmount: 30000, dueAmount: 600, collectedAmount: 0, status: 'PENDING', phone: '9898989898', openDate: '2026-06-20' },
    { id: 105, name: 'Sunil Verma', accountNo: 'LA-10064', areaName: 'Main Bazaar', lineId: 1, loanAmount: 10000, dueAmount: 200, collectedAmount: 0, status: 'PENDING', phone: '9777666555', openDate: '2026-07-01' },
  ],
  2: [
    { id: 201, name: 'Priya Sharma', accountNo: 'LA-10041', areaName: 'Market Yard', lineId: 2, loanAmount: 50000, dueAmount: 1000, collectedAmount: 0, status: 'PENDING', phone: '9555666777', openDate: '2026-05-01' },
    { id: 202, name: 'Rajesh Kanna', accountNo: 'LA-10045', areaName: 'Subhash Road', lineId: 2, loanAmount: 20000, dueAmount: 400, collectedAmount: 0, status: 'PENDING', phone: '9444111222', openDate: '2026-06-15' },
  ],
  3: [
    { id: 301, name: 'Vijay Mallya', accountNo: 'LA-10099', areaName: 'King Road', lineId: 3, loanAmount: 100000, dueAmount: 2000, collectedAmount: 0, status: 'PENDING', phone: '9000000001', openDate: '2026-04-01' },
  ]
};

export const MOCK_VOUCHERS = [
  { id: 1, categoryName: 'Fuel Expenses', amount: 250, description: 'Daily line route bike fuel', date: '2026-07-06' },
  { id: 2, categoryName: 'Printing / Stationery', amount: 120, description: 'Ledger sheet printing', date: '2026-07-05' },
];
