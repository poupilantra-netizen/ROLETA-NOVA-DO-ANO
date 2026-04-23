import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ROUTES } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Users, 
  TrendingUp, 
  Copy, 
  Check, 
  ArrowLeft,
  Link as LinkIcon,
  UserPlus,
  Percent,
  DollarSign,
  Loader2,
  Phone,
  ChevronRight,
  Share2,
  ArrowUpFromLine,
  Clock,
  CheckCircle,
  XCircle,
  UserCog,
  ShieldCheck,
  ShieldOff
} from "lucide-react";
import { Link } from "wouter";
import { Affiliate2FAGuard } from "@/components/affiliate-2fa-guard";
import carnivalBg from "@assets/gemini-image-2_Brazilian_carnival_illustrated_background_in_ca_1769491651392.jpg";
import carnivalBgMobile from "@assets/gemini-image-2_Brazilian_carnival_illustrated_background_in_ca_1769491802987.jpg";

interface ManagerStats {
  manager: {
    id: string;
    username: string;
    referralCode: string;
    managerCommission: number;
    balanceAffiliate: number;
  };
  affiliates: Array<{
    id: string;
    username: string;
    phone: string;
    email: string | null;
    referralCode: string;
    affiliateCommission: number;
    balanceAffiliate: number;
    referredCount: number;
    totalEarnings: number;
    createdAt: string;
  }>;
  subManagers: Array<{
    id: string;
    username: string;
    phone: string;
    email: string | null;
    managerCommission: number;
    referralCode: string;
    balanceAffiliate: number;
    createdAt: string;
  }>;
  potentialAffiliates: Array<{
    id: string;
    username: string;
    phone: string;
    email: string | null;
    createdAt: string;
  }>;
  stats: {
    totalAffiliates: number;
    totalSubManagers: number;
    totalEarnings: number;
    totalDistributed: number;
    totalWithdrawn: number;
  };
}

interface InviteLinkData {
  referralCode: string;
  inviteLink: string;
}

