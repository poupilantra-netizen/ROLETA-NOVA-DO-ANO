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
import carnivalBg from "@assets/gemini-image-2_a_lush_3D_render_of_awards_floating_in_the_sky__1776737542056.jpg";
import carnivalBgMobile from "@assets/gemini-image-2_a_lush_3d_render_of_a_vibrant_scene_with_scatte_1776734523504.jpg";
import logoImg from "@assets/ChatGPT_Image_20_de_abr._de_2026,_22_58_10_(1)_1776736728625.png";
import bonusBanner from "@assets/gemini-image-2_a_lush_3d_render_of_a_banner_with_a_vibrant_pal_1775772502636.jpg";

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
    <div className="fixed inset-0 overflow-y-auto overflow-x-hidden">
      {/* Background - Desktop */}
      <div 
        className="hidden md:block fixed inset-0 z-0"
        style={{
          backgroundImage: `url(${carnivalBg})`,
          backgroundSize: "contain",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      {/* Background - Mobile */}
      <div className="md:hidden fixed inset-0 z-0 overflow-hidden" style={{ backgroundColor: "#3a1505" }}>
        <img
          src={carnivalBgMobile}
          alt=""
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center top",
          }}
        />
      </div>
      {/* Overlay */}
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />

      <div className="relative z-10 min-h-full flex flex-col items-center justify-start px-4 py-8 lg:py-4 pb-16">
        {/* Layout container - stacked vertically */}
        <div className="w-full max-w-4xl flex flex-col items-center justify-center gap-3 lg:gap-2">
          
          {/* Main Card with Logo */}
          <Card className="w-full border-white/10 bg-black/85 backdrop-blur-md shadow-2xl animate-in fade-in slide-in-from-bottom-4 max-w-sm sm:max-w-md lg:max-w-lg duration-500 delay-200">
          {/* Logo inside card */}
          <div className="w-full flex justify-center pt-4 -mb-2">
            <img 
              src={logoImg} 
              alt="Roleta da Copa" 
              className="w-[200px] sm:w-[260px] lg:w-[320px] h-auto object-contain drop-shadow-2xl"
            />
          </div>
          <CardContent className="pt-4 pb-6 px-5 sm:px-8">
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

          {/* Banner */}
          <div className="w-full max-w-full sm:max-w-2xl lg:max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
            <div className="relative rounded-xl shadow-2xl shadow-yellow-500/20 border border-yellow-500/30">
              <img 
                src={bonusBanner} 
                alt="Bonificação Exclusiva" 
                className="w-full h-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Footer text */}
        <p className="text-white/40 text-xs text-center mt-6 px-4">
          Ao criar sua conta, você concorda com os termos de uso
        </p>
      </div>
    </div>
  );
}
