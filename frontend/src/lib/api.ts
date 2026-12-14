import axios from 'axios';

const apiBaseUrl = (import.meta.env.VITE_API_URL as string | undefined ?? '/api').replace(/\/$/, '');

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/** Pull the most useful message out of an API failure, falling back to a plain-language default. */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: string } | undefined)?.message;
    if (serverMessage) {
      return serverMessage;
    }
    if (!error.response) {
      return 'Cannot reach the server. Check your connection and try again.';
    }
  }

  return fallback;
}

export default api;
