import { io } from 'socket.io-client';

function getSocketBaseUrl() {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (!apiUrl) {
    if (import.meta.env.PROD) {
      console.warn('VITE_API_URL is not configured; falling back to window.location.origin');
      return typeof window !== 'undefined' ? window.location.origin : '';
    }
    return 'http://localhost:5000';
  }
  return apiUrl.replace(/\/api\/?$/, '');
}

export function createAuthenticatedSocket(token) {
  if (!token) return null;
  const baseUrl = getSocketBaseUrl();
  if (!baseUrl) return null;

  return io(baseUrl, {
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });
}