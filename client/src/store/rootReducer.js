import { combineReducers } from '@reduxjs/toolkit';
import { apiSlice } from '~services/apiSlice';
import { pincodeApi } from '~services/pincodeApi';
import { persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import collectionReducer from './slices/collectionSlice';
import profileReducer from './slices/profileSlice';

const persistConfig = {
  key: 'collection',
  storage,
};

const persistedCollectionReducer = persistReducer(persistConfig, collectionReducer);

const rootReducer = combineReducers({
  [apiSlice.reducerPath]: apiSlice.reducer,
  [pincodeApi.reducerPath]: pincodeApi.reducer,
  collection: persistedCollectionReducer,
  profile: profileReducer,
});

export default rootReducer;
