import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import {
  useBalance,
  useDeposit,
  useWithdraw,
  useTransactions,
  useDemoReload,
  useDemoWithdraw,
  usePixDeposit,
  useCheckDepositStatus,
} from "@/hooks/use-game";
import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Loader2,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Clock,
  QrCode,
  UserCheck,
  Gift,
  Star,
  Zap,
  Trophy,
} from "lucide-react";
import { SiTelegram } from "react-icons/si";
import { QRCodeSVG } from "qrcode.react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ROUTES } from "@shared/routes";
import depositBannerImg from "@assets/gemini-image-2_crie_um_banner_igual_esse_aqui_porem_agora_na_t_1773711162966.jpg";
import walletTopBannerImg from "@assets/gemini-image-2_a_lush_3d_render_of_a_banner_with_a_vibrant_pal_1775772237692.jpg";

const amountSchema = z.object({
  amount: z.coerce.number().min(20, "O valor mínimo é R$ 20,00"),
});

const withdrawSchema = z.object({
  amount: z.coerce.number().min(30, "O valor mínimo é R$ 30,00"),
  pixKey: z.string().min(1, "Chave PIX é obrigatória"),
  password: z.string().min(1, "Senha obrigatória para confirmar o saque"),
});

const demoWithdrawSchema = z.object({
  amount: z.coerce.number().min(5, "O valor mínimo é R$ 5,00"),
  pixKey: z.string().min(1, "Chave PIX é obrigatória"),
});

