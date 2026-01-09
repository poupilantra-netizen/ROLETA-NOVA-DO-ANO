import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ROUTES } from "@shared/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Shield, ShieldCheck, ShieldOff, Loader2, Copy, Check } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function TwoFactorSetup() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [setupData, setSetupData] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showBackupDialog, setShowBackupDialog] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const { data: status, isLoading: statusLoading } = useQuery<{ enabled: boolean; hasBackupCodes: boolean }>({
    queryKey: [ROUTES.auth.setup2FA + "/status"],
  });

  const setupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", ROUTES.auth.setup2FA);
      return response.json();
    },
    onSuccess: (data) => {
      setSetupData(data);
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao configurar 2FA",
        variant: "destructive",
      });
    },
  });

  const enableMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", ROUTES.auth.setup2FA + "/enable", { code });
      return response.json();
    },
    onSuccess: (data) => {
      setBackupCodes(data.backupCodes);
      setShowBackupDialog(true);
      setSetupData(null);
      setVerifyCode("");
      queryClient.invalidateQueries({ queryKey: [ROUTES.auth.setup2FA + "/status"] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.auth.me] });
      toast({
        title: "2FA Ativado",
        description: "Autenticacao de dois fatores foi ativada com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Codigo invalido",
        description: error.message || "O codigo digitado esta incorreto",
        variant: "destructive",
      });
    },
  });

  const disableMutation = useMutation({
    mutationFn: async (data: { code: string; password: string }) => {
      const response = await apiRequest("POST", ROUTES.auth.disable2FA, data);
      return response.json();
    },
    onSuccess: () => {
      setDisableCode("");
      setDisablePassword("");
      queryClient.invalidateQueries({ queryKey: [ROUTES.auth.setup2FA + "/status"] });
      queryClient.invalidateQueries({ queryKey: [ROUTES.auth.me] });
      toast({
        title: "2FA Desativado",
        description: "Autenticacao de dois fatores foi desativada.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao desativar 2FA",
        variant: "destructive",
      });
    },
  });

  const handleCopySecret = () => {
    if (setupData?.secret) {
      navigator.clipboard.writeText(setupData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  const handleCopyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"));
    toast({
      title: "Copiado",
      description: "Codigos de backup copiados para a area de transferencia.",
    });
  };

  if (statusLoading) {
    return (
      <Card className="bg-gradient-to-br from-[#0a1628] to-[#0f1d32] border-[#C9A962]/30">
        <CardContent className="pt-6 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#C9A962]" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-gradient-to-br from-[#0a1628] to-[#0f1d32] border-[#C9A962]/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2 text-[#C9A962]">
            <Shield className="w-5 h-5" />
            Autenticacao de Dois Fatores (2FA)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status?.enabled ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-500">
                <ShieldCheck className="w-5 h-5" />
                <span className="font-medium">2FA Ativado</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Sua conta esta protegida com autenticacao de dois fatores.
              </p>

              <div className="pt-4 border-t border-white/10 space-y-3">
                <p className="text-sm text-white/70">Para desativar, digite sua senha e o codigo do autenticador (codigos de backup nao funcionam):</p>
                <div className="space-y-2">
                  <Label htmlFor="disablePassword" className="text-sm text-white/70">Senha</Label>
                  <Input
                    id="disablePassword"
                    type="password"
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    placeholder="Sua senha"
                    className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
                    data-testid="input-2fa-disable-password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="disableCode" className="text-sm text-white/70">Codigo do Autenticador</Label>
                  <Input
                    id="disableCode"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    className="bg-white/5 border-white/20 text-white placeholder:text-white/30 text-center font-mono text-lg tracking-widest"
                    data-testid="input-2fa-disable-code"
                  />
                </div>
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => disableMutation.mutate({ code: disableCode, password: disablePassword })}
                  disabled={disableMutation.isPending || !disableCode || disableCode.length < 6 || !disablePassword}
                  data-testid="button-disable-2fa"
                >
                  {disableMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldOff className="w-4 h-4 mr-2" />
                  )}
                  Desativar 2FA
                </Button>
              </div>
            </div>
          ) : setupData ? (
            <div className="space-y-4">
              <div className="text-center space-y-3">
                <p className="text-sm text-white/70">
                  Escaneie o QR code com seu aplicativo autenticador (Google Authenticator, Authy, etc.)
                </p>
                <div className="flex justify-center p-4 bg-white rounded-lg">
                  <QRCodeSVG value={setupData.otpauthUrl} size={180} />
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Ou digite o codigo manualmente:</p>
                  <div className="flex items-center gap-2 justify-center">
                    <code className="bg-white/10 px-3 py-1.5 rounded text-sm font-mono text-[#C9A962]">
                      {setupData.secret}
                    </code>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleCopySecret}
                      data-testid="button-copy-secret"
                    >
                      {copiedSecret ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-white/10">
                <Label htmlFor="verifyCode" className="text-sm text-white/70">
                  Digite o codigo do autenticador para confirmar:
                </Label>
                <Input
                  id="verifyCode"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="bg-white/5 border-white/20 text-white placeholder:text-white/30 text-center font-mono text-lg tracking-widest"
                  data-testid="input-2fa-verify-code"
                />
                <Button
                  variant="casino"
                  className="w-full"
                  onClick={() => enableMutation.mutate(verifyCode)}
                  disabled={enableMutation.isPending || verifyCode.length < 6}
                  data-testid="button-enable-2fa"
                >
                  {enableMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 mr-2" />
                  )}
                  Ativar 2FA
                </Button>
                <Button
                  variant="ghost"
                  className="w-full text-muted-foreground"
                  onClick={() => setSetupData(null)}
                  data-testid="button-cancel-2fa-setup"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-yellow-500">
                <ShieldOff className="w-5 h-5" />
                <span className="font-medium">2FA Desativado</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Adicione uma camada extra de seguranca a sua conta. Voce precisara de um aplicativo autenticador como Google Authenticator ou Authy.
              </p>
              <Button
                variant="casino"
                className="w-full"
                onClick={() => setupMutation.mutate()}
                disabled={setupMutation.isPending}
                data-testid="button-setup-2fa"
              >
                {setupMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4 mr-2" />
                )}
                Configurar 2FA
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showBackupDialog} onOpenChange={setShowBackupDialog}>
        <DialogContent className="bg-[#0a1628] border-[#C9A962]/30 text-white">
          <DialogHeader>
            <DialogTitle className="text-[#C9A962]">Codigos de Backup</DialogTitle>
            <DialogDescription className="text-white/70">
              Guarde estes codigos em um local seguro. Cada codigo so pode ser usado uma vez caso voce perca acesso ao seu autenticador.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {backupCodes.map((code, index) => (
                <code
                  key={index}
                  className="bg-white/10 px-3 py-2 rounded text-center font-mono text-sm"
                  data-testid={`text-backup-code-${index}`}
                >
                  {code}
                </code>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full border-[#C9A962]/50 text-[#C9A962]"
              onClick={handleCopyBackupCodes}
              data-testid="button-copy-backup-codes"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copiar Todos
            </Button>
            <Button
              variant="casino"
              className="w-full"
              onClick={() => setShowBackupDialog(false)}
              data-testid="button-close-backup-dialog"
            >
              Ja salvei os codigos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
