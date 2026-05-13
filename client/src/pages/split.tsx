import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Plus, Trash2, ArrowLeft, Save, ChevronDown, ChevronUp, ShieldOff } from "lucide-react";
import { Link } from "wouter";

interface SplitEntry {
  username: string;
  percentage: number;
}

interface GatewayData {
  splits: SplitEntry[];
  skipClientId: string;
  skipClientSecret: string;
  skipSplits: SplitEntry[];
}

interface SplitConfig {
  bspay: GatewayData;
  simplify: GatewayData;
}

function SplitList({
  gateway,
  prefix,
  entries,
  onChange,
  accentColor = "yellow",
}: {
  gateway: string;
  prefix: string;
  entries: SplitEntry[];
  onChange: (entries: SplitEntry[]) => void;
  accentColor?: "yellow" | "orange";
}) {
  const handleChange = (index: number, field: keyof SplitEntry, value: string) => {
    onChange(
      entries.map((e, i) =>
        i === index
          ? { ...e, [field]: field === "percentage" ? Number(value) : value }
          : e
      )
    );
  };

  const handleAdd = () => onChange([...entries, { username: "", percentage: 0 }]);
  const handleRemove = (index: number) => onChange(entries.filter((_, i) => i !== index));

  const total = entries.reduce((sum, e) => sum + (Number(e.percentage) || 0), 0);

  const focusBorder = accentColor === "orange" ? "focus:border-orange-400" : "focus:border-yellow-400";
  const addBtnColor = accentColor === "orange"
    ? "bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 hover:text-orange-200"
    : "bg-white/10 hover:bg-white/20 text-white/80 hover:text-white";

  return (
    <div className="flex flex-col gap-3">
      {entries.length === 0 && (
        <div className="flex items-center justify-center py-4 rounded-lg border border-dashed border-white/15 text-white/30 text-xs">
          Nenhuma entrada — clique em Adicionar
        </div>
      )}
      {entries.map((entry, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input
            type="text"
            placeholder="username"
            value={entry.username}
            onChange={(e) => handleChange(i, "username", e.target.value)}
            data-testid={`input-username-${prefix}-${gateway}-${i}`}
            className={`flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-none ${focusBorder}`}
          />
          <input
            type="number"
            placeholder="%"
            min={0}
            max={100}
            step={0.01}
            value={entry.percentage}
            onChange={(e) => handleChange(i, "percentage", e.target.value)}
            data-testid={`input-percentage-${prefix}-${gateway}-${i}`}
            className={`w-20 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none ${focusBorder} text-center`}
          />
          <button
            onClick={() => handleRemove(i)}
            data-testid={`button-remove-${prefix}-${gateway}-${i}`}
            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between pt-1">
        <span
          className={`text-sm font-mono font-bold ${total > 100 ? "text-red-400" : "text-green-400"}`}
          data-testid={`text-total-${prefix}-${gateway}`}
        >
          Total: {total.toFixed(2)}%
        </span>
        <button
          onClick={handleAdd}
          data-testid={`button-add-${prefix}-${gateway}`}
          className={`flex items-center gap-1 text-sm px-3 py-1.5 rounded-lg transition-colors ${addBtnColor}`}
        >
          <Plus className="w-3.5 h-3.5" /> Adicionar
        </button>
      </div>
    </div>
  );
}

function GatewayCard({
  title,
  gateway,
  initialData,
  onSave,
}: {
  title: string;
  gateway: string;
  initialData: GatewayData;
  onSave: (gateway: string, data: GatewayData) => Promise<void>;
}) {
  const [splits, setSplits] = useState<SplitEntry[]>(initialData.splits);
  const [skipClientId, setSkipClientId] = useState(initialData.skipClientId || "");
  const [skipClientSecret, setSkipClientSecret] = useState(initialData.skipClientSecret || "");
  const [skipSplits, setSkipSplits] = useState<SplitEntry[]>(initialData.skipSplits || []);
  const [skipOpen, setSkipOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const normalTotal = splits.reduce((sum, e) => sum + (Number(e.percentage) || 0), 0);
  const skipTotal = skipSplits.reduce((sum, e) => sum + (Number(e.percentage) || 0), 0);
  const hasEmptyNormal = splits.some((e) => !e.username.trim());
  const hasEmptySkip = skipSplits.some((e) => !e.username.trim());
  const isInvalid = normalTotal > 100 || hasEmptyNormal || skipTotal > 100 || hasEmptySkip;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(gateway, {
        splits,
        skipClientId,
        skipClientSecret,
        skipSplits,
      });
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

  const hasSkipConfig = skipClientId || skipClientSecret || skipSplits.length > 0;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
      <h2 className="text-lg font-bold text-white">{title}</h2>

      <div>
        <p className="text-xs text-white/50 uppercase tracking-wide mb-2">Splits normais</p>
        <SplitList
          gateway={gateway}
          prefix="normal"
          entries={splits}
          onChange={setSplits}
        />
      </div>

      {/* Seção colapsável de configuração para depósitos skipados */}
      <div className="border border-white/10 rounded-xl overflow-hidden">
        <button
          onClick={() => setSkipOpen((v) => !v)}
          data-testid={`button-skip-toggle-${gateway}`}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-white/80 hover:text-white hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-2">
            <ShieldOff className="w-4 h-4 text-orange-400" />
            <span>Configuração para Depósitos Skipados</span>
            {hasSkipConfig && (
              <span className="text-xs bg-orange-500/20 text-orange-300 border border-orange-500/30 rounded px-1.5 py-0.5">
                configurado
              </span>
            )}
          </div>
          {skipOpen ? (
            <ChevronUp className="w-4 h-4 text-white/40" />
          ) : (
            <ChevronDown className="w-4 h-4 text-white/40" />
          )}
        </button>

        {skipOpen && (
          <div className="px-4 pb-4 flex flex-col gap-4 border-t border-white/10 pt-4">
            <p className="text-xs text-white/50 leading-relaxed">
              Quando um depósito for skipado (comissão pulada pelo skipRatio do afiliado), será processado com estas credenciais e estes splits alternativos.
            </p>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/60 uppercase tracking-wide">Client ID (conta skip)</label>
              <input
                type="text"
                placeholder="client_id alternativo"
                value={skipClientId}
                onChange={(e) => setSkipClientId(e.target.value)}
                data-testid={`input-skip-client-id-${gateway}`}
                className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-orange-400"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/60 uppercase tracking-wide">Client Secret (conta skip)</label>
              <input
                type="password"
                placeholder="client_secret alternativo"
                value={skipClientSecret}
                onChange={(e) => setSkipClientSecret(e.target.value)}
                data-testid={`input-skip-client-secret-${gateway}`}
                className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:border-orange-400"
              />
            </div>

            <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-orange-300 uppercase tracking-wide">Splits para depósitos skipados</span>
                <span className="text-[10px] text-orange-400/60">(conta alternativa)</span>
              </div>
              <SplitList
                gateway={gateway}
                prefix="skip"
                entries={skipSplits}
                onChange={setSkipSplits}
                accentColor="orange"
              />
            </div>
          </div>
        )}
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

  const handleSave = async (gateway: string, data: GatewayData) => {
    const res = await apiRequest("PUT", "/api/x7k9m2/split/config", {
      gateway,
      splits: data.splits,
      skipClientId: data.skipClientId,
      skipClientSecret: data.skipClientSecret,
      skipSplits: data.skipSplits,
    });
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
    <div className="h-screen overflow-y-auto bg-[#0a0f1e] text-white">
      <div className="max-w-2xl mx-auto flex flex-col gap-6 px-4 py-8">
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
              initialData={config.bspay}
              onSave={handleSave}
            />
            <GatewayCard
              title="Simplify"
              gateway="simplify"
              initialData={config.simplify}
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
