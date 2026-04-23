import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAffiliateStats, useAffiliateWithdraw, useAffiliateWithdrawals } from "@/hooks/use-game";
import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Copy, Users, DollarSign, Loader2, Wallet, ArrowUpFromLine, Percent, History, ChevronLeft, ChevronRight, ShieldCheck, ShieldOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { Affiliate2FAGuard } from "@/components/affiliate-2fa-guard";

function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

export default function ReferralsPage() {
  const [page, setPage] = useState(1);
  const { data: stats, isLoading } = useAffiliateStats(page);
  const { data: withdrawals, isLoading: withdrawalsLoading } = useAffiliateWithdrawals();
  const affiliateWithdraw = useAffiliateWithdraw();
  const { data: user } = useUser();
  const { toast } = useToast();

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [withdrawPassword, setWithdrawPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [show2FAGuard, setShow2FAGuard] = useState(false);

  const referralLink = stats ? `${window.location.origin}/auth?ref=${stats.referralCode}` : "";
  const has2FA = !!(user as any)?.twoFactorEnabled;

  const copyToClipboard = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Copiado!", description: "Link de indicacao copiado." });
  };

  const handleWithdraw = () => {
    if (!has2FA) {
      setShow2FAGuard(true);
      return;
    }

    const amount = Math.round(parseFloat(withdrawAmount) * 100);
    if (amount <= 0) {
      toast({ variant: "destructive", title: "Erro", description: "Valor invalido" });
      return;
    }
    if (!pixKey.trim()) {
      toast({ variant: "destructive", title: "Erro", description: "Informe a chave PIX" });
      return;
    }
    if (!withdrawPassword.trim()) {
      toast({ variant: "destructive", title: "Erro", description: "Digite sua senha para confirmar" });
      return;
    }
    if (!twoFactorCode || twoFactorCode.length !== 6) {
      toast({ variant: "destructive", title: "Erro", description: "Digite o codigo 2FA de 6 digitos" });
      return;
    }

    const withdrawSchema = z.object({
      amount: z.coerce.number().min(30, "O valor mínimo é R$ 30,00"),
      pixKey: z.string().min(1, "Chave PIX é obrigatória"),
      password: z.string().min(1, "Senha obrigatória"),
    });

    const validation = withdrawSchema.safeParse({ amount: withdrawAmount, pixKey, password: withdrawPassword });
    if (!validation.success) {
      toast({
        variant: "destructive",
        title: "Erro de validacao",
        description: validation.error.errors[0]?.message,
      });
      return;
    }

    affiliateWithdraw.mutate(
      { amount: Math.round(parseFloat(withdrawAmount) * 100), pixKey, password: withdrawPassword, twoFactorCode },
      {
        onSuccess: () => {
          setWithdrawAmount("");
          setPixKey("");
          setWithdrawPassword("");
          setTwoFactorCode("");
        },
      }
    );
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-[50vh]">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  const isAffiliate = stats?.isAffiliate || false;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-8 px-2 sm:px-4 py-2 sm:py-4">
        <div className="text-center space-y-1 sm:space-y-2">
          <h1 className="text-xl sm:text-3xl md:text-4xl gold-gradient-text drop-shadow-lg">
            Indique e Ganhe
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto px-2">
            {isAffiliate 
              ? `Voce e um afiliado! Ganhe ${stats?.commissionRate || 0}% de cada deposito dos seus indicados.`
              : "Convide amigos e ganhe R$ 5,00 para cada amigo que se cadastrar e fizer o primeiro deposito!"}
          </p>
        </div>

        {isAffiliate && (
          <Card className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border-blue-500/30">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 pt-3 sm:pt-6 pb-2 sm:pb-4">
              <div>
                <CardTitle className="text-blue-400 flex items-center gap-2 text-sm sm:text-base">
                  <Wallet className="h-4 w-4 sm:h-5 sm:w-5" />
                  Saldo Afiliado
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Saldo disponivel para saque</CardDescription>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xl sm:text-3xl font-bold text-blue-400" data-testid="text-affiliate-balance">
                  {formatCurrency(stats?.balanceAffiliate || 0)}
                </div>
                <Badge variant="outline" className="mt-1 text-xs">
                  <Percent className="h-3 w-3 mr-1" />
                  {stats?.commissionRate || 0}% por deposito
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-3 sm:pb-6">
              {has2FA ? (
                <div className="flex items-center gap-2 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2" data-testid="status-2fa-active">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  2FA ativo — seus saques estao protegidos
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShow2FAGuard(true)}
                  className="w-full flex items-center gap-2 text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2 hover:bg-yellow-500/20 transition-colors cursor-pointer"
                  data-testid="banner-2fa-required"
                >
                  <ShieldOff className="w-3.5 h-3.5 shrink-0" />
                  <span>2FA inativo — <strong>clique aqui</strong> para ativar e liberar saques</span>
                </button>
              )}
              <div className="grid grid-cols-1 gap-3 sm:gap-4">
                <div>
                  <Label className="text-xs sm:text-sm">Valor do Saque (R$)</Label>
                  <Input
                    type="number"
                    placeholder="0,00"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="text-sm"
                    data-testid="input-affiliate-withdraw-amount"
                  />
                </div>
                <div>
                  <Label className="text-xs sm:text-sm">Chave PIX</Label>
                  <Input
                    placeholder="CPF, email, telefone ou chave aleatoria"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    className="text-sm"
                    data-testid="input-affiliate-pix-key"
                  />
                </div>
                <div>
                  <Label className="text-xs sm:text-sm">Senha (confirmação)</Label>
                  <Input
                    type="password"
                    placeholder="Digite sua senha"
                    value={withdrawPassword}
                    onChange={(e) => setWithdrawPassword(e.target.value)}
                    className="text-sm"
                    data-testid="input-affiliate-withdraw-password"
                  />
                </div>
                {has2FA && (
                  <div>
                    <Label className="text-xs sm:text-sm flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-green-400" />
                      Código 2FA
                    </Label>
                    <Input
                      placeholder="000000"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      maxLength={6}
                      className="text-sm font-mono tracking-widest text-center"
                      data-testid="input-affiliate-2fa-code"
                    />
                  </div>
                )}
              </div>
              <Button
                onClick={handleWithdraw}
                disabled={affiliateWithdraw.isPending || !has2FA || !withdrawAmount || !pixKey || !withdrawPassword || (has2FA && twoFactorCode.length !== 6)}
                className="w-full"
                data-testid="button-affiliate-withdraw"
              >
                {affiliateWithdraw.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <ArrowUpFromLine className="h-4 w-4 mr-2" />
                )}
                {has2FA ? "Solicitar Saque" : "Ative o 2FA para Sacar"}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          <Card className="bg-card/50 border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2 gap-1 px-2 sm:px-6 pt-3 sm:pt-6">
              <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">
                Indicados
              </CardTitle>
              <Users className="h-3 w-3 sm:h-4 sm:w-4 text-primary flex-shrink-0" />
            </CardHeader>
            <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
              <div className="text-xl sm:text-4xl font-bold text-white" data-testid="text-referral-count">
                {stats?.referralCount || 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2 gap-1 px-2 sm:px-6 pt-3 sm:pt-6">
              <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">
                Ganhos
              </CardTitle>
              <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-primary flex-shrink-0" />
            </CardHeader>
            <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
              <div className="text-lg sm:text-4xl font-bold text-green-400" data-testid="text-total-earnings">
                {formatCurrency(stats?.totalEarnings || 0)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2 gap-1 px-2 sm:px-6 pt-3 sm:pt-6">
              <CardTitle className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">
                Comissao
              </CardTitle>
              <Percent className="h-3 w-3 sm:h-4 sm:w-4 text-primary flex-shrink-0" />
            </CardHeader>
            <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
              <div className="text-lg sm:text-4xl font-bold text-white">
                {isAffiliate ? `${stats?.commissionRate || 0}%` : "R$ 5"}
              </div>
              <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                {isAffiliate ? "por deposito" : "por cadastro"}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card border-primary/20 shadow-[0_0_20px_rgba(255,215,0,0.05)]">
          <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2 sm:pb-4">
            <CardTitle className="text-sm sm:text-base">Seu Link Exclusivo</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Compartilhe em suas redes sociais</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-2 px-3 sm:px-6 pb-3 sm:pb-6">
            <Input 
              value={referralLink} 
              readOnly 
              className="font-mono text-xs sm:text-sm bg-background/50 border-primary/20 text-primary" 
              data-testid="input-referral-link"
            />
            <Button onClick={copyToClipboard} variant="secondary" className="w-full sm:w-auto" data-testid="button-copy-link">
              <Copy className="w-4 h-4 mr-2" />
              Copiar
            </Button>
          </CardContent>
        </Card>

        {(stats?.referralCount || 0) > 0 && (
          <Card className="bg-card border-border/50">
            <CardHeader>
              <CardTitle>Usuarios Indicados</CardTitle>
              <CardDescription>
                Pagina {page} de {stats?.totalPages || 1} ({stats?.referralCount || 0} indicados)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border/50">
                      <TableHead>Usuario</TableHead>
                      <TableHead>Data Cadastro</TableHead>
                      <TableHead>Depositos</TableHead>
                      <TableHead>Sua Comissao</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats?.referredUsers?.map((user: any) => (
                      <TableRow key={user.id} className="border-border/50" data-testid={`row-referred-${user.id}`}>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(user.createdAt).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell className="font-mono">
                          {formatCurrency(user.totalDeposits)}
                        </TableCell>
                        <TableCell className="font-mono text-green-500">
                          {formatCurrency(user.commissionEarned)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
              {(stats?.totalPages || 1) > 1 && (
                <div className="flex items-center justify-center gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Anterior
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {page} / {stats?.totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(stats?.totalPages || 1, p + 1))}
                    disabled={page === (stats?.totalPages || 1)}
                  >
                    Proxima
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {isAffiliate && (
          <Card className="bg-card border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Historico de Saques
              </CardTitle>
              <CardDescription>Acompanhe o status dos seus saques</CardDescription>
            </CardHeader>
            <CardContent>
              {withdrawalsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (withdrawals?.length || 0) === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Voce ainda nao fez nenhum saque.
                </p>
              ) : (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3 md:hidden">
                    {withdrawals?.map((w) => (
                      <div 
                        key={w.id} 
                        className="p-3 rounded-md bg-muted/30 border border-border/50"
                        data-testid={`card-affiliate-withdrawal-${w.id}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-red-500 font-medium">
                            {formatCurrency(w.amount)}
                          </span>
                          <Badge
                            variant={
                              w.status === "completed"
                                ? "default"
                                : w.status === "pending"
                                ? "secondary"
                                : "destructive"
                            }
                          >
                            {w.status === "completed"
                              ? "Aprovado"
                              : w.status === "pending"
                              ? "Pendente"
                              : "Rejeitado"}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <div className="truncate">PIX: {w.pixKey || "-"}</div>
                          <div>{new Date(w.createdAt).toLocaleDateString("pt-BR")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Table className="hidden md:table">
                    <TableHeader>
                      <TableRow className="border-border/50">
                        <TableHead>Valor</TableHead>
                        <TableHead>Chave PIX</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals?.map((w) => (
                        <TableRow key={w.id} className="border-border/50" data-testid={`row-affiliate-withdrawal-${w.id}`}>
                          <TableCell className="font-mono text-red-500">
                            {formatCurrency(w.amount)}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {w.pixKey || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                w.status === "completed"
                                  ? "default"
                                  : w.status === "pending"
                                  ? "secondary"
                                  : "destructive"
                              }
                            >
                              {w.status === "completed"
                                ? "Aprovado"
                                : w.status === "pending"
                                ? "Pendente"
                                : "Rejeitado"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(w.createdAt).toLocaleDateString("pt-BR")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Affiliate2FAGuard open={show2FAGuard} onOpenChange={setShow2FAGuard} />
    </Layout>
  );
}