import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAdminStats() {
  return useQuery({
    queryKey: [api.admin.stats.path],
    queryFn: async () => {
      const res = await fetch(api.admin.stats.path);
      if (!res.ok) throw new Error("Failed to fetch admin stats");
      return api.admin.stats.responses[200].parse(await res.json());
    },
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
  });
}

export function useAdminAffiliates() {
  return useQuery({
    queryKey: [api.admin.affiliates.path],
    queryFn: async () => {
      const res = await fetch(api.admin.affiliates.path);
      if (!res.ok) throw new Error("Failed to fetch affiliates");
      return api.admin.affiliates.responses[200].parse(await res.json());
    },
  });
}

export function useAdminTransactions() {
  return useQuery({
    queryKey: [api.admin.transactions.path],
    queryFn: async () => {
      const res = await fetch(api.admin.transactions.path);
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return api.admin.transactions.responses[200].parse(await res.json());
    },
  });
}

export function usePendingWithdrawals() {
  return useQuery({
    queryKey: [api.admin.pendingWithdrawals.path],
    queryFn: async () => {
      const res = await fetch(api.admin.pendingWithdrawals.path);
      if (!res.ok) throw new Error("Failed to fetch pending withdrawals");
      return api.admin.pendingWithdrawals.responses[200].parse(await res.json());
    },
  });
}

export function useApproveWithdrawal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.admin.approveWithdrawal.path, { id });
      const res = await fetch(url, { method: api.admin.approveWithdrawal.method });
      if (!res.ok) throw new Error("Failed to approve withdrawal");
      return api.admin.approveWithdrawal.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.pendingWithdrawals.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.transactions.path] });
      toast({ title: "Aprovado", description: "Saque aprovado com sucesso." });
    },
  });
}

export function useRejectWithdrawal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.admin.rejectWithdrawal.path, { id });
      const res = await fetch(url, { method: api.admin.rejectWithdrawal.method });
      if (!res.ok) throw new Error("Failed to reject withdrawal");
      return api.admin.rejectWithdrawal.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.pendingWithdrawals.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.stats.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.transactions.path] });
      toast({ title: "Rejeitado", description: "Saque rejeitado." });
    },
  });
}
