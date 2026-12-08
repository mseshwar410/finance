import { useAuth } from '../authentication/AuthContext';
import { toast } from 'sonner';

export function useApi() {
  const { apiCall } = useAuth();

  const request = async (path, options = {}) => {
    const { showErrorToast = true, showSuccessToast = false, successMessage, ...fetchOptions } = options;
    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
    const version = import.meta.env.VITE_API_VERSION || 'v1';
    const url = `${baseUrl}/api/${version}${path.startsWith('/') ? path : `/${path}`}`;

    try {
      if (fetchOptions.body && typeof fetchOptions.body === 'object') {
        fetchOptions.body = JSON.stringify(fetchOptions.body);
        if (!fetchOptions.headers) {
          fetchOptions.headers = {};
        }
        if (!fetchOptions.headers['Content-Type']) {
          fetchOptions.headers['Content-Type'] = 'application/json';
        }
      }

      const response = await apiCall(url, fetchOptions);
      let resData = null;
      try {
        resData = await response.json();
      } catch (e) {
        // Response has no json body or invalid json
      }

      if (!response.ok) {
        const errMsg = resData?.message || `Server error: ${response.status}`;
        throw new Error(errMsg);
      }

      if (showSuccessToast) {
        toast.success(successMessage || 'Action completed successfully');
      }

      return resData;
    } catch (error) {
      console.error(`API Error on ${path}:`, error);
      if (showErrorToast) {
        toast.error(error.message || 'Something went wrong');
      }
      throw error;
    }
  };

  return { request };
}
