import { useMutation, useQueryClient } from '@tanstack/react-query';
import RestAuthService from '../../../services/RestAuthService';
import { cartApi } from '../../../services/cartApi';
import { AuthStorage } from '../../../utils/AuthStorage';
import { registerDeviceSessionAfterAuth } from '../../../utils/deviceSessionRegistration';
import { useAuth } from '../../../navigation/AuthContext';
import type {
  LoginCredentials,
  AuthResponse,
  RegisterData,
  SendOtpData,
  VerifyOtpData,
  UserDetails
} from '../types/auth.types';

export function useLoginMutation(options: { autoUpdate?: boolean } = { autoUpdate: true }) {
  const { setAuthState } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => RestAuthService.login(credentials),
    onSuccess: async (data: AuthResponse) => {
      // 1. Save Token immediately
      await AuthStorage.saveToken(data.accessToken);
      if (data.refreshToken) {
        await AuthStorage.saveRefreshToken(data.refreshToken);
      }

      // 2. Orchestration delay to let local systems settle
      await new Promise(resolve => setTimeout(resolve, 500));

      let user = null;
      try {
        // 3. Attempt to fetch full user profile
        user = await RestAuthService.getCurrentUser();
        if (user) await AuthStorage.saveUser(user);
      } catch (e) {
        console.log("useLoginMutation: Profile fetch failed, using fallback.", e);
      }

      // 4. Update AuthState. CRITICAL: This must be called even if user fetch fails 
      // because navigation depends on the 'token' being set in AuthContext.
      if (options.autoUpdate) {
        setAuthState(
          user || { email: '', fullName: 'User', id: '', userName: '' } as any,
          data.accessToken
        );
      }

      // Automatically merge any AsyncStorage guest cart items into the server cart
      try {
        await cartApi.mergeGuestCartOnLogin();
        await queryClient.invalidateQueries({ queryKey: ["cart"] });
      } catch (mergeErr) {
        console.warn("useLoginMutation: Guest cart merge failed", mergeErr);
      }

      queryClient.setQueryData(["login"], data);
    },
  });
}

export function useRegisterMutation(options: { autoUpdate?: boolean } = { autoUpdate: true }) {
  const { setAuthState } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RegisterData) => RestAuthService.register(data),
    onSuccess: async (data: AuthResponse) => {
      await AuthStorage.saveToken(data.accessToken);
      if (data.refreshToken) {
        await AuthStorage.saveRefreshToken(data.refreshToken);
      }

      await new Promise(resolve => setTimeout(resolve, 500));



      let user = null;
      try {
        user = await RestAuthService.getCurrentUser();
        if (user) await AuthStorage.saveUser(user);
      } catch (e) {
        console.warn("useRegisterMutation: Profile fetch failed, using fallback.", e);
      }

      if (options.autoUpdate) {
        setAuthState(
          user || { email: '', fullName: 'User', id: '', userName: '' } as any,
          data.accessToken
        );
      }

      void registerDeviceSessionAfterAuth();

      queryClient.setQueryData(["register"], data);
    },
  });
}

export function useSendOtpMutation() {
  return useMutation({
    mutationFn: (data: SendOtpData) => RestAuthService.sendOtp(data),
  });
}

export function useVerifyOtpMutation() {
  return useMutation({
    mutationFn: (data: VerifyOtpData) => RestAuthService.verifyOtp(data),
  });
}

export function useUpdateUserDetailsMeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (details: UserDetails) => RestAuthService.updateUserDetailsMe(details),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["user", "me"] });
    },
  });
}
