"use client";

import React, { useContext, useSyncExternalStore } from "react";
import useLocalStorageState from "use-local-storage-state";

import { queryClient } from "./query";

export type AuthUser = Record<string, unknown>;
export type AuthType = {
  user: AuthUser | undefined;
};

const initialData: AuthType = {
  user: undefined,
};

type ProviderType = {
  loggedIn: boolean;
  data: AuthType;
  onSaveUserData: (user: AuthUser) => void;
  onLogout: () => void;
  isLoading: boolean;
};

export const AuthContext = React.createContext<ProviderType>({
  loggedIn: true,
  data: { user: {} },
  onSaveUserData: () => {},
  onLogout: () => {},
  isLoading: true,
});

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthConsumer = AuthContext.Consumer;

const subscribeHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [data, setData] = useLocalStorageState<AuthType>("auth", {
    defaultValue: initialData,
  });
 
  const isLoading = !useSyncExternalStore(subscribeHydration, clientHydrated, serverHydrated);
  const onSaveUserData = (user: AuthUser) => {
    setData((prevData) => ({ ...prevData, user }));
  };
 
  const onLogout = () => {
    setData((prevData) => ({ ...prevData, user: undefined }));
    // Clear all API cache. Makes sure we have correct data
    queryClient.clear();
  };
  const loggedIn = !!data.user;
  return (
    <AuthContext.Provider
      value={{
        loggedIn,
        data,
        onSaveUserData,
        onLogout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
