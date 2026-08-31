import { create } from 'zustand';
import {
  hasPermission as checkPermission,
  type AuthenticatedUser,
  type LoginResponse,
  type TwoFactorEnableResponse,
  type TwoFactorSetupResponse,
} from '@stackhouse/shared-types';
import { api, setSessionExpiredHandler, tokenStorage } from '@/lib/api';

/** Etapa pendente do login em duas fases. */
export interface PendingChallenge {
  token: string;
  mode: 'VERIFY' | 'SETUP';
}

type SessionStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthState {
  status: SessionStatus;
  user: AuthenticatedUser | null;
  challenge: PendingChallenge | null;

  /** Restaura a sessao a partir do token salvo (chamado no boot da aplicacao). */
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<LoginResponse['status']>;
  submitTwoFactorCode: (code: string) => Promise<void>;
  startTwoFactorSetup: () => Promise<TwoFactorSetupResponse>;
  confirmTwoFactorSetup: (code: string) => Promise<TwoFactorEnableResponse>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  clearChallenge: () => void;
  can: (permissions: string | string[], mode?: 'all' | 'any') => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  user: null,
  challenge: null,

  async bootstrap() {
    if (!tokenStorage.access) {
      set({ status: 'anonymous', user: null });
      return;
    }

    try {
      const { data } = await api.get<AuthenticatedUser>('/auth/me');
      set({ status: 'authenticated', user: data, challenge: null });
    } catch {
      tokenStorage.clear();
      set({ status: 'anonymous', user: null });
    }
  },

  async login(identifier, password) {
    const { data } = await api.post<LoginResponse>('/auth/login', { identifier, password });

    if (data.status === 'AUTHENTICATED') {
      tokenStorage.save(data);
      set({ status: 'authenticated', user: data.user, challenge: null });
      return data.status;
    }

    set({
      status: 'anonymous',
      user: null,
      challenge: {
        token: data.challengeToken,
        mode: data.status === 'TWO_FACTOR_SETUP_REQUIRED' ? 'SETUP' : 'VERIFY',
      },
    });
    return data.status;
  },

  async submitTwoFactorCode(code) {
    const challenge = get().challenge;
    if (!challenge) throw new Error('Nenhuma verificacao pendente.');

    const { data } = await api.post<LoginResponse>('/auth/login/2fa', {
      challengeToken: challenge.token,
      code,
    });

    if (data.status !== 'AUTHENTICATED') {
      throw new Error('Nao foi possivel concluir o login.');
    }

    tokenStorage.save(data);
    set({ status: 'authenticated', user: data.user, challenge: null });
  },

  /**
   * Serve tanto para o primeiro acesso (identidade vem do `challengeToken`)
   * quanto para quem ja esta logado e ativa o 2FA pelo perfil.
   */
  async startTwoFactorSetup() {
    const challenge = get().challenge;
    const { data } = await api.post<TwoFactorSetupResponse>('/auth/2fa/setup', {
      challengeToken: challenge?.mode === 'SETUP' ? challenge.token : undefined,
    });
    return data;
  },

  async confirmTwoFactorSetup(code) {
    const challenge = get().challenge;
    const { data } = await api.post<TwoFactorEnableResponse>('/auth/2fa/enable', {
      challengeToken: challenge?.mode === 'SETUP' ? challenge.token : undefined,
      code,
    });

    if (get().status === 'authenticated') {
      await get().refreshProfile();
    }

    return data;
  },

  async refreshProfile() {
    const { data } = await api.get<AuthenticatedUser>('/auth/me');
    set({ user: data });
  },

  async logout() {
    const refreshToken = tokenStorage.refresh;
    try {
      if (refreshToken) await api.post('/auth/logout', { refreshToken });
    } catch {
      // Sair sempre funciona do lado do cliente, mesmo se a API nao responder.
    } finally {
      tokenStorage.clear();
      set({ status: 'anonymous', user: null, challenge: null });
    }
  },

  clearChallenge() {
    set({ challenge: null });
  },

  can(permissions, mode = 'all') {
    const user = get().user;
    if (!user) return false;
    if (user.isSuperAdmin) return true;
    return checkPermission(user.permissions, permissions, mode);
  },
}));

// Quando o refresh token deixa de valer, o cliente HTTP avisa o store para
// derrubar a sessao — sem isso a interface ficaria presa em telas vazias.
setSessionExpiredHandler(() => {
  useAuthStore.setState({ status: 'anonymous', user: null, challenge: null });
});
