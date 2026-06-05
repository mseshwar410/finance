import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from '~services/apiSlice';
import { pincodeApi } from '~services/pincodeApi';

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
    [pincodeApi.reducerPath]: pincodeApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware, pincodeApi.middleware),
  devTools: import.meta.env.DEV,
});
