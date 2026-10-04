import { Redirect, Slot } from "expo-router";
import { ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { getStoredAuth, checkAuth, clearStoredAuth } from "@/api/auth/authService";

function AppLayout() {
  const [checking, setChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function verifySession() {
      try {
        const stored = await getStoredAuth();

        // No token at all → must log in
        if (!stored?.accessToken) {
          setIsAuthenticated(false);
          return;
        }

        try {
          const result = await checkAuth(stored.accessToken);

          if (result.success && result.data?.authenticated) {
            // Backend confirmed: token is valid
            setIsAuthenticated(true);
          } else {
            // Backend explicitly rejected the token → clear it and go to sign-in
            await clearStoredAuth();
            setIsAuthenticated(false);
          }
        } catch {
          // Network / server error — we cannot verify right now.
          // Token is present so treat as authenticated; real API calls
          // will return 401 if the token is actually invalid.
          setIsAuthenticated(true);
        }
      } catch {
        setIsAuthenticated(false);
      } finally {
        setChecking(false);
      }
    }

    verifySession();
  }, []);

  if (checking) {
    return (
      <SafeAreaView className="bg-white h-full flex justify-center items-center">
        <ActivityIndicator color="#0061FF" size="large" />
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return <Slot />;
}

export default AppLayout;
