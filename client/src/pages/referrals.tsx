import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAffiliateStats, useAffiliateWithdraw, useAffiliateWithdrawals } from "@/hooks/use-game";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Copy, Users, DollarSign, Loader2, Wallet, ArrowUpFromLine, Percent, History, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

export default function ReferralsPage() {
  const [page, setPage] = useState(1);
  const { data: stats, isLoading } = useAffiliateStats(page);
  const { data: withdrawals, isLoading: withdrawalsLoading } = useAffiliateWithdrawals();
  const affiliateWithdraw = useAffiliateWithdraw();
  const { toast } = useToast();

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [pixKeyType, setPixKeyType] = useState<"cpf" | "telefone" | "email" | "aleatoria" | "">("");
  const [withdrawPassword, setWithdrawPassword] = useState("");

  const referralLink = stats ? `${window.location.origin}/auth?ref=${stats.referralCode}` : "";

  const copyToClipboard = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Copiado!", description: "Link de indicacao copiado." });
  };

  const handleWithdraw = () => {
    const amount = Math.round(parseFloat(withdrawAmount) * 100);
    if (amount <= 0) {
      toast({ variant: "destructive", title: "Erro", description: "Valor invalido" });
      return;
    }
    if (!pixKeyType) {
      toast({ variant: "destructive", title: "Erro", description: "Selecione o tipo da chave PIX" });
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

    affiliateWithdraw.mutate({ amount: Math.round(parseFloat(withdrawAmount) * 100), pixKey, pixKeyType: pixKeyType as any, password: withdrawPassword });
    setWithdrawAmount("");
    setPixKey("");
    setPixKeyType("");
    setWithdrawPassword("");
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
                  <Label className="text-xs sm:text-sm mb-2 block">Tipo da Chave PIX <span className="text-red-500">*</span></Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(["cpf", "telefone", "email", "aleatoria"] as const).map((type) => {
                      const label = type === "cpf" ? "CPF" : type === "telefone" ? "Telefone" : type === "email" ? "E-mail" : "Aleatória";
                      const selected = pixKeyType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => { setPixKeyType(type); setPixKey(""); }}
                          data-testid={`button-pix-type-${type}`}
                          className={`relative flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-lg text-sm font-semibold border-2 transition-all active:scale-95 select-none ${
                            selected
                              ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/30"
                              : "bg-muted/40 border-border text-foreground hover:border-primary/50 hover:bg-muted/70"
                          }`}
                        >
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-foreground opacity-80" />
                          )}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label className="text-xs sm:text-sm">
                    Chave PIX{pixKeyType ? ` — ${pixKeyType === "cpf" ? "CPF" : pixKeyType === "telefone" ? "Telefone" : pixKeyType === "email" ? "E-mail" : "Chave Aleatória"}` : ""}
                  </Label>
                  <Input
                    placeholder={
                      pixKeyType === "cpf" ? "000.000.000-00" :
                      pixKeyType === "telefone" ? "+55 (11) 99999-9999" :
                      pixKeyType === "email" ? "seu@email.com" :
                      pixKeyType === "aleatoria" ? "Chave aleatória (EVP)" :
                      "⬆ Selecione o tipo da chave acima"
                    }
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    disabled={!pixKeyType}
                    className="text-sm mt-1"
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
              </div>
              <Button
                onClick={handleWithdraw}
                disabled={affiliateWithdraw.isPending || !withdrawAmount || !pixKeyType || !pixKey || !withdrawPassword}
                className="w-full"
                data-testid="button-affiliate-withdraw"
              >
                {affiliateWithdraw.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <ArrowUpFromLine className="h-4 w-4 mr-2" />
                )}
                Solicitar Saque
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
    </Layout>
  );
}