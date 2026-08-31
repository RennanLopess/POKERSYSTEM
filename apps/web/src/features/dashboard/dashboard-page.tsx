import { useQuery } from '@tanstack/react-query';
import { Activity, CircleDot, Database, Server, Trophy, Users, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface HealthResponse {
  status: 'ok' | 'degraded';
  timestamp: string;
  uptime: number;
  services: { database: 'up' | 'down'; redis: 'up' | 'down' };
}

/**
 * Painel inicial.
 *
 * Nesta fase mostra apenas o estado do sistema e a estrutura dos cartoes que
 * serao preenchidos com dados reais nas fases seguintes. Os indicadores em
 * branco estao marcados como tal, para nao passarem por numero verdadeiro.
 */
export function DashboardPage() {
  const user = useAuthStore((state) => state.user);

  const health = useQuery({
    queryKey: ['health'],
    queryFn: async () => (await api.get<HealthResponse>('/health')).data,
    refetchInterval: 30_000,
  });

  const greeting =
    new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting}, {user?.name.split(' ')[0]}.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ultimo acesso em {formatDateTime(user?.lastLoginAt)}.
        </p>
      </header>

      <section aria-labelledby="indicadores">
        <h2 id="indicadores" className="sr-only">
          Indicadores do dia
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricPlaceholder
            icon={Trophy}
            label="Torneios hoje"
            phase="Fase 3"
            description="Grade do dia, inscritos e status de cada torneio."
          />
          <MetricPlaceholder
            icon={CircleDot}
            label="Mesas de cash game"
            phase="Fase 4"
            description="Mesas abertas, jogadores sentados e fila de espera."
          />
          <MetricPlaceholder
            icon={Wallet}
            label="Movimento do dia"
            phase="Fase 2"
            description="Entradas, saidas e saldo dos caixas abertos."
          />
          <MetricPlaceholder
            icon={Users}
            label="Jogadores no clube"
            phase="Fase 2"
            description="Presenca do dia e comparacao com a media."
          />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-muted-foreground" />
              Movimentacao em tempo real
            </CardTitle>
            <CardDescription>
              Este espaco recebera o acompanhamento ao vivo de torneios, mesas e caixa, via
              WebSocket.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
              Disponivel a partir da Fase 3
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Server className="size-4 text-muted-foreground" />
              Estado do sistema
            </CardTitle>
            <CardDescription>Conexao com os servicos de infraestrutura.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {health.isLoading ? (
              <>
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </>
            ) : health.isError ? (
              <p className="text-sm text-destructive">Nao foi possivel consultar a API.</p>
            ) : (
              <>
                <ServiceRow
                  icon={Database}
                  label="Banco de dados"
                  up={health.data?.services.database === 'up'}
                />
                <ServiceRow icon={Server} label="Redis" up={health.data?.services.redis === 'up'} />
                <p className="pt-1 text-xs text-muted-foreground">
                  API ativa ha {formatUptime(health.data?.uptime ?? 0)}.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricPlaceholder({
  icon: Icon,
  label,
  phase,
  description,
}: {
  icon: typeof Trophy;
  label: string;
  phase: string;
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <Icon className="size-4 text-muted-foreground" />
          <Badge variant="secondary" className="text-[10px]">
            {phase}
          </Badge>
        </div>
        <CardTitle className="pt-1 text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="tabular text-2xl font-semibold text-muted-foreground/40">—</p>
        <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function ServiceRow({
  icon: Icon,
  label,
  up,
}: {
  icon: typeof Database;
  label: string;
  up: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="flex items-center gap-2 text-sm">
        <Icon className="size-4 text-muted-foreground" />
        {label}
      </span>
      <Badge variant={up ? 'success' : 'destructive'}>{up ? 'Conectado' : 'Indisponivel'}</Badge>
    </div>
  );
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  const hours = Math.floor(seconds / 3600);
  return `${hours}h ${Math.floor((seconds % 3600) / 60)} min`;
}
