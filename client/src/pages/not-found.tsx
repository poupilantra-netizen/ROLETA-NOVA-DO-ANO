import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <AlertTriangle className="h-24 w-24 text-primary animate-pulse" />
        </div>
        <h1 className="text-4xl font-display font-bold gold-gradient-text">
          404 - Página Não Encontrada
        </h1>
        <p className="text-muted-foreground text-lg">
          Parece que você girou a roleta forte demais e saiu do mapa.
        </p>
        <Link href="/dashboard">
          <Button size="lg" variant="secondary">
            Voltar para o Jogo
          </Button>
        </Link>
      </div>
    </div>
  );
}
