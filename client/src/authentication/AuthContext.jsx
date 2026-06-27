import { createContext, useContext, useState, useEffect } from "react";
import { store } from "~store";
import { apiSlice } from "~services/apiSlice";
import { pincodeApi } from "~services/pincodeApi";
import { clearCollectionData } from "~store/slices/collectionSlice";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tokens, setTokens] = useState(() => {
    const savedTokens = localStorage.getItem("tokens");
    return savedTokens ? JSON.parse(savedTokens) : null;
  });
  const [isImpersonating, setIsImpersonating] = useState(() => {
    return !!localStorage.getItem("originalTokens");
  });

  // Helper functions
  const isTokenValid = (token) => {
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("tokens");
    localStorage.removeItem("user");
    localStorage.removeItem("originalTokens");
    localStorage.removeItem("originalUser");
    localStorage.removeItem("redux_collections");
    setTokens(null);
    setUser(null);
    setIsImpersonating(false);
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());
    store.dispatch(clearCollectionData());
  };

  const refreshAccessToken = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${import.meta.env.VITE_API_VERSION}/auth/refresh`, {
        method: 'POST',
        credentials: 'include', // Include cookies
      });

      const data = await response.json();

      if (data.statusCode === 200) {
        const newTokens = data.data;
        setTokens(newTokens);
        localStorage.setItem("tokens", JSON.stringify(newTokens));
        return newTokens.accessToken;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      logout();
    }
    return null;
  };

  const impersonate = (impersonationTokens, impersonationUser) => {
    if (!localStorage.getItem("originalTokens")) {
      localStorage.setItem("originalTokens", localStorage.getItem("tokens") || "");
      localStorage.setItem("originalUser", localStorage.getItem("user") || "");
    }
    setTokens(impersonationTokens);
    setUser(impersonationUser);
    localStorage.setItem("tokens", JSON.stringify(impersonationTokens));
    localStorage.setItem("user", JSON.stringify(impersonationUser));
    setIsImpersonating(true);
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());
  };

  const exitImpersonation = () => {
    const originalTokens = localStorage.getItem("originalTokens");
    const originalUser = localStorage.getItem("originalUser");

    if (originalTokens && originalUser) {
      const parsedTokens = JSON.parse(originalTokens);
      const parsedUser = JSON.parse(originalUser);
      setTokens(parsedTokens);
      setUser(parsedUser);
      localStorage.setItem("tokens", originalTokens);
      localStorage.setItem("user", originalUser);
    } else {
      logout();
    }
    localStorage.removeItem("originalTokens");
    localStorage.removeItem("originalUser");
    setIsImpersonating(false);
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());
  };

  const getValidAccessToken = async () => {
    if (!tokens) return null;

    if (isTokenValid(tokens.accessToken)) {
      return tokens.accessToken;
    }

    if (localStorage.getItem("originalTokens")) {
      exitImpersonation();
      return null;
    }

    // Try to refresh token from cookie
    return await refreshAccessToken();
  };

  // Login → save tokens and user info
  const login = async (identifier, password) => {
    try {
      const result = await store.dispatch(
        apiSlice.endpoints.login.initiate({ identifier, password })
      ).unwrap();

      if (result.statusCode === 200) {
        const { accessToken } = result.data;

        // Decode token to get user info
        const payload = JSON.parse(atob(accessToken.split('.')[1]));
        const userInfo = {
          id: payload.sub,
          email: payload.email,
          role: payload.role,
          name: payload.email.split('@')[0], // Temporary name from email
          uniqueCode: payload.uniqueCode,
          companyName: payload.companyName || payload.clientName,
        };

        // Save only access token (refresh token is in HTTP-only cookie)
        const tokenData = { accessToken };
        setTokens(tokenData);
        setUser(userInfo);

        localStorage.setItem("tokens", JSON.stringify(tokenData));
        localStorage.setItem("user", JSON.stringify(userInfo));

        return { success: true, user: userInfo };
      } else {
        return { success: false, error: result.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error?.data?.message || error.message || 'Network error. Please try again.' };
    }
  };

  // Load user from localStorage on first render
  useEffect(() => {
    const savedTokens = localStorage.getItem("tokens");
    const savedUser = localStorage.getItem("user");

    if (savedTokens && savedUser) {
      const parsedTokens = JSON.parse(savedTokens);
      const parsedUser = JSON.parse(savedUser);

      // Check if access token is still valid
      if (isTokenValid(parsedTokens.accessToken)) {
        setTokens(parsedTokens);
        setUser(parsedUser);
        setLoading(false);
      } else {
        if (localStorage.getItem("originalTokens")) {
          exitImpersonation();
          setLoading(false);
        } else {
          // Try to refresh token from cookie
          refreshAccessToken().then((newToken) => {
            if (newToken) {
              // Successfully refreshed
              setTokens({ accessToken: newToken });
              setUser(parsedUser);
            } else {
              // Refresh failed, logout
              logout();
            }
            setLoading(false);
          });
        }
      }
    } else {
      setLoading(false);
    }
  }, []);

  // API call helper with automatic token refresh
  const apiCall = async (url, options = {}) => {
    const token = await getValidAccessToken();

    const headers = {
      ...options.headers,
    };

    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    return response;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, apiCall, getValidAccessToken, isImpersonating, impersonate, exitImpersonation }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
