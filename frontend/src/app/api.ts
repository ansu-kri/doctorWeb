import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { clearSession } from "../utils/auth";

const BASE_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "");

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers) => {
    const token = localStorage.getItem("token");
    if (token) headers.set("authorization", `Bearer ${token}`);
    return headers;
  },
});

export const api = createApi({
  reducerPath: "api",
  baseQuery: async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result.error?.status === 401) clearSession();
    return result;
  },
  tagTypes: ["Auth", "Doctors", "Appointments", "Admin", "Catalog", "Notifications"],
  endpoints: () => ({}),
});

export default api;