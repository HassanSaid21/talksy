import axios from "axios";
import { useAuthStore } from "../store/useAuthStore";


const getBaseURL = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (import.meta.env.MODE === "production") {
    throw new Error("VITE_API_URL must be set in production");
  }
  return "http://localhost:5000/api";
};

export const AxiosInstance = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
});


// Add a request interceptor to include the access token in the Authorization header
AxiosInstance.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken; // i used useAuthStore.getState() to access the current state of the auth store outside of a React component. This allows me to get the latest access token for each request, even if the component is not re-rendered.

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});



// Add a response interceptor to handle 401 errors and refresh the access token
AxiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // If there's no original request, reject the promise
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";
    const isAuthRoute =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/signup") ||
      requestUrl.includes("/auth/logout") ||
      requestUrl.includes("/auth/refresh");

    // Prevent infinite retry loops
    if (error.response?.status === 401 && !isAuthRoute && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const newAccessToken = await useAuthStore.getState().refreshSession();

        // Update the failed request header directly
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        // Retry original request
        return AxiosInstance(originalRequest);
      } catch (refreshError) {
        // Refresh token expired, revoked, missing, or transient refresh failure
        console.error("Refresh token error:", refreshError);

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error); // If the error is not a 401 or if the retry fails, reject the promise
  },
);
