import { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  const [socket, setSocket] = useState(null);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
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
          setLoading(false);
        }
        return;
      }
      try {
        const data = await authService.getMe();
        if (active) setUser(data.user);
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    }
    loadUser();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const userId = user?._id || null;

  useEffect(() => {
    if (!token || !userId) {
      return undefined;
    }

    const nextSocket = createAuthenticatedSocket(token);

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
      setSocket((prev) => (prev === nextSocket ? null : prev));
    };
  }, [token, userId, toast]);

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
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('token', data.token);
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
        socket,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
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