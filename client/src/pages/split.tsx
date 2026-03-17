import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Plus, Trash2, ArrowLeft, Save } from "lucide-react";
import { Link } from "wouter";

interface SplitEntry {
  username: string;
  percentage: number;
}

interface SplitConfig {
  bspay: SplitEntry[];
  simplify: SplitEntry[];
}

function GatewayCard({
  title,
  gateway,
  initialEntries,
  onSave,
}: {
  title: string;
  gateway: string;
  initialEntries: SplitEntry[];
  onSave: (gateway: string, splits: SplitEntry[]) => Promise<void>;
}) {
  const [entries, setEntries] = useState<SplitEntry[]>(initialEntries);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const total = entries.reduce((sum, e) => sum + (Number(e.percentage) || 0), 0);
  const hasEmpty = entries.some((e) => !e.username.trim());
  const isInvalid = total > 100 || hasEmpty;

  const handleChange = (index: number, field: keyof SplitEntry, value: string) => {
    setEntries((prev) =>
      prev.map((e, i) =>
        i === index
          ? { ...e, [field]: field === "percentage" ? Number(value) : value }
          : e
      )
    );
  };

  const handleAdd = () => {
    setEntries((prev) => [...prev, { username: "", percentage: 0 }]);
  };

  const handleRemove = (index: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(gateway, entries);
      toast({ title: "Salvo!", description: `Split ${title} atualizado.` });
    } catch (err: any) {
      toast({
        title: "Erro ao salvar",
        description: err.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
      <h2 className="text-lg font-bold text-white">{title}</h2>

      <div className="flex flex-col gap-3">
        {entries.map((entry, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input
              type="text"
              placeholder="username"
              value={entry.username}
              onChange={(e) => handleChange(i, "username", e.target.value)}
              data-testid={`input-username-${gateway}-${i}`}
              className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-yellow-400"
            />
            <input
              type="number"
              placeholder="%"
              min={0}
              max={100}
              step={0.01}
              value={entry.percentage}
              onChange={(e) => handleChange(i, "percentage", e.target.value)}
              data-testid={`input-percentage-${gateway}-${i}`}
              className="w-20 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-400 text-center"
            />
            <button
              onClick={() => handleRemove(i)}
              data-testid={`button-remove-${gateway}-${i}`}
              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span
          className={`text-sm font-mono font-bold ${total > 100 ? "text-red-400" : "text-green-400"}`}
          data-testid={`text-total-${gateway}`}
        >
          Total: {total.toFixed(2)}%
        </span>
        <button
          onClick={handleAdd}
          data-testid={`button-add-${gateway}`}
          className="flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Adicionar
        </button>
      </div>

      <button
        onClick={handleSave}
        disabled={isInvalid || saving}
        data-testid={`button-save-${gateway}`}
        className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl font-bold text-sm bg-yellow-500 hover:bg-yellow-400 text-black disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {saving ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        Salvar
      </button>
    </div>
  );
}

export default function SplitPage() {
  const [config, setConfig] = useState<SplitConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/x7k9m2/split/config", { credentials: "include" });
        if (res.status === 403) {
          setDenied(true);
          return;
        }
        const json = await res.json();
        if (json.success) {
          setConfig(json.data);
        } else {
          toast({ title: "Erro", description: json.message, variant: "destructive" });
        }
      } catch {
        toast({ title: "Erro de conexão", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (gateway: string, splits: SplitEntry[]) => {
    const res = await apiRequest("PUT", "/api/x7k9m2/split/config", { gateway, splits });
    if (!res.ok) {
      const json = await res.json();
      throw new Error(json.message || "Erro ao salvar");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1e]">
        <Loader2 className="w-10 h-10 animate-spin text-yellow-400" />
      </div>
    );
  }

  if (denied) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0f1e] gap-4">
        <div className="text-5xl">🚫</div>
        <h1 className="text-2xl font-bold text-red-400">Acesso Negado</h1>
        <p className="text-white/60 text-sm">Você não tem permissão para acessar esta página.</p>
        <Link href="/dashboard">
          <button className="mt-2 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors">
            <ArrowLeft className="w-4 h-4" /> Voltar
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white px-4 py-8">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        <div className="flex items-center gap-3 pb-2 border-b border-white/10">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-yellow-400">Split de Gateway</h1>
            <p className="text-white/50 text-sm mt-0.5">Gerencie a distribuição percentual por gateway de pagamento</p>
          </div>
        </div>

        {config && (
          <>
            <GatewayCard
              title="BSPay"
              gateway="bspay"
              initialEntries={config.bspay}
              onSave={handleSave}
            />
            <GatewayCard
              title="Simplify"
              gateway="simplify"
              initialEntries={config.simplify}
              onSave={handleSave}
            />
          </>
        )}

        <div className="pt-2">
          <Link href="/dashboard">
            <button
              data-testid="button-back-split"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-sm font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
