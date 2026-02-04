import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [tokens, setTokens] = useState(() => {
    const savedTokens = localStorage.getItem("tokens");
    return savedTokens ? JSON.parse(savedTokens) : null;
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
    setTokens(null);
    setUser(null);
  };

  const refreshAccessToken = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${import.meta.env.VITE_API_VERSION}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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

  const getValidAccessToken = async () => {
    if (!tokens) return null;

    if (isTokenValid(tokens.accessToken)) {
      return tokens.accessToken;
    }

    // Try to refresh token from cookie
    return await refreshAccessToken();
  };

  // Login → save tokens and user info
  const login = async (identifier, password) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${import.meta.env.VITE_API_VERSION}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for refresh token
        body: JSON.stringify({ identifier, password }),
      });

      const data = await response.json();

      if (data.statusCode === 200) {
        const { accessToken } = data.data;

        // Decode token to get user info
        const payload = JSON.parse(atob(accessToken.split('.')[1]));
        const userInfo = {
          id: payload.sub,
          email: payload.email,
          role: payload.role,
          name: payload.email.split('@')[0], // Temporary name from email
        };

        // Save only access token (refresh token is in HTTP-only cookie)
        const tokenData = { accessToken };
        setTokens(tokenData);
        setUser(userInfo);

        localStorage.setItem("tokens", JSON.stringify(tokenData));
        localStorage.setItem("user", JSON.stringify(userInfo));

        return { success: true, user: userInfo };
      } else {
        return { success: false, error: data.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error. Please try again.' };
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
        });
      }
    }
  }, []);

  // API call helper with automatic token refresh
  const apiCall = async (url, options = {}) => {
    const token = await getValidAccessToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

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
    <AuthContext.Provider value={{ user, login, logout, apiCall, getValidAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
