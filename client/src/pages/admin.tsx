import { useState } from "react";
import { useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-auth";
import {
  useAdminStats,
  useAdminUsers,
  useAdminAffiliates,
  useAdminTransactions,
  usePendingWithdrawals,
  useApproveWithdrawal,
  useRejectWithdrawal,
} from "@/hooks/use-admin";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AdminSection =
  | "visao-geral"
  | "usuarios"
  | "afiliados"
  | "gerentes"
  | "depositos"
  | "saques"
  | "comissoes"
  | "categorias"
  | "raspadinhas"
  | "bonus"
  | "baus"
  | "funil"
  | "entregas"
  | "historico"
  | "banners"
  | "stories";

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
    title: "Gestao de Usuarios",
    items: [
      { id: "usuarios", label: "Usuarios", icon: Users },
      { id: "afiliados", label: "Afiliados", icon: UserCheck },
      { id: "gerentes", label: "Gerentes", icon: UserCog },
      { id: "depositos", label: "Depositos", icon: ArrowDownToLine },
      { id: "saques", label: "Saques", icon: ArrowUpFromLine },
      { id: "comissoes", label: "Comissoes", icon: Percent },
    ],
  },
  {
    title: "Conteudo",
    items: [
      { id: "categorias", label: "Categorias", icon: FolderOpen },
      { id: "raspadinhas", label: "Raspadinhas", icon: Ticket },
      { id: "bonus", label: "Bonus", icon: Gift },
      { id: "baus", label: "Baus de Afiliados", icon: Package },
      { id: "funil", label: "Funil Demo", icon: Workflow },
      { id: "entregas", label: "Entregas", icon: Truck },
      { id: "historico", label: "Historico", icon: History },
    ],
  },
  {
    title: "Customizacao",
    items: [
      { id: "banners", label: "Banners", icon: ImageIcon },
      { id: "stories", label: "Stories", icon: BookOpen },
    ],
  },
];

function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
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
  const { data: stats, isLoading } = useAdminStats();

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
          <span>Periodo: 30/11/2025 ate 21/12/2025</span>
        </div>
        <Button variant="outline" size="sm" data-testid="button-filter-period">
          <Filter className="h-4 w-4 mr-2" />
          Filtrar por Periodo
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total de Usuarios"
          value={stats?.totalUsers || 0}
          subtitle={`${stats?.newUsersInPeriod || 0} novos no periodo`}
          icon={Users}
        />
        <StatCard
          title="Depositos Gerados"
          value={formatCurrency(stats?.depositsGenerated || 0)}
          subtitle="0 solicitacoes no periodo"
          icon={ArrowDownToLine}
        />
        <StatCard
          title="Depositos Pagos"
          value={formatCurrency(stats?.depositsPaid || 0)}
          subtitle="0 transacoes no periodo"
          icon={CheckCircle}
        />
        <StatCard
          title="Ticket Medio"
          value={formatCurrency(stats?.ticketMedio || 0)}
          subtitle="Valor medio por deposito aprovado"
          icon={Wallet}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Saques Gerados"
          value={formatCurrency(stats?.withdrawalsGenerated || 0)}
          subtitle="0 solicitacoes no periodo"
          icon={ArrowUpFromLine}
        />
        <StatCard
          title="Saques Aprovados"
          value={formatCurrency(stats?.withdrawalsApproved || 0)}
          subtitle="0 transacoes no periodo"
          icon={CheckCircle}
        />
        <StatCard
          title="Primeiro Deposito (FTD)"
          value={formatCurrency(stats?.firstDeposit || 0)}
          subtitle="0 novos depositantes no periodo"
          icon={Users}
        />
        <StatCard
          title="Lucro"
          value={formatCurrency(stats?.profit || 0)}
          subtitle="Balanco positivo no periodo"
          icon={ArrowUpFromLine}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total de Afiliados"
          value={stats?.totalAffiliates || 0}
          subtitle="Usuarios com perfil de afiliado"
          icon={UserCheck}
        />
        <StatCard
          title="Comissoes Pagas"
          value={formatCurrency(stats?.commissionsPaid || 0)}
          subtitle={`CPA: R$ 0,00 | RevShare: R$ 0,00`}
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
          subtitle="0 ganhadores no periodo"
          icon={Gift}
        />
      </div>
    </div>
  );
}

