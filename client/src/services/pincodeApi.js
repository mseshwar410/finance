import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const pincodeApi = createApi({
  reducerPath: 'pincodeApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'https://api.postalpincode.in/' }),
  endpoints: (builder) => ({
    getPincodeDetails: builder.query({
      query: (pincode) => `pincode/${pincode}`,
    }),
  }),
});

export const { useGetPincodeDetailsQuery } = pincodeApi;
