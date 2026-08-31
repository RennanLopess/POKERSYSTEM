import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ApiErrorCode, type ApiErrorBody, type AuthTokens } from '@stackhouse/shared-types';

const ACCESS_TOKEN_KEY = 'stackhouse.accessToken';
const REFRESH_TOKEN_KEY = 'stackhouse.refreshToken';

export const tokenStorage = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  save(tokens: Pick<AuthTokens, 'accessToken' | 'refreshToken'>): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  },
  clear(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Renovacao automatica do access token ─────────────────────────────────────
//
// Quando o token expira, varias requisicoes podem falhar ao mesmo tempo. Em vez
// de disparar um refresh para cada uma, a primeira faz o refresh e as demais
// esperam na fila; todas sao repetidas depois com o token novo. Se o refresh
// falhar, a sessao e encerrada uma unica vez.

type RetriableConfig = AxiosRequestConfig & { _retried?: boolean };

let refreshing: Promise<string> | null = null;
let onSessionExpired: (() => void) | null = null;

/** Registra o que fazer quando a sessao acaba (definido pelo store de auth). */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokenStorage.refresh;
  if (!refreshToken) throw new Error('Sem refresh token');

  // Cliente separado: usar `api` aqui provocaria recursao no interceptor.
  const { data } = await axios.post<AuthTokens>(
    `${api.defaults.baseURL}/auth/refresh`,
    { refreshToken },
    { headers: { 'Content-Type': 'application/json' } },
  );

  tokenStorage.save(data);
  return data.accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const code = error.response?.data?.code;

    const isAuthRoute =
      original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh');

    if (status === 401 && original && !original._retried && !isAuthRoute && tokenStorage.refresh) {
      original._retried = true;

      try {
        refreshing = refreshing ?? refreshAccessToken().finally(() => (refreshing = null));
        const accessToken = await refreshing;

        original.headers = { ...original.headers, Authorization: `Bearer ${accessToken}` };
        return api.request(original);
      } catch {
        tokenStorage.clear();
        onSessionExpired?.();
        return Promise.reject(error);
      }
    }

    // Refresh invalido ou conta suspensa: nao adianta tentar de novo.
    if (code === ApiErrorCode.REFRESH_TOKEN_INVALID || code === ApiErrorCode.ACCOUNT_SUSPENDED) {
      tokenStorage.clear();
      onSessionExpired?.();
    }

    return Promise.reject(error);
  },
);

/** Extrai a mensagem em portugues que a API ja devolve pronta. */
export function apiErrorMessage(
  error: unknown,
  fallback = 'Nao foi possivel concluir a acao.',
): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (error.response?.data?.message) return error.response.data.message;
    if (error.code === 'ECONNABORTED') return 'A solicitacao demorou demais. Tente novamente.';
    if (!error.response) return 'Sem conexao com o servidor. Verifique sua rede.';
  }
  return fallback;
}

/** Codigo estavel do erro, usado para decidir o fluxo na interface. */
export function apiErrorCode(error: unknown): string | null {
  return axios.isAxiosError<ApiErrorBody>(error) ? (error.response?.data?.code ?? null) : null;
}

/** Erros de validacao por campo, para preencher o formulario. */
export function apiFieldErrors(error: unknown): Record<string, string[]> {
  if (axios.isAxiosError<ApiErrorBody>(error)) return error.response?.data?.details ?? {};
  return {};
}
