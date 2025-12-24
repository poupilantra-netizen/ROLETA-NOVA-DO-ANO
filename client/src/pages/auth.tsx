import { useState, useEffect } from "react";
import { useLogin, useRegister } from "@/hooks/use-auth";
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
import { Loader2, Gift, UserPlus, Sparkles } from "lucide-react";
import mobileBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766472237647.jpg";
import desktopBg from "@assets/gemini-image-2_Create_a_premium_mobile_app_background_with_a_b_1766473556548.jpg";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function AuthPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const refCode = urlParams.get("ref") || "";
  
  const [activeTab, setActiveTab] = useState(refCode ? "register" : "login");
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const { mutate: register, isPending: isRegisterPending } = useRegister();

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
      {/* Mobile background */}
      <div 
        className="fixed inset-0 md:hidden"
        style={{
          backgroundImage: `url(${mobileBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Desktop background */}
      <div 
        className="fixed inset-0 hidden md:block"
        style={{
          backgroundImage: `url(${desktopBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/80" />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 safe-area-inset">
        {/* Logo/Branding */}
        <div className="text-center mb-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-black gold-gradient-text drop-shadow-xl">
            ROLETA 2026
          </h1>
          {isInviteMode ? (
            <div className="mt-3 flex items-center justify-center gap-2">
              <Gift className="w-5 h-5 text-yellow-400" />
              <p className="text-yellow-400 font-semibold text-sm sm:text-base">
                Convite Especial
              </p>
              <Gift className="w-5 h-5 text-yellow-400" />
            </div>
          ) : (
            <p className="text-muted-foreground text-sm sm:text-base mt-2">
              Sua sorte começa agora
            </p>
          )}
        </div>

        {/* Invite Banner (when coming from referral) */}
        {isInviteMode && (
          <div className="w-full max-w-sm mb-4 animate-in fade-in slide-in-from-top-2 duration-500 delay-100">
            <div className="bg-gradient-to-r from-yellow-500/20 via-yellow-400/30 to-yellow-500/20 border border-yellow-500/40 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-yellow-400" />
                <span className="text-yellow-400 font-bold text-sm">Você foi convidado!</span>
                <Sparkles className="w-4 h-4 text-yellow-400" />
              </div>
              <p className="text-white/80 text-xs">
                Crie sua conta e comece a jogar agora
              </p>
            </div>
          </div>
        )}

        {/* Main Card */}
        <Card className="w-full max-w-sm border-white/10 bg-card/95 backdrop-blur-md shadow-2xl animate-in fade-in zoom-in-95 duration-500 delay-200">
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

        {/* Footer text */}
        <p className="text-white/40 text-xs text-center mt-6 px-4">
          Ao criar sua conta, você concorda com os termos de uso
        </p>
      </div>
    </div>
  );
}
