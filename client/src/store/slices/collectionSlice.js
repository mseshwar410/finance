import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  lineCollections: {}, // cache key: `${lineNumber}_${date}` -> Array of collections
  lineOrder: {}, // cache key: `${lineNumber}` -> Array of accounts in collection order
  lineCustomerEntryData: {}, // cache key: `${lineNumber}` -> { [accountNo]: customerDetails }
  queue: [], // Array of queued collections: { id, loanAccountId, accountNo, customerName, lineNumber, date, collectionAmount, collectedAmount, paymentMode, status, error, createdAt }
};

const collectionSlice = createSlice({
  name: 'collection',
  initialState,
  reducers: {
    setLineCollections: (state, action) => {
      const { lineNumber, date, data } = action.payload;
      const key = `${lineNumber}_${date}`;
      state.lineCollections[key] = data;
    },
    setLineOrder: (state, action) => {
      const { lineNumber, data } = action.payload;
      state.lineOrder[lineNumber] = data;
    },
    setLineCustomerEntryData: (state, action) => {
      const { lineNumber, accountNo, data } = action.payload;
      if (!state.lineCustomerEntryData[lineNumber]) {
        state.lineCustomerEntryData[lineNumber] = {};
      }
      state.lineCustomerEntryData[lineNumber][accountNo] = data;
    },
    setBulkLineCustomerEntryData: (state, action) => {
      const { lineNumber, dataMap } = action.payload;
      state.lineCustomerEntryData[lineNumber] = {
        ...state.lineCustomerEntryData[lineNumber],
        ...dataMap
      };
    },
    addCollectionToQueue: (state, action) => {
      const { accountNo, date } = action.payload;
      // Filter out any existing pending/failed queue item for the same account on the same day to avoid duplicate items
      state.queue = state.queue.filter(
        item => !(item.accountNo === accountNo && item.date === date && item.status !== 'success')
      );
      state.queue.push({
        ...action.payload,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
    },
    updateQueueStatus: (state, action) => {
      const { id, status, error } = action.payload;
      const item = state.queue.find(item => item.id === id);
      if (item) {
        item.status = status;
        if (error !== undefined) {
          item.error = error;
        }
      }
    },
    removeQueueItem: (state, action) => {
      const id = action.payload;
      state.queue = state.queue.filter(item => item.id !== id);
    },
    clearCollectionData: () => initialState,
  },
});

export const {
  setLineCollections,
  setLineOrder,
  setLineCustomerEntryData,
  setBulkLineCustomerEntryData,
  addCollectionToQueue,
  updateQueueStatus,
  removeQueueItem,
  clearCollectionData,
} = collectionSlice.actions;

export default collectionSlice.reducer;
