import { useState, useEffect } from "react";
import { useLogin, useRegister, useVerify2FA } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2, Gift, UserPlus, Sparkles, Shield } from "lucide-react";
import carnivalBg from "@assets/gemini-image-2_REFAÇA_ESSA_IMAGEM_IDENTICA_A_ESSA-1_1769795658630.jpg";
import carnivalBgMobile from "@assets/gemini-image-2_REFAÇA_ESSA_IMAGEM_IDENTICA_QUERO_ELA_IDENTICA__1769788160189.jpg";
import logoImg from "@assets/ChatGPT_Image_31_de_jan._de_2026,_18_11_23_(1)_1769894154374.png";
import bonusBanner from "@assets/gemini-image-2_Banner_promocional_estilo_cassino_premium_tema__1769894303192.jpg";

const loginSchema = z.object({
  username: z.string().min(1, "Digite seu nome de usuário"),
  password: z.string().min(1, "Digite sua senha"),
});

export default function AuthPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const refCode = urlParams.get("ref") || "";
  
  const [activeTab, setActiveTab] = useState(refCode ? "register" : "login");
  const [show2FAInput, setShow2FAInput] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  
  const { mutate: login, isPending: isLoginPending } = useLogin({
    onRequires2FA: () => setShow2FAInput(true),
  });
  const { mutate: register, isPending: isRegisterPending } = useRegister();
  const { mutate: verify2FA, isPending: isVerifying2FA } = useVerify2FA();

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const registerForm = useForm<z.infer<typeof insertUserSchema>>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { username: "", password: "", phone: "", referredBy: refCode },
  });
  
  useEffect(() => {
    if (refCode) {
      registerForm.setValue("referredBy", refCode);
    }
  }, [refCode]);

  function onLogin(data: z.infer<typeof loginSchema>) {
    login(data);
  }

  function onRegister(data: z.infer<typeof insertUserSchema>) {
    register(data);
  }

  const isInviteMode = !!refCode;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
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
      {/* Overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 lg:py-2 safe-area-inset min-h-screen lg:h-screen lg:overflow-hidden">
        {/* Layout container - stacked vertically */}
        <div className="w-full max-w-4xl flex flex-col items-center justify-center gap-3 lg:gap-2">
          
          {/* Banner */}
          <div className="w-full max-w-[95%] sm:max-w-sm lg:max-w-md animate-in fade-in slide-in-from-top-4 duration-500 delay-75">
            <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-yellow-500/20 border border-yellow-500/30">
              <img 
                src={bonusBanner} 
                alt="Bonificação Exclusiva" 
                className="w-full h-auto object-contain"
              />
            </div>
          </div>

          {/* Logo */}
          <div className="w-full max-w-[160px] sm:max-w-[200px] lg:max-w-[240px] animate-in fade-in slide-in-from-top-4 duration-500 delay-100 -mt-2">
            <img 
              src={logoImg} 
              alt="Bloquinho da Roleta" 
              className="w-full h-auto object-contain drop-shadow-2xl"
            />
          </div>

          {/* Main Card */}
          <Card className="w-full border-white/10 bg-card/35 backdrop-blur-sm shadow-2xl animate-in fade-in slide-in-from-bottom-4 max-w-xs sm:max-w-sm lg:max-w-md duration-500 delay-200">
          <CardContent className="pt-5 pb-5 px-4 sm:px-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-5 h-11">
                <TabsTrigger value="login" className="text-sm font-semibold">
                  Entrar
                </TabsTrigger>
                <TabsTrigger value="register" className="text-sm font-semibold">
                  <UserPlus className="w-4 h-4 mr-1.5" />
                  Cadastrar
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-0">
                {show2FAInput ? (
                  <div className="space-y-4">
                    <div className="text-center space-y-2">
                      <Shield className="w-12 h-12 mx-auto text-[#C9A962]" />
                      <h3 className="text-lg font-semibold">Verificacao 2FA</h3>
                      <p className="text-sm text-muted-foreground">
                        Digite o codigo do seu aplicativo autenticador
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="2faCode" className="text-sm">Codigo de 6 digitos</Label>
                      <Input
                        id="2faCode"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
                        placeholder="000000"
                        maxLength={8}
                        className="bg-background/50 h-11 text-center font-mono text-lg tracking-widest"
                        data-testid="input-2fa-code"
                      />
                      <p className="text-xs text-muted-foreground text-center">
                        Ou use um codigo de backup
                      </p>
                    </div>
                    <Button
                      type="button"
                      className="w-full h-12 text-base font-bold"
                      variant="casino"
                      disabled={isVerifying2FA || twoFactorCode.length < 6}
                      onClick={() => verify2FA(twoFactorCode)}
                      data-testid="button-verify-2fa"
                    >
                      {isVerifying2FA ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "VERIFICAR"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        setShow2FAInput(false);
                        setTwoFactorCode("");
                      }}
                      data-testid="button-back-to-login"
                    >
                      Voltar
                    </Button>
                  </div>
                ) : (
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Usuário</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="seu_usuario" 
                                {...field} 
                                className="bg-background/50 h-11 text-base" 
                                data-testid="input-login-username"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Senha</FormLabel>
                            <FormControl>
                              <Input 
                                type="password" 
                                placeholder="••••••••" 
                                {...field} 
                                className="bg-background/50 h-11 text-base" 
                                data-testid="input-login-password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full h-12 text-base font-bold" 
                        variant="casino" 
                        disabled={isLoginPending}
                        data-testid="button-login"
                      >
                        {isLoginPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "ACESSAR CONTA"}
                      </Button>
                    </form>
                  </Form>
                )}
              </TabsContent>

              <TabsContent value="register" className="mt-0">
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-3">
                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Escolha um usuário</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="usuario_top" 
                              {...field} 
                              className="bg-background/50 h-11 text-base" 
                              data-testid="input-register-username"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Senha</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder="••••••••" 
                              {...field} 
                              className="bg-background/50 h-11 text-base" 
                              data-testid="input-register-password"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">WhatsApp</FormLabel>
                          <FormControl>
                            <Input 
                              type="tel" 
                              placeholder="(11) 99999-9999" 
                              {...field} 
                              value={field.value || ''} 
                              className="bg-background/50 h-11 text-base" 
                              data-testid="input-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Referral Code Field - Highlighted when from invite */}
                    <FormField
                      control={registerForm.control}
                      name="referredBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className={`text-sm ${isInviteMode ? 'text-yellow-400' : ''}`}>
                            {isInviteMode ? 'Indicado por' : 'Código de Indicação'}
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="CODIGO123" 
                              {...field} 
                              value={field.value || ''} 
                              className={`h-11 text-base ${
                                isInviteMode 
                                  ? 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400 font-bold' 
                                  : 'bg-background/50'
                              }`}
                              readOnly={isInviteMode}
                              data-testid="input-referral-code"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-bold mt-2" 
                      variant="casino" 
                      disabled={isRegisterPending}
                      data-testid="button-register"
                    >
                      {isRegisterPending ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        <>
                          <UserPlus className="w-5 h-5 mr-2" />
                          CRIAR MINHA CONTA
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </TabsContent>
            </Tabs>
          </CardContent>
          </Card>
        </div>

        {/* Footer text */}
        <p className="text-white/40 text-xs text-center mt-6 px-4">
          Ao criar sua conta, você concorda com os termos de uso
        </p>
      </div>
    </div>
  );
}
