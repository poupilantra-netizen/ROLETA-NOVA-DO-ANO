import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { ROUTES, API_PREFIX } from "@shared/routes";

const CACHE_KEY = "roleta2026_query_cache";
const CACHE_VERSION = 2; // Incrementado para forçar limpeza de cache antigo

function saveToLocalStorage() {
  try {
    const cache = queryClient.getQueryCache().getAll();
    const dataToSave = cache
      .filter(query => query.state.data !== undefined)
      .map(query => ({
        queryKey: query.queryKey,
        data: query.state.data,
        dataUpdatedAt: query.state.dataUpdatedAt,
      }));
    
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      version: CACHE_VERSION,
      timestamp: Date.now(),
      data: dataToSave,
    }));
  } catch (e) {
    // localStorage cheio ou indisponivel
  }
}

function loadFromLocalStorage() {
  try {
    const stored = localStorage.getItem(CACHE_KEY);
    if (!stored) return;
    
    const parsed = JSON.parse(stored);
    if (parsed.version !== CACHE_VERSION) {
      localStorage.removeItem(CACHE_KEY);
      return;
    }
    
    // Cache expira em 1 hora
    if (Date.now() - parsed.timestamp > 3600000) {
      localStorage.removeItem(CACHE_KEY);
      return;
    }
    
    parsed.data.forEach((item: { queryKey: string[]; data: unknown; dataUpdatedAt: number }) => {
      queryClient.setQueryData(item.queryKey, item.data, {
        updatedAt: item.dataUpdatedAt,
      });
    });
  } catch (e) {
    localStorage.removeItem(CACHE_KEY);
  }
}

// Salvar cache periodicamente e ao sair
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', saveToLocalStorage);
  setInterval(saveToLocalStorage, 30000); // Salva a cada 30s
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

let cachedCsrfToken: string | null = null;
let csrfTokenExpiry: number = 0;

async function getCsrfToken(): Promise<string | null> {
  if (cachedCsrfToken && Date.now() < csrfTokenExpiry) {
    return cachedCsrfToken;
  }
  
  try {
    const res = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      cachedCsrfToken = data.csrfToken;
      csrfTokenExpiry = Date.now() + 3000000;
      return cachedCsrfToken;
    }
  } catch {
    // Ignore errors, CSRF is optional for non-admin routes
  }
  return null;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  customHeaders?: Record<string, string>,
): Promise<Response> {
  const headers: Record<string, string> = {
    ...(data ? { "Content-Type": "application/json" } : {}),
    ...customHeaders,
  };
  
  if (url.includes(`/api/${API_PREFIX}/adm`) && method !== 'GET') {
    const csrfToken = await getCsrfToken();
    if (csrfToken) {
      headers['x-csrf-token'] = csrfToken;
    }
  }
  
  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false, // Desabilitado para melhor performance mobile
      staleTime: 30000, // Dados ficam "fresh" por 30 segundos
      gcTime: 300000, // Cache por 5 minutos
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Carregar cache salvo ao iniciar
if (typeof window !== 'undefined') {
  loadFromLocalStorage();
}
