import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, ROUTES, API_PREFIX } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAdminStats(period: string = "all") {
  return useQuery({
    queryKey: [api.admin.stats.path, period],
    queryFn: async () => {
      const url = `${api.admin.stats.path}?period=${period}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch admin stats");
      return api.admin.stats.responses[200].parse(await res.json());
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: [api.admin.users.path],
    queryFn: async () => {
      const res = await fetch(api.admin.users.path);
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.admin.users.responses[200].parse(await res.json());
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminAffiliates() {
  return useQuery({
    queryKey: [api.admin.affiliates.path],
    queryFn: async () => {
      const res = await fetch(api.admin.affiliates.path);
      if (!res.ok) throw new Error("Failed to fetch affiliates");
      const data = await res.json();
      return data.affiliates || [];
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminManagers() {
  return useQuery({
    queryKey: [ROUTES.admin.managers],
    queryFn: async () => {
      const res = await fetch(ROUTES.admin.managers, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch managers");
      return res.json() as Promise<any[]>;
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminTransactions(search?: string) {
  return useQuery({
    queryKey: [ROUTES.admin.transactions, search || ""],
    queryFn: async () => {
      const url = search ? `${ROUTES.admin.transactions}?search=${encodeURIComponent(search)}` : ROUTES.admin.transactions;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Erro ao carregar transações");
      const data = await res.json();
      // Handle both array and object responses
      if (Array.isArray(data)) return data;
      return Object.values(data);
    },
    staleTime: 30000,
    refetchInterval: 60000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminWithdrawalHistory(search?: string) {
  return useQuery({
    queryKey: [ROUTES.admin.withdrawalHistory, search || ""],
    queryFn: async () => {
      const url = search
        ? `${ROUTES.admin.withdrawalHistory}?search=${encodeURIComponent(search)}`
        : ROUTES.admin.withdrawalHistory;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Erro ao carregar histórico de saques");
      return res.json();
    },
    staleTime: 30000,
    refetchInterval: 90000,
    refetchOnWindowFocus: false,
  });
}

export function useAdminDeposits() {
  return useQuery({
    queryKey: [ROUTES.admin.deposits],
    queryFn: async () => {
      const res = await fetch(ROUTES.admin.transactions, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Erro ao carregar depósitos");
      const data = await res.json();
      return data.filter((t: any) => t.type === "deposit");
    },
    staleTime: 30000,
    refetchInterval: 60000,
    refetchOnWindowFocus: false,
  });
}

export function usePendingWithdrawals() {
  return useQuery({
    queryKey: [api.admin.pendingWithdrawals.path],
    queryFn: async () => {
      const res = await fetch(api.admin.pendingWithdrawals.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch pending withdrawals");
      const data = await res.json();
      if (Array.isArray(data)) return data;
      return Object.values(data);
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useWd2FAStatus() {
  return useQuery({
    queryKey: [ROUTES.admin.wd2faStatus],
    queryFn: async () => {
      const res = await fetch(ROUTES.admin.wd2faStatus, { credentials: "include" });
      if (!res.ok) return { active: false };
      return res.json() as Promise<{ active: boolean; expiresAt?: string }>;
    },
    staleTime: 10000,
    refetchInterval: 30000,
  });
}

export function useVerifyWd2FA() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch(ROUTES.admin.wd2faVerify, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Codigo 2FA invalido");
      }
      return res.json() as Promise<{ ok: boolean; expiresAt: string }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ROUTES.admin.wd2faStatus] });
    },
  });
}

async function getApproveToken(): Promise<string> {
  const res = await fetch(ROUTES.admin.wdApproveToken, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Falha ao obter token de aprovacao");
  }
  const data = await res.json();
  return data.token;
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
    // Ignore errors
  }
  return null;
}

async function getActionToken(action: string, targetId: string): Promise<string> {
  const csrfToken = await getCsrfToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['x-csrf-token'] = csrfToken;
  }
  
  const res = await fetch(ROUTES.auth.actionToken, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ action, targetId }),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Falha ao obter token de ação');
  }
  const data = await res.json();
  return data.actionToken;
}

export function useApproveWithdrawal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, approvalKey }: { id: string; approvalKey: string }) => {
      const approveToken = await getApproveToken();
      const url = buildUrl(api.admin.approveWithdrawal.path, { id });
      const headers: Record<string, string> = {
        "x-approve-token": approveToken,
        "x-approval-key": approvalKey,
      };

      const res = await fetch(url, {
        method: api.admin.approveWithdrawal.method,
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        if (error.requiresWd2FA) {
          throw { requiresWd2FA: true, message: error.message };
        }
        throw new Error(error.message || "Falha ao aprovar saque");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.pendingWithdrawals.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.transactions.path] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.admin.withdrawalHistory] });
      toast({ title: "Aprovado", description: "Saque aprovado e PIX enviado." });
    },
  });
}

export function useManualApproveWithdrawal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, approvalKey }: { id: string; approvalKey: string }) => {
      const approveToken = await getApproveToken();
      const url = buildUrl(api.admin.manualApproveWithdrawal.path, { id });
      const headers: Record<string, string> = {
        "x-approve-token": approveToken,
        "x-approval-key": approvalKey,
      };

      const res = await fetch(url, {
        method: api.admin.manualApproveWithdrawal.method,
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        if (error.requiresWd2FA) {
          throw { requiresWd2FA: true, message: error.message };
        }
        throw new Error(error.message || "Falha ao aprovar saque manualmente");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.pendingWithdrawals.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.transactions.path] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.admin.withdrawalHistory] });
      toast({ title: "Aprovado manualmente", description: "Saque marcado como aprovado. Faça o pagamento PIX manualmente." });
    },
  });
}

export function useRejectWithdrawal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, twoFactorCode }: { id: string; twoFactorCode: string }) => {
      const actionToken = await getActionToken('reject_withdrawal', id);
      const csrfToken = await getCsrfToken();
      const url = buildUrl(api.admin.rejectWithdrawal.path, { id });
      const headers: Record<string, string> = { 
        "x-2fa-code": twoFactorCode,
        "x-action-token": actionToken,
      };
      if (csrfToken) headers["x-csrf-token"] = csrfToken;
      
      const res = await fetch(url, { 
        method: api.admin.rejectWithdrawal.method,
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        if (error.requires2FA) {
          throw { requires2FA: true, message: error.message, attemptsRemaining: error.attemptsRemaining };
        }
        throw new Error(error.message || "Failed to reject withdrawal");
      }
      return api.admin.rejectWithdrawal.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.pendingWithdrawals.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.transactions.path] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.admin.withdrawalHistory] });
      toast({ title: "Rejeitado", description: "Saque rejeitado." });
    },
  });
}

export function useUserDetails(userId: number | null) {
  return useQuery({
    queryKey: [api.admin.userDetails.path, userId],
    queryFn: async () => {
      if (!userId) return null;
      const url = buildUrl(api.admin.userDetails.path, { id: userId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch user details");
      return res.json();
    },
    enabled: !!userId,
    staleTime: 15000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: {
      username: string;
      password: string;
      email?: string;
      phone?: string;
      role?: string;
      balance?: number;
      isDemo?: boolean;
      twoFactorCode?: string;
    }) => {
      const { twoFactorCode, ...userData } = data;
      const actionToken = await getActionToken('create_user', 'system');
      const csrfToken = await getCsrfToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      headers['x-action-token'] = actionToken;
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      if (twoFactorCode) headers['x-2fa-code'] = twoFactorCode;
      
      const res = await fetch(api.admin.createUser.path, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(userData),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json.requires2FA) {
          throw { requires2FA: true, message: json.message };
        }
        throw new Error(json.message || "Failed to create user");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.users.path] });
      toast({ title: "Sucesso", description: "Usuario criado com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao criar usuario.", variant: "destructive" });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number | string; data: Record<string, any> }) => {
      const actionToken = await getActionToken('update_user', String(id));
      const csrfToken = await getCsrfToken();
      const url = buildUrl(api.admin.updateUser.path, { id });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      headers['x-action-token'] = actionToken;
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || "Failed to update user");
      }
      return res.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [api.admin.users.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.userDetails.path, id] });
      toast({ title: "Sucesso", description: "Usuario atualizado com sucesso." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message || "Falha ao atualizar usuario.", variant: "destructive" });
    },
  });
}

type SetorConfig = { numero: number; premio: string; valorNumerico: number; peso: number };

export type WheelConfigResponse = {
  small: { normal: SetorConfig[]; demo: SetorConfig[] };
  big: { normal: SetorConfig[]; demo: SetorConfig[] };
};

export function useWheelConfig() {
  return useQuery({
    queryKey: [api.admin.wheelConfig.path],
    queryFn: async () => {
      const res = await fetch(api.admin.wheelConfig.path);
      if (!res.ok) throw new Error("Failed to fetch wheel config");
      return res.json() as Promise<WheelConfigResponse>;
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useUpdateWheelConfig() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ wheelType, userType, weights }: {
      wheelType: "small" | "big";
      userType: "normal" | "demo";
      weights: { numero: number; peso: number }[]
    }) => {
      const csrfToken = await getCsrfToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      
      const res = await fetch(api.admin.updateWheelConfig.path, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ wheelType, userType, weights }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Falha ao atualizar chances");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.wheelConfig.path] });
      toast({ title: "Sucesso", description: "Chances atualizadas com sucesso." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message || "Falha ao atualizar chances.", variant: "destructive" });
    },
  });
}

export function useSetSkipRatio() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ userId, skipRatio }: { userId: string; skipRatio: number }) => {
      const csrfToken = await getCsrfToken();
      const url = buildUrl(api.admin.setSkipRatio.path, { userId });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      
      const res = await fetch(url, {
        method: api.admin.setSkipRatio.method,
        headers,
        credentials: 'include',
        body: JSON.stringify({ skipRatio }),
      });
      if (!res.ok) throw new Error("Failed to set skip ratio");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.affiliates.path] });
      toast({ title: "Sucesso", description: "Skip Ratio definido com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao definir skip ratio.", variant: "destructive" });
    },
  });
}

export function useToggleCpaMode() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ userId, cpaMode }: { userId: string; cpaMode: boolean }) => {
      const csrfToken = await getCsrfToken();
      const url = buildUrl(api.admin.toggleCpaMode.path, { userId });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      
      const res = await fetch(url, {
        method: api.admin.toggleCpaMode.method,
        headers,
        credentials: 'include',
        body: JSON.stringify({ cpaMode }),
      });
      if (!res.ok) throw new Error("Falha ao alterar modo CPA");
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.admin.affiliates.path] });
      toast({ 
        title: "Sucesso", 
        description: variables.cpaMode 
          ? "Modo CPA ativado - afiliado só ganha no primeiro depósito (FTD)." 
          : "Modo CPA desativado - afiliado ganha em todos os depósitos."
      });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao alterar modo CPA.", variant: "destructive" });
    },
  });
}

export function useSetAffiliateCommission() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, commission }: { id: string; commission: number }) => {
      const csrfToken = await getCsrfToken();
      const url = buildUrl(api.admin.setAffiliateCommission.path, { id });
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken) headers['x-csrf-token'] = csrfToken;
      
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ commission }),
      });
      if (!res.ok) throw new Error("Failed to set commission");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.affiliates.path] });
      toast({ title: "Sucesso", description: "Comissao definida com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao definir comissao.", variant: "destructive" });
    },
  });
}

// ============================================
// ROLLOVER CONFIG HOOKS
// ============================================

export function useRolloverConfig() {
  return useQuery({
    queryKey: ["rollover-config"],
    queryFn: async () => {
      const res = await fetch(`/api/${API_PREFIX}/adm/rollover`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch rollover config");
      return res.json() as Promise<{ enabled: boolean; multiplier: number }>;
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useUpdateRolloverConfig() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { enabled: boolean; multiplier: number }) => {
      const csrfToken = await getCsrfToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (csrfToken) headers["x-csrf-token"] = csrfToken;

      const res = await fetch(`/api/${API_PREFIX}/adm/rollover`, {
        method: "PUT",
        headers,
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || "Failed to update rollover config");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rollover-config"] });
      toast({ title: "Sucesso", description: "Configurações de rollover atualizadas." });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message || "Falha ao atualizar rollover.", variant: "destructive" });
    },
  });
}