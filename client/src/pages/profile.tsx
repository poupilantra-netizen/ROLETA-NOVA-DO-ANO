import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUser } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ROUTES } from "@shared/routes";
import { User, Lock, Phone, Mail, Save, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { TwoFactorSetup } from "@/components/two-factor-setup";

export default function ProfilePage() {
  const { data: user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { fullName: string; email: string; phone: string }) => {
      const response = await apiRequest("PATCH", ROUTES.profile.update, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ROUTES.auth.me] });
      toast({
        title: "Perfil atualizado",
        description: "Seus dados foram salvos com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar perfil",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const response = await apiRequest("POST", ROUTES.profile.changePassword, data);
      return response.json();
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Senha alterada",
        description: "Sua senha foi alterada com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao alterar senha",
        variant: "destructive",
      });
    },
  });

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({ fullName, email, phone });
  };

  const handleChangePassword = () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas nao coincidem",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 4) {
      toast({
        title: "Erro",
        description: "A nova senha deve ter pelo menos 4 caracteres",
        variant: "destructive",
      });
      return;
    }

    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 11) {
      return numbers
        .replace(/^(\d{2})/, "($1) ")
        .replace(/(\d{5})(\d)/, "$1-$2")
        .trim();
    }
    return value.slice(0, 15);
  };

  const formatCPF = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 11) {
      return numbers
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }
    return value.slice(0, 14);
  };

  return (
    <Layout>
      <div className="space-y-3 sm:space-y-4 py-2 sm:py-4 px-2 sm:px-4">
        <div className="text-center mb-3 sm:mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-[#C9A962]">Meu Perfil</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Gerencie suas informacoes pessoais</p>
        </div>

        <Card className="bg-gradient-to-br from-[#0a1628] to-[#0f1d32] border-[#C9A962]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-[#C9A962]">
              <User className="w-5 h-5" />
              Dados Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm text-white/70">Usuario</Label>
              <Input
                id="username"
                value={user?.username || ""}
                disabled
                className="bg-white/5 border-white/20 text-white/50"
                data-testid="input-username"
              />
              <p className="text-xs text-muted-foreground">O nome de usuario nao pode ser alterado</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-sm text-white/70">Nome Completo</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
                data-testid="input-fullname"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm text-white/70">E-mail</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30"
                  data-testid="input-email"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm text-white/70">Telefone / CPF</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
                    if (value.length <= 11) {
                      setPhone(formatPhone(value));
                    } else {
                      setPhone(formatCPF(value));
                    }
                  }}
                  placeholder="(00) 00000-0000 ou 000.000.000-00"
                  className="pl-10 bg-white/5 border-white/20 text-white placeholder:text-white/30"
                  data-testid="input-phone"
                />
              </div>
              <p className="text-xs text-muted-foreground">Usado para depositos PIX</p>
            </div>

            <Button
              variant="casino"
              className="w-full"
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Salvar Dados
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#0a1628] to-[#0f1d32] border-[#C9A962]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-[#C9A962]">
              <Lock className="w-5 h-5" />
              Alterar Senha
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword" className="text-sm text-white/70">Senha Atual</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Digite sua senha atual"
                className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
                data-testid="input-current-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-sm text-white/70">Nova Senha</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Digite a nova senha"
                className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
                data-testid="input-new-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm text-white/70">Confirmar Nova Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirme a nova senha"
                className="bg-white/5 border-white/20 text-white placeholder:text-white/30"
                data-testid="input-confirm-password"
              />
            </div>

            <Button
              variant="outline"
              className="w-full border-[#C9A962]/50 text-[#C9A962] hover:bg-[#C9A962]/10"
              onClick={handleChangePassword}
              disabled={changePasswordMutation.isPending || !currentPassword || !newPassword || !confirmPassword}
              data-testid="button-change-password"
            >
              {changePasswordMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Lock className="w-4 h-4 mr-2" />
              )}
              Alterar Senha
            </Button>
          </CardContent>
        </Card>

        <TwoFactorSetup />

        <Card className="bg-gradient-to-br from-[#0a1628] to-[#0f1d32] border-white/10">
          <CardContent className="pt-4">
            <div className="text-center text-sm text-muted-foreground space-y-1">
              <p>Membro desde: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-BR') : '-'}</p>
              {user?.referralCode && (
                <p>Codigo de indicacao: <span className="text-[#C9A962] font-mono">{user.referralCode}</span></p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