export default function WalletPage() {
  const { data: user } = useUser();
  const { data: balanceData } = useBalance();
  const { data: transactions, isLoading: isLoadingHistory } = useTransactions();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { mutate: withdraw, isPending: isWithdrawing } = useWithdraw();
  const { mutate: demoReload, isPending: isReloading } = useDemoReload();
  const { mutate: demoWithdraw, isPending: isDemoWithdrawing } =
    useDemoWithdraw();
  const { mutate: createPixDeposit, isPending: isCreatingPix } =
    usePixDeposit();

  const [pixDialog, setPixDialog] = useState<{
    open: boolean;
    transactionId: string | null;
    qrCode: string;
    qrCodeText: string;
    amount: number;
    expiresAt: string;
  }>({
    open: false,
    transactionId: null,
    qrCode: "",
    qrCodeText: "",
    amount: 0,
    expiresAt: "",
  });
  const [copied, setCopied] = useState(false);
  const [telegramModal, setTelegramModal] = useState(false);

  const { data: depositStatus } = useCheckDepositStatus(
    pixDialog.transactionId,
  );

  useEffect(() => {
    if (depositStatus?.status === "completed" && pixDialog.open) {
      toast({
        title: "Pagamento Confirmado",
        description: `R$ ${(depositStatus.amount / 100).toFixed(2)} creditado na sua conta!`,
      });
      setPixDialog({
        open: false,
        transactionId: null,
        qrCode: "",
        qrCodeText: "",
        amount: 0,
        expiresAt: "",
      });
      queryClient.invalidateQueries({ queryKey: [ROUTES.wallet.balance] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.wallet.history] });
      setTelegramModal(true);
    }
  }, [depositStatus?.status, pixDialog.open]);

  const isDemo = user?.isDemo || false;
  const isAffiliate = user?.role === "affiliate";

  const depositForm = useForm<z.infer<typeof amountSchema>>({
    resolver: zodResolver(amountSchema),
    defaultValues: { amount: 50 },
  });

  const presetAmounts = [
    { value: 20, label: "R$ 20", hot: false },
    { value: 50, label: "R$ 50", hot: true },
    { value: 100, label: "R$ 100", hot: false },
    { value: 250, label: "R$ 250", hot: true },
    { value: 500, label: "R$ 500", hot: false },
    { value: 1000, label: "R$ 1.000", hot: true },
  ];

  const withdrawForm = useForm<z.infer<typeof withdrawSchema>>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { amount: 0, pixKey: "", password: "" },
  });

  const demoWithdrawForm = useForm<z.infer<typeof demoWithdrawSchema>>({
    resolver: zodResolver(demoWithdrawSchema),
    defaultValues: { amount: 0, pixKey: "" },
  });

  const onDeposit = (data: z.infer<typeof amountSchema>) => {
    const amountCents = Math.round(data.amount * 100);
    createPixDeposit(amountCents, {
      onSuccess: (result) => {
        setPixDialog({
          open: true,
          transactionId: result.transactionId,
          qrCode: result.qrCode,
          qrCodeText: result.qrCodeText,
          amount: result.amount,
          expiresAt: result.expiresAt,
        });
        depositForm.reset();
      },
    });
  };

  const onWithdraw = (data: z.infer<typeof withdrawSchema>) => {
    withdraw({ amount: Math.round(data.amount * 100), pixKey: data.pixKey, password: data.password });
    withdrawForm.reset();
  };

  const onDemoWithdraw = (data: z.infer<typeof demoWithdrawSchema>) => {
    demoWithdraw({
      amount: Math.round(data.amount * 100),
      pixKey: data.pixKey,
    });
    demoWithdrawForm.reset();
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText(pixDialog.qrCodeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copiado!",
      description: "Codigo PIX copiado para area de transferencia",
    });
  };

  const balance = balanceData ? (balanceData.balance / 100).toFixed(2) : "0.00";
  const rollover = balanceData?.balanceRollover || 0;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-8 px-2 sm:px-4 py-2 sm:py-4">
        <img
          src={walletTopBannerImg}
          alt="Roleta da Copa - Você pode levar mais de R$1.000"
          className="w-full rounded-xl object-cover"
          style={{ maxHeight: "180px" }}
        />
        {/* Banner de Depósito */}
        <div className="relative rounded-xl overflow-hidden shadow-2xl border border-yellow-700/50">
          <img
            src={depositBannerImg}
            alt="Deposite Agora"
            className="w-full h-auto object-cover"
          />
        </div>

        {/* Aviso de Rollover */}
        {rollover > 0 && (
          <Card className="border-amber-500/30 bg-amber-500/10" data-testid="card-rollover-warning">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-amber-500 mb-1">Rollover Pendente</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Voce precisa movimentar (apostar) um valor antes de poder sacar.
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-sm">Valor a movimentar:</span>
                    <Badge variant="outline" className="bg-amber-500/20 text-amber-400 border-amber-500/30 font-bold">
                      R$ {(rollover / 100).toFixed(2).replace(".", ",")}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div
          id="deposit-section"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8"
        >
          <Card className="border-amber-800/40 bg-amber-950/20">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <ArrowDownLeft className="text-green-500 w-4 h-4 sm:w-5 sm:h-5" />
                Depositar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isAffiliate ? (
                <div
                  className="flex flex-col items-center justify-center py-6 text-center"
                  data-testid="status-affiliate-no-deposit"
                >
                  <UserCheck className="w-10 h-10 text-blue-500 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">
                    Voce e um Afiliado
                  </h3>
                  <p
                    className="text-muted-foreground text-sm mb-4"
                    data-testid="text-affiliate-info"
                  >
                    Afiliados nao podem fazer depositos. Seus ganhos vem atraves de indicacoes de novos usuarios.
                  </p>
                  <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-md text-sm text-blue-400">
                    Compartilhe seu codigo de indicacao para ganhar comissoes!
                  </div>
                </div>
              ) : isDemo ? (
                <div
                  className="flex flex-col items-center justify-center py-6 text-center"
                  data-testid="status-demo-reload"
                >
                  <RefreshCw className="w-10 h-10 text-green-500 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">
                    Recarregar Saldo Demo
                  </h3>
                  <p
                    className="text-muted-foreground text-sm mb-4"
                    data-testid="text-demo-reload-info"
                  >
                    Adicione R$ 100,00 ao seu saldo de demonstracao para
                    continuar jogando.
                  </p>
                  <Button
                    onClick={() => demoReload()}
                    disabled={isReloading}
                    className="w-full"
                    data-testid="button-demo-reload"
                  >
                    {isReloading ? (
                      <Loader2 className="animate-spin mr-2" />
                    ) : (
                      <RefreshCw className="w-4 h-4 mr-2" />
                    )}
                    Recarregar R$ 100,00
                  </Button>
                </div>
              ) : (
                <Form {...depositForm}>
                  <form
                    onSubmit={depositForm.handleSubmit(onDeposit)}
                    className="space-y-4"
                  >
                    <FormField
                      control={depositForm.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor (R$)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="50"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-deposit-amount"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-3 gap-3">
                      {presetAmounts.map((preset) => {
                        const currentValue = depositForm.watch("amount");
                        const isSelected = currentValue === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => depositForm.setValue("amount", preset.value)}
                            style={{ fontFamily: "'Fredoka One', cursive" }}
                            className={cn(
                              "relative py-3 px-2 rounded-2xl text-base transition-all duration-150 select-none",
                              "border-[3px]",
                              isSelected
                                ? "border-amber-400 bg-amber-500 text-black translate-y-[2px] shadow-[2px_2px_0px_#78350f]"
                                : "border-amber-900/70 bg-amber-950/50 text-amber-100 shadow-[3px_3px_0px_rgba(0,0,0,0.6)] hover:brightness-110 hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_rgba(0,0,0,0.6)]"
                            )}
                            data-testid={`button-preset-${preset.value}`}
                          >
                            {preset.hot && (
                              <span
                                style={{ fontFamily: "'Fredoka One', cursive" }}
                                className="absolute top-1 right-1 bg-red-500 text-white text-[9px] px-1.5 py-0 rounded-full border border-red-300 leading-4 whitespace-nowrap"
                              >
                                🔥
                              </span>
                            )}
                            {preset.label}
                            {isSelected && (
                              <Check className="absolute top-1 left-1 w-3 h-3 text-black" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-md text-sm text-amber-500 font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Depósito mínimo: R$ 20,00
                    </div>
                    <div className="bg-muted/50 p-3 rounded-md text-xs text-muted-foreground">
                      Depósitos via PIX são processados instantaneamente.
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold"
                      disabled={isCreatingPix}
                      data-testid="button-generate-pix"
                    >
                      {isCreatingPix ? (
                        <Loader2 className="animate-spin mr-2" />
                      ) : (
                        <QrCode className="w-4 h-4 mr-2" />
                      )}
                      GERAR QR CODE PIX
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>

          <Card className="border-amber-800/40 bg-amber-950/20">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6 pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <ArrowUpRight className="text-red-500 w-4 h-4 sm:w-5 sm:h-5" />
                Sacar
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isAffiliate ? (
                <div
                  className="flex flex-col items-center justify-center py-6 text-center"
                  data-testid="status-affiliate-no-withdraw"
                >
                  <UserCheck className="w-10 h-10 text-blue-500 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">
                    Saque de Afiliado
                  </h3>
                  <p
                    className="text-muted-foreground text-sm mb-4"
                    data-testid="text-affiliate-withdraw-info"
                  >
                    Para sacar seus ganhos de indicacoes, acesse a pagina "Indique e Ganhe".
                  </p>
                  <Button
                    variant="default"
                    className="w-full"
                    onClick={() => window.location.href = "/referrals"}
                    data-testid="button-go-to-referrals"
                  >
                    <ArrowUpRight className="w-4 h-4 mr-2" />
                    Ir para Indique e Ganhe
                  </Button>
                </div>
              ) : isDemo ? (
                <Form {...demoWithdrawForm}>
                  <form
                    onSubmit={demoWithdrawForm.handleSubmit(onDemoWithdraw)}
                    className="space-y-4"
                  >
                    <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-md mb-4">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-amber-500" />
                        <p className="text-sm text-amber-500 font-medium">
                          UTILIZE UM CPF VÁLIDO PARA REALIZAR O SAQUE
                        </p>
                      </div>
                      <p className="text-xs text-amber-500/80 mt-1"></p>
                    </div>

                    <FormField
                      control={demoWithdrawForm.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor (R$)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="5.00"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-demo-withdraw-amount"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={demoWithdrawForm.control}
                      name="pixKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Chave PIX</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="CPF, Email ou Telefone"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-demo-withdraw-pix"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full"
                      variant="outline"
                      disabled={isDemoWithdrawing}
                      data-testid="button-demo-withdraw"
                    >
                      {isDemoWithdrawing ? (
                        <Loader2 className="animate-spin mr-2" />
                      ) : (
                        "Solicitar Saque"
                      )}
                    </Button>
                  </form>
                </Form>
              ) : (
                <Form {...withdrawForm}>
                  <form
                    onSubmit={withdrawForm.handleSubmit(onWithdraw)}
                    className="space-y-4"
                  >
                    <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-md mb-2">
                      <p className="text-sm text-blue-400">
                        Saque mínimo: <span className="font-semibold">R$ 30,00</span>
                      </p>
                    </div>
                    <FormField
                      control={withdrawForm.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valor (R$)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="30.00"
                              min="30.00"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-withdraw-amount"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={withdrawForm.control}
                      name="pixKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Chave PIX</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="CPF, Email ou Telefone"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-withdraw-pix"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={withdrawForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Senha (confirmação)</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="Digite sua senha"
                              {...field}
                              className="bg-background/50"
                              data-testid="input-withdraw-password"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full"
                      variant="outline"
                      disabled={isWithdrawing}
                    >
                      {isWithdrawing ? (
                        <Loader2 className="animate-spin mr-2" />
                      ) : (
                        "Solicitar Saque"
                      )}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-amber-800/30 bg-amber-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="text-blue-500" />
              Histórico de Transações
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingHistory ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin" />
              </div>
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
                      <TableCell
                        colSpan={4}
                        className="text-center py-8 text-muted-foreground"
                      >
                        Nenhuma transação encontrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions?.map((tx) => (
                      <TableRow
                        key={tx.ref}
                        className="border-white/10 hover:bg-white/5"
                      >
                        <TableCell className="capitalize font-medium">
                          {tx.type === "referral_bonus"
                            ? "Bônus"
                            : tx.type === "deposit"
                              ? "Depósito"
                              : "Saque"}
                        </TableCell>
                        <TableCell
                          className={
                            tx.type === "deposit" ||
                            tx.type === "referral_bonus"
                              ? "text-green-400"
                              : "text-red-400"
                          }
                        >
                          R$ {(tx.amount / 100).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "px-2 py-1 rounded-full text-xs font-bold uppercase",
                              tx.status === "completed" &&
                                "bg-green-500/20 text-green-400",
                              tx.status === "pending" &&
                                "bg-yellow-500/20 text-yellow-400",
                              tx.status === "rejected" &&
                                "bg-red-500/20 text-red-400",
                            )}
                          >
                            {tx.status === "completed"
                              ? "Concluído"
                              : tx.status === "pending"
                                ? "Pendente"
                                : "Rejeitado"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : '-'}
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

      {/* PIX QR Code Dialog */}
      <Dialog
        open={pixDialog.open}
        onOpenChange={(open) =>
          !open && setPixDialog({ ...pixDialog, open: false })
        }
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-green-500" />
              Pagamento PIX
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-500">
                R$ {(pixDialog.amount / 100).toFixed(2)}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Escaneie o QR Code ou copie o codigo PIX
              </p>
            </div>

            {pixDialog.qrCodeText && (
              <div className="w-full space-y-4">
                {/* QR Code real gerado a partir do codigo PIX */}
                <div className="bg-white p-4 rounded-lg flex items-center justify-center">
                  <QRCodeSVG
                    value={pixDialog.qrCodeText}
                    size={180}
                    level="M"
                    data-testid="img-pix-qrcode"
                  />
                </div>

                {/* PIX Copia e Cola */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center">
                    PIX Copia e Cola:
                  </p>
                  <div className="bg-muted/30 p-3 rounded-lg max-h-24 overflow-auto">
                    <p
                      className="font-mono text-xs break-all text-center"
                      data-testid="text-pix-code"
                    >
                      {pixDialog.qrCodeText}
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleCopyPix}
                    data-testid="button-copy-pix"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 mr-2 text-green-500" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copiar Codigo PIX
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Aguardando pagamento...</span>
              {depositStatus?.status === "pending" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
            </div>

            {pixDialog.expiresAt && !isNaN(new Date(pixDialog.expiresAt).getTime()) && (
              <p className="text-xs text-muted-foreground">
                Expira em: {new Date(pixDialog.expiresAt).toLocaleTimeString("pt-BR")}
              </p>
            )}

            <Button
              variant="outline"
              className="w-full"
              onClick={() => setPixDialog({ ...pixDialog, open: false })}
              data-testid="button-close-pix-dialog"
            >
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Telegram Channel Modal */}
      <Dialog open={telegramModal} onOpenChange={setTelegramModal}>
        <DialogContent className="sm:max-w-md bg-gradient-to-b from-[#0a1628] to-[#0f1d32] border-[#C9A962]/40">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl gold-gradient-text flex items-center justify-center gap-2">
              <Gift className="w-6 h-6 text-[#C9A962]" />
              Parabens pelo Deposito!
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="text-center space-y-3">
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#0088cc] to-[#0055aa] flex items-center justify-center shadow-lg shadow-[#0088cc]/50 animate-pulse">
                  <SiTelegram className="w-12 h-12 text-white" />
                </div>
              </div>
              
              <div className="space-y-1">
                <h3 className="text-xl font-black text-white uppercase tracking-wide">
                  Ganhe 10 Giros Gratis!
                </h3>
                <p className="text-2xl font-bold text-[#C9A962] animate-pulse">
                  AGORA MESMO!
                </p>
              </div>
              
              <div className="bg-red-500/20 border border-red-500/40 rounded-lg px-3 py-2">
                <p className="text-sm text-red-400 font-bold">
                  ATENCAO: Restam apenas 47 vagas hoje!
                </p>
              </div>
            </div>

            <div className="bg-[#1a365d]/50 rounded-lg p-4 space-y-3 border border-[#C9A962]/20">
              <p className="text-xs text-[#C9A962] font-bold uppercase text-center mb-2">
                Membros VIP recebem:
              </p>
              
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Gift className="w-4 h-4 text-green-400" />
                </div>
                <span className="text-sm text-white font-medium">10 Giros Gratis de boas-vindas</span>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
                  <Star className="w-4 h-4 text-yellow-400" />
                </div>
                <span className="text-sm text-white font-medium">Bonus de ate 500% em depositos</span>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-blue-400" />
                </div>
                <span className="text-sm text-white font-medium">Sorteios diarios de R$ 1.000</span>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Trophy className="w-4 h-4 text-purple-400" />
                </div>
                <span className="text-sm text-white font-medium">Torneios semanais com premios reais</span>
              </div>
            </div>

            <div className="text-center space-y-1">
              <p className="text-xs text-green-400 font-bold">
                100% GRATIS - Sem compromisso!
              </p>
              <p className="text-xs text-muted-foreground">
                Quem entra ganha. Quem fica de fora perde!
              </p>
            </div>

            <a
              href="https://t.me/premiacao2026"
              target="_blank"
              rel="noopener noreferrer"
              className="block"
              onClick={() => setTelegramModal(false)}
            >
              <Button 
                className="w-full h-14 text-lg font-black bg-gradient-to-r from-[#0088cc] to-[#00aaff] hover:from-[#0077b5] hover:to-[#0099ee] text-white shadow-lg shadow-[#0088cc]/40 uppercase tracking-wide"
                data-testid="button-join-telegram"
              >
                <SiTelegram className="w-6 h-6 mr-2" />
                Quero Meus 10 Giros Gratis!
              </Button>
            </a>

            <Button
              variant="ghost"
              className="w-full text-muted-foreground/50 text-xs"
              onClick={() => setTelegramModal(false)}
              data-testid="button-close-telegram-modal"
            >
              Nao quero ganhar giros gratis
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
