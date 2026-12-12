import { useCallback, useEffect, useState } from "react";
import { setUnauthorizedHandler, tokenStore } from "./api";
import AuthScreen from "./components/AuthScreen";
import Home from "./components/Home";

export default function App() {
  const [token, setToken] = useState<string | null>(() => tokenStore.get());
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    // Any 401 from an authenticated call (expired or invalid token) signs you out.
    setUnauthorizedHandler(() => {
      setToken(null);
      setSessionExpired(true);
    });
  }, []);

  const handleSignedIn = useCallback((t: string) => {
    tokenStore.set(t);
    setSessionExpired(false);
    setToken(t);
  }, []);

  const handleSignOut = useCallback(() => {
    tokenStore.clear();
    setToken(null);
  }, []);

  return token ? (
    <Home onSignOut={handleSignOut} />
  ) : (
    <AuthScreen onSignedIn={handleSignedIn} sessionExpired={sessionExpired} />
  );
}
