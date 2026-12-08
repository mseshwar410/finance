import { createContext, useContext, useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { store } from "~store";
import { apiSlice } from "~services/apiSlice";
import { pincodeApi } from "~services/pincodeApi";
import { clearCollectionData } from "~store/slices/collectionSlice";
import { setProfile, clearProfile, setImpersonation, clearImpersonation, updateActiveTokens } from "~store/slices/profileSlice";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const userList = useSelector((state) => state.profile.user);
  const activeSession = userList[0] || null;
  const user = activeSession?.profile || null;
  const tokens = activeSession?.tokens || null;
  const isImpersonating = userList.length > 1;
  const originalSession = isImpersonating ? userList[userList.length - 1] : null;
  const originalTokens = originalSession?.tokens || null;
  const originalUser = originalSession?.profile || null;
  const [loading, setLoading] = useState(true);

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
    localStorage.removeItem("redux_collections");
    dispatch(clearProfile());
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());
    store.dispatch(clearCollectionData());
  };

  const refreshAccessToken = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
      const apiVersion = import.meta.env.VITE_API_VERSION || 'v1';
      const response = await fetch(`${apiBaseUrl}/api/${apiVersion}/auth/refresh`, {
        method: 'POST',
        credentials: 'include', // Include cookies
      });

      const data = await response.json();

      if (data.statusCode === 200) {
        const newTokens = data.data;
        dispatch(updateActiveTokens(newTokens));
        localStorage.setItem("tokens", JSON.stringify(newTokens));
        return newTokens.accessToken;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      logout();
    }
    return null;
  };

  const impersonate = async (impersonationTokens) => {
    const originalTokens = tokens;

    localStorage.setItem("tokens", JSON.stringify(impersonationTokens));
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());

    try {
      const profileResult = await store.dispatch(
        apiSlice.endpoints.getProfile.initiate(undefined, { forceRefetch: true })
      ).unwrap();

      const profileData = profileResult?.data ?? {};
      const userInfo = {
        id: profileData.id,
        email: profileData.email,
        role: profileData.role,
        name: profileData.name,
        uniqueCode: profileData.client?.uniqueCode || null,
        companyName: profileData.client?.name || null,
      };

      dispatch(setImpersonation({
        profile: userInfo,
        tokens: impersonationTokens,
      }));

      return userInfo;
    } catch (err) {
      if (originalTokens) {
        localStorage.setItem("tokens", JSON.stringify(originalTokens));
      } else {
        localStorage.removeItem("tokens");
      }
      store.dispatch(apiSlice.util.resetApiState());
      store.dispatch(pincodeApi.util.resetApiState());
      throw err;
    }
  };

  const exitImpersonation = () => {
    if (originalTokens && originalUser) {
      localStorage.setItem("tokens", JSON.stringify(originalTokens));
      dispatch(clearImpersonation());
    } else {
      logout();
    }
    store.dispatch(apiSlice.util.resetApiState());
    store.dispatch(pincodeApi.util.resetApiState());
  };

  const getValidAccessToken = async () => {
    if (!tokens) return null;

    if (isTokenValid(tokens.accessToken)) {
      return tokens.accessToken;
    }

    if (originalTokens) {
      exitImpersonation();
      return null;
    }

    // Try to refresh token from cookie
    return await refreshAccessToken();
  };

  // Login → save tokens and load user info from profile endpoint
  const login = async (identifier, password) => {
    try {
      const result = await store.dispatch(
        apiSlice.endpoints.login.initiate({ identifier, password })
      ).unwrap();

      if (result.statusCode === 200) {
        const { accessToken } = result.data;
        const tokenData = { accessToken };
        
        // Save tokens immediately so they are available to customBaseQuery for next requests
        localStorage.setItem("tokens", JSON.stringify(tokenData));

        // Fetch user profile from api
        const profileResult = await store.dispatch(
          apiSlice.endpoints.getProfile.initiate(undefined, { forceRefetch: true })
        ).unwrap();
        
        const profileData = profileResult?.data ?? {};
        const userInfo = {
          id: profileData.id,
          email: profileData.email,
          role: profileData.role,
          name: profileData.name,
          uniqueCode: profileData.client?.uniqueCode || null,
          companyName: profileData.client?.name || null,
        };

        dispatch(setProfile({
          profile: userInfo,
          tokens: tokenData,
        }));

        return { success: true, user: userInfo };
      } else {
        return { success: false, error: result.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error?.data?.message || error.message || 'Network error. Please try again.' };
    }
  };

  // Load user from api on first render if tokens are present
  useEffect(() => {
    const savedTokens = localStorage.getItem("tokens");

    if (savedTokens) {
      const parsedTokens = JSON.parse(savedTokens);

      const fetchAndSetProfile = async (tokenToUse) => {
        try {
          const res = await store.dispatch(
            apiSlice.endpoints.getProfile.initiate(undefined, { forceRefetch: true })
          ).unwrap();
          const profileData = res?.data ?? {};
          const userInfo = {
            id: profileData.id,
            email: profileData.email,
            role: profileData.role,
            name: profileData.name,
            uniqueCode: profileData.client?.uniqueCode || null,
            companyName: profileData.client?.name || null,
          };
          dispatch(setProfile({
            profile: userInfo,
            tokens: tokenToUse || parsedTokens,
          }));
        } catch (err) {
          console.error("Failed to fetch user profile:", err);
          logout();
        } finally {
          setLoading(false);
        }
      };

      // Check if access token is still valid
      if (isTokenValid(parsedTokens.accessToken)) {
        fetchAndSetProfile();
      } else {
        if (originalTokens) {
          exitImpersonation();
          setLoading(false);
        } else {
          // Try to refresh token from cookie
          refreshAccessToken().then((newToken) => {
            if (newToken) {
              fetchAndSetProfile({ accessToken: newToken });
            } else {
              logout();
              setLoading(false);
            }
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
