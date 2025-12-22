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
      toast({ title: "Approved", description: "Withdrawal request processed." });
    },
  });
}
