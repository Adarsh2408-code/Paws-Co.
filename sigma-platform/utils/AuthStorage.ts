import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'auth_refresh_token';
const USER_KEY = 'auth_user';
const CLIENT_DEVICE_ID_KEY = 'auth_client_device_id';
const CURRENT_SESSION_ID_KEY = 'auth_current_session_id';

function generateClientDeviceId(): string {
  return `cd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

const isWeb = Platform.OS === 'web';

export const AuthStorage = {
  async saveToken(token: string) {
    if (!token) return;
    try {
      if (isWeb) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to save token', e);
    }
  },

  async getToken() {
    try {
      if (isWeb) {
        return localStorage.getItem(TOKEN_KEY);
      }
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch (e) {
      console.error('AuthStorage: Failed to get token', e);
      return null;
    }
  },

  async removeToken() {
    try {
      if (isWeb) {
        localStorage.removeItem(TOKEN_KEY);
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to remove token', e);
    }
  },

  async saveRefreshToken(token: string) {
    if (!token) return;
    try {
      if (isWeb) {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
      } else {
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to save refresh token', e);
    }
  },

  async getRefreshToken() {
    try {
      if (isWeb) {
        return localStorage.getItem(REFRESH_TOKEN_KEY);
      }
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    } catch (e) {
      console.error('AuthStorage: Failed to get refresh token', e);
      return null;
    }
  },

  async removeRefreshToken() {
    try {
      if (isWeb) {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
      } else {
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to remove refresh token', e);
    }
  },

  async saveUser(user: any) {
    if (!user) return;
    try {
      const userStr = JSON.stringify(user);
      if (isWeb) {
        localStorage.setItem(USER_KEY, userStr);
      } else {
        await SecureStore.setItemAsync(USER_KEY, userStr);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to save user', e);
    }
  },

  async getUser() {
    try {
      const userStr = isWeb ? localStorage.getItem(USER_KEY) : await SecureStore.getItemAsync(USER_KEY);
      return userStr ? JSON.parse(userStr) : null;
    } catch (e) {
      console.error('AuthStorage: Failed to get user', e);
      return null;
    }
  },

  async clear() {
    try {
      if (isWeb) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(CURRENT_SESSION_ID_KEY);
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
        try {
          await SecureStore.deleteItemAsync(CURRENT_SESSION_ID_KEY);
        } catch {
          /* optional key */
        }
      }
    } catch (e) {
      console.error('AuthStorage: Failed to clear storage', e);
    }
  },

  async ensureClientDeviceId(): Promise<string> {
    try {
      const existing = isWeb
        ? localStorage.getItem(CLIENT_DEVICE_ID_KEY)
        : await SecureStore.getItemAsync(CLIENT_DEVICE_ID_KEY);
      if (existing) {
        return existing;
      }
      const id = generateClientDeviceId();
      if (isWeb) {
        localStorage.setItem(CLIENT_DEVICE_ID_KEY, id);
      } else {
        await SecureStore.setItemAsync(CLIENT_DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) {
      console.error('AuthStorage: ensureClientDeviceId failed', e);
      return generateClientDeviceId();
    }
  },

  async saveCurrentSessionId(sessionId: string) {
    if (!sessionId) return;
    try {
      if (isWeb) {
        localStorage.setItem(CURRENT_SESSION_ID_KEY, sessionId);
      } else {
        await SecureStore.setItemAsync(CURRENT_SESSION_ID_KEY, sessionId);
      }
    } catch (e) {
      console.error('AuthStorage: Failed to save session id', e);
    }
  },

  async getCurrentSessionId(): Promise<string | null> {
    try {
      return isWeb
        ? localStorage.getItem(CURRENT_SESSION_ID_KEY)
        : await SecureStore.getItemAsync(CURRENT_SESSION_ID_KEY);
    } catch (e) {
      console.error('AuthStorage: Failed to get session id', e);
      return null;
    }
  },
};
