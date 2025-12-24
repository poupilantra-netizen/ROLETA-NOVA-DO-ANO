import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Users, 
  TrendingUp, 
  Copy, 
  Check, 
  ArrowLeft,
  Link as LinkIcon,
  UserPlus,
  Percent,
  DollarSign,
  Loader2
} from "lucide-react";
import { Link } from "wouter";

interface ManagerStats {
  manager: {
    id: number;
    username: string;
    referralCode: string;
    managerCommission: number;
    balanceAffiliate: number;
  };
  affiliates: Array<{
    id: number;
    username: string;
    phone: string;
    email: string | null;
    referralCode: string;
    affiliateCommission: number;
    balanceAffiliate: number;
    referredCount: number;
    totalEarnings: number;
    createdAt: string;
  }>;
  potentialAffiliates: Array<{
    id: number;
    username: string;
    phone: string;
    email: string | null;
    createdAt: string;
  }>;
  stats: {
    totalAffiliates: number;
    totalEarnings: number;
    totalDistributed: number;
  };
}

interface InviteLinkData {
  referralCode: string;
  inviteLink: string;
}

export default function ManagerPanel() {
  const { data: user, isLoading: userLoading } = useUser();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [promoteDialog, setPromoteDialog] = useState<{ open: boolean; userId: number; username: string }>({ open: false, userId: 0, username: "" });
  const [promoteCommission, setPromoteCommission] = useState(50);
  const [editDialog, setEditDialog] = useState<{ open: boolean; affiliateId: number; username: string; currentCommission: number }>({ open: false, affiliateId: 0, username: "", currentCommission: 0 });
  const [newCommission, setNewCommission] = useState(50);

  const { data: stats, isLoading: statsLoading } = useQuery<ManagerStats>({
    queryKey: ["/api/manager/stats"],
    enabled: !!user && user.role === "manager",
  });

  const { data: inviteLink } = useQuery<InviteLinkData>({
    queryKey: ["/api/manager/invite-link"],
    enabled: !!user && user.role === "manager",
  });

  const promoteMutation = useMutation({
    mutationFn: async ({ userId, commission }: { userId: number; commission: number }) => {
      const response = await apiRequest("POST", `/api/manager/promote-affiliate/${userId}`, { commission });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Usuario promovido a afiliado!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/manager/stats"] });
      setPromoteDialog({ open: false, userId: 0, username: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao promover usuario",
        variant: "destructive",
      });
    },
  });

  const updateCommissionMutation = useMutation({
    mutationFn: async ({ affiliateId, commission }: { affiliateId: number; commission: number }) => {
      const response = await apiRequest("PUT", `/api/manager/update-affiliate-commission/${affiliateId}`, { commission });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Comissao atualizada!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/manager/stats"] });
      setEditDialog({ open: false, affiliateId: 0, username: "", currentCommission: 0 });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar comissao",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({
      title: "Copiado!",
      description: "Link de convite copiado para area de transferencia",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  if (userLoading || statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== "manager") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Acesso Restrito</CardTitle>
            <CardDescription>
              Esta pagina e exclusiva para gerentes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard">
              <Button className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar ao Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatMoney = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Painel do Gerente</h1>
            <p className="text-sm text-muted-foreground">
              Gerencie sua equipe de afiliados
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Afiliados</p>
                  <p className="text-2xl font-bold" data-testid="text-total-affiliates">
                    {stats?.stats.totalAffiliates || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-green-500/10">
                  <DollarSign className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Meus Ganhos</p>
                  <p className="text-2xl font-bold text-green-500" data-testid="text-total-earnings">
                    {formatMoney(stats?.stats.totalEarnings || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-blue-500/10">
                  <TrendingUp className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Distribuido</p>
                  <p className="text-2xl font-bold text-blue-500" data-testid="text-total-distributed">
                    {formatMoney(stats?.stats.totalDistributed || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5" />
              Link de Convite
            </CardTitle>
            <CardDescription>
              Compartilhe este link para convidar novos usuarios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Input
                value={inviteLink?.inviteLink || "Carregando..."}
                readOnly
                className="font-mono text-sm"
                data-testid="input-invite-link"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => inviteLink?.inviteLink && copyToClipboard(inviteLink.inviteLink)}
                data-testid="button-copy-link"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="outline">
                Codigo: {stats?.manager.referralCode}
              </Badge>
              <Badge variant="secondary">
                Comissao: {stats?.manager.managerCommission}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        {stats?.potentialAffiliates && stats.potentialAffiliates.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Usuarios Convidados (Nao Promovidos)
              </CardTitle>
              <CardDescription>
                Usuarios que voce convidou e podem ser promovidos a afiliados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead className="text-right">Acao</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.potentialAffiliates.map((potential) => (
                    <TableRow key={potential.id}>
                      <TableCell className="font-medium">{potential.username}</TableCell>
                      <TableCell>{potential.phone}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => {
                            setPromoteCommission(50);
                            setPromoteDialog({ open: true, userId: potential.id, username: potential.username });
                          }}
                          data-testid={`button-promote-${potential.id}`}
                        >
                          <UserPlus className="h-4 w-4 mr-1" />
                          Promover
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Meus Afiliados
            </CardTitle>
            <CardDescription>
              Lista de afiliados sob sua gestao
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats?.affiliates && stats.affiliates.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Comissao</TableHead>
                    <TableHead>Indicados</TableHead>
                    <TableHead>Ganhos</TableHead>
                    <TableHead className="text-right">Acao</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.affiliates.map((affiliate) => (
                    <TableRow key={affiliate.id}>
                      <TableCell className="font-medium">{affiliate.username}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{affiliate.affiliateCommission}%</Badge>
                      </TableCell>
                      <TableCell>{affiliate.referredCount}</TableCell>
                      <TableCell className="text-green-500">
                        {formatMoney(affiliate.totalEarnings)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setNewCommission(affiliate.affiliateCommission);
                            setEditDialog({
                              open: true,
                              affiliateId: affiliate.id,
                              username: affiliate.username,
                              currentCommission: affiliate.affiliateCommission,
                            });
                          }}
                          data-testid={`button-edit-${affiliate.id}`}
                        >
                          <Percent className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Voce ainda nao tem afiliados.</p>
                <p className="text-sm">Convide usuarios e promova-os para comecar!</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={promoteDialog.open} onOpenChange={(open) => setPromoteDialog({ ...promoteDialog, open })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Promover a Afiliado</DialogTitle>
              <DialogDescription>
                Defina a porcentagem de comissao que {promoteDialog.username} recebera dos seus depositos.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="text-sm font-medium">Comissao (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                value={promoteCommission}
                onChange={(e) => setPromoteCommission(parseInt(e.target.value) || 0)}
                className="mt-1"
                data-testid="input-promote-commission"
              />
              <p className="text-sm text-muted-foreground mt-2">
                Esta e a porcentagem da sua comissao ({stats?.manager.managerCommission}%) que sera repassada ao afiliado.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPromoteDialog({ open: false, userId: 0, username: "" })}>
                Cancelar
              </Button>
              <Button
                onClick={() => promoteMutation.mutate({ userId: promoteDialog.userId, commission: promoteCommission })}
                disabled={promoteMutation.isPending}
                data-testid="button-confirm-promote"
              >
                {promoteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Promover"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Comissao</DialogTitle>
              <DialogDescription>
                Altere a porcentagem de comissao de {editDialog.username}.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label className="text-sm font-medium">Nova Comissao (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                value={newCommission}
                onChange={(e) => setNewCommission(parseInt(e.target.value) || 0)}
                className="mt-1"
                data-testid="input-new-commission"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialog({ open: false, affiliateId: 0, username: "", currentCommission: 0 })}>
                Cancelar
              </Button>
              <Button
                onClick={() => updateCommissionMutation.mutate({ affiliateId: editDialog.affiliateId, commission: newCommission })}
                disabled={updateCommissionMutation.isPending}
                data-testid="button-confirm-edit"
              >
                {updateCommissionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Salvar"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
