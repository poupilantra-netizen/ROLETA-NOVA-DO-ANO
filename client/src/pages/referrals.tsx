import { Layout } from "@/components/layout";
import { useReferralStats } from "@/hooks/use-game";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Users, DollarSign, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ReferralsPage() {
  const { data: stats, isLoading } = useReferralStats();
  const { toast } = useToast();

  const referralLink = stats ? `${window.location.origin}/auth?ref=${stats.referralCode}` : "";

  const copyToClipboard = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    toast({ title: "Copiado!", description: "Link de indicação copiado." });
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

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl gold-gradient-text drop-shadow-lg">
            Programa de Indicação
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Convide amigos e ganhe R$ 5,00 para cada amigo que se cadastrar e fizer o primeiro depósito!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-card/50 border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total de Indicados
              </CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-white">{stats?.referralCount || 0}</div>
            </CardContent>
          </Card>
          <Card className="bg-card/50 border-white/10">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Ganhos Totais
              </CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-green-400">
                R$ {stats ? (stats.totalEarnings / 100).toFixed(2) : "0.00"}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card border-primary/20 shadow-[0_0_20px_rgba(255,215,0,0.05)]">
          <CardHeader>
            <CardTitle>Seu Link Exclusivo</CardTitle>
            <CardDescription>Compartilhe este link em suas redes sociais</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Input 
              value={referralLink} 
              readOnly 
              className="font-mono bg-background/50 border-primary/20 text-primary" 
            />
            <Button onClick={copyToClipboard} variant="secondary">
              <Copy className="w-4 h-4 mr-2" />
              Copiar
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
