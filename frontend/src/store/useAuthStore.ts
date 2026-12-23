import axios from "axios";
import { create } from "zustand";
import type { AuthStatus, LoginPayload, User } from "./types";
import { persist } from "zustand/middleware";
import { AxiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { useChatsStore } from "./useChatsStore";

let refreshPromise: Promise<string> | null = null;

const clearClientSession = (
  set: (partial: Partial<AuthStore>) => void,
) => {
  useChatsStore.setState({
    allContacts: [],
    allChats: [],
    allMessages: [],
    selectedContact: null,
    activeTab: "chats",
  });
  set({
    accessToken: null,
    user: null,
    status: "unauthenticated",
  });
};

interface AuthStore {
  accessToken: string | null;
  user: User | null;
  status: AuthStatus;

  login: (payload: LoginPayload) => void;
  logout: () => Promise<void>;
  refreshSession: () => Promise<string>;
  checkAuth: () => Promise<void>;

  setAccessToken: (token: string) => void;
  setUser: (user: User | null) => void;

  setStatus: (status: AuthStatus) => void;
  updateProfile: (profilePic: File) => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      accessToken: null,
      user: null,
      status: "checking" as AuthStatus,

      login: ({ accessToken, user }) =>
        set({
          accessToken,
          user,
          status: "authenticated",
        }),

      logout: async () => {
        try {
          await AxiosInstance.post("/auth/logout");
          toast.success("Logged out successfully");
        } catch (error) {
          toast.error("Server logout failed; signed out locally.");
          console.error("Logout request failed:", error);
        } finally {
          clearClientSession(set);
        }
      },

      refreshSession: async () => {
        if (refreshPromise) {
          return refreshPromise;
        }

        refreshPromise = (async () => {
          try {
            const res = await AxiosInstance.post("/auth/refresh");
            set({
              accessToken: res.data.accessToken,
              user: res.data.user,
              status: "authenticated",
            });
            return res.data.accessToken as string;
          } catch (error) {
            const statusCode = axios.isAxiosError(error)
              ? error.response?.status
              : undefined;

            if (
              get().status === "checking" ||
              statusCode === 401 ||
              statusCode === 403
            ) {
              clearClientSession(set);
            }

            throw error;
          } finally {
            refreshPromise = null;
          }
        })();

        return refreshPromise;
      },

      checkAuth: async () => {
        const { status, refreshSession } = get();
        if (status === "authenticated") return;

        try {
          await refreshSession();
        } catch (error) {
          console.error("Auth check failed:", error);
        }
      },

      setAccessToken: (token) =>
        set({
          accessToken: token,
          status: "authenticated",
        }),

      setUser: (user) =>
        set({
          user,
        }),

      setStatus: (status) =>
        set({
          status,
        }),

      updateProfile: async (profilePic: File) => {
        try {
          // multipart/form-data lets the browser stream the raw file without
          // inflating it as base64 (+33%) in a JSON payload.
          const formData = new FormData();
          formData.append("profilePic", profilePic);

          const response = await AxiosInstance.put("/auth/update-profile", formData);
          set((state) => ({
            user: state.user
              ? {
                  ...state.user,
                  profilePicture: response.data.user.profilePicture,
                }
              : null,
          }));
          toast.success("Profile updated successfully");
        } catch (error) {
          console.error("Failed to update profile:", error);
          throw error;
        }
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);