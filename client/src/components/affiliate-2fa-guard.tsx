import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { TwoFactorSetup } from "@/components/two-factor-setup";
import { Shield, Smartphone, UserCheck, CheckCircle2 } from "lucide-react";

interface Affiliate2FAGuardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STEPS = [
  {
    icon: Smartphone,
    title: "Baixe um aplicativo autenticador",
    desc: (
      <span>
        Instale o{" "}
        <a
          href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#C9A962] underline underline-offset-2"
        >
          Google Authenticator
        </a>{" "}
        ou o{" "}
        <a
          href="https://authy.com/download/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#C9A962] underline underline-offset-2"
        >
          Authy
        </a>{" "}
        no seu celular (Android ou iPhone).
      </span>
    ),
  },
  {
    icon: UserCheck,
    title: "Ative o 2FA no formulário abaixo",
    desc: (
      <span>
        Clique em <strong className="text-white">"Configurar 2FA"</strong>, escaneie o QR code com o app e confirme o código de 6 dígitos gerado.
      </span>
    ),
  },
  {
    icon: CheckCircle2,
    title: "Pronto! Seus saques ficam protegidos",
    desc: (
      <span>
        A cada saque você precisará informar o código do app. Assim, mesmo que alguém descubra sua senha, <strong className="text-white">não consegue sacar sem o seu celular.</strong>
      </span>
    ),
  },
];

export function Affiliate2FAGuard({ open, onOpenChange }: Affiliate2FAGuardProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#080f1e] border-[#C9A962]/30 text-white max-w-lg w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#C9A962] text-lg">
            <Shield className="w-5 h-5 shrink-0" />
            Proteja sua conta antes de sacar
          </DialogTitle>
          <DialogDescription className="text-white/60 text-sm leading-relaxed">
            Para garantir a segurança dos seus saques, o{" "}
            <strong className="text-white">2FA (autenticação em dois fatores)</strong> é obrigatório. Siga os passos abaixo:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 my-1">
          {STEPS.map((step, i) => (
            <div
              key={i}
              className="flex gap-3 bg-white/5 border border-white/10 rounded-lg p-3"
            >
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#C9A962]/20 flex items-center justify-center">
                <step.icon className="w-4 h-4 text-[#C9A962]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {i + 1}. {step.title}
                </p>
                <p className="text-xs text-white/60 mt-0.5 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-2">
          <TwoFactorSetup />
        </div>
      </DialogContent>
    </Dialog>
  );
}
