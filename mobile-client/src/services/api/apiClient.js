import axios from 'axios';

// Production backend (Railway). Overridden by EXPO_PUBLIC_API_URL from .env / .env.production

let clientInstance = null;
let currentBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let currentToken = null;

export const configureApiClient = (url, token = null) => {
  currentBaseUrl = url;
  currentToken = token;
  clientInstance = axios.create({
    baseURL: `${url}/api/v1`,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 8000
  });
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

export const fetchProfileRequest = async (token) => {
  const api = axios.create({
    baseURL: `${currentBaseUrl}/api/v1`,
    headers: { Authorization: `Bearer ${token}` }
  });
  const res = await api.get('/auth/profile');
  return res.data;
};

// Lines Services
export const fetchLinesRequest = async () => {
  const api = getApiClient();
  const res = await api.get('/lines');
  return res.data;
};

// Collections Services
export const recordCollectionRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/collections', payload);
  return res.data;
};

// Fetch all ACTIVE accounts for a given line number
// Mirrors: GET /accounts?status=ACTIVE&lineNumber={lineNumber}
export const fetchAccountsByLine = async (lineNumber) => {
  const api = getApiClient();
  const res = await api.get('/accounts', { params: { status: 'ACTIVE', lineNumber } });
  return res.data; // { statusCode, data: [...accounts] }
};

// Fetch today's (or any date's) collections for a line
// Mirrors: GET /collections/date?date=YYYY-MM-DD&lineNumber={n}
export const fetchCollectionsByDate = async (date, lineNumber) => {
  const api = getApiClient();
  const res = await api.get('/collections/date', { params: { date, lineNumber } });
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
export const fetchCollectionsByAccount = async (loanAccountId) => {
  const api = getApiClient();
  const res = await api.get(`/collections/account/${loanAccountId}`);
  return res.data;
};

// Fetch the ordered account list for a line (custom collection route)
// Mirrors: GET /collection/order?lineNumber={n}
export const fetchCollectionOrder = async (lineNumber) => {
  const api = getApiClient();
  const res = await api.get('/collection/order', { params: { lineNumber } });
  return res.data; // { statusCode, data: [...accountNumbers] }
};

// Search a single account by account number (optionally scoped to a line)
// Mirrors: GET /accounts/search?accountNo={a}&lineNumber={n}
export const searchAccountRequest = async (accountNo, lineNumber) => {
  const api = getApiClient();
  const params = { accountNo };
  if (lineNumber) params.lineNumber = lineNumber;
  const res = await api.get('/accounts/search', { params });
  return res.data; // { statusCode, data: { ...accountDetails } }
};

// Update customer address with embedded GPS coords
// Mirrors: PATCH /addresses/:customerCode/gps  { address }
export const updateCustomerGpsRequest = async (customerCode, address) => {
  const api = getApiClient();
  const res = await api.patch(`/addresses/${customerCode}/gps`, { address });
  return res.data;
};

// Vouchers / Expenses Services
export const addVoucherRequest = async (payload) => {
  const api = getApiClient();
  const res = await api.post('/vouchers', payload);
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
  { id: 1, lineNumber: 1, lineName: 'Town Daily Line 1', lineType: 'DAILY', borrowersCount: 15, collectedCount: 12, totalDue: 7500, totalCollected: 6000 },
  { id: 2, lineNumber: 2, lineName: 'East Market Route', lineType: 'WEEKLY', borrowersCount: 10, collectedCount: 4, totalDue: 5000, totalCollected: 2000 },
  { id: 3, lineNumber: 3, lineName: 'West Bazar Line', lineType: 'DAILY', borrowersCount: 12, collectedCount: 0, totalDue: 6000, totalCollected: 0 },
];

export const MOCK_LINE_CUSTOMERS = {
  1: [
    { id: 101, name: 'Ramesh Kumar', accountNo: 'LA-10024', areaName: 'Main Bazaar', lineId: 1, loanAmount: 25000, dueAmount: 500, collectedAmount: 500, status: 'PAID', phone: '9876543210', paymentMode: 'CASH' },
    { id: 102, name: 'Sanjay Dutt', accountNo: 'LA-10036', areaName: 'Gandhi Nagar', lineId: 1, loanAmount: 15000, dueAmount: 300, collectedAmount: 0, status: 'PENDING', phone: '9812345678' },
    { id: 103, name: 'Anil Gupta', accountNo: 'LA-10018', areaName: 'Station Road', lineId: 1, loanAmount: 20000, dueAmount: 350, collectedAmount: 350, status: 'PAID', phone: '9922334455', paymentMode: 'CASH' },
    { id: 104, name: 'Meena Kumari', accountNo: 'LA-10052', areaName: 'Temple Street', lineId: 1, loanAmount: 30000, dueAmount: 600, collectedAmount: 0, status: 'PENDING', phone: '9898989898' },
    { id: 105, name: 'Sunil Verma', accountNo: 'LA-10064', areaName: 'Main Bazaar', lineId: 1, loanAmount: 10000, dueAmount: 200, collectedAmount: 0, status: 'PENDING', phone: '9777666555' },
  ],
  2: [
    { id: 201, name: 'Priya Sharma', accountNo: 'LA-10041', areaName: 'Market Yard', lineId: 2, loanAmount: 50000, dueAmount: 1000, collectedAmount: 1000, status: 'PAID', phone: '9555666777', paymentMode: 'UPI' },
    { id: 202, name: 'Rajesh Kanna', accountNo: 'LA-10045', areaName: 'Subhash Road', lineId: 2, loanAmount: 20000, dueAmount: 400, collectedAmount: 0, status: 'PENDING', phone: '9444111222' },
  ],
  3: [
    { id: 301, name: 'Vijay Mallya', accountNo: 'LA-10099', areaName: 'King Road', lineId: 3, loanAmount: 100000, dueAmount: 2000, collectedAmount: 0, status: 'PENDING', phone: '9000000001' },
  ]
};

export const MOCK_VOUCHERS = [
  { id: 1, categoryName: 'Fuel Expenses', amount: 250, description: 'Daily line route bike fuel', date: '2026-07-06' },
  { id: 2, categoryName: 'Printing / Stationery', amount: 120, description: 'Ledger sheet printing', date: '2026-07-05' },
];
