import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ROUTES } from "@shared/routes";
import type { InsertUser } from "@shared/schema";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const CACHE_KEY = "roleta2026_query_cache";

function clearPersistedCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch (e) {
    // Ignore
  }
}

export function useUser() {
  return useQuery({
    queryKey: [api.auth.me.path],
    queryFn: async () => {
      const res = await fetch(api.auth.me.path);
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      return api.auth.me.responses[200].parse(await res.json());
    },
    retry: false,
    staleTime: 10000,
    refetchOnWindowFocus: false,
  });
}

type LoginResult = 
  | { requires2FA: true; message: string }
  | { requires2FA?: false; id: number; username: string; isAdmin: boolean; role: string };

export function useLogin(options?: { onRequires2FA?: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (credentials: Pick<InsertUser, "username" | "password">): Promise<LoginResult> => {
      let res: Response;
      try {
        res = await fetch(api.auth.login.path, {
          method: api.auth.login.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(credentials),
        });
      } catch (networkErr: any) {
        console.error("[Login] Erro de rede:", networkErr);
        const isOffline = !navigator.onLine;
        throw new Error(
          isOffline
            ? "Sem conexão com a internet. Verifique sua rede e tente novamente."
            : `Não foi possível conectar ao servidor. (${networkErr?.message ?? "Erro desconhecido"})`
        );
      }

      if (!res.ok) {
        let data: any = {};
        try { data = await res.json(); } catch (_) {}
        console.error("[Login] Resposta de erro:", res.status, data);
        if (res.status === 401) throw new Error(data.message || "Usuário ou senha incorretos");
        if (res.status === 429) throw new Error(data.message || "Muitas tentativas. Aguarde e tente novamente.");
        if (res.status === 403) throw new Error(data.message || "Acesso negado.");
        if (res.status >= 500) throw new Error(data.message || `Erro interno do servidor (${res.status}). Tente novamente em instantes.`);
        throw new Error(data.message || `Erro ao fazer login (${res.status})`);
      }
      return res.json();
    },
    onSuccess: (result) => {
      if ('requires2FA' in result && result.requires2FA) {
        options?.onRequires2FA?.();
        return;
      }
      
      const user = result as { id: number; username: string; isAdmin: boolean; role: string };
      clearPersistedCache();
      queryClient.clear();
      queryClient.setQueryData([api.auth.me.path], user);
      
      if (user.isAdmin) {
        setLocation("/admin");
      } else if (user.role === "manager") {
        setLocation("/manager");
      } else if ((user as any).username === "splitmanager") {
        setLocation("/split");
      } else {
        setLocation("/wallet");
      }
    },
    onError: (error: any) => {
      console.error("[Login] Falha no login:", error);
      toast({
        variant: "destructive",
        title: "Erro no login",
        description: error.message || "Ocorreu um erro inesperado. Tente novamente.",
      });
    },
  });
}

export function useVerify2FA() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch(ROUTES.auth.verify2FA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Codigo invalido");
      }
      return res.json();
    },
    onSuccess: (user) => {
      clearPersistedCache();
      queryClient.clear();
      queryClient.setQueryData([api.auth.me.path], user);
      
      if (user.isAdmin) {
        setLocation("/admin");
      } else if (user.role === "manager") {
        setLocation("/manager");
      } else if ((user as any).username === "splitmanager") {
        setLocation("/split");
      } else {
        setLocation("/wallet");
      }
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Codigo invalido",
        description: error.message,
      });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (data: InsertUser) => {
      const res = await fetch(api.auth.register.path, {
        method: api.auth.register.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        let message = "Falha no cadastro";
        try {
          const errorData = await res.json();
          message = errorData.message || message;
        } catch {}
        throw new Error(message);
      }
      return api.auth.register.responses[201].parse(await res.json());
    },
    onSuccess: (user) => {
      queryClient.setQueryData([api.auth.me.path], user);
      setLocation("/wallet");
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Erro no cadastro",
        description: error.message,
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async () => {
      await fetch(api.auth.logout.path, { method: api.auth.logout.method });
    },
    onSuccess: () => {
      clearPersistedCache();
      queryClient.clear();
      queryClient.setQueryData([api.auth.me.path], null);
      toast({ title: "Saiu da conta", description: "Até a próxima!" });
      setLocation("/auth");
    },
  });
}
