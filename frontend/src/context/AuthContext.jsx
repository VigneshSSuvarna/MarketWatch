import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { setUnauthorizedHandler } from '../services/api';
import { createAuthenticatedSocket } from '../services/socket';
import { useToast } from '../components/ui';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { toast } = useToast();
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [manualLogout, setManualLogout] = useState(false);
  const [socket, setSocket] = useState(null);

  const socketRef = useRef(null);
  const tokenRef = useRef(token);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const disconnectSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSocket(null);
  }, []);

  const logout = useCallback(
    ({ manual = true } = {}) => {
      localStorage.removeItem('token');
      tokenRef.current = null;
      disconnectSocket();
      setToken(null);
      setUser(null);
      setAuthError('');
      setLoading(false);
      setManualLogout(Boolean(manual));
    },
    [disconnectSocket]
  );

  const retryLoadUser = useCallback(() => {
    setAuthError('');
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout({ manual: false });
      toast({ message: 'Session expired or revoked. Please sign in again.', tone: 'error' });
    });
    return () => setUnauthorizedHandler(null);
  }, [logout, toast]);

  useEffect(() => {
    let active = true;
    async function loadUser() {
      if (!token) {
        if (active) {
          setUser(null);
          setAuthError('');
          setLoading(false);
        }
        return;
      }
      if (active) {
        setLoading(true);
        setAuthError('');
      }
      try {
        const data = await authService.getMe();
        if (active) {
          setUser(data.user);
          setAuthError('');
          setManualLogout(false);
        }
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401) {
          logout({ manual: false });
        } else {
          // Keep token on network or server errors so user can retry
          setAuthError(
            err?.response?.data?.message ||
              'Unable to verify your session. Check your connection and retry.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadUser();
    return () => {
      active = false;
    };
  }, [token, reloadTick, logout]);

  // Cross-tab login/logout sync + bfcache pageshow session check
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== null && event.key !== 'token') return;
      const nextToken = event.key === null ? localStorage.getItem('token') : event.newValue;
      if (!nextToken) {
        logout({ manual: true });
      } else if (nextToken !== tokenRef.current) {
        setManualLogout(false);
        setAuthError('');
        setLoading(true);
        setToken(nextToken);
      }
    };

    const handlePageShow = (event) => {
      if (!event.persisted) return;
      const currentToken = localStorage.getItem('token');
      if (!currentToken) {
        logout({ manual: false });
      } else if (currentToken !== tokenRef.current) {
        setManualLogout(false);
        setAuthError('');
        setLoading(true);
        setToken(currentToken);
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [logout]);

  const userId = user?._id || null;

  useEffect(() => {
    if (!token || !userId) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return undefined;
    }

    const nextSocket = createAuthenticatedSocket(token);
    socketRef.current = nextSocket;

    const handleConnect = () => {
      setSocket(nextSocket);
    };

    const handleDisconnect = () => {
      setSocket((prev) => (prev === nextSocket ? null : prev));
    };

    const handleNewNotification = ({ notification }) => {
      if (!notification) return;
      toast({
        message: notification.title || 'New price alert triggered',
        tone: 'info',
      });
    };

    nextSocket.on('connect', handleConnect);
    nextSocket.on('disconnect', handleDisconnect);
    nextSocket.on('notification:new', handleNewNotification);

    return () => {
      nextSocket.off('connect', handleConnect);
      nextSocket.off('disconnect', handleDisconnect);
      nextSocket.off('notification:new', handleNewNotification);
      nextSocket.disconnect();
      if (socketRef.current === nextSocket) {
        socketRef.current = null;
      }
      setSocket((prev) => (prev === nextSocket ? null : prev));
    };
  }, [token, userId, toast, disconnectSocket]);

  const login = useCallback(async (credentials, { requireAdmin = false } = {}) => {
    const data = await authService.login(credentials);

    if (requireAdmin && data?.user?.role !== 'admin') {
      const err = new Error(
        'This account does not have admin access. Switch to User Dashboard to sign in.'
      );
      err.code = 'ADMIN_REQUIRED';
      throw err;
    }

    localStorage.setItem('token', data.token);
    tokenRef.current = data.token;
    setManualLogout(false);
    setAuthError('');
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('token', data.token);
    tokenRef.current = data.token;
    setManualLogout(false);
    setAuthError('');
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const updateUser = useCallback((partialOrUser) => {
    setUser((prev) => {
      if (!prev) return partialOrUser;
      if (typeof partialOrUser === 'function') return partialOrUser(prev);
      return { ...prev, ...partialOrUser };
    });
  }, []);

  const setSession = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem('token', newToken);
      tokenRef.current = newToken;
      setManualLogout(false);
      setAuthError('');
      setToken(newToken);
    }
    if (newUser) {
      setUser(newUser);
    }
  }, []);

  const hideCommodity = useCallback(async (commodityId) => {
    const data = await authService.hideCommodity(commodityId);
    setUser((prev) =>
      prev ? { ...prev, hiddenCommodities: data.hiddenCommodities || [] } : prev
    );
    return data.hiddenCommodities || [];
  }, []);

  const restoreCommodity = useCallback(async (commodityId) => {
    const data = await authService.restoreCommodity(commodityId);
    setUser((prev) =>
      prev ? { ...prev, hiddenCommodities: data.hiddenCommodities || [] } : prev
    );
    return data.hiddenCommodities || [];
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authError,
        manualLogout,
        socket,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        retryLoadUser,
        updateUser,
        setSession,
        hideCommodity,
        restoreCommodity,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
