"use client";

import React, { useContext, useEffect, useState } from "react";
import useLocalStorageState from "use-local-storage-state";

import { queryClient } from "./query";

export type AuthType = {
  user: any;
};

const initialData: AuthType = {
  user: undefined,
};

type ProviderType = {
  loggedIn: boolean;
  data: AuthType;
  onSaveUserData: any;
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

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [data, setData] = useLocalStorageState("auth", {
    defaultValue: initialData,
  });
 
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(false);
  }, [setIsLoading]);
  const onSaveUserData = (user: any) => {
    setData((prevData) => ({ ...prevData, user }));
  };
 
  const onLogout = () => {
    setData((prevData) => ({ ...prevData, user: undefined }));
    // Clear all API cache. Makes sure we have correct data
    queryClient.clear();
  };
  const loggedIn = !!data.user && data.user !== "";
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