function UsersView() {
  const { data: users, isLoading } = useAdminUsers();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Usuarios</h2>
        <Input
          placeholder="Buscar usuario..."
          className="max-w-xs"
          data-testid="input-search-users"
        />
      </div>

      <Card className="border-border/50">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead>ID</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Saldo</TableHead>
                <TableHead>Codigo Referral</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Data Cadastro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((user) => (
                <TableRow key={user.id} className="border-border/50" data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-mono text-xs">{user.id}</TableCell>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell className="font-mono">
                    {formatCurrency(user.balance)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {user.referralCode || "-"}
                  </TableCell>
                  <TableCell>
                    {user.isAdmin ? (
                      <Badge variant="default">Admin</Badge>
                    ) : (
                      <Badge variant="secondary">Usuario</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(user.createdAt).toLocaleDateString("pt-BR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}

function AffiliatesView() {
  const { data: affiliates, isLoading } = useAdminAffiliates();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Afiliados</h2>

      <Card className="border-border/50">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead>ID</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Codigo</TableHead>
                <TableHead>Indicados</TableHead>
                <TableHead>Ganhos</TableHead>
                <TableHead>Desde</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {affiliates?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Nenhum afiliado encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                affiliates?.map((affiliate) => (
                  <TableRow key={affiliate.id} className="border-border/50" data-testid={`row-affiliate-${affiliate.id}`}>
                    <TableCell className="font-mono text-xs">{affiliate.id}</TableCell>
                    <TableCell className="font-medium">{affiliate.username}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {affiliate.referralCode}
                    </TableCell>
                    <TableCell>{affiliate.referralCount}</TableCell>
                    <TableCell className="font-mono text-green-500">
                      {formatCurrency(affiliate.earnings)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(affiliate.createdAt).toLocaleDateString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}

function DepositsView() {
  const { data: transactions, isLoading } = useAdminTransactions();

  const deposits = transactions?.filter((t) => t.type === "deposit") || [];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Depositos</h2>

      <Card className="border-border/50">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead>ID</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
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
                    <TableCell className="font-mono text-xs">{tx.id}</TableCell>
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
                      {new Date(tx.createdAt).toLocaleDateString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}

function WithdrawalsView() {
  const { data: pendingWithdrawals, isLoading: pendingLoading } = usePendingWithdrawals();
  const { data: allTransactions, isLoading: allLoading } = useAdminTransactions();
  const { mutate: approve, isPending: isApproving } = useApproveWithdrawal();
  const { mutate: reject, isPending: isRejecting } = useRejectWithdrawal();

  const withdrawals = allTransactions?.filter((t) => t.type === "withdraw") || [];

  if (pendingLoading || allLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Saques</h2>

      {pendingWithdrawals && pendingWithdrawals.length > 0 && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-4 text-primary">
              Saques Pendentes ({pendingWithdrawals.length})
            </h3>
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>ID</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingWithdrawals.map((w) => (
                  <TableRow key={w.id} className="border-border/50" data-testid={`row-pending-withdrawal-${w.id}`}>
                    <TableCell className="font-mono text-xs">{w.id}</TableCell>
                    <TableCell className="font-medium">{w.username}</TableCell>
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
                          onClick={() => approve(w.id)}
                          disabled={isApproving || isRejecting}
                          data-testid={`button-approve-${w.id}`}
                        >
                          {isApproving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle className="w-4 h-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/50 text-red-500"
                          onClick={() => reject(w.id)}
                          disabled={isApproving || isRejecting}
                          data-testid={`button-reject-${w.id}`}
                        >
                          {isRejecting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <XCircle className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/50">
        <CardContent className="p-4">
          <h3 className="font-semibold mb-4">Historico de Saques</h3>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>ID</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum saque encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  withdrawals.map((tx) => (
                    <TableRow key={tx.id} className="border-border/50" data-testid={`row-withdrawal-${tx.id}`}>
                      <TableCell className="font-mono text-xs">{tx.id}</TableCell>
                      <TableCell className="font-medium">{tx.username}</TableCell>
                      <TableCell className="font-mono text-red-500">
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
                        {new Date(tx.createdAt).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

function CommissionsView() {
  const { data: transactions, isLoading } = useAdminTransactions();

  const commissions = transactions?.filter((t) => t.type === "referral_bonus") || [];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Comissoes</h2>

      <Card className="border-border/50">
        <ScrollArea className="h-[500px]">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead>ID</TableHead>
                <TableHead>Afiliado</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {commissions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhuma comissao encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                commissions.map((tx) => (
                  <TableRow key={tx.id} className="border-border/50" data-testid={`row-commission-${tx.id}`}>
                    <TableCell className="font-mono text-xs">{tx.id}</TableCell>
                    <TableCell className="font-medium">{tx.username}</TableCell>
                    <TableCell className="font-mono text-green-500">
                      {formatCurrency(tx.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">Pago</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(tx.createdAt).toLocaleDateString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}

function PlaceholderView({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
      <FolderOpen className="h-12 w-12 mb-4" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm mt-2">Esta secao esta em desenvolvimento.</p>
    </div>
  );
}

export default function AdminPage() {
  const [currentSection, setCurrentSection] = useState<AdminSection>("visao-geral");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { data: user } = useUser();
  const { mutate: logout } = useLogout();
  const [, setLocation] = useLocation();
  const { data: pendingWithdrawals } = usePendingWithdrawals();

  const pendingCount = pendingWithdrawals?.length || 0;

  const renderContent = () => {
    switch (currentSection) {
      case "visao-geral":
        return <DashboardView />;
      case "usuarios":
        return <UsersView />;
      case "afiliados":
        return <AffiliatesView />;
      case "depositos":
        return <DepositsView />;
      case "saques":
        return <WithdrawalsView />;
      case "comissoes":
        return <CommissionsView />;
      case "gerentes":
        return <PlaceholderView title="Gerentes" />;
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
      case "entregas":
        return <PlaceholderView title="Entregas" />;
      case "historico":
        return <PlaceholderView title="Historico" />;
      case "banners":
        return <PlaceholderView title="Banners" />;
      case "stories":
        return <PlaceholderView title="Stories" />;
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
    <div className="flex h-screen bg-background">
      <aside
        className={cn(
          "bg-[#1a1f25] border-r border-border/30 flex flex-col transition-all duration-300",
          sidebarOpen ? "w-64" : "w-0 overflow-hidden"
        )}
      >
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Ticket className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-green-500 font-display">MEGA</h1>
              <p className="text-xs text-green-400 font-display">RASPADINHA</p>
            </div>
          </div>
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

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border/30 flex items-center justify-between gap-4 px-6 bg-background">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="button-toggle-sidebar"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="text-lg font-semibold">{getSectionTitle()}</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/dashboard")}
            data-testid="button-back-to-app"
          >
            Voltar ao App
          </Button>
        </header>

        <main className="flex-1 overflow-auto p-6">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
