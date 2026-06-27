import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from '~services/apiSlice';
import { pincodeApi } from '~services/pincodeApi';
import { persistStore, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import rootReducer from './rootReducer';

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(apiSlice.middleware, pincodeApi.middleware),
  devTools: import.meta.env.DEV,
});

export const persistor = persistStore(store);
