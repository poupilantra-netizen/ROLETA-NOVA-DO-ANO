import { Layout } from "@/components/layout";
import { useBalance, useDeposit, useWithdraw, useTransactions, useDemoReload } from "@/hooks/use-game";
import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowDownLeft, ArrowUpRight, History, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const amountSchema = z.object({
  amount: z.coerce.number().min(1, "O valor mínimo é R$ 1,00"),
});

export default function WalletPage() {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { data: transactions, isLoading: isLoadingHistory } = useTransactions();
  
  const { mutate: deposit, isPending: isDepositing } = useDeposit();
  const { mutate: withdraw, isPending: isWithdrawing } = useWithdraw();
  const { mutate: demoReload, isPending: isReloading } = useDemoReload();
  
  const isDemo = user?.isDemo || false;

  const depositForm = useForm<z.infer<typeof amountSchema>>({
    resolver: zodResolver(amountSchema),
    defaultValues: { amount: 0 },
  });

  const withdrawForm = useForm<z.infer<typeof amountSchema>>({
    resolver: zodResolver(amountSchema),
    defaultValues: { amount: 0 },
  });

  const onDeposit = (data: z.infer<typeof amountSchema>) => {
    // Convert to cents
    deposit(Math.round(data.amount * 100));
    depositForm.reset();
  };

  const onWithdraw = (data: z.infer<typeof amountSchema>) => {
    // Convert to cents
    withdraw(Math.round(data.amount * 100));
    withdrawForm.reset();
  };

  const balance = balanceData ? (balanceData.balance / 100).toFixed(2) : "0.00";

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Banner de Depósito */}
        <div className="relative rounded-xl overflow-hidden shadow-2xl border border-primary/30">
          <img 
            src="/attached_assets/gemini-image-2_Create_a_high-conversion_premium_deposit_page_b_1766560775769.jpg"
            alt="Deposite Agora"
            className="w-full h-auto object-cover"
          />
          {/* Overlay com saldo */}
          <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-sm rounded-lg p-4 border border-primary/30">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  {isDemo ? "Saldo Demo" : "Seu Saldo"}
                  {isDemo && (
                    <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border-amber-500/30" data-testid="badge-demo-balance">
                      DEMO
                    </Badge>
                  )}
                </p>
                <div className="text-2xl md:text-3xl font-display font-bold text-white" data-testid="text-balance">
                  R$ {balance}
                </div>
              </div>
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-bold shadow-lg"
                onClick={() => document.getElementById('deposit-section')?.scrollIntoView({ behavior: 'smooth' })}
                data-testid="button-banner-deposit"
              >
                DEPOSITAR AGORA
              </Button>
            </div>
          </div>
        </div>

        <div id="deposit-section" className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="border-white/10 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowDownLeft className="text-green-500" />
                Depositar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isDemo ? (
                <div className="flex flex-col items-center justify-center py-6 text-center" data-testid="status-demo-reload">
                  <RefreshCw className="w-10 h-10 text-green-500 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">Recarregar Saldo Demo</h3>
                  <p className="text-muted-foreground text-sm mb-4" data-testid="text-demo-reload-info">
                    Adicione R$ 100,00 ao seu saldo de demonstracao para continuar jogando.
                  </p>
                  <Button 
                    onClick={() => demoReload()} 
                    disabled={isReloading}
                    className="w-full"
                    data-testid="button-demo-reload"
                  >
                    {isReloading ? <Loader2 className="animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                    Recarregar R$ 100,00
                  </Button>
                </div>
              ) : (
                <Form {...depositForm}>
                  <form onSubmit={depositForm.handleSubmit(onDeposit)} className="space-y-4">
                    <FormField
                      control={depositForm.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor (R$)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="50.00" {...field} className="bg-background/50" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="bg-muted/50 p-3 rounded-md text-xs text-muted-foreground">
                      Simulação: Depósitos via PIX são processados instantaneamente.
                    </div>
                    <Button type="submit" className="w-full" variant="default" disabled={isDepositing}>
                      {isDepositing ? <Loader2 className="animate-spin mr-2" /> : "Gerar QR Code PIX"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpRight className="text-red-500" />
                Sacar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isDemo ? (
                <div className="flex flex-col items-center justify-center py-8 text-center" data-testid="status-demo-withdraw-blocked">
                  <AlertCircle className="w-12 h-12 text-amber-500 mb-4" />
                  <Badge variant="secondary" className="bg-amber-500/20 text-amber-500 border-amber-500/30 mb-3" data-testid="badge-demo-withdraw">
                    Conta DEMO
                  </Badge>
                  <p className="text-muted-foreground text-sm" data-testid="text-demo-withdraw-message">
                    Contas de demonstracao nao podem fazer saques.
                  </p>
                </div>
              ) : (
                <Form {...withdrawForm}>
                  <form onSubmit={withdrawForm.handleSubmit(onWithdraw)} className="space-y-4">
                    <FormField
                      control={withdrawForm.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor (R$)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="100.00" {...field} className="bg-background/50" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormItem>
                      <FormLabel>Chave PIX</FormLabel>
                      <FormControl>
                        <Input placeholder="CPF, Email ou Telefone" className="bg-background/50" />
                      </FormControl>
                    </FormItem>
                    <Button type="submit" className="w-full" variant="outline" disabled={isWithdrawing}>
                       {isWithdrawing ? <Loader2 className="animate-spin mr-2" /> : "Solicitar Saque"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-white/10 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="text-blue-500" />
              Histórico de Transações
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingHistory ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-white/10">
                    <TableHead>Tipo</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        Nenhuma transação encontrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions?.map((tx) => (
                      <TableRow key={tx.id} className="border-white/10 hover:bg-white/5">
                        <TableCell className="capitalize font-medium">
                          {tx.type === 'referral_bonus' ? 'Bônus' : 
                           tx.type === 'deposit' ? 'Depósito' : 'Saque'}
                        </TableCell>
                        <TableCell className={tx.type === 'deposit' || tx.type === 'referral_bonus' ? 'text-green-400' : 'text-red-400'}>
                          R$ {(tx.amount / 100).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <span className={cn(
                            "px-2 py-1 rounded-full text-xs font-bold uppercase",
                            tx.status === 'completed' && "bg-green-500/20 text-green-400",
                            tx.status === 'pending' && "bg-yellow-500/20 text-yellow-400",
                            tx.status === 'rejected' && "bg-red-500/20 text-red-400",
                          )}>
                            {tx.status === 'completed' ? 'Concluído' : 
                             tx.status === 'pending' ? 'Pendente' : 'Rejeitado'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
