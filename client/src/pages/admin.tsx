import { useState, useEffect } from "react";
import React from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUser, useLogout } from "@/hooks/use-auth";
import {
  useAdminStats,
  useAdminUsers,
  useAdminAffiliates,
  useAdminManagers,
  useAdminTransactions,
  usePendingWithdrawals,
  useApproveWithdrawal,
  useManualApproveWithdrawal,
  useRejectWithdrawal,
  useAdminWithdrawalHistory,
  useUserDetails,
  useUpdateUser,
  useWheelConfig,
  useUpdateWheelConfig,
  useSetAffiliateCommission,
  useSetSkipRatio,
  useToggleCpaMode,
  useCreateUser,
  useRolloverConfig,
  useUpdateRolloverConfig,
  useWd2FAStatus,
  useVerifyWd2FA,
} from "@/hooks/use-admin";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Loader2,
  LayoutDashboard,
  Eye,
  Users,
  UserCheck,
  UserCog,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Percent,
  FolderOpen,
  Ticket,
  Gift,
  Package,
  Workflow,
  Truck,
  History,
  ImageIcon,
  BookOpen,
  Menu,
  Calendar,
  Filter,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ArrowLeft,
  Edit,
  Save,
  Settings,
  Dices,
  Download,
  Shield,
  ShieldCheck,
  ShieldOff,
  Lock,
  Trash2,
  RotateCcw,
  Search,
  Trophy,
  AlertTriangle,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ROUTES, API_PREFIX } from "@shared/routes";

type AdminSection =
  | "visao-geral"
  | "admins"
  | "usuarios"
  | "afiliados"
  | "afiliados-gerentes"
  | "saldo-afiliado"
  | "gerentes"
  | "depositos"
  | "saques"
  | "rodadas"
  | "comissoes"
  | "categorias"
  | "raspadinhas"
  | "bonus"
  | "baus"
  | "funil"
  | "entregas"
  | "historico"
  | "banners"
  | "stories"
  | "chances"
  | "gateway"
  | "rollover";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { TwoFactorVerifyDialog } from "@/components/two-factor-verify-dialog";

function detectPixKeyType(pixKey: string): string {
  if (!pixKey) return "";
  const cleaned = pixKey.replace(/\D/g, "");
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pixKey)) return "Email";
  if (cleaned.length === 11 && /^\d{11}$/.test(cleaned)) {
    if (/^[1-9]\d{10}$/.test(cleaned)) return "Telefone";
    return "CPF";
  }
  if (cleaned.length === 14 && /^\d{14}$/.test(cleaned)) return "CNPJ";
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(pixKey)) return "Chave Aleatoria";
  if (cleaned.length > 0 && cleaned.length <= 11) return "CPF";
  return "Chave";
}

function CreateUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const createUser = useCreateUser();
  const { toast } = useToast();

  const emptyForm = {
    username: "",
    password: "",
    email: "",
    phone: "",
    role: "user",
    balance: 0,
    isDemo: false,
    balanceDemo: 0,
    affiliateCommission: 50,
    skipRatio: 0,
  };

  const [formData, setFormData] = useState(emptyForm);

  const handleSubmit = () => {
    if (!formData.username || !formData.password) {
      toast({
        title: "Erro",
        description: "Nome de usuario e senha sao obrigatorios.",
        variant: "destructive",
      });
      return;
    }

    createUser.mutate(formData, {
      onSuccess: () => {
        onOpenChange(false);
        setFormData(emptyForm);
      },
    });
  };

  const isAffiliate = formData.role === "affiliate" || formData.role === "manager";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Novo Usuario</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome de Usuario *</Label>
            <Input
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="usuario123"
              data-testid="input-create-username"
            />
          </div>
          <div>
            <Label>Senha *</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              data-testid="input-create-password"
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="usuario@exemplo.com"
              data-testid="input-create-email"
            />
          </div>
          <div>
            <Label>Telefone</Label>
            <Input
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="(11) 99999-9999"
              data-testid="input-create-phone"
            />
          </div>

          <div>
            <Label>Tipo de Usuario</Label>
            <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
              <SelectTrigger data-testid="select-create-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Usuario</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="affiliate">Afiliado</SelectItem>
                <SelectItem value="manager">Gerente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isAffiliate && (
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-4">
              <p className="text-xs font-semibold text-yellow-500 uppercase tracking-wide">
                Configuracoes de Afiliacao
              </p>
              <div>
                <Label className="flex items-center gap-1.5">
                  <span>Comissao (%)</span>
                  <span className="text-xs text-muted-foreground font-normal">— % de cada deposito</span>
                </Label>
                <div className="flex items-center gap-3 mt-1.5">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.affiliateCommission}
                    onChange={(e) => setFormData({ ...formData, affiliateCommission: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                    className="w-28 text-center font-mono text-lg"
                    data-testid="input-create-affiliate-commission"
                  />
                  <span className="text-2xl font-bold text-yellow-500">{formData.affiliateCommission}%</span>
                </div>
              </div>
              <div>
                <Label className="flex items-center gap-1.5">
                  <span>Pulo / Skip</span>
                  <span className="text-xs text-muted-foreground font-normal">— a cada N depositos, 1 e pulado (0 = off)</span>
                </Label>
                <div className="flex items-center gap-3 mt-1.5">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.skipRatio}
                    onChange={(e) => setFormData({ ...formData, skipRatio: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                    className="w-28 text-center font-mono text-lg"
                    data-testid="input-create-skip-ratio"
                  />
                  <span className="text-sm text-muted-foreground">
                    {formData.skipRatio === 0 ? "Sem pulo" : `1 em cada ${formData.skipRatio} pulado`}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-border/50 bg-muted/20 p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Saldo Inicial</p>
            <div>
              <Label>Saldo em Conta (R$)</Label>
              <Input
                type="number"
                value={(formData.balance / 100).toFixed(2)}
                onChange={(e) => setFormData({ ...formData, balance: Math.round(parseFloat(e.target.value || "0") * 100) })}
                placeholder="0.00"
                data-testid="input-create-balance"
              />
            </div>

            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
              <Checkbox
                id="isDemo"
                checked={formData.isDemo}
                onCheckedChange={(checked) => setFormData({ ...formData, isDemo: checked === true })}
                data-testid="checkbox-create-demo"
              />
              <div>
                <Label htmlFor="isDemo" className="cursor-pointer font-medium">Usuario DEMO</Label>
                <p className="text-xs text-muted-foreground">Ganhos maiores, sem deposito/saque real</p>
              </div>
            </div>

            {formData.isDemo && (
              <div>
                <Label>Saldo Demo (R$)</Label>
                <Input
                  type="number"
                  value={(formData.balanceDemo / 100).toFixed(2)}
                  onChange={(e) => setFormData({ ...formData, balanceDemo: Math.round(parseFloat(e.target.value || "0") * 100) })}
                  placeholder="0.00"
                  data-testid="input-create-balance-demo"
                />
                <p className="text-xs text-muted-foreground mt-1">Este e o saldo usado pelo usuario demo para jogar</p>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              data-testid="button-cancel-create"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createUser.isPending}
              className="flex-1"
              data-testid="button-submit-create"
            >
              {createUser.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Criar Usuario"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface NavItem {
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: "Dashboard",
    items: [{ id: "visao-geral", label: "Visao Geral", icon: Eye }],
  },
  {
    title: "Administracao",
    items: [{ id: "admins", label: "Administradores", icon: Shield }],
  },
  {
    title: "Gestao de Usuarios",
    items: [
      { id: "usuarios", label: "Usuarios", icon: Users },
      { id: "afiliados", label: "Afiliados", icon: UserCheck },
      { id: "afiliados-gerentes", label: "Afiliados de Gerentes", icon: UserCheck },
      { id: "saldo-afiliado", label: "Saldo Afiliado", icon: Wallet },
      { id: "gerentes", label: "Gerentes", icon: UserCog },
      { id: "depositos", label: "Depositos", icon: ArrowDownToLine },
      { id: "saques", label: "Saques", icon: ArrowUpFromLine },
      { id: "rodadas", label: "Rodadas", icon: RotateCcw },
      { id: "comissoes", label: "Comissoes", icon: Percent },
    ],
  },
    {
    title: "Configuracoes",
    items: [
      { id: "chances", label: "Chances da Roleta", icon: Dices },
      { id: "gateway", label: "Gateway Pagamento", icon: Wallet },
      { id: "rollover", label: "Rollover", icon: Workflow },
    ],
  },
];

function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

function formatDate(dateStr: string | Date | null | undefined, includeTime = false): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "-";
  return includeTime 
    ? date.toLocaleString("pt-BR") 
    : date.toLocaleDateString("pt-BR");
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: typeof Users;
}) {
  return (
    <Card className="bg-card border-border/50">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-2xl font-bold text-foreground font-mono">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          {Icon && (
            <div className="text-muted-foreground">
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardView() {
  const [showPeriodDialog, setShowPeriodDialog] = useState(false);
  const [periodType, setPeriodType] = useState<string>("all");
  const { data: stats, isLoading } = useAdminStats(periodType);

  const getPeriodLabel = () => {
    switch (periodType) {
      case "today": return "Hoje";
      case "week": return "Ultimos 7 dias";
      case "month": return "Ultimos 30 dias";
      case "all": return "Todo o periodo";
      default: return "Todo o periodo";
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Periodo: {getPeriodLabel()}</span>
        </div>
        <Dialog open={showPeriodDialog} onOpenChange={setShowPeriodDialog}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" data-testid="button-filter-period">
              <Filter className="h-4 w-4 mr-2" />
              Filtrar por Periodo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Filtrar por Periodo</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-4">
              <Button 
                variant={periodType === "today" ? "default" : "outline"} 
                className="w-full justify-start"
                onClick={() => { setPeriodType("today"); setShowPeriodDialog(false); }}
                data-testid="button-period-today"
              >
                Hoje
              </Button>
              <Button 
                variant={periodType === "week" ? "default" : "outline"} 
                className="w-full justify-start"
                onClick={() => { setPeriodType("week"); setShowPeriodDialog(false); }}
                data-testid="button-period-week"
              >
                Ultimos 7 dias
              </Button>
              <Button 
                variant={periodType === "month" ? "default" : "outline"} 
                className="w-full justify-start"
                onClick={() => { setPeriodType("month"); setShowPeriodDialog(false); }}
                data-testid="button-period-month"
              >
                Ultimos 30 dias
              </Button>
              <Button 
                variant={periodType === "all" ? "default" : "outline"} 
                className="w-full justify-start"
                onClick={() => { setPeriodType("all"); setShowPeriodDialog(false); }}
                data-testid="button-period-all"
              >
                Todo o periodo
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total de Usuarios"
          value={stats?.totalUsers || 0}
          subtitle={`${stats?.newUsersInPeriod || 0} novos no periodo`}
          icon={Users}
        />
        <StatCard
          title="Depositos Gerados"
          value={formatCurrency(stats?.depositsGenerated || 0)}
          subtitle={`${stats?.depositsGeneratedCount || 0} solicitacoes no periodo`}
          icon={ArrowDownToLine}
        />
        <StatCard
          title="Depositos Pagos"
          value={formatCurrency(stats?.depositsPaid || 0)}
          subtitle={`${stats?.depositsPaidCount || 0} transacoes no periodo`}
          icon={CheckCircle}
        />
        <StatCard
          title="Ticket Medio"
          value={formatCurrency(stats?.ticketMedio || 0)}
          subtitle="Valor medio por deposito aprovado"
          icon={Wallet}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Saques Gerados"
          value={formatCurrency(stats?.withdrawalsGenerated || 0)}
          subtitle={`${stats?.withdrawalsGeneratedCount || 0} solicitacoes no periodo`}
          icon={ArrowUpFromLine}
        />
        <StatCard
          title="Saques Aprovados"
          value={formatCurrency(stats?.withdrawalsApproved || 0)}
          subtitle={`${stats?.withdrawalsApprovedCount || 0} transacoes no periodo`}
          icon={CheckCircle}
        />
        <StatCard
          title="Primeiro Deposito (FTD)"
          value={formatCurrency(stats?.firstDeposit || 0)}
          subtitle={`${stats?.firstDepositCount || 0} novos depositantes no periodo`}
          icon={Users}
        />
        <StatCard
          title="Lucro"
          value={formatCurrency(stats?.profit || 0)}
          subtitle="Balanco positivo no periodo"
          icon={ArrowUpFromLine}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total de Afiliados"
          value={stats?.totalAffiliates || 0}
          subtitle="Usuarios com perfil de afiliado"
          icon={UserCheck}
        />
        <StatCard
          title="Comissoes Pagas"
          value={formatCurrency(stats?.commissionsPaid || 0)}
          subtitle="Total no periodo"
          icon={Percent}
        />
        <StatCard
          title="Raspadinhas Vendidas"
          value={formatCurrency(stats?.scratchCardsSold || 0)}
          subtitle={`${stats?.totalSpins || 0} raspadinhas vendidas`}
          icon={Ticket}
        />
        <StatCard
          title="Premiacoes Pagas"
          value={formatCurrency(stats?.prizesPaid || 0)}
          subtitle={`${stats?.prizesWinnersCount || 0} ganhadores no periodo`}
          icon={Gift}
        />
      </div>
    </div>
  );
}

function AdminsView() {
  const { data, isLoading } = useQuery({
    queryKey: [ROUTES.admin.admins],
    queryFn: async () => {
      const res = await fetch(ROUTES.admin.admins);
      if (!res.ok) throw new Error("Failed to fetch admins");
      return res.json();
    }
  });

  const admins = data?.admins || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg sm:text-xl font-semibold">Administradores ({admins.length})</h2>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : admins.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Nenhum administrador encontrado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>2FA</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admins.map((admin: any) => (
                    <TableRow key={admin.id} data-testid={`row-admin-${admin.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs">
                              {admin.username?.substring(0, 2).toUpperCase() || "AD"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{admin.username}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{admin.email || "-"}</TableCell>
                      <TableCell className="text-muted-foreground">{admin.phone || "-"}</TableCell>
                      <TableCell>
                        {admin.twoFactorEnabled ? (
                          <Badge variant="default" className="bg-green-500/20 text-green-400 border-green-500/30">
                            <Shield className="w-3 h-3 mr-1" />
                            Ativo
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-yellow-400 border-yellow-500/30">
                            Desativado
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="bg-primary/20 text-primary border-primary/30">
                          <Shield className="w-3 h-3 mr-1" />
                          Admin
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      </div>
  );
}

function UsersView({ onSelectUser }: { onSelectUser: (userId: number) => void }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: [ROUTES.admin.users, page, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (debouncedSearch) params.append("search", debouncedSearch);
      const res = await fetch(`${ROUTES.admin.users}?${params}`);
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    }
  });

  const users = data?.users || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = Math.ceil(totalCount / 50);

  const handleExportCSV = () => {
    if (!users || users.length === 0) return;
    
    // Header
    const headers = ["ID", "Nome de Usuario", "Email", "Telefone", "Funcao", "Saldo", "Data de Cadastro"];
    
    // Rows
    const rows = users.map(user => [
      user.id,
      user.username,
      user.email || "",
      user.phone || "",
      user.role,
      (user.balance / 100).toFixed(2),
      new Date(user.createdAt).toLocaleDateString("pt-BR")
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => `"${val}"`).join(","))
    ].join("\n");
    
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `usuarios_roleta_2026_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-semibold">Usuarios ({totalCount})</h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Input
            placeholder="Buscar..."
            className="flex-1 sm:w-48 md:w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-users"
          />
          <Button 
            variant="outline" 
            onClick={handleExportCSV} 
            data-testid="button-export-users-csv" 
            size="sm" 
            className="whitespace-nowrap"
            disabled={!users || users.length === 0}
          >
            <Download className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </Button>
          <Button onClick={() => setShowCreateDialog(true)} data-testid="button-create-user" size="sm" className="whitespace-nowrap">
            <Users className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Novo Usuario</span>
          </Button>
        </div>
      </div>

      <CreateUserDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />

      {/* Mobile: Cards Layout */}
      <div className="md:hidden space-y-3">
        <ScrollArea className="h-[calc(100vh-280px)]">
          <div className="space-y-3 pr-2">
            {users?.map((user: any) => (
              <Card key={user.id} className="border-border/50 p-4" data-testid={`card-user-${user.id}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {user.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{user.username}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={user.isAdmin ? "default" : user.role === 'affiliate' ? "outline" : "secondary"} className="text-xs">
                      {user.isAdmin ? "Admin" : user.role === 'affiliate' ? "Afiliado" : user.role === 'manager' ? "Gerente" : "Usuario"}
                    </Badge>
                    {user.isDemo && (
                      <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border-amber-500/30 text-xs">
                        DEMO
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                  <div className="bg-muted/30 rounded p-2">
                    <p className="text-xs text-muted-foreground">Saldo</p>
                    <p className="font-mono font-semibold text-green-500">
                      {formatCurrency(user.isDemo ? user.balanceDemo : user.balance)}
                    </p>
                  </div>
                  <div className="bg-muted/30 rounded p-2">
                    <p className="text-xs text-muted-foreground">Cadastro</p>
                    <p className="font-medium">{new Date(user.createdAt).toLocaleDateString("pt-BR")}</p>
                  </div>
                </div>
                
                {(user.email || user.phone) && (
                  <div className="text-xs text-muted-foreground mb-3 space-y-1">
                    {user.email && <p className="truncate">Email: {user.email}</p>}
                    {user.phone && <p>Tel: {user.phone}</p>}
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onSelectUser(user.id)}
                    data-testid={`button-view-user-mobile-${user.id}`}
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Ver Detalhes
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      onSelectUser(user.id);
                      setTimeout(() => {
                        const editBtn = document.querySelector('[data-testid="button-edit-user"]') as HTMLButtonElement;
                        editBtn?.click();
                      }, 100);
                    }}
                    data-testid={`button-edit-user-mobile-${user.id}`}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Editar
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>
        <div className="flex flex-col items-center gap-2 mt-2">
          <p className="text-xs text-muted-foreground">
            Página {page} de {totalPages} ({totalCount} usuarios)
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              Anterior
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              Próxima
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop: Table Layout */}
      <Card className="border-border/50 hidden md:block">
        <div className="overflow-x-auto">
          <div className="h-[500px] overflow-auto">
            <Table className="min-w-[800px]">
              <TableHeader className="sticky top-0 bg-card z-10 shadow-sm">
                <TableRow className="border-border/50">
                  <TableHead>Usuario</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Saldo</TableHead>
                  <TableHead>Funcao</TableHead>
                  <TableHead>Data Cadastro</TableHead>
                  <TableHead>Acoes</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
              {users?.map((user: any) => (
                <TableRow key={user.id} className="border-border/50" data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{user.email || "-"}</TableCell>
                  <TableCell className="font-mono">
                    {formatCurrency(user.isDemo ? user.balanceDemo : user.balance)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge variant={user.isAdmin ? "default" : user.role === 'affiliate' ? "outline" : "secondary"}>
                        {user.isAdmin ? "Admin" : user.role === 'affiliate' ? "Afiliado" : user.role === 'manager' ? "Gerente" : "Usuario"}
                      </Badge>
                      {user.isDemo && (
                        <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border-amber-500/30">
                          DEMO
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(user.createdAt).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectUser(user.id)}
                        data-testid={`button-view-user-${user.id}`}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Ver
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          onSelectUser(user.id);
                          setTimeout(() => {
                            const editBtn = document.querySelector('[data-testid="button-edit-user"]') as HTMLButtonElement;
                            editBtn?.click();
                          }, 100);
                        }}
                        data-testid={`button-edit-user-${user.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Editar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            </Table>
          </div>
        </div>
        <div className="p-4 flex items-center justify-between border-t border-border/50">
          <p className="text-sm text-muted-foreground">
            Mostrando {users.length} de {totalCount} usuários (Página {page} de {totalPages})
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setPage(1)} disabled={page === 1}>
              Primeira
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              Anterior
            </Button>
            <div className="flex items-center gap-1 px-2">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) pageNum = i + 1;
                else if (page <= 3) pageNum = i + 1;
                else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                else pageNum = page - 2 + i;
                
                return (
                  <Button
                    key={pageNum}
                    size="sm"
                    variant={page === pageNum ? "default" : "outline"}
                    className="w-8"
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              Próxima
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPage(totalPages)} disabled={page === totalPages}>
              Última
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function UserDetailsView({ userId, onBack, onEdit }: { userId: number; onBack: () => void; onEdit: () => void }) {
  const { data, isLoading } = useUserDetails(userId);
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isResetting2FA, setIsResetting2FA] = useState(false);

  const getActionToken = async (action: string, targetId: string): Promise<string> => {
    const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
    const csrfData = await csrfRes.json();
    
    const res = await fetch(ROUTES.auth.actionToken, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "x-csrf-token": csrfData.csrfToken 
      },
      credentials: 'include',
      body: JSON.stringify({ action, targetId }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.message || 'Falha ao obter token de acao');
    }
    const tokenData = await res.json();
    return tokenData.actionToken;
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const encryptedId = data?.user?.encryptedId || String(userId);
      const actionToken = await getActionToken('delete_user', encryptedId);
      
      await apiRequest("DELETE", ROUTES.admin.deleteUser(encryptedId), undefined, {
        "x-action-token": actionToken
      });

      toast({
        title: "Usuario excluido",
        description: "O usuario foi excluido com sucesso.",
      });
      setShowDeleteDialog(false);
      onBack();
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir usuario.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReset2FA = async () => {
    if (!data?.user) return;
    setIsResetting2FA(true);
    try {
      const encryptedId = data.user.encryptedId || String(userId);
      await apiRequest("POST", ROUTES.admin.resetUserTwoFactor(encryptedId));
      toast({
        title: "2FA removido",
        description: `O 2FA de ${data.user.username} foi resetado com sucesso.`,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao resetar 2FA.",
        variant: "destructive",
      });
    } finally {
      setIsResetting2FA(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-muted-foreground">Usuario nao encontrado.</div>
    );
  }

  const { user, stats, recentDeposits, recentWithdrawals } = data;

  const getRoleLabel = (role: string, isAdmin: boolean) => {
    if (isAdmin) return "Administrador";
    if (role === 'affiliate') return "Afiliado";
    if (role === 'manager') return "Gerente";
    return "Usuario";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-semibold">Detalhes do Usuario</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={onEdit} data-testid="button-edit-user">
            <Edit className="w-4 h-4 mr-2" />
            Editar Usuario
          </Button>
          {user.twoFactorEnabled && (
            <Button
              variant="outline"
              onClick={handleReset2FA}
              disabled={isResetting2FA}
              data-testid="button-reset-2fa"
              className="border-orange-500/40 text-orange-400 hover:bg-orange-500/10 hover:text-orange-300"
            >
              {isResetting2FA ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <ShieldOff className="w-4 h-4 mr-2" />
              )}
              Resetar 2FA
            </Button>
          )}
          {!user.isAdmin && (
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" data-testid="button-delete-user">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir usuario?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acao nao pode ser desfeita. Isso excluira permanentemente a conta de <strong>{user.username}</strong> e todos os dados associados (transacoes, jogadas, etc).
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground">
                    {isDeleting ? "Excluindo..." : "Sim, excluir"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-green-500">Informacoes Pessoais</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID:</span>
                <span className="font-mono">{user.numericRef || user.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nome:</span>
                <span className="font-medium">{user.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email:</span>
                <span>{user.email || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Telefone:</span>
                <span>{user.phone || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Funcao:</span>
                <span>{getRoleLabel(user.role, user.isAdmin)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Data de Cadastro:</span>
                <span>{new Date(user.createdAt).toLocaleString("pt-BR")}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-green-500">Informacoes Financeiras</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Disponivel:</span>
                <span className="font-mono text-green-500">{formatCurrency(user.balance)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Rollover:</span>
                <span className="font-mono">{formatCurrency(user.balanceRollover || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Bonus:</span>
                <span className="font-mono">{formatCurrency(user.balanceBonus || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Bloqueado:</span>
                <span className="font-mono">{formatCurrency(user.balanceBlocked || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Afiliado:</span>
                <span className="font-mono">{formatCurrency(user.balanceAffiliate || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Saldo Demo:</span>
                <span className="font-mono">{formatCurrency(user.balanceDemo || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-green-500">Estatisticas da Conta</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total de Depositos:</span>
                <span>{stats.totalDeposits}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total de Saques:</span>
                <span>{stats.totalWithdrawals}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor Total Depositos:</span>
                <span className="font-mono text-green-500">{formatCurrency(stats.totalDepositValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor Total Saques:</span>
                <span className="font-mono text-red-500">{formatCurrency(stats.totalWithdrawalValue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Cartelas Compradas:</span>
                <span>{stats.scratchCardsPurchased}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Premiacoes Ganhas:</span>
                <span className="font-mono">{formatCurrency(stats.prizesWon)}</span>
              </div>
              {(user.role === 'affiliate' || user.role === 'manager') && (
                <>
                  <div className="border-t border-border/50 my-3" />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Depositos Indicados:</span>
                    <span>{stats.referralDepositsCount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Valor Total Indicados:</span>
                    <span className="font-mono text-yellow-500">{formatCurrency(stats.referralDepositsTotal || 0)}</span>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Ultimos Depositos</h3>
            {recentDeposits.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Nenhum deposito encontrado</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Ref</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentDeposits.map((tx: any, index: number) => (
                    <TableRow key={tx.id} className="border-border/50">
                      <TableCell className="font-mono text-xs text-muted-foreground">#{index + 1}</TableCell>
                      <TableCell className="font-mono text-green-500">{formatCurrency(tx.amount)}</TableCell>
                      <TableCell>
                        <Badge variant={tx.status === 'completed' ? 'default' : tx.status === 'pending' ? 'secondary' : 'destructive'}>
                          {tx.status === 'completed' ? 'Aprovado' : tx.status === 'pending' ? 'Pendente' : 'Cancelado'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(tx.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Ultimos Saques</h3>
            {recentWithdrawals.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Nenhum saque encontrado</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Ref</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentWithdrawals.map((tx: any, index: number) => (
                    <TableRow key={tx.id} className="border-border/50">
                      <TableCell className="font-mono text-xs text-muted-foreground">#{index + 1}</TableCell>
                      <TableCell className="font-mono text-red-500">{formatCurrency(tx.amount)}</TableCell>
                      <TableCell>
                        <Badge variant={tx.status === 'completed' ? 'default' : tx.status === 'pending' ? 'secondary' : 'destructive'}>
                          {tx.status === 'completed' ? 'Aprovado' : tx.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(tx.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}

function UserEditView({ userId, onBack }: { userId: number; onBack: () => void }) {
  const { data, isLoading } = useUserDetails(userId);
  const updateUser = useUpdateUser();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    phone: "",
    role: "user",
    password: "",
    confirmPassword: "",
    balance: 0,
    balanceRollover: 0,
    balanceBonus: 0,
    balanceBlocked: 0,
    balanceAffiliate: 0,
    balanceDemo: 0,
    referralCode: "",
    isDemo: false,
    affiliateCommission: 0,
    skipRatio: 0,
  });

  // Use useEffect instead of useState for side effects
  React.useEffect(() => {
    if (data?.user) {
      setFormData({
        username: data.user.username || "",
        email: data.user.email || "",
        phone: data.user.phone || "",
        role: data.user.isAdmin ? "admin" : data.user.role || "user",
        password: "",
        confirmPassword: "",
        balance: data.user.balance || 0,
        balanceRollover: data.user.balanceRollover || 0,
        balanceBonus: data.user.balanceBonus || 0,
        balanceBlocked: data.user.balanceBlocked || 0,
        balanceAffiliate: data.user.balanceAffiliate || 0,
        balanceDemo: data.user.balanceDemo || 0,
        referralCode: data.user.referralCode || "",
        isDemo: data.user.isDemo || false,
        affiliateCommission: data.user.affiliateCommission || 0,
        skipRatio: data.user.skipRatio || 0,
      });
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-8 text-muted-foreground">Usuario nao encontrado.</div>;
  }

  const user = data.user;

  const buildUpdateData = () => {
    const updateData: Record<string, any> = {};
    if (formData.username !== user.username) updateData.username = formData.username;
    if (formData.email !== (user.email || "")) updateData.email = formData.email || null;
    if (formData.phone !== (user.phone || "")) updateData.phone = formData.phone || null;
    if (formData.role !== (user.isAdmin ? "admin" : user.role)) updateData.role = formData.role;
    if (formData.password && formData.password.trim() !== "") {
      updateData.password = formData.password;
    }
    if (formData.balance !== user.balance) updateData.balance = formData.balance;
    if (formData.balanceRollover !== (user.balanceRollover || 0)) updateData.balanceRollover = formData.balanceRollover;
    if (formData.balanceBonus !== (user.balanceBonus || 0)) updateData.balanceBonus = formData.balanceBonus;
    if (formData.balanceBlocked !== (user.balanceBlocked || 0)) updateData.balanceBlocked = formData.balanceBlocked;
    if (formData.balanceAffiliate !== (user.balanceAffiliate || 0)) updateData.balanceAffiliate = formData.balanceAffiliate;
    if (formData.balanceDemo !== (user.balanceDemo || 0)) updateData.balanceDemo = formData.balanceDemo;
    if (formData.referralCode !== (user.referralCode || "")) updateData.referralCode = formData.referralCode || null;
    if (formData.isDemo !== (user.isDemo || false)) updateData.isDemo = formData.isDemo;
    if ((formData.role === "affiliate" || formData.role === "manager") &&
        formData.affiliateCommission !== (user.affiliateCommission || 0)) {
      updateData.affiliateCommission = formData.affiliateCommission;
    }
    if ((formData.role === "affiliate" || formData.role === "manager") &&
        formData.skipRatio !== (user.skipRatio || 0)) {
      updateData.skipRatio = formData.skipRatio;
    }
    return updateData;
  };

  const handleSubmit = () => {
    if (formData.password && formData.password !== formData.confirmPassword) {
      toast({ 
        title: "Erro", 
        description: "As senhas não coincidem.", 
        variant: "destructive" 
      });
      return;
    }

    const updateData = buildUpdateData();
    
    if (Object.keys(updateData).length === 0) {
      toast({ 
        title: "Nenhuma alteração", 
        description: "Nenhum campo foi modificado.", 
        variant: "default" 
      });
      return;
    }
    
    updateUser.mutate({ id: userId, data: updateData }, {
      onSuccess: () => onBack(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack} data-testid="button-back-edit">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-semibold">Editar Usuario: {user.username}</h2>
        </div>
        <Button onClick={handleSubmit} disabled={updateUser.isPending} data-testid="button-save-user">
          {updateUser.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Salvar Alteracoes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-green-500">Informacoes Pessoais</h3>
            <div className="space-y-4">
              <div>
                <Label>Nome</Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  data-testid="input-username"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  data-testid="input-email"
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  data-testid="input-phone"
                />
              </div>
              <div>
                <Label>Codigo de Afiliacao</Label>
                <Input
                  value={formData.referralCode}
                  onChange={(e) => setFormData({ ...formData, referralCode: e.target.value })}
                  placeholder="Usado para links de afiliacao"
                  data-testid="input-referral-code"
                />
              </div>
              <div>
                <Label>Funcao</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger data-testid="select-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Usuario</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="affiliate">Afiliado</SelectItem>
                    <SelectItem value="manager">Gerente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(formData.role === "affiliate" || formData.role === "manager") && (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-4">
                  <p className="text-xs font-semibold text-yellow-500 uppercase tracking-wide">
                    Configuracoes de Afiliacao
                  </p>
                  <div>
                    <Label className="flex items-center gap-1.5">
                      <span>Comissao (%)</span>
                      <span className="text-xs text-muted-foreground font-normal">— percentual que o afiliado recebe de cada deposito</span>
                    </Label>
                    <div className="flex items-center gap-3 mt-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={formData.affiliateCommission}
                        onChange={(e) => setFormData({ ...formData, affiliateCommission: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                        className="w-28 text-center font-mono text-lg"
                        data-testid="input-affiliate-commission"
                      />
                      <span className="text-2xl font-bold text-yellow-500">{formData.affiliateCommission}%</span>
                    </div>
                  </div>
                  <div>
                    <Label className="flex items-center gap-1.5">
                      <span>Pulo / Skip</span>
                      <span className="text-xs text-muted-foreground font-normal">— a cada N depositos, 1 e pulado (0 = desativado)</span>
                    </Label>
                    <div className="flex items-center gap-3 mt-1.5">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={formData.skipRatio}
                        onChange={(e) => setFormData({ ...formData, skipRatio: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                        className="w-28 text-center font-mono text-lg"
                        data-testid="input-skip-ratio"
                      />
                      <span className="text-sm text-muted-foreground">
                        {formData.skipRatio === 0
                          ? "Sem pulo"
                          : `1 em cada ${formData.skipRatio} deposito(s) pulado`}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50">
                <Checkbox
                  id="isDemo-edit"
                  checked={formData.isDemo}
                  onCheckedChange={(checked) => setFormData({ ...formData, isDemo: checked === true })}
                  data-testid="checkbox-edit-demo"
                />
                <div>
                  <Label htmlFor="isDemo-edit" className="cursor-pointer font-medium">Usuario DEMO</Label>
                  <p className="text-xs text-muted-foreground">Ganhos maiores, sem deposito/saque</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-green-500">Seguranca e Saldo</h3>
            <div className="space-y-4">
              <div>
                <Label>Nova Senha (deixe em branco para manter a atual)</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  data-testid="input-password"
                />
              </div>
              <div>
                <Label>Confirmar Nova Senha</Label>
                <Input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  data-testid="input-confirm-password"
                />
              </div>
              <Separator />
              <h4 className="font-medium">Saldos</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Saldo Disponivel</Label>
                  <Input
                    type="number"
                    value={(formData.balance / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balance: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance"
                  />
                </div>
                <div>
                  <Label>Saldo Rollover</Label>
                  <Input
                    type="number"
                    value={(formData.balanceRollover / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balanceRollover: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance-rollover"
                  />
                </div>
                <div>
                  <Label>Saldo Bonus</Label>
                  <Input
                    type="number"
                    value={(formData.balanceBonus / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balanceBonus: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance-bonus"
                  />
                </div>
                <div>
                  <Label>Saldo Bloqueado</Label>
                  <Input
                    type="number"
                    value={(formData.balanceBlocked / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balanceBlocked: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance-blocked"
                  />
                </div>
                <div>
                  <Label>Saldo Afiliado</Label>
                  <Input
                    type="number"
                    value={(formData.balanceAffiliate / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balanceAffiliate: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance-affiliate"
                  />
                </div>
                <div>
                  <Label>Saldo Demo</Label>
                  <Input
                    type="number"
                    value={(formData.balanceDemo / 100).toFixed(2)}
                    onChange={(e) => setFormData({ ...formData, balanceDemo: Math.round(parseFloat(e.target.value || "0") * 100) })}
                    data-testid="input-balance-demo"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SkipStatsButton({ affiliateId }: { affiliateId: number }) {
  const [stats, setStats] = useState<{ totalCounted: number; totalSkipped: number } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const fetchStats = async () => {
    if (stats) return;
    setIsLoading(true);
    try {
      const response = await apiRequest("GET", ROUTES.admin.affiliateSkipStats(affiliateId));
      const data = await response.json();
      setStats(data.stats);
    } catch {
      // Silent fail
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          onClick={fetchStats}
          data-testid={`button-skip-stats-${affiliateId}`}
        >
          <Eye className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48">
        {isLoading ? (
          <div className="flex items-center justify-center py-2">
            <Loader2 className="w-4 h-4 animate-spin" />
          </div>
        ) : stats ? (
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Contados:</span>
              <span className="font-semibold text-green-500">{stats.totalCounted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pulados:</span>
              <span className="font-semibold text-red-500">{stats.totalSkipped}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Sem dados</p>
        )}
      </PopoverContent>
    </Popover>
  );
}

function AffiliatesView({ withManager = false }: { withManager?: boolean }) {
  const { data: affiliates, isLoading } = useAdminAffiliates();
  const setCommission = useSetAffiliateCommission();
  const setSkipRatio = useSetSkipRatio();
  const toggleCpaMode = useToggleCpaMode();
  const { toast } = useToast();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [commissionValue, setCommissionValue] = useState<string>("");
  
  const [editingSkipId, setEditingSkipId] = useState<string | null>(null);
  const [skipValue, setSkipValue] = useState<string>("");
  const [search, setSearch] = useState("");
  const [managerFilter, setManagerFilter] = useState<string>("all");
  
  const handleToggleCpa = (affiliateId: string, currentCpaMode: boolean) => {
    toggleCpaMode.mutate({ userId: affiliateId, cpaMode: !currentCpaMode });
  };

  // Separa os afiliados de acordo com a aba (com/sem gerente)
  const baseAffiliates = affiliates?.filter(a =>
    withManager ? a.managerId != null : a.managerId == null
  );

  // Lista de gerentes únicos para o filtro — dedup pelo nome do gerente
  const managerOptions = withManager
    ? Array.from(
        new Map(
          (baseAffiliates || [])
            .filter(a => a.managerName)
            .map(a => [a.managerName as string, { name: a.managerName as string }])
        ).values()
      ).sort((a, b) => a.name.localeCompare(b.name))
    : [];

  const filteredAffiliates = baseAffiliates?.filter(a => {
    const matchesSearch =
      a.username.toLowerCase().includes(search.toLowerCase()) ||
      a.phone?.toLowerCase().includes(search.toLowerCase()) ||
      a.referralCode?.toLowerCase().includes(search.toLowerCase()) ||
      a.id.toString().includes(search) ||
      (a.managerName?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesManager =
      !withManager || managerFilter === "all" || a.managerName === managerFilter;
    return matchesSearch && matchesManager;
  });

  const handleEditCommission = (id: string, currentCommission: number) => {
    setEditingId(id);
    setCommissionValue(currentCommission.toString());
  };

  const handleSaveCommission = (id: string) => {
    const value = parseInt(commissionValue) || 0;
    if (value >= 0 && value <= 100) {
      setCommission.mutate({ id, commission: value });
      setEditingId(null);
    }
  };

  const handleEditSkipRatio = (id: string, currentSkip: number) => {
    setEditingSkipId(id);
    setSkipValue(currentSkip.toString());
  };

  const handleSaveSkipRatio = (userId: string) => {
    const value = parseInt(skipValue) || 0;
    if (value >= 0 && value <= 100) {
      setSkipRatio.mutate({ userId, skipRatio: value });
      setEditingSkipId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold" data-testid="text-affiliates-title">
            {withManager ? "Afiliados de Gerentes" : "Afiliados"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {withManager
              ? "Afiliados cadastrados por um gerente"
              : "Afiliados sem vinculo com gerente"}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Input
            placeholder={withManager ? "Buscar (afiliado, telefone, gerente)..." : "Buscar afiliado..."}
            className="w-full sm:w-56 md:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-affiliates"
          />
          {withManager && managerOptions.length > 0 && (
            <Select value={managerFilter} onValueChange={setManagerFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-filter-manager">
                <SelectValue placeholder="Filtrar por gerente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os gerentes</SelectItem>
                {managerOptions.map(m => (
                  <SelectItem key={m.name} value={m.name} data-testid={`option-manager-${m.name}`}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Mobile: Cards Layout */}
      <div className="md:hidden space-y-3">
        {filteredAffiliates?.length === 0 ? (
          <Card className="border-border/50 p-4">
            <p className="text-center text-muted-foreground text-sm">
              {search ? "Nenhum afiliado encontrado com esse filtro." : "Nenhum afiliado encontrado. Va em Usuarios e edite para mudar a funcao para 'Afiliado'."}
            </p>
          </Card>
        ) : (
          <ScrollArea className="h-[calc(100vh-250px)]">
            <div className="space-y-3 pr-2">
              {filteredAffiliates?.map((affiliate: any) => (
                <Card key={affiliate.id} className="border-border/50 p-4" data-testid={`card-affiliate-${affiliate.id}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarFallback className="bg-blue-500/20 text-blue-500">
                          {affiliate.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{affiliate.username}</p>
                        {affiliate.managerName && (
                          <p className="text-[11px] text-amber-500 truncate" data-testid={`text-manager-card-${affiliate.id}`}>
                            Gerente: {affiliate.managerName}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">Afiliado</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded p-2 col-span-2">
                      <p className="text-xs text-muted-foreground">Saldo Disponível para Saque</p>
                      <p className="font-mono font-bold text-blue-400" data-testid={`text-affiliate-balance-${affiliate.id}`}>{formatCurrency(affiliate.balanceAffiliate || 0)}</p>
                    </div>
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Ganhos Totais</p>
                      <p className="font-mono font-semibold text-green-500">{formatCurrency(affiliate.earnings)}</p>
                    </div>
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Indicados</p>
                      <p className="font-semibold">{affiliate.referralCount}</p>
                    </div>
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Total Pulado</p>
                      <p className="font-mono font-semibold text-orange-500" data-testid={`text-skipped-card-${affiliate.id}`}>
                        {formatCurrency(affiliate.skippedAmount || 0)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{affiliate.skippedCount || 0} pulos</p>
                      {(affiliate.skipRatio ?? 0) > 0 && (
                        <p className="text-[10px] text-blue-400 mt-0.5" data-testid={`text-skip-progress-card-${affiliate.id}`}>
                          {affiliate.skipCounter ?? 0}/{affiliate.skipRatio} • faltam {Math.max(0, (affiliate.skipRatio ?? 0) - (affiliate.skipCounter ?? 0))}
                        </p>
                      )}
                    </div>
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Desde</p>
                      <p className="font-medium text-xs">{new Date(affiliate.createdAt).toLocaleDateString("pt-BR")}</p>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground mb-3 space-y-1">
                    {affiliate.phone && <p>Tel: {affiliate.phone}</p>}
                    {affiliate.referralCode && <p>Codigo: <span className="font-mono">{affiliate.referralCode}</span></p>}
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-muted-foreground">Comissao:</span>
                      {editingId === affiliate.id ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={commissionValue}
                            onChange={(e) => setCommissionValue(e.target.value)}
                            className="w-16 h-8"
                            data-testid={`input-commission-mobile-${affiliate.id}`}
                          />
                          <span className="text-sm">%</span>
                          <Button
                            size="sm"
                            onClick={() => handleSaveCommission(affiliate.id)}
                            disabled={setCommission.isPending}
                            data-testid={`button-save-commission-mobile-${affiliate.id}`}
                          >
                            <Save className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Badge variant="default">{affiliate.affiliateCommission || 0}%</Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditCommission(affiliate.id, affiliate.affiliateCommission || 0)}
                            data-testid={`button-edit-commission-mobile-${affiliate.id}`}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Editar
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-muted-foreground">Skip Ratio:</span>
                      {editingSkipId === affiliate.id ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={skipValue}
                            onChange={(e) => setSkipValue(e.target.value)}
                            className="w-16 h-8"
                            data-testid={`input-skip-mobile-${affiliate.id}`}
                          />
                          <Button
                            size="sm"
                            onClick={() => handleSaveSkipRatio(affiliate.id)}
                            disabled={setSkipRatio.isPending}
                            data-testid={`button-save-skip-mobile-${affiliate.id}`}
                          >
                            <Save className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">{affiliate.skipRatio ?? 0}</Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditSkipRatio(affiliate.id, affiliate.skipRatio ?? 0)}
                            data-testid={`button-edit-skip-mobile-${affiliate.id}`}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Editar
                          </Button>
                          <SkipStatsButton affiliateId={affiliate.id} />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-muted-foreground">Modo CPA:</span>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={affiliate.cpaMode ?? false}
                          onCheckedChange={() => handleToggleCpa(affiliate.id, affiliate.cpaMode ?? false)}
                          disabled={toggleCpaMode.isPending}
                          data-testid={`switch-cpa-mobile-${affiliate.id}`}
                        />
                        <span className="text-xs text-muted-foreground">
                          {affiliate.cpaMode ? "FTD" : "Todos"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
        <p className="text-xs text-muted-foreground text-center p-2">
          {filteredAffiliates?.length || 0} afiliados encontrados
        </p>
      </div>

      {/* Desktop: Table Layout */}
      <Card className="border-border/50 hidden md:block">
        <ScrollArea className="h-[500px]">
          <div className="min-w-[1100px]">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead className="w-[120px]">Usuario</TableHead>
                  {withManager && <TableHead className="w-[120px]">Gerente</TableHead>}
                  <TableHead className="w-[100px]">Telefone</TableHead>
                  <TableHead className="w-[130px]">Codigo</TableHead>
                  <TableHead className="w-[120px]">Comissao</TableHead>
                  <TableHead className="w-[140px]">Skip Ratio</TableHead>
                  <TableHead className="w-[100px]">Modo CPA</TableHead>
                  <TableHead className="w-[110px]">Saldo Afiliado</TableHead>
                  <TableHead className="w-[80px]">Indicados</TableHead>
                  <TableHead className="w-[110px]">Ganhos Totais</TableHead>
                  <TableHead className="w-[120px]">Total Pulado</TableHead>
                  <TableHead className="w-[90px]">Desde</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAffiliates?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={withManager ? 11 : 10} className="text-center py-8 text-muted-foreground">
                      {search || managerFilter !== "all"
                        ? "Nenhum afiliado encontrado com esse filtro."
                        : withManager
                          ? "Nenhum afiliado vinculado a gerentes ainda."
                          : "Nenhum afiliado encontrado. Para adicionar um afiliado, va em Usuarios e edite o usuario para mudar a funcao para 'Afiliado'."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAffiliates?.map((affiliate: any) => (
                    <TableRow key={affiliate.id} className="border-border/50" data-testid={`row-affiliate-${affiliate.id}`}>
                      <TableCell className="font-medium">{affiliate.username}</TableCell>
                      {withManager && (
                        <TableCell className="text-sm">
                          {affiliate.managerName ? (
                            <span className="text-amber-500" data-testid={`text-manager-row-${affiliate.id}`}>
                              {affiliate.managerName}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="text-sm text-muted-foreground">{affiliate.phone || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {affiliate.referralCode || "-"}
                      </TableCell>
                      <TableCell>
                        {editingId === affiliate.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={commissionValue}
                              onChange={(e) => setCommissionValue(e.target.value)}
                              className="w-16 h-8"
                              data-testid={`input-commission-${affiliate.id}`}
                            />
                            <span className="text-sm">%</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSaveCommission(affiliate.id)}
                              disabled={setCommission.isPending}
                              data-testid={`button-save-commission-${affiliate.id}`}
                            >
                              <Save className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{affiliate.affiliateCommission || 0}%</Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditCommission(affiliate.id, affiliate.affiliateCommission || 0)}
                              data-testid={`button-edit-commission-${affiliate.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {editingSkipId === affiliate.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={skipValue}
                              onChange={(e) => setSkipValue(e.target.value)}
                              className="w-16 h-8"
                              data-testid={`input-skip-${affiliate.id}`}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSaveSkipRatio(affiliate.id)}
                              disabled={setSkipRatio.isPending}
                              data-testid={`button-save-skip-${affiliate.id}`}
                            >
                              <Save className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">{affiliate.skipRatio ?? 0}</Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditSkipRatio(affiliate.id, affiliate.skipRatio ?? 0)}
                              data-testid={`button-edit-skip-${affiliate.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <SkipStatsButton affiliateId={affiliate.id} />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={affiliate.cpaMode ?? false}
                            onCheckedChange={() => handleToggleCpa(affiliate.id, affiliate.cpaMode ?? false)}
                            disabled={toggleCpaMode.isPending}
                            data-testid={`switch-cpa-${affiliate.id}`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {affiliate.cpaMode ? "FTD" : "Todos"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-blue-500">
                        {formatCurrency(affiliate.balanceAffiliate || 0)}
                      </TableCell>
                      <TableCell>{affiliate.referralCount}</TableCell>
                      <TableCell className="font-mono text-green-500">
                        {formatCurrency(affiliate.earnings)}
                      </TableCell>
                      <TableCell className="font-mono text-orange-500" data-testid={`text-skipped-row-${affiliate.id}`}>
                        <div className="flex flex-col leading-tight">
                          <span>{formatCurrency(affiliate.skippedAmount || 0)}</span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            {affiliate.skippedCount || 0} pulos
                          </span>
                          {(affiliate.skipRatio ?? 0) > 0 && (
                            <span className="text-[10px] text-blue-400 font-normal" data-testid={`text-skip-progress-row-${affiliate.id}`}>
                              {affiliate.skipCounter ?? 0}/{affiliate.skipRatio} • faltam {Math.max(0, (affiliate.skipRatio ?? 0) - (affiliate.skipCounter ?? 0))}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(affiliate.createdAt).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </Card>
    </div>
  );
}

function AffiliateBalanceView() {
  const { data: affiliates, isLoading: loadingAff } = useAdminAffiliates();
  const { data: managers, isLoading: loadingMgr } = useAdminManagers();
  const [search, setSearch] = useState("");
  const [subTab, setSubTab] = useState<"affiliate" | "manager" | "combined">("affiliate");
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("admin-affiliate-balance-hidden");
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [showHidden, setShowHidden] = useState(false);

  const persistHidden = (next: Set<string>) => {
    setHiddenIds(next);
    try {
      localStorage.setItem("admin-affiliate-balance-hidden", JSON.stringify(Array.from(next)));
    } catch {}
  };
  const toggleHidden = (id: string) => {
    const next = new Set(hiddenIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    persistHidden(next);
  };
  const clearHidden = () => persistHidden(new Set());

  const allAffiliates = (affiliates || []) as any[];
  const allManagers = (managers || []) as any[];

  const isHiddenFn = (id: string) => hiddenIds.has(id);

  // ── Totais globais (independente da busca) ────────────────────────────────
  const totalAffVisible = allAffiliates.filter(a => !isHiddenFn(String(a.id))).reduce((s, a) => s + (a.balanceAffiliate || 0), 0);
  const totalAffHidden  = allAffiliates.filter(a => isHiddenFn(String(a.id))).reduce((s, a) => s + (a.balanceAffiliate || 0), 0);
  const totalAffGlobal  = allAffiliates.reduce((s, a) => s + (a.balanceAffiliate || 0), 0);
  const totalMgrGlobal  = allManagers.reduce((s, m) => s + (m.balanceAffiliate || 0), 0);
  const totalCombined   = totalAffGlobal + totalMgrGlobal;

  // ── Listas filtradas por busca ─────────────────────────────────────────────
  const matchTerm = (obj: any, term: string) => {
    if (!term) return true;
    const t = term.toLowerCase();
    return (
      obj.username?.toLowerCase().includes(t) ||
      obj.phone?.toLowerCase().includes(t) ||
      obj.referralCode?.toLowerCase().includes(t) ||
      obj.managerName?.toLowerCase().includes(t) ||
      String(obj.id).includes(t)
    );
  };

  const filteredAff = allAffiliates
    .filter(a => showHidden || !isHiddenFn(String(a.id)))
    .filter(a => matchTerm(a, search));

  const filteredMgr = allManagers.filter(m => matchTerm(m, search));

  // Combinado: mescla afiliados visíveis + gerentes, ordem por saldo desc
  const combinedList = [
    ...allAffiliates.filter(a => showHidden || !isHiddenFn(String(a.id))).map(a => ({ ...a, _role: "affiliate" as const })),
    ...allManagers.map(m => ({ ...m, _role: "manager" as const })),
  ]
    .filter(item => matchTerm(item, search))
    .sort((a, b) => (b.balanceAffiliate || 0) - (a.balanceAffiliate || 0));

  const isLoading = loadingAff || loadingMgr;
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Cards de totais por aba ───────────────────────────────────────────────
  const summaryCards = () => {
    if (subTab === "affiliate") return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-border/50 bg-blue-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Afiliados Visiveis</p>
            <p className="text-2xl font-bold font-mono text-blue-500" data-testid="text-total-visible">{formatCurrency(totalAffVisible)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allAffiliates.filter(a => !isHiddenFn(String(a.id))).length} afiliados</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-muted/20">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Afiliados Ocultados</p>
            <p className="text-2xl font-bold font-mono text-muted-foreground" data-testid="text-total-hidden">{formatCurrency(totalAffHidden)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{hiddenIds.size} ocultos</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-green-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Afiliados</p>
            <p className="text-2xl font-bold font-mono text-green-500" data-testid="text-total-global">{formatCurrency(totalAffGlobal)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allAffiliates.length} no total</p>
          </CardContent>
        </Card>
      </div>
    );
    if (subTab === "manager") return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="border-border/50 bg-amber-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Gerentes (Saldo)</p>
            <p className="text-2xl font-bold font-mono text-amber-500">{formatCurrency(totalMgrGlobal)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allManagers.length} gerentes</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-green-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Ganhos Totais (Historico)</p>
            <p className="text-2xl font-bold font-mono text-green-500">{formatCurrency(allManagers.reduce((s, m) => s + (m.totalEarnings || 0), 0))}</p>
            <p className="text-[11px] text-muted-foreground mt-1">soma de todas as comissoes</p>
          </CardContent>
        </Card>
      </div>
    );
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-border/50 bg-blue-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Saldo Afiliados</p>
            <p className="text-2xl font-bold font-mono text-blue-500">{formatCurrency(totalAffGlobal)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allAffiliates.length} afiliados</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-amber-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Saldo Gerentes</p>
            <p className="text-2xl font-bold font-mono text-amber-500">{formatCurrency(totalMgrGlobal)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allManagers.length} gerentes</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-green-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Combinado</p>
            <p className="text-2xl font-bold font-mono text-green-500" data-testid="text-total-global">{formatCurrency(totalCombined)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{allAffiliates.length + allManagers.length} pessoas</p>
          </CardContent>
        </Card>
      </div>
    );
  };

  // ── Lista a renderizar ────────────────────────────────────────────────────
  const activeList = subTab === "affiliate" ? filteredAff : subTab === "manager" ? filteredMgr : combinedList;
  const emptyLabel = subTab === "affiliate" ? "Nenhum afiliado encontrado." : subTab === "manager" ? "Nenhum gerente encontrado." : "Nenhum resultado.";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-semibold" data-testid="text-balance-title">Saldo Afiliado / Gerente</h2>
        <p className="text-xs text-muted-foreground">Saldo disponivel para saque (ja descontado o que foi sacado)</p>
      </div>

      {/* Sub-tabs: Afiliados / Gerentes / Combinado */}
      <div className="flex gap-1 border border-border/50 rounded-lg p-1 w-fit">
        {(["affiliate", "manager", "combined"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setSubTab(tab)}
            data-testid={`tab-balance-${tab}`}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              subTab === tab
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "affiliate" ? `Afiliados (${allAffiliates.length})` : tab === "manager" ? `Gerentes (${allManagers.length})` : "Combinado"}
          </button>
        ))}
      </div>

      {summaryCards()}

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <Input
          placeholder={subTab === "affiliate" ? "Buscar afiliado, telefone, codigo, gerente..." : subTab === "manager" ? "Buscar gerente, telefone, codigo..." : "Buscar..."}
          className="w-full sm:max-w-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-balance"
        />
        {subTab !== "manager" && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowHidden(v => !v)} data-testid="button-toggle-hidden">
              <Eye className="w-4 h-4 mr-1" />
              {showHidden ? "Esconder ocultos" : `Mostrar ocultos (${hiddenIds.size})`}
            </Button>
            {hiddenIds.size > 0 && (
              <Button variant="ghost" size="sm" onClick={clearHidden} data-testid="button-clear-hidden">Limpar filtro</Button>
            )}
          </div>
        )}
      </div>

      {/* Mobile: cards */}
      <div className="md:hidden space-y-2">
        {activeList.length === 0 ? (
          <Card className="border-border/50 p-4">
            <p className="text-center text-muted-foreground text-sm">{emptyLabel}</p>
          </Card>
        ) : (
          <ScrollArea className="h-[calc(100vh-480px)]">
            <div className="space-y-2 pr-2">
              {activeList.map((item: any) => {
                const isAff = item._role !== "manager";
                const hidden = isAff && isHiddenFn(String(item.id));
                return (
                  <Card key={`${item._role ?? "aff"}-${item.id}`} className={`border-border/50 p-3 ${hidden ? "opacity-50" : ""}`} data-testid={`card-balance-${item.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <p className="font-semibold truncate">{item.username}</p>
                          {subTab === "combined" && (
                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${item._role === "manager" ? "border-amber-500/50 text-amber-500" : "border-blue-500/50 text-blue-400"}`}>
                              {item._role === "manager" ? "Gerente" : "Afiliado"}
                            </Badge>
                          )}
                        </div>
                        {item.managerName && isAff && (
                          <p className="text-[11px] text-amber-500 truncate">Gerente: {item.managerName}</p>
                        )}
                        {item._role === "manager" && (
                          <p className="text-[11px] text-muted-foreground">{item.affiliateCount || 0} afiliados · REF: {item.referralCode || "-"}</p>
                        )}
                        <p className={`font-mono text-lg font-bold mt-0.5 ${item._role === "manager" ? "text-amber-500" : "text-blue-500"}`} data-testid={`text-balance-${item.id}`}>
                          {formatCurrency(item.balanceAffiliate || 0)}
                        </p>
                      </div>
                      {isAff && (
                        <Button variant="ghost" size="sm" onClick={() => toggleHidden(String(item.id))} data-testid={`button-toggle-${item.id}`}>
                          {hidden ? "Mostrar" : "Ocultar"}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Desktop: tabela */}
      <Card className="border-border/50 hidden md:block">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead>Usuario</TableHead>
                {subTab === "combined" && <TableHead>Tipo</TableHead>}
                <TableHead>{subTab === "manager" ? "Afiliados" : "Gerente"}</TableHead>
                <TableHead>Codigo REF</TableHead>
                <TableHead className="text-right">Saldo Disponivel</TableHead>
                {subTab !== "manager" && <TableHead className="w-[110px] text-right">Acoes</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={subTab === "combined" ? 6 : 5} className="text-center py-8 text-muted-foreground">{emptyLabel}</TableCell>
                </TableRow>
              ) : (
                activeList.map((item: any) => {
                  const isAff = item._role !== "manager";
                  const hidden = isAff && isHiddenFn(String(item.id));
                  return (
                    <TableRow key={`${item._role ?? "aff"}-${item.id}`} className={`border-border/50 ${hidden ? "opacity-50" : ""}`} data-testid={`row-balance-${item.id}`}>
                      <TableCell className="font-medium">{item.username}</TableCell>
                      {subTab === "combined" && (
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${item._role === "manager" ? "border-amber-500/50 text-amber-500" : "border-blue-500/50 text-blue-400"}`}>
                            {item._role === "manager" ? "Gerente" : "Afiliado"}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell className="text-sm">
                        {item._role === "manager"
                          ? <span className="text-muted-foreground">{item.affiliateCount || 0} afiliados</span>
                          : item.managerName
                            ? <span className="text-amber-500">{item.managerName}</span>
                            : <span className="text-muted-foreground">-</span>
                        }
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{item.referralCode || "-"}</TableCell>
                      <TableCell className={`text-right font-mono font-semibold ${item._role === "manager" ? "text-amber-500" : "text-blue-500"}`}>
                        {formatCurrency(item.balanceAffiliate || 0)}
                      </TableCell>
                      {subTab !== "manager" && (
                        <TableCell className="text-right">
                          {isAff && (
                            <Button variant="outline" size="sm" onClick={() => toggleHidden(String(item.id))} data-testid={`button-toggle-row-${item.id}`}>
                              {hidden ? "Mostrar" : "Ocultar"}
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}

function DepositsView() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ type: "approve" | "reject"; id: string } | null>(null);
  const { toast } = useToast();
  
  // Debounce para a busca no backend
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: transactions, isLoading, refetch } = useAdminTransactions(debouncedSearch);

  const allDeposits = transactions?.filter((t: any) => t.type === "deposit") || [];
  
  const filteredDeposits = allDeposits.filter((tx: any) => {
    const matchesStatus = statusFilter === "all" || tx.status === statusFilter;
    return matchesStatus;
  });

  const totalPages = Math.ceil(filteredDeposits.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const deposits = filteredDeposits.slice(startIndex, endIndex);

  const handleFilterChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const pendingCount = allDeposits.filter(t => t.status === "pending").length;
  const approvedCount = allDeposits.filter(t => t.status === "completed").length;
  const rejectedCount = allDeposits.filter(t => t.status === "rejected").length;
  const totalApproved = allDeposits.filter(t => t.status === "completed").reduce((sum, t) => sum + t.amount, 0);

  const handleApproveClick = (id: string) => {
    setPendingAction({ type: "approve", id });
    setShow2FADialog(true);
  };

  const getActionToken = async (action: string, targetId: string) => {
    // First get CSRF token
    let csrfToken: string | null = null;
    try {
      const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
      if (csrfRes.ok) {
        const csrfData = await csrfRes.json();
        csrfToken = csrfData.csrfToken;
      }
    } catch {}
    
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
  };

  const getCsrfToken = async (): Promise<string | null> => {
    try {
      const res = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        return data.csrfToken;
      }
    } catch {}
    return null;
  };

  const handleRejectDeposit = async (txId: string) => {
    try {
      const actionToken = await getActionToken('reject_deposit', txId);
      const csrfToken = await getCsrfToken();
      const headers: Record<string, string> = { "x-action-token": actionToken };
      if (csrfToken) headers["x-csrf-token"] = csrfToken;
      
      const res = await fetch(ROUTES.admin.rejectDeposit(txId), { 
        method: "POST",
        headers,
        credentials: "include",
      });
      if (res.ok) {
        toast({ title: "Deposito rejeitado!" });
        refetch();
      } else {
        toast({ title: "Erro ao rejeitar deposito", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao rejeitar deposito", variant: "destructive" });
    }
  };

  const handle2FAVerify = async (code: string) => {
    if (!pendingAction) return;
    
    try {
      const actionToken = await getActionToken('approve_deposit', pendingAction.id);
      const csrfToken = await getCsrfToken();
      const headers: Record<string, string> = { 
        "x-2fa-code": code,
        "x-action-token": actionToken,
      };
      if (csrfToken) headers["x-csrf-token"] = csrfToken;
      
      const res = await fetch(ROUTES.admin.approveDeposit(pendingAction.id), { 
        method: "POST",
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        if (error.requires2FA) {
          throw new Error(error.attemptsRemaining !== undefined 
            ? `Codigo invalido. Tentativas restantes: ${error.attemptsRemaining}` 
            : "Codigo invalido");
        }
        throw new Error(error.message || "Erro ao aprovar deposito");
      }
      toast({ title: "Deposito aprovado com sucesso!" });
      setShow2FADialog(false);
      setPendingAction(null);
      refetch();
    } catch (error: any) {
      throw error;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-semibold">Depositos</h2>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <Input
            placeholder="Buscar..."
            className="flex-1 sm:w-40 md:w-48"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            data-testid="input-search-deposits"
          />
          <Select value={statusFilter} onValueChange={handleFilterChange}>
            <SelectTrigger className="w-full sm:w-[130px]" data-testid="select-status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="pending">Pendentes</SelectItem>
              <SelectItem value="completed">Aprovados</SelectItem>
              <SelectItem value="rejected">Rejeitados</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
        <Card className="border-border/50">
          <CardContent className="p-3 md:p-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl md:text-2xl font-bold">{allDeposits.length}</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-500/30 bg-yellow-500/5">
          <CardContent className="p-3 md:p-4">
            <p className="text-xs text-yellow-500">Pendentes</p>
            <p className="text-xl md:text-2xl font-bold text-yellow-500">{pendingCount}</p>
          </CardContent>
        </Card>
        <Card className="border-green-500/30 bg-green-500/5">
          <CardContent className="p-3 md:p-4">
            <p className="text-xs text-green-500">Aprovados</p>
            <p className="text-xl md:text-2xl font-bold text-green-500">{approvedCount}</p>
          </CardContent>
        </Card>
        <Card className="border-green-500/30 bg-green-500/5">
          <CardContent className="p-3 md:p-4">
            <p className="text-xs text-green-500">Valor Total</p>
            <p className="text-lg md:text-xl font-bold text-green-500 font-mono">{formatCurrency(totalApproved)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Mobile: Cards Layout */}
      <div className="md:hidden space-y-3">
        <ScrollArea className="h-[calc(100vh-380px)]">
          <div className="space-y-3 pr-2">
            {deposits.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">Nenhum deposito encontrado.</p>
            ) : (
              deposits.map((tx) => (
                <Card key={tx.id} className="border-border/50 p-3" data-testid={`card-deposit-${tx.id}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{tx.username}</p>
                    </div>
                    <Badge
                      variant={
                        tx.status === "completed" ? "default" : tx.status === "pending" ? "secondary" : "destructive"
                      }
                      className="text-xs flex-shrink-0"
                    >
                      {tx.status === "completed" ? "Aprovado" : tx.status === "pending" ? "Pendente" : "Rejeitado"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-lg font-bold text-green-500">{formatCurrency(tx.amount)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt, true)}</p>
                    </div>
                    {tx.status === "pending" && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-green-500/50 text-green-500"
                          onClick={() => handleApproveClick(tx.id)}
                          data-testid={`button-approve-deposit-mobile-${tx.id}`}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-red-500/50 text-red-500"
                          onClick={() => handleRejectDeposit(tx.id)}
                          data-testid={`button-reject-deposit-mobile-${tx.id}`}
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Desktop: Table Layout */}
      <Card className="border-border/50 hidden md:block">
        <div className="overflow-x-auto">
          <ScrollArea className="h-[400px]">
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>Usuario</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deposits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum deposito encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  deposits.map((tx) => (
                    <TableRow key={tx.id} className="border-border/50" data-testid={`row-deposit-${tx.id}`}>
                      <TableCell className="font-medium">{tx.username}</TableCell>
                      <TableCell className="font-mono text-green-500">
                        {formatCurrency(tx.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            tx.status === "completed"
                              ? "default"
                              : tx.status === "pending"
                              ? "secondary"
                              : "destructive"
                          }
                        >
                          {tx.status === "completed"
                            ? "Aprovado"
                            : tx.status === "pending"
                            ? "Pendente"
                            : "Rejeitado"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(tx.createdAt, true)}
                      </TableCell>
                      <TableCell>
                        {tx.status === "pending" && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApproveClick(tx.id)}
                              data-testid={`button-approve-deposit-${tx.id}`}
                            >
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRejectDeposit(tx.id)}
                              data-testid={`button-reject-deposit-${tx.id}`}
                            >
                              <XCircle className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </Card>

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Mostrando {startIndex + 1}-{Math.min(endIndex, filteredDeposits.length)} de {filteredDeposits.length}</span>
          <Select value={itemsPerPage.toString()} onValueChange={(v) => { setItemsPerPage(Number(v)); setCurrentPage(1); }}>
            <SelectTrigger className="w-[80px]" data-testid="select-items-per-page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
          <span className="hidden sm:inline">por pagina</span>
        </div>
        
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            data-testid="button-first-page"
          >
            <ChevronLeft className="w-4 h-4" />
            <ChevronLeft className="w-4 h-4 -ml-2" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            data-testid="button-prev-page"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          
          <div className="flex items-center gap-1 px-2">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className="w-8 h-8 p-0"
                  data-testid={`button-page-${pageNum}`}
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            data-testid="button-next-page"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || totalPages === 0}
            data-testid="button-last-page"
          >
            <ChevronRight className="w-4 h-4" />
            <ChevronRight className="w-4 h-4 -ml-2" />
          </Button>
        </div>
      </div>

      <TwoFactorVerifyDialog
        open={show2FADialog}
        onClose={() => {
          setShow2FADialog(false);
          setPendingAction(null);
        }}
        onVerify={handle2FAVerify}
        title="Aprovar Deposito"
        description="Digite o codigo do autenticador para confirmar"
      />
    </div>
  );
}

function WithdrawalApprovalDialog({
  open,
  onClose,
  withdrawalId,
  onApproved,
  mode = "gateway",
}: {
  open: boolean;
  onClose: () => void;
  withdrawalId: string | null;
  onApproved: () => void;
  mode?: "gateway" | "manual";
}) {
  const { data: wd2faStatus, refetch: refetchStatus } = useWd2FAStatus();
  const verifyWd2FA = useVerifyWd2FA();
  const { mutate: approve, isPending: isApproving } = useApproveWithdrawal();
  const { mutate: manualApprove, isPending: isManualApproving } = useManualApproveWithdrawal();
  const { toast } = useToast();
  const isPending = mode === "manual" ? isManualApproving : isApproving;

  const [step, setStep] = useState<"2fa" | "password">("2fa");
  const [totpCode, setTotpCode] = useState("");
  const [approvalKey, setApprovalKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setTotpCode("");
      setApprovalKey("");
      if (wd2faStatus?.active) {
        setStep("password");
      } else {
        setStep("2fa");
      }
    }
  }, [open, wd2faStatus?.active]);

  const handleVerify2FA = async () => {
    setError("");
    try {
      await verifyWd2FA.mutateAsync(totpCode);
      await refetchStatus();
      setStep("password");
    } catch (e: any) {
      setError(e.message || "Codigo invalido");
    }
  };

  const handleApprove = () => {
    if (!withdrawalId || !approvalKey) {
      setError("Informe a senha de aprovacao");
      return;
    }
    setError("");
    const mutate = mode === "manual" ? manualApprove : approve;
    mutate(
      { id: withdrawalId, approvalKey },
      {
        onSuccess: () => {
          setApprovalKey("");
          onApproved();
          onClose();
        },
        onError: (e: any) => {
          if (e.requiresWd2FA) {
            setStep("2fa");
            setError("Sessao 2FA expirada. Verifique novamente.");
          } else {
            setError(e.message || "Erro ao aprovar saque");
          }
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            {mode === "manual" ? "Aprovar Manualmente" : "Aprovar Saque"}
          </DialogTitle>
          {mode === "manual" && (
            <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 rounded px-2 py-1.5 mt-1 flex items-center gap-1.5">
              <span>⚠️</span> Aprovacao manual: o PIX <strong>nao sera enviado</strong> automaticamente. Faca o pagamento voce mesmo.
            </p>
          )}
        </DialogHeader>

        {step === "2fa" ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Para aprovar saques, primeiro confirme sua identidade com o codigo do autenticador.
            </p>
            <div className="space-y-1">
              <Label>Codigo 2FA</Label>
              <Input
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && handleVerify2FA()}
                maxLength={6}
                data-testid="input-wd-totp"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={onClose} data-testid="button-wd-cancel-2fa">Cancelar</Button>
              <Button
                onClick={handleVerify2FA}
                disabled={totpCode.length < 6 || verifyWd2FA.isPending}
                data-testid="button-wd-verify-2fa"
              >
                {verifyWd2FA.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 dark:bg-green-950/30 dark:text-green-400 rounded px-2 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sessao 2FA ativa{wd2faStatus?.expiresAt ? ` ate ${new Date(wd2faStatus.expiresAt).toLocaleTimeString("pt-BR")}` : ""}
            </div>
            <p className="text-sm text-muted-foreground">
              {mode === "manual"
                ? "Digite a senha de aprovacao para marcar este saque como aprovado manualmente."
                : "Digite a senha de aprovacao para liberar o PIX via SimplifyBR."}
            </p>
            <div className="space-y-1">
              <Label>Senha de Aprovacao</Label>
              <Input
                type="password"
                placeholder="Senha de aprovacao"
                value={approvalKey}
                onChange={(e) => setApprovalKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleApprove()}
                data-testid="input-wd-approval-key"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={onClose} data-testid="button-wd-cancel-approve">Cancelar</Button>
              <Button
                onClick={handleApprove}
                disabled={!approvalKey || isPending}
                className={mode === "manual"
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-green-600 hover:bg-green-700 text-white"}
                data-testid="button-wd-confirm-approve"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                  mode === "manual"
                    ? <><CheckCircle className="w-4 h-4 mr-1" />Aprovar Manual</>
                    : <><CheckCircle className="w-4 h-4 mr-1" />Aprovar e Enviar PIX</>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function WithdrawalsView() {
  const { data: pendingWithdrawals, isLoading: pendingLoading } = usePendingWithdrawals();
  const { mutate: rejectWithdrawal, isPending: isRejecting } = useRejectWithdrawal();
  const { toast } = useToast();
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [showManualApprovalDialog, setShowManualApprovalDialog] = useState(false);
  const [manualApprovingId, setManualApprovingId] = useState<string | null>(null);
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ type: "reject"; id: string } | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"user" | "affiliate" | "manager">("user");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data: withdrawalHistory, isLoading: allLoading } = useAdminWithdrawalHistory(debouncedSearch || undefined);

  // Categoriza pelo papel real do usuário (corrige registros antigos com type incorreto)
  const getCategory = (w: any): "user" | "affiliate" | "manager" => {
    if (w.userRole === "manager") return "manager";
    if (w.userRole === "affiliate") return "affiliate";
    return "user";
  };

  const matchesSearch = (w: any) =>
    !search ||
    w.username?.toLowerCase().includes(search.toLowerCase()) ||
    w.pixKey?.toLowerCase().includes(search.toLowerCase());

  const allFilteredWithdrawals = (withdrawalHistory || []).filter(matchesSearch);
  const allFilteredPending = (pendingWithdrawals || []).filter(matchesSearch);

  const countsHistory = {
    user: allFilteredWithdrawals.filter((w: any) => getCategory(w) === "user").length,
    affiliate: allFilteredWithdrawals.filter((w: any) => getCategory(w) === "affiliate").length,
    manager: allFilteredWithdrawals.filter((w: any) => getCategory(w) === "manager").length,
  };
  const countsPending = {
    user: allFilteredPending.filter((w: any) => getCategory(w) === "user").length,
    affiliate: allFilteredPending.filter((w: any) => getCategory(w) === "affiliate").length,
    manager: allFilteredPending.filter((w: any) => getCategory(w) === "manager").length,
  };

  const filteredWithdrawals = allFilteredWithdrawals.filter((w: any) => getCategory(w) === activeTab);
  const filteredPendingWithdrawals = allFilteredPending.filter((w: any) => getCategory(w) === activeTab);

  const handleApproveClick = (id: string) => {
    setApprovingId(id);
    setShowApprovalDialog(true);
  };

  const handleManualApproveClick = (id: string) => {
    setManualApprovingId(id);
    setShowManualApprovalDialog(true);
  };

  const handleRejectClick = (id: string) => {
    setPendingAction({ type: "reject", id });
    setShow2FADialog(true);
  };

  const handle2FAVerify = async (code: string) => {
    if (!pendingAction) return;
    
    return new Promise<void>((resolve, promiseReject) => {
      rejectWithdrawal({ id: pendingAction.id, twoFactorCode: code }, {
        onSuccess: () => {
          setShow2FADialog(false);
          setPendingAction(null);
          resolve();
        },
        onError: (error: any) => {
          promiseReject(new Error(error.attemptsRemaining !== undefined 
            ? `Codigo invalido. Tentativas restantes: ${error.attemptsRemaining}` 
            : error.message || "Codigo invalido"));
        },
      });
    });
  };

  if (pendingLoading || allLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-semibold">Saques</h2>
        <Input
          placeholder="Buscar saque..."
          className="w-full sm:w-48 md:w-64"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-withdrawals"
        />
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "user" | "affiliate" | "manager")}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="user" data-testid="tab-withdrawals-user">
            Usuários
            <span className="ml-1.5 text-[10px] opacity-70">
              ({countsPending.user + countsHistory.user})
            </span>
          </TabsTrigger>
          <TabsTrigger value="affiliate" data-testid="tab-withdrawals-affiliate">
            Afiliados
            <span className="ml-1.5 text-[10px] opacity-70">
              ({countsPending.affiliate + countsHistory.affiliate})
            </span>
          </TabsTrigger>
          <TabsTrigger value="manager" data-testid="tab-withdrawals-manager">
            Gerentes
            <span className="ml-1.5 text-[10px] opacity-70">
              ({countsPending.manager + countsHistory.manager})
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Pending Withdrawals Section */}
      {filteredPendingWithdrawals.length > 0 && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="p-3 md:p-4">
            <h3 className="font-semibold mb-3 md:mb-4 text-primary text-sm md:text-base">
              Saques Pendentes ({filteredPendingWithdrawals.length})
            </h3>
            
            {/* Mobile: Cards Layout for Pending */}
            <div className="md:hidden space-y-3">
              {filteredPendingWithdrawals.map((w: any) => (
                <Card key={w.id} className={`p-3 ${w.simplifyError ? "border-orange-500/60 bg-orange-500/5" : "border-border/50 bg-background/50"}`} data-testid={`card-pending-withdrawal-${w.id}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate" data-testid={`text-username-pending-${w.id}`}>{w.username}</p>
                      {w.managerName && w.type !== "manager_withdrawal" && (
                        <p className="text-[11px] text-amber-500 truncate mt-0.5" data-testid={`text-manager-pending-${w.id}`}>
                          Gerente: {w.managerName}
                        </p>
                      )}
                      <Badge variant={getCategory(w) === "manager" ? "default" : getCategory(w) === "affiliate" ? "secondary" : "outline"} className={`text-xs mt-1 ${getCategory(w) === "manager" ? "bg-amber-500/20 text-amber-500 border-amber-500/40 hover:bg-amber-500/20" : ""}`}>
                        {getCategory(w) === "manager" ? "Gerente" : getCategory(w) === "affiliate" ? "Afiliado" : "Usuario"}
                      </Badge>
                    </div>
                    <p className="font-mono text-lg font-bold text-red-500 flex-shrink-0">{formatCurrency(w.amount)}</p>
                  </div>
                  {w.pixKey && (
                    <div className="bg-muted/50 rounded p-2 mb-2">
                      <p className="text-xs text-muted-foreground">Chave PIX ({detectPixKeyType(w.pixKey)}):</p>
                      <p className="font-mono text-sm break-all">{w.pixKey}</p>
                    </div>
                  )}
                  {w.simplifyError && (
                    <div className="rounded border border-orange-500/40 bg-orange-500/10 p-2 mb-2 flex gap-2" data-testid={`alert-gateway-error-${w.id}`}>
                      <AlertTriangle className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-orange-500">Falha no gateway (SimplifyBR)</p>
                        <p className="text-xs text-orange-400 break-all mt-0.5">{w.simplifyError}</p>
                        <p className="text-[11px] text-muted-foreground mt-1">Use aprovacao manual <span className="font-bold text-amber-500">M</span> para concluir sem gateway.</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-3">
                    <p className="text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleDateString("pt-BR")}</p>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-green-500/50 text-green-500"
                        onClick={() => handleApproveClick(w.id)}
                        disabled={isRejecting}
                        data-testid={`button-approve-mobile-${w.id}`}
                        title="Aprovar e enviar PIX via gateway"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-amber-500/50 text-amber-500"
                        onClick={() => handleManualApproveClick(w.id)}
                        disabled={isRejecting}
                        data-testid={`button-manual-approve-mobile-${w.id}`}
                        title="Aprovar manualmente (sem gateway)"
                      >
                        <span className="text-xs font-bold">M</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-500/50 text-red-500"
                        onClick={() => handleRejectClick(w.id)}
                        disabled={isRejecting}
                        data-testid={`button-reject-mobile-${w.id}`}
                      >
                        {isRejecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Desktop: Table Layout for Pending */}
            <div className="hidden md:block overflow-x-auto">
              <Table className="min-w-[600px]">
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Usuario</TableHead>
                    <TableHead>Origem</TableHead>
                    <TableHead>Chave PIX</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPendingWithdrawals.map((w: any) => (
                    <React.Fragment key={w.id}>
                    <TableRow className={`border-border/50 ${w.simplifyError ? "bg-orange-500/5" : ""}`} data-testid={`row-pending-withdrawal-${w.id}`}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span>{w.username}</span>
                            {w.simplifyError && (
                              <AlertTriangle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" title="Falha no gateway" />
                            )}
                          </div>
                          {w.managerName && w.type !== "manager_withdrawal" && (
                            <span className="text-[11px] text-amber-500 font-normal" data-testid={`text-manager-pending-row-${w.id}`}>
                              Gerente: {w.managerName}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getCategory(w) === "manager" ? "default" : getCategory(w) === "affiliate" ? "secondary" : "outline"} className={getCategory(w) === "manager" ? "bg-amber-500/20 text-amber-500 border-amber-500/40 hover:bg-amber-500/20" : ""}>
                          {getCategory(w) === "manager" ? "Gerente" : getCategory(w) === "affiliate" ? "Afiliado" : "Usuario"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground max-w-[200px]">
                        {w.pixKey ? (
                          <div>
                            <span className="text-primary text-[10px] uppercase">{detectPixKeyType(w.pixKey)}</span>
                            <p className="truncate">{w.pixKey}</p>
                          </div>
                        ) : "-"}
                      </TableCell>
                      <TableCell className="font-mono text-red-500">
                        {formatCurrency(w.amount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(w.createdAt).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-green-500/50 text-green-500"
                            onClick={() => handleApproveClick(w.id)}
                            disabled={isRejecting}
                            data-testid={`button-approve-${w.id}`}
                            title="Aprovar e enviar PIX via gateway"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-500/50 text-amber-500 gap-1"
                            onClick={() => handleManualApproveClick(w.id)}
                            disabled={isRejecting}
                            data-testid={`button-manual-approve-${w.id}`}
                            title="Aprovar manualmente (sem gateway)"
                          >
                            <span className="text-xs font-bold">M</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-500/50 text-red-500"
                            onClick={() => handleRejectClick(w.id)}
                            disabled={isRejecting}
                            data-testid={`button-reject-${w.id}`}
                          >
                            {isRejecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    {w.simplifyError && (
                      <TableRow className="border-border/50 bg-orange-500/5" data-testid={`row-gateway-error-${w.id}`}>
                        <TableCell colSpan={6} className="py-1.5 px-3">
                          <div className="flex items-start gap-2 text-xs text-orange-400">
                            <AlertTriangle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0 mt-0.5" />
                            <span>
                              <span className="font-semibold text-orange-500">Falha SimplifyBR:</span>{" "}
                              {w.simplifyError}{" "}
                              <span className="text-muted-foreground">— Use o botao <span className="font-bold text-amber-500">M</span> para aprovar sem gateway.</span>
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Withdrawal History Section */}
      <Card className="border-border/50">
        <CardContent className="p-3 md:p-4">
          <div className="flex items-center justify-between gap-2 mb-3 md:mb-4">
            <h3 className="font-semibold text-sm md:text-base">Historico de Saques</h3>
            <span className="text-xs text-muted-foreground">{filteredWithdrawals.length} saques</span>
          </div>
          
          {/* Mobile: Cards Layout for History */}
          <div className="md:hidden">
            <ScrollArea className="h-[calc(100vh-400px)]">
              <div className="space-y-3 pr-2">
                {filteredWithdrawals.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground">
                    {search ? "Nenhum saque encontrado com esse filtro." : "Nenhum saque encontrado."}
                  </p>
                ) : (
                  filteredWithdrawals.map((tx) => (
                    <Card key={tx.id} className="border-border/50 p-3" data-testid={`card-withdrawal-${tx.id}`}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="font-semibold truncate" data-testid={`text-username-history-${tx.id}`}>{tx.username}</p>
                          {tx.managerName && tx.type !== "manager_withdrawal" && (
                            <p className="text-[11px] text-amber-500 truncate mt-0.5" data-testid={`text-manager-history-${tx.id}`}>
                              Gerente: {tx.managerName}
                            </p>
                          )}
                          <Badge variant={getCategory(tx) === "manager" ? "default" : getCategory(tx) === "affiliate" ? "secondary" : "outline"} className={`text-xs mt-1 ${getCategory(tx) === "manager" ? "bg-amber-500/20 text-amber-500 border-amber-500/40 hover:bg-amber-500/20" : ""}`}>
                            {getCategory(tx) === "manager" ? "Gerente" : getCategory(tx) === "affiliate" ? "Afiliado" : "Usuario"}
                          </Badge>
                        </div>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <Badge
                            variant={tx.status === "completed" ? "default" : tx.status === "pending" ? "secondary" : "destructive"}
                            className="text-xs"
                          >
                            {tx.status === "completed" ? "Aprovado" : tx.status === "pending" ? "Pendente" : "Rejeitado"}
                          </Badge>
                          {tx.status === "completed" && tx.isManualApproval && (
                            <Badge variant="outline" className="text-[10px] border-amber-500/50 text-amber-500">
                              Manual
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 mt-2">
                        <div className="bg-muted/30 rounded p-2 border border-border/50">
                          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Chave PIX ({tx.pixKey ? detectPixKeyType(tx.pixKey) : "—"})</p>
                          <p className="font-mono text-xs break-all text-foreground">{tx.pixKey || <span className="text-muted-foreground">Nao informada</span>}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-col">
                            <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</p>
                            {tx.status === "completed" && tx.processedAt && (
                              <p className="text-[10px] text-green-600 dark:text-green-400">
                                Aprovado: {new Date(tx.processedAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                              </p>
                            )}
                          </div>
                          <p className="font-mono text-lg font-bold text-red-500">{formatCurrency(tx.amount)}</p>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
            <p className="text-xs text-muted-foreground text-center mt-3">{filteredWithdrawals.length} saques encontrados</p>
          </div>

          {/* Desktop: Table Layout for History */}
          <div className="hidden md:block overflow-x-auto">
            <ScrollArea className="h-[500px]">
              <Table className="min-w-[700px]">
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Usuario</TableHead>
                    <TableHead>Origem</TableHead>
                    <TableHead>Chave PIX</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWithdrawals.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        {search ? "Nenhum saque encontrado com esse filtro." : "Nenhum saque encontrado."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredWithdrawals.map((tx) => (
                      <TableRow key={tx.id} className="border-border/50" data-testid={`row-withdrawal-${tx.id}`}>
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>{tx.username}</span>
                            {tx.managerName && tx.type !== "manager_withdrawal" && (
                              <span className="text-[11px] text-amber-500 font-normal" data-testid={`text-manager-history-row-${tx.id}`}>
                                Gerente: {tx.managerName}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getCategory(tx) === "manager" ? "default" : getCategory(tx) === "affiliate" ? "secondary" : "outline"} className={getCategory(tx) === "manager" ? "bg-amber-500/20 text-amber-500 border-amber-500/40 hover:bg-amber-500/20" : ""}>
                            {getCategory(tx) === "manager" ? "Gerente" : getCategory(tx) === "affiliate" ? "Afiliado" : "Usuario"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground max-w-[200px]">
                          {tx.pixKey ? (
                            <div>
                              <span className="text-primary text-[10px] uppercase">{detectPixKeyType(tx.pixKey)}</span>
                              <p className="truncate">{tx.pixKey}</p>
                            </div>
                          ) : "-"}
                        </TableCell>
                        <TableCell className="font-mono text-red-500">
                          {formatCurrency(tx.amount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant={tx.status === "completed" ? "default" : tx.status === "pending" ? "secondary" : "destructive"}
                            >
                              {tx.status === "completed" ? "Aprovado" : tx.status === "pending" ? "Pendente" : "Rejeitado"}
                            </Badge>
                            {tx.status === "completed" && tx.isManualApproval && (
                              <Badge variant="outline" className="text-[10px] w-fit border-amber-500/50 text-amber-500">
                                Manual
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          <div className="flex flex-col">
                            <span>{formatDate(tx.createdAt)}</span>
                            {tx.status === "completed" && tx.processedAt && (
                              <span className="text-[10px] text-green-600 dark:text-green-400 mt-0.5">
                                ✓ {new Date(tx.processedAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      <WithdrawalApprovalDialog
        open={showApprovalDialog}
        onClose={() => {
          setShowApprovalDialog(false);
          setApprovingId(null);
        }}
        withdrawalId={approvingId}
        onApproved={() => {}}
      />

      <WithdrawalApprovalDialog
        mode="manual"
        open={showManualApprovalDialog}
        onClose={() => {
          setShowManualApprovalDialog(false);
          setManualApprovingId(null);
        }}
        withdrawalId={manualApprovingId}
        onApproved={() => {}}
      />

      <TwoFactorVerifyDialog
        open={show2FADialog}
        onClose={() => {
          setShow2FADialog(false);
          setPendingAction(null);
        }}
        onVerify={handle2FAVerify}
        title="Rejeitar Saque"
        description="Digite o codigo do autenticador para confirmar"
      />
    </div>
  );
}

function CommissionsView() {
  const { data: affiliates, isLoading: affiliatesLoading } = useAdminAffiliates();
  const [selectedAffiliate, setSelectedAffiliate] = useState<number | null>(null);

  const totalCommissions = affiliates?.reduce((sum, a) => sum + (a.earnings || 0), 0) || 0;
  const totalAffiliates = affiliates?.length || 0;
  const totalReferrals = affiliates?.reduce((sum, a) => sum + (a.referralCount || 0), 0) || 0;

  if (affiliatesLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Comissoes de Afiliados</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total de Afiliados</p>
            <p className="text-2xl font-bold">{totalAffiliates}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total de Indicados</p>
            <p className="text-2xl font-bold">{totalReferrals}</p>
          </CardContent>
        </Card>
        <Card className="border-green-500/30 bg-green-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-green-500">Comissoes Geradas</p>
            <p className="text-xl font-bold text-green-500 font-mono">{formatCurrency(totalCommissions)}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-500/30 bg-blue-500/5">
          <CardContent className="p-4">
            <p className="text-xs text-blue-500">Saldo Total Afiliados</p>
            <p className="text-xl font-bold text-blue-500 font-mono">
              {formatCurrency(affiliates?.reduce((sum, a) => sum + (a.balanceAffiliate || 0), 0) || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <div className="overflow-x-auto">
          <ScrollArea className="h-[400px]">
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>Afiliado</TableHead>
                  <TableHead className="hidden sm:table-cell">Indicados</TableHead>
                  <TableHead>Comissao %</TableHead>
                  <TableHead>Total Ganho</TableHead>
                  <TableHead className="hidden md:table-cell">Saldo Disponivel</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!affiliates || affiliates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum afiliado encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  affiliates.map((affiliate) => (
                    <TableRow 
                      key={affiliate.id} 
                      className="border-border/50" 
                      data-testid={`row-affiliate-commission-${affiliate.id}`}
                    >
                      <TableCell className="font-medium">{affiliate.username}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge variant="secondary">{affiliate.referralCount}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{affiliate.affiliateCommission || 0}%</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-green-500">
                        {formatCurrency(affiliate.earnings || 0)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-blue-500">
                        {formatCurrency(affiliate.balanceAffiliate || 0)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </Card>
    </div>
  );
}

function WheelConfigView() {
  const { data: wheelConfig, isLoading, isError, error } = useWheelConfig();
  const updateConfig = useUpdateWheelConfig();
  const [activeWheel, setActiveWheel] = useState<"small" | "big" | "inner">("small");
  const [activeUserType, setActiveUserType] = useState<"normal" | "demo">("normal");
  const [localWeights, setLocalWeights] = useState<Record<number, number>>({});
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (wheelConfig) {
      const wheelData = activeWheel === "small" ? wheelConfig.small : activeWheel === "inner" ? wheelConfig.inner : wheelConfig.big;
      const config = wheelData?.[activeUserType];
      if (config && Array.isArray(config)) {
        const weights: Record<number, number> = {};
        config.forEach(item => {
          weights[item.numero] = item.peso;
        });
        setLocalWeights(weights);
        setHasChanges(false);
      }
    }
  }, [wheelConfig, activeWheel, activeUserType]);

  const handleWeightChange = (numero: number, value: string) => {
    const peso = parseInt(value) || 0;
    setLocalWeights(prev => ({ ...prev, [numero]: peso }));
    setHasChanges(true);
  };

  const handleSave = () => {
    const weights = Object.entries(localWeights).map(([numero, peso]) => ({
      numero: parseInt(numero),
      peso,
    }));
    updateConfig.mutate({ wheelType: activeWheel, userType: activeUserType, weights });
    setHasChanges(false);
  };

  const totalWeight = Object.values(localWeights).reduce((acc, w) => acc + w, 0);
  const getPercentage = (peso: number) => totalWeight > 0 ? ((peso / totalWeight) * 100).toFixed(2) : "0.00";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <XCircle className="h-12 w-12 mb-4 text-destructive" />
        <h2 className="text-xl font-semibold">Erro ao carregar configuracao</h2>
        <p className="text-sm mt-2">{error?.message || "Tente novamente mais tarde."}</p>
      </div>
    );
  }

  if (!wheelConfig) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <FolderOpen className="h-12 w-12 mb-4" />
        <h2 className="text-xl font-semibold">Nenhuma configuracao encontrada</h2>
      </div>
    );
  }

  const wheelData = activeWheel === "small" ? wheelConfig.small : activeWheel === "inner" ? wheelConfig.inner : wheelConfig.big;
  const config = wheelData?.[activeUserType];

  return (
    <div className="space-y-4">
      {/* Seletor de Roleta - Grid responsivo */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        <Button
          size="sm"
          variant={activeWheel === "small" ? "default" : "outline"}
          onClick={() => setActiveWheel("small")}
          data-testid="button-wheel-small"
          className="text-[10px] sm:text-xs px-1.5 sm:px-3"
        >
          Premios
        </Button>
        <Button
          size="sm"
          variant={activeWheel === "inner" ? "default" : "outline"}
          onClick={() => setActiveWheel("inner")}
          data-testid="button-wheel-inner"
          className="text-[10px] sm:text-xs px-1.5 sm:px-3"
        >
          Dinheiro
        </Button>
        <Button
          size="sm"
          variant={activeWheel === "big" ? "default" : "outline"}
          onClick={() => setActiveWheel("big")}
          data-testid="button-wheel-big"
          className="text-[10px] sm:text-xs px-1.5 sm:px-3"
        >
          BIG
        </Button>
      </div>

      {/* Tipo de conta + Salvar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={activeUserType === "normal" ? "default" : "outline"}
            onClick={() => setActiveUserType("normal")}
            data-testid="button-usertype-normal"
            className="text-[10px] sm:text-xs px-2 sm:px-3 h-7 sm:h-8"
          >
            Normal
          </Button>
          <Button
            size="sm"
            variant={activeUserType === "demo" ? "default" : "outline"}
            onClick={() => setActiveUserType("demo")}
            data-testid="button-usertype-demo"
            className={`text-[10px] sm:text-xs px-2 sm:px-3 h-7 sm:h-8 ${activeUserType === "demo" ? "bg-yellow-600 hover:bg-yellow-700" : ""}`}
          >
            Demo
          </Button>
        </div>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || updateConfig.isPending}
          data-testid="button-save-weights"
          className="text-[10px] sm:text-xs px-2 sm:px-3 h-7 sm:h-8"
        >
          {updateConfig.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
          <span className="hidden sm:inline">Salvar</span>
        </Button>
      </div>

      {/* Header do Card */}
      <div className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">
          {activeWheel === "small" ? "Premios Fisicos" : activeWheel === "inner" ? "Dinheiro" : "BIG"}
        </span>
        {" - "}
        <span className={activeUserType === "demo" ? "text-yellow-500" : "text-green-500"}>
          {activeUserType === "demo" ? "DEMO" : "NORMAL"}
        </span>
      </div>

      {/* Lista de Prêmios - Cards responsivos */}
      <div className="space-y-2">
        {config?.map((item) => (
          <div 
            key={item.numero} 
            className="flex items-center justify-between gap-2 p-2.5 sm:p-3 bg-card rounded-lg border border-border/50"
            data-testid={`row-prize-${item.numero}`}
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs sm:text-sm truncate">{item.premio}</p>
              <p className="text-[10px] sm:text-xs text-green-500 font-mono">
                {formatCurrency(item.valorNumerico)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                value={localWeights[item.numero] ?? item.peso}
                onChange={(e) => handleWeightChange(item.numero, e.target.value)}
                className="w-14 sm:w-16 h-7 sm:h-8 text-xs sm:text-sm text-center"
                data-testid={`input-weight-${item.numero}`}
              />
              <Badge variant="secondary" className="text-[10px] sm:text-xs min-w-[50px] sm:min-w-[60px] justify-center">
                {getPercentage(localWeights[item.numero] ?? item.peso)}%
              </Badge>
            </div>
          </div>
        ))}
      </div>

      {/* Peso Total */}
      <div className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
        <span className="text-xs sm:text-sm text-muted-foreground">Peso Total</span>
        <span className="text-lg sm:text-xl font-bold font-mono">{totalWeight}</span>
      </div>
    </div>
  );
}

function RolloverConfigView() {
  const { data: config, isLoading } = useRolloverConfig();
  const updateConfig = useUpdateRolloverConfig();
  const [enabled, setEnabled] = useState(true);
  const [multiplier, setMultiplier] = useState(2);

  useEffect(() => {
    if (config) {
      setEnabled(config.enabled);
      setMultiplier(config.multiplier);
    }
  }, [config]);

  const handleSave = () => {
    updateConfig.mutate({ enabled, multiplier });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-foreground">Configuracao de Rollover</h2>
      </div>

      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="space-y-1">
                <Label className="text-base font-medium">Rollover Ativado</Label>
                <p className="text-sm text-muted-foreground">
                  Quando ativado, usuarios recebem rollover automaticamente ao depositar
                </p>
              </div>
              <Switch
                checked={enabled}
                onCheckedChange={setEnabled}
                data-testid="switch-rollover-enabled"
              />
            </div>

            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
              <Label className="text-base font-medium">Multiplicador de Rollover</Label>
              <p className="text-sm text-muted-foreground">
                Define quantas vezes o valor do deposito sera convertido em rollover.
                Exemplo: Se o multiplicador for 2x, um deposito de R$ 20 gerara R$ 40 de rollover.
              </p>
              <div className="flex items-center gap-4 mt-2">
                <Input
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={multiplier}
                  onChange={(e) => setMultiplier(parseFloat(e.target.value) || 0)}
                  className="w-24"
                  data-testid="input-rollover-multiplier"
                  disabled={!enabled}
                />
                <span className="text-lg font-semibold">x</span>
                <div className="flex-1 text-sm text-muted-foreground">
                  {enabled ? (
                    multiplier > 0 ? (
                      <span className="text-green-500">
                        Deposito de R$ 20 = R$ {(20 * multiplier).toFixed(2)} de rollover
                      </span>
                    ) : (
                      <span className="text-yellow-500">
                        Rollover zerado (usuarios nao receberao rollover)
                      </span>
                    )
                  ) : (
                    <span className="text-red-500">
                      Rollover desativado
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border border-dashed rounded-lg">
              <h4 className="font-medium mb-2">Guia Rapido</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>- <strong>0x</strong>: Sem rollover</li>
                <li>- <strong>1x</strong>: Rollover igual ao deposito (deposita R$ 20, rollover R$ 20)</li>
                <li>- <strong>2x</strong>: Rollover dobro do deposito (deposita R$ 20, rollover R$ 40)</li>
                <li>- <strong>3x</strong>: Rollover triplo do deposito (deposita R$ 20, rollover R$ 60)</li>
              </ul>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={updateConfig.isPending}
              data-testid="button-save-rollover"
            >
              {updateConfig.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Salvar Configuracoes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ManagersView() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [commissionValue, setCommissionValue] = useState<string>("");
  const [promoteDialog, setPromoteDialog] = useState<{ open: boolean; userId: string; username: string }>({ open: false, userId: "", username: "" });
  const [promoteCommission, setPromoteCommission] = useState(80);
  
  const { data: users } = useAdminUsers();
  const { data: managers, isLoading, refetch } = useQuery<any[]>({
    queryKey: [ROUTES.admin.managers],
  });

  const handleSetManager = async (userId: string, commission: number) => {
    try {
      await apiRequest("PUT", ROUTES.admin.promoteManager(userId), { commission });
      toast({ title: "Sucesso", description: "Gerente definido com sucesso!" });
      refetch();
      setPromoteDialog({ open: false, userId: "", username: "" });
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao promover gerente", variant: "destructive" });
    }
  };

  const handleUpdateCommission = async (managerId: string) => {
    const value = parseInt(commissionValue) || 0;
    if (value >= 0 && value <= 100) {
      try {
        await apiRequest("PUT", ROUTES.admin.setManagerCommission(managerId), { commission: value });
        toast({ title: "Sucesso", description: "Comissão atualizada!" });
        refetch();
        setEditingId(null);
      } catch (e: any) {
        toast({ title: "Erro", description: e.message || "Falha ao atualizar comissão", variant: "destructive" });
      }
    }
  };

  const handleDemote = async (userId: string) => {
    try {
      await apiRequest("PUT", ROUTES.admin.demoteManager(userId));
      toast({ title: "Sucesso", description: "Gerente rebaixado para usuário." });
      refetch();
    } catch (e: any) {
      toast({ title: "Erro", description: e.message || "Falha ao rebaixar gerente", variant: "destructive" });
    }
  };

  const nonManagerUsers = users?.filter((u: any) => u.role !== "manager" && u.role !== "affiliate" && !u.isAdmin) || [];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-semibold">Gerentes</h2>
        <Button
          onClick={() => {
            setPromoteCommission(80);
            setPromoteDialog({ open: true, userId: "", username: "" });
          }}
          data-testid="button-add-manager"
          size="sm"
          className="w-full sm:w-auto"
        >
          <UserCog className="w-4 h-4 mr-2" />
          Adicionar Gerente
        </Button>
      </div>

      {/* Mobile: Cards Layout */}
      <div className="md:hidden space-y-3">
        {managers?.length === 0 ? (
          <Card className="border-border/50 p-4">
            <p className="text-center text-muted-foreground text-sm">
              Nenhum gerente cadastrado. Clique em "Adicionar Gerente" para promover um usuario.
            </p>
          </Card>
        ) : (
          <ScrollArea className="h-[calc(100vh-250px)]">
            <div className="space-y-3 pr-2">
              {managers?.map((manager: any) => (
                <Card key={manager.id} className="border-border/50 p-4" data-testid={`card-manager-${manager.id}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarFallback className="bg-purple-500/20 text-purple-500">
                          {manager.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{manager.username}</p>
                      </div>
                    </div>
                    <Badge variant="default" className="text-xs bg-purple-500">Gerente</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Ganhos Totais</p>
                      <p className="font-mono font-semibold text-green-500">{formatCurrency(manager.totalEarnings || 0)}</p>
                    </div>
                    <div className="bg-muted/30 rounded p-2">
                      <p className="text-xs text-muted-foreground">Afiliados</p>
                      <p className="font-semibold">{manager.affiliateCount || 0}</p>
                    </div>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded p-2 col-span-2">
                      <p className="text-xs text-muted-foreground">Saldo Disponível para Saque</p>
                      <p className="font-mono font-bold text-blue-400" data-testid={`text-manager-balance-${manager.id}`}>{formatCurrency(manager.balanceAffiliate || 0)}</p>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground mb-3 space-y-1">
                    {manager.phone && <p>Tel: {manager.phone}</p>}
                    {manager.referralCode && <p>Codigo: <span className="font-mono">{manager.referralCode}</span></p>}
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-sm text-muted-foreground">Comissao:</span>
                    {editingId === manager.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={commissionValue}
                          onChange={(e) => setCommissionValue(e.target.value)}
                          className="w-16 h-8"
                          data-testid={`input-manager-commission-mobile-${manager.id}`}
                        />
                        <span className="text-sm">%</span>
                        <Button size="sm" onClick={() => handleUpdateCommission(manager.id)}>
                          <Save className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Badge variant="default">{manager.managerCommission || 0}%</Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(manager.id);
                            setCommissionValue((manager.managerCommission || 0).toString());
                          }}
                          data-testid={`button-edit-manager-commission-mobile-${manager.id}`}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                      </div>
                    )}
                  </div>

                  <Button 
                    size="sm" 
                    variant="destructive" 
                    className="w-full"
                    onClick={() => handleDemote(manager.id)}
                    data-testid={`button-demote-mobile-${manager.id}`}
                  >
                    Rebaixar para Usuario
                  </Button>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
        <p className="text-xs text-muted-foreground text-center">
          {managers?.length || 0} gerentes cadastrados
        </p>
      </div>

      {/* Desktop: Table Layout */}
      <Card className="border-border/50 hidden md:block">
        <div className="overflow-x-auto">
          <ScrollArea className="h-[500px]">
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>Usuario</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Codigo</TableHead>
                  <TableHead>Comissao</TableHead>
                  <TableHead>Afiliados</TableHead>
                  <TableHead>Ganhos</TableHead>
                  <TableHead>Saldo Disponível</TableHead>
                  <TableHead>Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {managers?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      Nenhum gerente cadastrado. Clique em "Adicionar Gerente" para promover um usuario.
                    </TableCell>
                  </TableRow>
                ) : (
                  managers?.map((manager: any) => (
                    <TableRow key={manager.id} className="border-border/50" data-testid={`row-manager-${manager.id}`}>
                      <TableCell className="font-medium">{manager.username}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{manager.phone || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{manager.referralCode || "-"}</TableCell>
                      <TableCell>
                        {editingId === manager.id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={commissionValue}
                              onChange={(e) => setCommissionValue(e.target.value)}
                              className="w-16 h-8"
                              data-testid={`input-manager-commission-${manager.id}`}
                            />
                            <span className="text-sm">%</span>
                            <Button size="sm" variant="ghost" onClick={() => handleUpdateCommission(manager.id)}>
                              <Save className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{manager.managerCommission || 0}%</Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingId(manager.id);
                                setCommissionValue((manager.managerCommission || 0).toString());
                              }}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{manager.affiliateCount || 0}</TableCell>
                      <TableCell className="font-mono text-green-500">
                        {formatCurrency(manager.totalEarnings || 0)}
                      </TableCell>
                      <TableCell className="font-mono font-semibold text-blue-400" data-testid={`text-manager-balance-desktop-${manager.id}`}>
                        {formatCurrency(manager.balanceAffiliate || 0)}
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="destructive" onClick={() => handleDemote(manager.id)}>
                          Rebaixar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </Card>

      <Dialog open={promoteDialog.open} onOpenChange={(open) => setPromoteDialog({ ...promoteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Gerente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Selecionar Usuario</Label>
              <Select
                value={promoteDialog.userId}
                onValueChange={(val) => {
                  const u = nonManagerUsers.find((usr: any) => usr.id === val);
                  setPromoteDialog({ ...promoteDialog, userId: val, username: u?.username || "" });
                }}
              >
                <SelectTrigger data-testid="select-user-manager">
                  <SelectValue placeholder="Selecione um usuario" />
                </SelectTrigger>
                <SelectContent>
                  {nonManagerUsers.map((u: any) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.username} ({u.phone || "sem telefone"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Comissao do Gerente (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={promoteCommission}
                onChange={(e) => setPromoteCommission(parseInt(e.target.value) || 0)}
                data-testid="input-new-manager-commission"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Esta e a porcentagem total que o gerente administra. Ele pode redistribuir aos seus afiliados.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPromoteDialog({ open: false, userId: "", username: "" })}>
              Cancelar
            </Button>
            <Button
              onClick={() => promoteDialog.userId && handleSetManager(promoteDialog.userId, promoteCommission)}
              disabled={!promoteDialog.userId}
              data-testid="button-confirm-manager"
            >
              Definir como Gerente
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PaymentGatewayView() {
  const { toast } = useToast();
  const [provider, setProvider] = useState<"bspay" | "simplify" | "aurenpay">("bspay");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [show2FADialog, setShow2FADialog] = useState(false);

  const { data: config, isLoading, refetch } = useQuery<{
    provider?: string;
    clientId?: string;
    clientSecret?: string;
    isActive?: boolean;
  }>({
    queryKey: [ROUTES.admin.paymentGateway],
  });

  useEffect(() => {
    if (config) {
      setProvider((config.provider as "bspay" | "simplify" | "aurenpay") || "bspay");
      setClientId(config.clientId || "");
      setClientSecret(config.clientSecret || "");
    }
  }, [config]);

  const saveWithCode = async (twoFactorCode?: string) => {
    const secretToSend = clientSecret.includes("*") ? "" : clientSecret;
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (twoFactorCode) {
      headers["x-2fa-code"] = twoFactorCode;
    }
    
    // Obter token CSRF
    try {
      const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
      if (csrfRes.ok) {
        const csrfData = await csrfRes.json();
        if (csrfData.csrfToken) {
          headers['x-csrf-token'] = csrfData.csrfToken;
        }
      }
    } catch (e) {
      console.error('Erro ao obter CSRF token:', e);
    }
    
    const res = await fetch(ROUTES.admin.paymentGateway, {
      method: "PUT",
      headers,
      body: JSON.stringify({ provider, clientId, clientSecret: secretToSend }),
      credentials: "include",
    });
    
    if (res.status === 428) {
      setShow2FADialog(true);
      throw { requires2FA: true };
    }
    
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Erro ao salvar");
    }
    
    return res.json();
  };

  const handleSave = async () => {
    if (!clientId) {
      toast({
        title: "Erro",
        description: "Client ID e obrigatorio",
        variant: "destructive",
      });
      return;
    }
    
    if (!clientSecret && !config?.isActive) {
      toast({
        title: "Erro",
        description: "Client Secret e obrigatorio na primeira configuracao",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      await saveWithCode();
      toast({
        title: "Sucesso",
        description: "Gateway atualizado com sucesso",
      });
      refetch();
    } catch (error: any) {
      if (error.requires2FA) return;
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handle2FAVerify = async (code: string) => {
    setIsSaving(true);
    try {
      await saveWithCode(code);
      toast({
        title: "Sucesso",
        description: "Gateway atualizado com sucesso",
      });
      refetch();
      setShow2FADialog(false);
    } catch (error: any) {
      if (error.requires2FA) return;
      throw new Error(error.message || "Codigo invalido");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const headers: Record<string, string> = {};
      
      // Obter token CSRF
      try {
        const csrfRes = await fetch(ROUTES.auth.csrfToken, { credentials: 'include' });
        if (csrfRes.ok) {
          const csrfData = await csrfRes.json();
          if (csrfData.csrfToken) {
            headers['x-csrf-token'] = csrfData.csrfToken;
          }
        }
      } catch (e) {
        console.error('Erro ao obter CSRF token:', e);
      }
      
      const res = await fetch(ROUTES.admin.testPaymentGateway, {
        method: "POST",
        headers,
        credentials: "include",
      });
      const data = await res.json();
      setTestResult(data);
    } catch (error: any) {
      setTestResult({ success: false, message: error.message });
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Gateway de Pagamento</h2>
      
      <Card className="border-border/50">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-green-500" />
              <span className="font-medium">Gateway de Pagamento PIX</span>
              {config?.isActive && (
                <Badge variant="default" className="bg-green-500/20 text-green-400 ml-2">Ativo</Badge>
              )}
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <Label htmlFor="provider">Gateway *</Label>
              <Select value={provider} onValueChange={(val) => setProvider(val as "bspay" | "simplify" | "aurenpay")}>
                <SelectTrigger id="provider" data-testid="select-gateway-provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bspay">BSPay</SelectItem>
                  <SelectItem value="simplify">SimplifyBR</SelectItem>
                  <SelectItem value="aurenpay">AurenPay</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Escolha o gateway de pagamento ativo
              </p>
            </div>
            <div>
              <Label htmlFor="clientId">Client ID *</Label>
              <Input
                id="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="seu_client_id"
                data-testid="input-gateway-client-id"
              />
            </div>

            <div>
              <Label htmlFor="clientSecret">Client Secret *</Label>
              <Input
                id="clientSecret"
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder={config?.isActive ? "••••••••••••••••••••" : "seu_client_secret"}
                data-testid="input-gateway-client-secret"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {config?.isActive && clientSecret.includes("*") 
                  ? "Secret configurado. Para alterar, limpe o campo e digite o novo."
                  : "Para alterar, limpe e digite o novo secret"
                }
              </p>
            </div>

            <div className="bg-muted p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">
                <strong>Configuração de Split:</strong> O split é configurado automaticamente via código:
                <br />• BSPay: ezelpix 5%
                <br />• SimplifyBR: chapeleiro 6%
              </p>
            </div>

          </div>

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1"
              data-testid="button-save-gateway"
            >
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Salvar Configuracao
            </Button>

            <Button
              onClick={handleTest}
              disabled={isTesting}
              variant="outline"
              data-testid="button-test-gateway"
            >
              {isTesting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Testar Conexao"}
            </Button>
          </div>

          {testResult && (
            <div className={cn(
              "p-4 rounded-lg flex items-center gap-2",
              testResult.success 
                ? "bg-green-500/10 text-green-400 border border-green-500/20"
                : "bg-red-500/10 text-red-400 border border-red-500/20"
            )}>
              {testResult.success ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
              {testResult.message}
            </div>
          )}
        </CardContent>
      </Card>

      <TwoFactorVerifyDialog
        open={show2FADialog}
        onClose={() => setShow2FADialog(false)}
        onVerify={handle2FAVerify}
        title="Confirmar alteracao do Gateway"
        description="Digite o codigo do autenticador para alterar as configuracoes do gateway de pagamento"
      />
    </div>
  );
}

function SpinsUserDetail({ userId, username, onBack }: { userId: number; username: string; onBack: () => void }) {
  const [page, setPage] = useState(1);
  const detailUrl = ROUTES.admin.spinsUser.replace(":userId", String(userId));

  const { data, isLoading } = useQuery<{
    username: string;
    spins: Array<{ id: number; wheelType: string; prizeLabel: string; payout: number; createdAt: string }>;
    total: number; page: number; totalPages: number;
  }>({
    queryKey: [detailUrl, page],
    queryFn: async () => {
      const res = await apiRequest("GET", `${detailUrl}?page=${page}`);
      return res.json();
    },
  });

  const getPrizeColor = (prize: string) => {
    if (prize === "NADA") return "text-muted-foreground";
    if (["iPhone 17", "PlayStation 5", "MOTO HONDA 150"].includes(prize)) return "text-yellow-500 font-bold";
    if (["GELADEIRA", "Máquina de Lavar"].includes(prize)) return "text-blue-400 font-semibold";
    if (["Sanduícheira", "Isqueiro"].includes(prize)) return "text-green-400 font-semibold";
    return "text-green-400 font-semibold";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button size="sm" variant="ghost" onClick={onBack} data-testid="button-back-spins">
          <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>
        <div>
          <h2 className="text-xl font-semibold">{username}</h2>
          <p className="text-sm text-muted-foreground">
            {data?.total !== undefined ? `${data.total} rodadas` : "Carregando..."}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : !data?.spins?.length ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <RotateCcw className="h-12 w-12 opacity-20" /><p>Nenhuma rodada registrada</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>Tipo</TableHead>
                  <TableHead>Premio</TableHead>
                  <TableHead>Ganho</TableHead>
                  <TableHead>Data/Hora</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.spins.map((spin) => (
                  <TableRow key={spin.id} className="border-border/50" data-testid={`row-spin-${spin.id}`}>
                    <TableCell>
                      <Badge variant="outline" className="text-xs whitespace-nowrap">
                        {spin.wheelType === "small" ? "Dupla R$5" : "Simples R$3"}
                      </Badge>
                    </TableCell>
                    <TableCell><span className={getPrizeColor(spin.prizeLabel)}>{spin.prizeLabel}</span></TableCell>
                    <TableCell className="font-mono">
                      {spin.payout > 0
                        ? <span className="text-green-500">+{formatCurrency(spin.payout)}</span>
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {new Date(spin.createdAt).toLocaleString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <p className="text-sm text-muted-foreground">Pag. {data.page}/{data.totalPages}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SpinsView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState<"recent" | "spins" | "payout" | "username">("recent");
  const [selectedUser, setSelectedUser] = useState<{ id: number; username: string } | null>(null);

  const { data, isLoading } = useQuery<{
    users: Array<{ uid: number; username: string; totalSpins: number; totalPayout: number; lastSpin: string }>;
    total: number; page: number; totalPages: number;
  }>({
    queryKey: [ROUTES.admin.spins, page, search, sort],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "50", sort });
      if (search) params.set("search", search);
      const res = await apiRequest("GET", `${ROUTES.admin.spins}?${params}`);
      return res.json();
    },
    enabled: !selectedUser,
  });

  if (selectedUser) {
    return <SpinsUserDetail userId={selectedUser.id} username={selectedUser.username} onBack={() => setSelectedUser(null)} />;
  }

  const handleSearch = () => { setSearch(searchInput); setPage(1); };

  // Gera lista de páginas com elipses: ex 1 ... 4 5 [6] 7 8 ... 20
  const buildPageList = (current: number, total: number): (number | "ellipsis")[] => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "ellipsis")[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push("ellipsis");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 1) pages.push("ellipsis");
    pages.push(total);
    return pages;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Rodadas por Usuario</h2>
          <p className="text-sm text-muted-foreground">
            {data?.total !== undefined ? `${data.total} usuarios com rodadas` : "Carregando..."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Select value={sort} onValueChange={(v) => { setSort(v as any); setPage(1); }}>
            <SelectTrigger className="h-9 w-full sm:w-44" data-testid="select-sort-spins">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Mais recentes</SelectItem>
              <SelectItem value="spins">Mais rodadas</SelectItem>
              <SelectItem value="payout">Maior ganho</SelectItem>
              <SelectItem value="username">Nome (A-Z)</SelectItem>
            </SelectContent>
          </Select>
          <Input
            placeholder="Buscar usuario..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="h-9 w-full sm:w-52"
            data-testid="input-search-spins"
          />
          <Button size="sm" onClick={handleSearch} data-testid="button-search-spins">
            <Search className="h-4 w-4" />
          </Button>
          {search && (
            <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }}>✕</Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : !data?.users?.length ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <RotateCcw className="h-12 w-12 opacity-20" />
          <p>{search ? `Nenhum usuario para "${search}"` : "Nenhuma rodada registrada"}</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>Usuario</TableHead>
                  <TableHead className="text-right">Rodadas</TableHead>
                  <TableHead className="text-right">Total Ganho</TableHead>
                  <TableHead>Ultima Rodada</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.users.map((u) => (
                  <TableRow
                    key={u.uid}
                    className="border-border/50 cursor-pointer hover:bg-muted/40 transition-colors"
                    onClick={() => setSelectedUser({ id: u.uid, username: u.username })}
                    data-testid={`row-user-spins-${u.uid}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-xs font-bold text-primary">{u.username.charAt(0).toUpperCase()}</span>
                        </div>
                        <span className="font-medium">{u.username}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{u.totalSpins}</TableCell>
                    <TableCell className="text-right font-mono">
                      {u.totalPayout > 0
                        ? <span className="text-green-500">{formatCurrency(u.totalPayout)}</span>
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {new Date(u.lastSpin).toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {data.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <p className="text-sm text-muted-foreground">
                Pag. {data.page} de {data.totalPages} · {data.total} usuarios
              </p>
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  data-testid="button-prev-page-spins"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {buildPageList(data.page, data.totalPages).map((p, idx) =>
                  p === "ellipsis" ? (
                    <span key={`e-${idx}`} className="px-2 text-muted-foreground select-none">…</span>
                  ) : (
                    <Button
                      key={p}
                      size="sm"
                      variant={p === data.page ? "default" : "outline"}
                      className="h-8 min-w-[2rem] px-2"
                      onClick={() => setPage(p)}
                      data-testid={`button-page-spins-${p}`}
                    >
                      {p}
                    </Button>
                  )
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                  disabled={page >= data.totalPages}
                  data-testid="button-next-page-spins"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PlaceholderView({ title }: { title: string }) {
  const getDescription = (t: string) => {
    switch (t) {
      case "Categorias":
        return "Organize as raspadinhas em categorias para facilitar a navegacao.";
      case "Raspadinhas":
        return "Crie e gerencie diferentes tipos de raspadinhas com premios personalizados.";
      case "Bonus":
        return "Configure bonus de boas-vindas e promocoes especiais para usuarios.";
      case "Baus de Afiliados":
        return "Crie recompensas especiais para afiliados que atingem metas.";
      case "Funil Demo":
        return "Configure a experiencia de demonstracao para novos usuarios.";
      case "Entregas":
        return "Acompanhe entregas de premios fisicos ganhos pelos usuarios.";
      case "Historico":
        return "Visualize logs de acoes e eventos importantes do sistema.";
      case "Banners":
        return "Gerencie banners promocionais exibidos na plataforma.";
      case "Stories":
        return "Configure stories interativos para engajar usuarios.";
      default:
        return "Esta funcionalidade sera disponibilizada em breve.";
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <Card className="border-border/50">
        <CardContent className="p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <FolderOpen className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-4">
              {getDescription(title)}
            </p>
            <Badge variant="secondary">Em breve</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function GenerateSecurityTokenButton() {
  const { toast } = useToast();
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [generatedToken, setGeneratedToken] = useState("");

  const generateToken = async () => {
    try {
      const res = await fetch(`/api/${API_PREFIX}/adm/generate-security-token`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
      }

      const data = await res.json();
      setGeneratedToken(data.token);
      setShowTokenDialog(true);
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao gerar senha",
        variant: "destructive",
      });
    }
  };

  const copyToken = () => {
    navigator.clipboard.writeText(generatedToken);
    toast({
      title: "Copiado!",
      description: "Senha copiada para a área de transferência",
    });
  };

  return (
    <>
      <Button
        onClick={generateToken}
        className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
        data-testid="button-generate-security-token"
      >
        <Settings className="w-4 h-4 mr-2" />
        GERAR SENHA
      </Button>

      <Dialog open={showTokenDialog} onOpenChange={setShowTokenDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Senha de Segurança Gerada</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 sm:p-4 text-center">
              <p className="text-xs text-muted-foreground mb-2">Sua Senha de Segurança</p>
              <p className="text-base sm:text-xl md:text-2xl font-bold font-mono text-amber-500 break-all leading-relaxed" data-testid="text-generated-token">
                {generatedToken}
              </p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 sm:p-4">
              <p className="text-sm text-red-400 font-medium mb-1">Importante:</p>
              <p className="text-xs text-muted-foreground">
                Guarde esta senha em local seguro. O sistema não mostrará ela novamente. 
                Você precisará desta senha para aprovar saques.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={copyToken}
              className="flex-1"
              data-testid="button-copy-token"
            >
              Copiar Senha
            </Button>
            <Button 
              onClick={() => setShowTokenDialog(false)}
              className="flex-1"
            >
              Entendi
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminPage() {
  const [currentSection, setCurrentSection] = useState<AdminSection>("visao-geral");
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const { data: user } = useUser();
  const { mutate: logout } = useLogout();
  const [, setLocation] = useLocation();
  const { data: pendingWithdrawals } = usePendingWithdrawals();

  const pendingCount = pendingWithdrawals?.length || 0;

  const handleSelectUser = (userId: number) => {
    setSelectedUserId(userId);
    setIsEditingUser(false);
  };

  const handleBackToUsers = () => {
    setSelectedUserId(null);
    setIsEditingUser(false);
  };

  const handleEditUser = () => {
    setIsEditingUser(true);
  };

  const renderContent = () => {
    if (currentSection === "usuarios" && selectedUserId) {
      if (isEditingUser) {
        return <UserEditView userId={selectedUserId} onBack={handleBackToUsers} />;
      }
      return <UserDetailsView userId={selectedUserId} onBack={handleBackToUsers} onEdit={handleEditUser} />;
    }

    switch (currentSection) {
      case "visao-geral":
        return <DashboardView />;
      case "admins":
        return <AdminsView />;
      case "usuarios":
        return <UsersView onSelectUser={handleSelectUser} />;
      case "afiliados":
        return <AffiliatesView withManager={false} />;
      case "afiliados-gerentes":
        return <AffiliatesView withManager={true} />;
      case "saldo-afiliado":
        return <AffiliateBalanceView />;
      case "depositos":
        return <DepositsView />;
      case "saques":
        return <WithdrawalsView />;
      case "comissoes":
        return <CommissionsView />;
      case "gerentes":
        return <ManagersView />;
      case "categorias":
        return <PlaceholderView title="Categorias" />;
      case "raspadinhas":
        return <PlaceholderView title="Raspadinhas" />;
      case "bonus":
        return <PlaceholderView title="Bonus" />;
      case "baus":
        return <PlaceholderView title="Baus de Afiliados" />;
      case "funil":
        return <PlaceholderView title="Funil Demo" />;
      case "rodadas":
        return <SpinsView />;
      case "entregas":
        return <PlaceholderView title="Entregas" />;
      case "historico":
        return <PlaceholderView title="Historico" />;
      case "banners":
        return <PlaceholderView title="Banners" />;
      case "stories":
        return <PlaceholderView title="Stories" />;
      case "chances":
        return <WheelConfigView />;
      case "gateway":
        return <PaymentGatewayView />;
      case "rollover":
        return <RolloverConfigView />;
      default:
        return <DashboardView />;
    }
  };

  const getSectionTitle = () => {
    for (const group of navGroups) {
      const item = group.items.find((i) => i.id === currentSection);
      if (item) return item.label;
    }
    return "Dashboard";
  };

  return (
    <div className="flex h-screen bg-background relative">
      {/* Overlay para fechar sidebar no mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      <aside
        className={cn(
          "bg-[#1a1f25] border-r border-border/30 flex flex-col transition-all duration-300 z-50",
          "fixed md:relative h-full",
          sidebarOpen ? "w-64 left-0" : "w-64 -left-64 md:w-0 md:left-0 overflow-hidden"
        )}
      >
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Ticket className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-green-500 font-display">ROLETA</h1>
              <p className="text-xs text-green-400 font-display">2026</p>
            </div>
          </div>
        </div>

        <div className="p-3 border-b border-border/30">
          <GenerateSecurityTokenButton />
        </div>

        <ScrollArea className="flex-1">
          <nav className="p-2">
            {navGroups.map((group, idx) => (
              <div key={group.title} className={cn(idx > 0 && "mt-4")}>
                <p className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = currentSection === item.id;
                    const showBadge = item.id === "saques" && pendingCount > 0;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setCurrentSection(item.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                          isActive
                            ? "bg-green-500/20 text-green-500 border-l-4 border-green-500"
                            : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                        )}
                        data-testid={`nav-${item.id}`}
                      >
                        <item.icon className="h-4 w-4 flex-shrink-0" />
                        <span className="flex-1 text-left">{item.label}</span>
                        {showBadge && (
                          <Badge variant="destructive" className="text-xs px-1.5 py-0.5">
                            {pendingCount}
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </ScrollArea>

        <div className="p-4 border-t border-border/30">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-green-500/20 text-green-500">
                {user?.username?.charAt(0).toUpperCase() || "A"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.username || "Admin"}</p>
              <p className="text-xs text-muted-foreground">Administrador</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                logout();
                setLocation("/auth");
              }}
              data-testid="button-logout"
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Versao 2.3.0</p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="h-14 border-b border-border/30 flex items-center justify-between gap-2 px-3 md:px-6 bg-background sticky top-0 z-30">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="button-toggle-sidebar"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="text-base md:text-lg font-semibold truncate">{getSectionTitle()}</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/dashboard")}
            data-testid="button-back-to-app"
            className="text-xs md:text-sm whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 md:hidden" />
            <span className="hidden md:inline">Voltar ao App</span>
          </Button>
        </header>

        <main className="flex-1 overflow-auto p-3 md:p-6">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