export default function ManagerPanel() {
  const { data: user, isLoading: userLoading } = useUser();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [promoteDialog, setPromoteDialog] = useState<{ open: boolean; userId: string; username: string }>({ open: false, userId: "", username: "" });
  const [promoteCommission, setPromoteCommission] = useState(50);
  const [promoteRole, setPromoteRole] = useState<"affiliate" | "manager">("affiliate");
  const [editDialog, setEditDialog] = useState<{ open: boolean; affiliateId: string; username: string; currentCommission: number }>({ open: false, affiliateId: "", username: "", currentCommission: 0 });
  const [newCommission, setNewCommission] = useState(50);
  const [editSubMgrDialog, setEditSubMgrDialog] = useState<{ open: boolean; subMgrId: string; username: string; currentCommission: number }>({ open: false, subMgrId: "", username: "", currentCommission: 0 });
  const [newSubMgrCommission, setNewSubMgrCommission] = useState(50);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawPixKey, setWithdrawPixKey] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [withdrawTwoFactorCode, setWithdrawTwoFactorCode] = useState("");
  const [withdrawDialog, setWithdrawDialog] = useState(false);
  const [show2FAGuard, setShow2FAGuard] = useState(false);
  const [demoDialog, setDemoDialog] = useState(false);
  const [demoUsername, setDemoUsername] = useState("");
  const [demoPassword, setDemoPassword] = useState("");
  const [demoBalance, setDemoBalance] = useState("");

  const { data: stats, isLoading: statsLoading } = useQuery<ManagerStats>({
    queryKey: [ROUTES.manager.stats],
    enabled: !!user && user.role === "manager",
  });

  const { data: inviteLink } = useQuery<InviteLinkData>({
    queryKey: [ROUTES.manager.inviteLink],
    enabled: !!user && user.role === "manager",
  });

  const { data: withdrawals, refetch: refetchWithdrawals } = useQuery<any[]>({
    queryKey: [ROUTES.affiliate.withdrawals],
    enabled: !!user && user.role === "manager",
  });

  const withdrawMutation = useMutation({
    mutationFn: async ({ amount, pixKey, password, twoFactorCode }: { amount: number; pixKey: string; password: string; twoFactorCode?: string }) => {
      const response = await apiRequest("POST", ROUTES.affiliate.withdraw, { amount, pixKey, password, twoFactorCode });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Solicitacao de saque enviada!",
      });
      setWithdrawDialog(false);
      setWithdrawAmount("");
      setWithdrawPixKey("");
      setWithdrawPassword("");
      setWithdrawTwoFactorCode("");
      queryClient.invalidateQueries({ queryKey: [ROUTES.manager.stats] });
      refetchWithdrawals();
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao solicitar saque",
        variant: "destructive",
      });
    },
  });

  const promoteMutation = useMutation({
    mutationFn: async ({ userId, commission, role }: { userId: string; commission: number; role: string }) => {
      const response = await apiRequest("POST", ROUTES.manager.promoteAffiliate(userId), { commission, role });
      return response.json();
    },
    onSuccess: (_, vars) => {
      toast({
        title: "Sucesso",
        description: vars.role === "manager" ? "Usuario promovido a sub-gerente!" : "Usuario promovido a afiliado!",
      });
      queryClient.invalidateQueries({ queryKey: [ROUTES.manager.stats] });
      setPromoteDialog({ open: false, userId: "", username: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao promover usuario",
        variant: "destructive",
      });
    },
  });

  const updateSubMgrCommissionMutation = useMutation({
    mutationFn: async ({ subMgrId, commission }: { subMgrId: string; commission: number }) => {
      const response = await apiRequest("PUT", ROUTES.manager.updateSubManagerCommission(subMgrId), { commission });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Sucesso", description: "Comissao do sub-gerente atualizada!" });
      queryClient.invalidateQueries({ queryKey: [ROUTES.manager.stats] });
      setEditSubMgrDialog({ open: false, subMgrId: "", username: "", currentCommission: 0 });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message || "Erro ao atualizar comissao", variant: "destructive" });
    },
  });

  const createDemoMutation = useMutation({
    mutationFn: async ({ username, password, balanceDemo }: { username: string; password: string; balanceDemo?: number }) => {
      const response = await apiRequest("POST", ROUTES.manager.createDemo, { username, password, balanceDemo });
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Conta DEMO criada!",
        description: `Usuario "${data.username}" criado com sucesso.`,
      });
      setDemoDialog(false);
      setDemoUsername("");
      setDemoPassword("");
      setDemoBalance("");
      queryClient.invalidateQueries({ queryKey: [ROUTES.manager.stats] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar conta demo",
        variant: "destructive",
      });
    },
  });

  const updateCommissionMutation = useMutation({
    mutationFn: async ({ affiliateId, commission }: { affiliateId: string; commission: number }) => {
      const response = await apiRequest("PUT", ROUTES.manager.updateAffiliateCommission(affiliateId), { commission });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Comissao atualizada!",
      });
      queryClient.invalidateQueries({ queryKey: [ROUTES.manager.stats] });
      setEditDialog({ open: false, affiliateId: "", username: "", currentCommission: 0 });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar comissao",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({
      title: "Copiado!",
      description: "Link de convite copiado",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const shareLink = async () => {
    if (inviteLink?.inviteLink && navigator.share) {
      try {
        await navigator.share({
          title: 'Roleta da Copa - Convite',
          text: 'Venha jogar na Roleta da Copa!',
          url: inviteLink.inviteLink,
        });
      } catch (err) {
        copyToClipboard(inviteLink.inviteLink);
      }
    } else if (inviteLink?.inviteLink) {
      copyToClipboard(inviteLink.inviteLink);
    }
  };

  if (userLoading || statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== "manager") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Acesso Restrito</CardTitle>
            <CardDescription>
              Esta pagina e exclusiva para gerentes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard">
              <Button className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatMoney = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

  return (
    <div className="h-screen relative overflow-hidden">
      {/* Background - Desktop */}
      <div 
        className="hidden md:block fixed inset-0"
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Background - Mobile */}
      <div 
        className="md:hidden fixed inset-0"
        style={{
          backgroundImage: `url(${carnivalBgMobile})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="fixed inset-0 bg-black/60" />

      <div className="relative z-10 h-screen flex flex-col">
        {/* Header */}
        <header className="shrink-0 z-20 bg-background/80 backdrop-blur-md border-b border-white/10 px-3 sm:px-4 py-2 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 max-w-5xl mx-auto">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" className="shrink-0 h-9 w-9" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex-1 min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground truncate">Painel do Gerente</h1>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                Codigo: {stats?.manager.referralCode}
              </p>
            </div>
            <Badge variant="secondary" className="shrink-0 text-xs">
              {stats?.manager.managerCommission}%
            </Badge>
          </div>
        </header>

        <main
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
          style={{ WebkitOverflowScrolling: "touch" as any }}
          data-testid="scroll-manager"
        >
          <div className="p-3 sm:p-4 pb-[max(env(safe-area-inset-bottom),6rem)] max-w-5xl mx-auto space-y-3 sm:space-y-4">
          {/* Stats Grid - 3 columns on mobile */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <Card className="bg-card/90 backdrop-blur">
              <CardContent className="p-3 sm:p-4">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 rounded-full bg-primary/10 mb-2">
                    <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Afiliados</p>
                  <p className="text-lg sm:text-2xl font-bold" data-testid="text-total-affiliates">
                    {stats?.stats.totalAffiliates || 0}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/90 backdrop-blur">
              <CardContent className="p-3 sm:p-4">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 rounded-full bg-green-500/10 mb-2">
                    <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Ganhos</p>
                  <p className="text-sm sm:text-xl font-bold text-green-500 truncate w-full" data-testid="text-total-earnings">
                    {formatMoney(stats?.stats.totalEarnings || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/90 backdrop-blur">
              <CardContent className="p-3 sm:p-4">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 rounded-full bg-blue-500/10 mb-2">
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Distribuido</p>
                  <p className="text-sm sm:text-xl font-bold text-blue-500 truncate w-full" data-testid="text-total-distributed">
                    {formatMoney(stats?.stats.totalDistributed || 0)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Invite Link Card */}
          <Card className="bg-card/90 backdrop-blur">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-full bg-yellow-500/10">
                  <LinkIcon className="h-5 w-5 text-yellow-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm">Link de Convite</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    Compartilhe para convidar usuarios
                  </p>
                </div>
              </div>
              
              <div className="flex gap-2">
                <Input
                  value={inviteLink?.inviteLink || "Carregando..."}
                  readOnly
                  className="font-mono text-xs h-10 bg-background/50"
                  data-testid="input-invite-link"
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 h-10 w-10"
                  onClick={() => inviteLink?.inviteLink && copyToClipboard(inviteLink.inviteLink)}
                  data-testid="button-copy-link"
                >
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              
              <Button 
                className="w-full mt-3 h-11" 
                variant="casino"
                onClick={shareLink}
                data-testid="button-share-link"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Compartilhar Link
              </Button>
            </CardContent>
          </Card>

          {/* Criar Conta DEMO Card */}
          <Card className="bg-card/90 backdrop-blur">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-full bg-purple-500/10">
                  <UserCog className="h-5 w-5 text-purple-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm">Contas DEMO</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    Crie contas demo para testes e demonstracoes
                  </p>
                </div>
              </div>
              <Button
                className="w-full h-11"
                variant="casino"
                onClick={() => setDemoDialog(true)}
                data-testid="button-open-create-demo"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Criar Conta DEMO
              </Button>
            </CardContent>
          </Card>

          {/* Financial Summary Card */}
          <Card className="bg-card/90 backdrop-blur">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Resumo Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-[10px] text-muted-foreground mb-1">Total Ganho</p>
                  <p className="text-sm font-bold text-green-500" data-testid="text-total-earnings">
                    {formatMoney(stats?.stats.totalEarnings || 0)}
                  </p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-[10px] text-muted-foreground mb-1">Total Sacado</p>
                  <p className="text-sm font-bold text-orange-400" data-testid="text-total-withdrawn">
                    {formatMoney(stats?.stats.totalWithdrawn || 0)}
                  </p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-[10px] text-muted-foreground mb-1">Disponível</p>
                  <p className="text-sm font-bold text-primary" data-testid="text-balance-affiliate">
                    {formatMoney(stats?.manager.balanceAffiliate || 0)}
                  </p>
                </div>
              </div>
              <Button
                variant="casino"
                className="w-full h-10"
                onClick={() => setWithdrawDialog(true)}
                disabled={(stats?.manager.balanceAffiliate || 0) < 1000}
                data-testid="button-open-withdraw"
              >
                <ArrowUpFromLine className="h-4 w-4 mr-2" />
                Solicitar Saque
              </Button>
            </CardContent>
          </Card>

          {/* Withdrawal History Card */}
          <Card className="bg-card/90 backdrop-blur">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Histórico de Saques
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {!withdrawals || withdrawals.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <ArrowUpFromLine className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Nenhum saque realizado ainda</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {withdrawals.map((w: any) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between bg-muted/30 rounded-lg p-3"
                      data-testid={`row-withdrawal-${w.id}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {w.status === "pending" && <Clock className="h-4 w-4 text-yellow-500 shrink-0" />}
                        {w.status === "completed" && <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />}
                        {w.status === "rejected" && <XCircle className="h-4 w-4 text-red-500 shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-sm font-bold font-mono">{formatMoney(w.amount)}</p>
                          {w.pixKey && (
                            <p className="text-[10px] text-muted-foreground truncate">{w.pixKey}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${
                            w.status === "pending"
                              ? "bg-yellow-500/20 text-yellow-500"
                              : w.status === "completed"
                              ? "bg-green-500/20 text-green-500"
                              : "bg-red-500/20 text-red-500"
                          }`}
                        >
                          {w.status === "pending" ? "Pendente" : w.status === "completed" ? "Aprovado" : "Rejeitado"}
                        </Badge>
                        {w.createdAt && (
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(w.createdAt).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Potential Affiliates - Card List for Mobile */}
          {stats?.potentialAffiliates && stats.potentialAffiliates.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <UserPlus className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Usuarios Convidados ({stats.potentialAffiliates.length})
                </h2>
              </div>
              
              <div className="space-y-2">
                {stats.potentialAffiliates.map((potential) => (
                  <Card key={potential.id} className="bg-card/90 backdrop-blur">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-primary">
                            {potential.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{potential.username}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            <span className="truncate">{potential.phone || "Sem telefone"}</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="shrink-0"
                          onClick={() => {
                            setPromoteCommission(50);
                            setPromoteRole("affiliate");
                            setPromoteDialog({ open: true, userId: potential.id, username: potential.username });
                          }}
                          data-testid={`button-promote-${potential.id}`}
                        >
                          <UserPlus className="h-4 w-4 sm:mr-1" />
                          <span className="hidden sm:inline">Promover</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Sub-managers List */}
          {stats?.subManagers && stats.subManagers.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <Users className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Meus Sub-gerentes ({stats.subManagers.length})
                </h2>
              </div>
              <div className="space-y-2">
                {stats.subManagers.map((subMgr) => (
                  <Card key={subMgr.id} className="bg-card/90 backdrop-blur border-amber-500/20">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-amber-500">
                            {subMgr.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{subMgr.username}</p>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500/50 text-amber-500">
                              {subMgr.managerCommission}%
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span>Cod: {subMgr.referralCode}</span>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="shrink-0"
                          onClick={() => {
                            setNewSubMgrCommission(subMgr.managerCommission);
                            setEditSubMgrDialog({
                              open: true,
                              subMgrId: subMgr.id,
                              username: subMgr.username,
                              currentCommission: subMgr.managerCommission,
                            });
                          }}
                          data-testid={`button-edit-submgr-${subMgr.id}`}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Affiliates List - Card List for Mobile */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <Users className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-muted-foreground">
                Meus Afiliados ({stats?.affiliates?.length || 0})
              </h2>
            </div>
            
            {stats?.affiliates && stats.affiliates.length > 0 ? (
              <div className="space-y-2">
                {stats.affiliates.map((affiliate) => (
                  <Card key={affiliate.id} className="bg-card/90 backdrop-blur">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-green-500">
                            {affiliate.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{affiliate.username}</p>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {affiliate.affiliateCommission}%
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                            <span>{affiliate.referredCount} indicados</span>
                            <span className="text-green-500 font-medium">
                              {formatMoney(affiliate.totalEarnings)}
                            </span>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="shrink-0"
                          onClick={() => {
                            setNewCommission(affiliate.affiliateCommission);
                            setEditDialog({
                              open: true,
                              affiliateId: affiliate.id,
                              username: affiliate.username,
                              currentCommission: affiliate.affiliateCommission,
                            });
                          }}
                          data-testid={`button-edit-${affiliate.id}`}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="bg-card/90 backdrop-blur">
                <CardContent className="py-8">
                  <div className="text-center text-muted-foreground">
                    <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">Voce ainda nao tem afiliados.</p>
                    <p className="text-xs mt-1">Convide usuarios e promova-os!</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          </div>
        </main>

        {/* Create Demo Account Dialog */}
        <Dialog open={demoDialog} onOpenChange={setDemoDialog}>
          <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
            <DialogHeader>
              <DialogTitle>Criar Conta DEMO</DialogTitle>
              <DialogDescription>
                Como gerente, voce pode criar contas de demonstracao para testes. Estas contas serao marcadas como DEMO automaticamente.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div>
                <label className="text-sm font-medium">Nome de usuario</label>
                <Input
                  value={demoUsername}
                  onChange={(e) => setDemoUsername(e.target.value)}
                  placeholder="ex: demo_cliente_01"
                  className="mt-1"
                  data-testid="input-demo-username"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Senha</label>
                <Input
                  type="password"
                  value={demoPassword}
                  onChange={(e) => setDemoPassword(e.target.value)}
                  placeholder="Minimo 6 caracteres"
                  className="mt-1"
                  data-testid="input-demo-password"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Saldo DEMO inicial (R$) <span className="text-muted-foreground text-xs">- opcional</span></label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={demoBalance}
                  onChange={(e) => setDemoBalance(e.target.value)}
                  placeholder="0.00"
                  className="mt-1"
                  data-testid="input-demo-balance"
                />
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => setDemoDialog(false)}
                data-testid="button-cancel-demo"
              >
                Cancelar
              </Button>
              <Button
                variant="casino"
                disabled={
                  createDemoMutation.isPending ||
                  demoUsername.trim().length < 3 ||
                  demoPassword.length < 6
                }
                onClick={() => {
                  const balanceReais = parseFloat(demoBalance || "0");
                  const balanceDemo = isNaN(balanceReais) ? 0 : Math.round(balanceReais * 100);
                  createDemoMutation.mutate({
                    username: demoUsername.trim(),
                    password: demoPassword,
                    balanceDemo,
                  });
                }}
                data-testid="button-confirm-create-demo"
              >
                {createDemoMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Criando...</>
                ) : (
                  <><UserPlus className="h-4 w-4 mr-2" />Criar Conta DEMO</>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Promote Dialog */}
        <Dialog open={promoteDialog.open} onOpenChange={(open) => setPromoteDialog({ ...promoteDialog, open })}>
          <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
            <DialogHeader>
              <DialogTitle>Promover Usuario</DialogTitle>
              <DialogDescription>
                Defina o papel e a comissao para {promoteDialog.username}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div>
                <label className="text-sm font-medium">Papel</label>
                <div className="flex gap-2 mt-2">
                  <Button
                    type="button"
                    variant={promoteRole === "affiliate" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setPromoteRole("affiliate")}
                    data-testid="button-role-affiliate"
                  >
                    Afiliado
                  </Button>
                  <Button
                    type="button"
                    variant={promoteRole === "manager" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setPromoteRole("manager")}
                    data-testid="button-role-manager"
                  >
                    Sub-gerente
                  </Button>
                </div>
                {promoteRole === "manager" && (
                  <p className="text-xs text-amber-500 mt-1.5">
                    Sub-gerentes podem convidar e gerenciar seus proprios afiliados.
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium">Comissao (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={stats?.manager.managerCommission || 100}
                  value={promoteCommission}
                  onChange={(e) => setPromoteCommission(parseInt(e.target.value) || 0)}
                  className="mt-2 h-12 text-lg text-center"
                  data-testid="input-promote-commission"
                />
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Teto maximo: {stats?.manager.managerCommission}%
                </p>
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button 
                variant="outline" 
                onClick={() => setPromoteDialog({ open: false, userId: "", username: "" })}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => promoteMutation.mutate({ userId: promoteDialog.userId, commission: promoteCommission, role: promoteRole })}
                disabled={promoteMutation.isPending}
                className="w-full sm:w-auto"
                data-testid="button-confirm-promote"
              >
                {promoteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Promover
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Commission Dialog */}
        <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
          <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
            <DialogHeader>
              <DialogTitle>Editar Comissao</DialogTitle>
              <DialogDescription>
                Alterar comissao de {editDialog.username}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="text-sm font-medium">Nova Comissao (%)</label>
              <Input
                type="number"
                min={0}
                max={stats?.manager.managerCommission || 100}
                value={newCommission}
                onChange={(e) => setNewCommission(parseInt(e.target.value) || 0)}
                className="mt-2 h-12 text-lg text-center"
                data-testid="input-new-commission"
              />
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Atual: {editDialog.currentCommission}% | Maximo: {stats?.manager.managerCommission}%
              </p>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button 
                variant="outline" 
                onClick={() => setEditDialog({ open: false, affiliateId: "", username: "", currentCommission: 0 })}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => updateCommissionMutation.mutate({ affiliateId: editDialog.affiliateId, commission: newCommission })}
                disabled={updateCommissionMutation.isPending}
                className="w-full sm:w-auto"
                data-testid="button-confirm-edit"
              >
                {updateCommissionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Salvar
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Sub-Manager Commission Dialog */}
        <Dialog open={editSubMgrDialog.open} onOpenChange={(open) => setEditSubMgrDialog({ ...editSubMgrDialog, open })}>
          <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
            <DialogHeader>
              <DialogTitle>Comissao do Sub-gerente</DialogTitle>
              <DialogDescription>
                Alterar comissao de {editSubMgrDialog.username}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="text-sm font-medium">Nova Comissao (%)</label>
              <Input
                type="number"
                min={0}
                max={stats?.manager.managerCommission || 100}
                value={newSubMgrCommission}
                onChange={(e) => setNewSubMgrCommission(parseInt(e.target.value) || 0)}
                className="mt-2 h-12 text-lg text-center"
                data-testid="input-submgr-commission"
              />
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Atual: {editSubMgrDialog.currentCommission}% | Maximo: {stats?.manager.managerCommission}%
              </p>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => setEditSubMgrDialog({ open: false, subMgrId: "", username: "", currentCommission: 0 })}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => updateSubMgrCommissionMutation.mutate({ subMgrId: editSubMgrDialog.subMgrId, commission: newSubMgrCommission })}
                disabled={updateSubMgrCommissionMutation.isPending}
                className="w-full sm:w-auto"
                data-testid="button-confirm-edit-submgr"
              >
                {updateSubMgrCommissionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Salvar
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Withdraw Dialog */}
        <Dialog open={withdrawDialog} onOpenChange={setWithdrawDialog}>
          <DialogContent className="max-w-[90vw] sm:max-w-md rounded-lg">
            <DialogHeader>
              <DialogTitle>Solicitar Saque</DialogTitle>
              <DialogDescription>
                Saldo disponivel: {formatMoney(stats?.manager.balanceAffiliate || 0)}
              </DialogDescription>
            </DialogHeader>
            <div className="py-2 space-y-4">
              {(user as any)?.twoFactorEnabled ? (
                <div className="flex items-center gap-2 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2" data-testid="status-manager-2fa-active">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  2FA ativo — seus saques estao protegidos
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setWithdrawDialog(false); setShow2FAGuard(true); }}
                  className="w-full flex items-center gap-2 text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2 hover:bg-yellow-500/20 transition-colors cursor-pointer"
                  data-testid="banner-manager-2fa-required"
                >
                  <ShieldOff className="w-3.5 h-3.5 shrink-0" />
                  <span>2FA inativo — <strong>clique aqui</strong> para ativar e liberar saques</span>
                </button>
              )}
              <div>
                <label className="text-sm font-medium">Chave PIX</label>
                <Input
                  type="text"
                  placeholder="CPF, email, telefone ou chave aleatória"
                  value={withdrawPixKey}
                  onChange={(e) => setWithdrawPixKey(e.target.value)}
                  className="mt-2"
                  data-testid="input-withdraw-pix-key"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Valor do Saque (R$)</label>
                <Input
                  type="number"
                  min={30}
                  step={0.01}
                  placeholder="0,00"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="mt-2 h-12 text-lg text-center"
                  data-testid="input-withdraw-amount"
                />
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Minimo: R$ 30,00
                </p>
              </div>
              <div>
                <label className="text-sm font-medium">Confirme sua Senha</label>
                <Input
                  type="password"
                  placeholder="Digite sua senha"
                  value={withdrawPassword}
                  onChange={(e) => setWithdrawPassword(e.target.value)}
                  className="mt-2"
                  data-testid="input-withdraw-password"
                />
              </div>
              {(user as any)?.twoFactorEnabled && (
                <div>
                  <label className="text-sm font-medium flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-400" />
                    Código 2FA
                  </label>
                  <Input
                    placeholder="000000"
                    value={withdrawTwoFactorCode}
                    onChange={(e) => setWithdrawTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    maxLength={6}
                    className="mt-2 font-mono tracking-widest text-center"
                    data-testid="input-withdraw-2fa-code"
                  />
                </div>
              )}
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setWithdrawDialog(false);
                  setWithdrawAmount("");
                  setWithdrawPixKey("");
                  setWithdrawPassword("");
                  setWithdrawTwoFactorCode("");
                }}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  if (!(user as any)?.twoFactorEnabled) {
                    setWithdrawDialog(false);
                    setShow2FAGuard(true);
                    return;
                  }
                  const amountCents = Math.round(parseFloat(withdrawAmount) * 100);
                  if (amountCents >= 3000 && withdrawPixKey && withdrawPassword && withdrawTwoFactorCode.length === 6) {
                    withdrawMutation.mutate({ amount: amountCents, pixKey: withdrawPixKey, password: withdrawPassword, twoFactorCode: withdrawTwoFactorCode });
                  }
                }}
                disabled={withdrawMutation.isPending || !withdrawAmount || parseFloat(withdrawAmount) < 30 || !withdrawPixKey || !withdrawPassword || ((user as any)?.twoFactorEnabled && withdrawTwoFactorCode.length !== 6)}
                className="w-full sm:w-auto"
                data-testid="button-confirm-withdraw"
              >
                {withdrawMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ArrowUpFromLine className="h-4 w-4 mr-2" />
                    {(user as any)?.twoFactorEnabled ? "Solicitar Saque" : "Ative o 2FA para Sacar"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Affiliate2FAGuard open={show2FAGuard} onOpenChange={setShow2FAGuard} />
      </div>
    </div>
  );
}
