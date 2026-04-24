import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ROUTES } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useBalance() {
  return useQuery({
    queryKey: [api.wallet.balance.path],
    queryFn: async () => {
      const res = await fetch(api.wallet.balance.path);
      if (!res.ok) throw new Error("Failed to fetch balance");
      return api.wallet.balance.responses[200].parse(await res.json());
    },
    staleTime: 15000,
    refetchOnWindowFocus: false,
  });
}

export function useSpin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      wheelType,
      betAmount,
    }: {
      wheelType: "big" | "small";
      betAmount: number;
    }) => {
      const res = await fetch(api.wheel.spin.path, {
        method: api.wheel.spin.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wheelType, betAmount }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (res.status === 403)
          throw new Error(errorData.message || "Saldo insuficiente");
        if (res.status === 400)
          throw new Error(errorData.message || "Requisição inválida");
        throw new Error(errorData.message || "Falha ao girar");
      }
      const data = await res.json();
      return api.wheel.spin.output.parse(data);
    },
    onSuccess: (data) => {
      // Invalidate balance immediately to show new balance (minus spin cost)
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Não foi possível girar",
        description: error.message || "Erro ao processar giro",
      });
    },
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: [api.wallet.history.path],
    queryFn: async () => {
      const res = await fetch(api.wallet.history.path);
      if (!res.ok) throw new Error("Failed to fetch history");
      return api.wallet.history.responses[200].parse(await res.json());
    },
    staleTime: 10000,
    refetchOnWindowFocus: false,
  });
}

export function useDeposit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (amount: number) => {
      const res = await fetch(api.wallet.deposit.path, {
        method: api.wallet.deposit.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      if (!res.ok) throw new Error("Deposit failed");
      return api.wallet.deposit.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
      toast({
        title: "Deposit Successful",
        description: "Funds added to your account.",
      });
    },
  });
}

export function usePixDeposit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (
      amount: number,
    ): Promise<{
      transactionId: string;
      qrCode: string;
      qrCodeText: string;
      amount: number;
      expiresAt: string;
    }> => {
      const res = await fetch(ROUTES.deposits.create, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Falha ao gerar QR Code");
      }
      return res.json();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Falha ao gerar QR Code",
      });
    },
  });
}

export function useCheckDepositStatus(transactionId: string | null) {
  return useQuery({
    queryKey: [ROUTES.deposits.create, transactionId, "status"],
    queryFn: async () => {
      if (!transactionId) return null;
      const res = await fetch(ROUTES.deposits.status(transactionId), {
        credentials: "include",
      });
      if (!res.ok) return null;
      return res.json() as Promise<{
        id: string;
        amount: number;
        status: string;
        expiresAt: string;
        paidAt: string | null;
      }>;
    },
    enabled: !!transactionId,
    refetchInterval: transactionId ? 3000 : false,
    refetchOnWindowFocus: false,
  });
}

export function useWithdraw() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: { amount: number; pixKey: string; password: string }) => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
        if (csrfRes.ok) {
          const csrfData = await csrfRes.json();
          if (csrfData.csrfToken) {
            headers['x-csrf-token'] = csrfData.csrfToken;
          }
        }
      } catch (e) {}
      const res = await fetch(api.wallet.withdraw.path, {
        method: api.wallet.withdraw.method,
        headers,
        credentials: 'include',
        body: JSON.stringify({ amount: data.amount, pixKey: data.pixKey, password: data.password }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Saldo insuficiente ou valor invalido");
      }
      return api.wallet.withdraw.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
      toast({
        title: "Saque Solicitado",
        description: "Seu saque esta pendente de aprovacao.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message,
      });
    },
  });
}

export function useDemoReload() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(ROUTES.wallet.demoReload, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Falha ao recarregar saldo demo");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      toast({
        title: "Saldo Recarregado!",
        description:
          data.message || "R$ 100,00 adicionados ao seu saldo de demonstracao.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message,
      });
    },
  });
}

export function useDemoWithdraw() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      amount,
      pixKey,
    }: {
      amount: number;
      pixKey: string;
    }) => {
      const res = await fetch(ROUTES.wallet.demoWithdraw, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, pixKey }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Falha ao processar saque");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
      toast({
        title: "Saque Processado!",
        description: data.message || "Saque concluído com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message,
      });
    },
  });
}

export function useReferralStats() {
  return useQuery({
    queryKey: [api.referral.stats.path],
    queryFn: async () => {
      const res = await fetch(api.referral.stats.path);
      if (!res.ok) throw new Error("Failed to fetch referral stats");
      return api.referral.stats.responses[200].parse(await res.json());
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAffiliateStats(page: number = 1) {
  return useQuery({
    queryKey: [api.affiliate.stats.path, page],
    queryFn: async () => {
      const res = await fetch(`${api.affiliate.stats.path}?page=${page}&limit=50`);
      if (!res.ok) throw new Error("Failed to fetch affiliate stats");
      return res.json();
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useAffiliateWithdraw() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      amount,
      pixKey,
      pixKeyType,
      password,
      twoFactorCode,
    }: {
      amount: number;
      pixKey: string;
      pixKeyType: "cpf" | "telefone" | "email" | "aleatoria";
      password: string;
      twoFactorCode?: string;
    }) => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
        if (csrfRes.ok) {
          const csrfData = await csrfRes.json();
          if (csrfData.csrfToken) {
            headers['x-csrf-token'] = csrfData.csrfToken;
          }
        }
      } catch (e) {}
      const res = await fetch(api.affiliate.withdraw.path, {
        method: api.affiliate.withdraw.method,
        headers,
        credentials: 'include',
        body: JSON.stringify({ amount, pixKey, pixKeyType, password, twoFactorCode }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Falha ao processar saque");
      }
      return api.affiliate.withdraw.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.affiliate.stats.path] });
      queryClient.invalidateQueries({
        queryKey: [api.affiliate.withdrawals.path],
      });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
      toast({
        title: "Saque Solicitado",
        description: "Aguardando aprovacao do admin.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message,
      });
    },
  });
}

export function useAffiliateWithdrawals() {
  return useQuery({
    queryKey: [api.affiliate.withdrawals.path],
    queryFn: async () => {
      const res = await fetch(api.affiliate.withdrawals.path);
      if (!res.ok) throw new Error("Failed to fetch affiliate withdrawals");
      return api.affiliate.withdrawals.responses[200].parse(await res.json());
    },
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}

export function useClaimPrize() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (payout: number) => {
      const res = await fetch(api.wheel.claimPrize.path, {
        method: api.wheel.claimPrize.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payout }),
      });
      if (!res.ok) {
        if (res.status === 400) throw new Error("Invalid request");
        throw new Error("Claim failed");
      }
      return api.wheel.claimPrize.output.parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.wallet.balance.path] });
      queryClient.invalidateQueries({ queryKey: [api.wallet.history.path] });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error claiming prize",
        description: error.message,
      });
    },
  });
}

export function useUser() {
  return useQuery({
    queryKey: [api.auth.me.path],
    queryFn: async () => {
      const res = await fetch(api.auth.me.path);
      if (!res.ok) throw new Error("Failed to fetch user");
      return api.auth.me.responses[200].parse(await res.json());
    },
    staleTime: 10000,
    refetchOnWindowFocus: false,
  });
}