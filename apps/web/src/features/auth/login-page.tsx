import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { Logo } from '@/components/brand/logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OtpInput } from './components/otp-input';
import { TwoFactorSetup } from './two-factor-setup';

/**
 * Tela de entrada do painel.
 *
 * O login tem ate tres etapas, e a etapa corrente e derivada do estado do store
 * (`challenge`), nunca de uma navegacao: recarregar a pagina no meio do processo
 * volta para o inicio, que e o comportamento seguro.
 */
export function LoginPage() {
  const status = useAuthStore((state) => state.status);
  const challenge = useAuthStore((state) => state.challenge);

  if (status === 'authenticated') return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <BrandPanel />

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          {challenge?.mode === 'SETUP' ? (
            <TwoFactorSetup />
          ) : challenge?.mode === 'VERIFY' ? (
            <TwoFactorStep />
          ) : (
            <CredentialsStep />
          )}
        </div>
      </main>
    </div>
  );
}

// ── Lateral de marca ─────────────────────────────────────────────────────────

function BrandPanel() {
  return (
    <aside className="felt-surface relative hidden flex-col justify-between border-r p-12 text-felt-foreground lg:flex lg:w-[46%] xl:w-[42%]">
      <Logo />

      <div className="max-w-md space-y-4">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">
          O clube inteiro
          <br />
          em um sistema so.
        </h1>
        <p className="text-base text-felt-foreground/70">
          Torneios, cash game, bar, financeiro e jogadores — operados no mesmo lugar, com o extrato
          de cada jogador sempre batendo.
        </p>
      </div>

      <p className="text-xs text-felt-foreground/50">
        StackHouse · Sistema de gestao para clube de poquer presencial
      </p>
    </aside>
  );
}

// ── Etapa 1: credenciais ─────────────────────────────────────────────────────

function CredentialsStep() {
  const login = useAuthStore((state) => state.login);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await login(identifier, password);
      if (result === 'AUTHENTICATED') toast.success('Bem-vindo de volta.');
    } catch (caught) {
      setError(apiErrorMessage(caught, 'Nao foi possivel entrar. Tente novamente.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="mb-8">
        <Logo className="mb-8 lg:hidden" />
        <h2 className="text-2xl font-semibold tracking-tight">Entrar no painel</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Use as credenciais fornecidas pela administracao do clube.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="identifier">E-mail ou usuario</Label>
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            autoFocus
            required
            invalid={Boolean(error)}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="voce@clube.com.br"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              invalid={Boolean(error)}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={submitting}
          disabled={!identifier || !password}
        >
          Entrar
        </Button>
      </form>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Esqueceu a senha? Procure um administrador do clube para redefinir o acesso.
      </p>
    </>
  );
}

// ── Etapa 2: codigo do segundo fator ─────────────────────────────────────────

function TwoFactorStep() {
  const submitCode = useAuthStore((state) => state.submitTwoFactorCode);
  const clearChallenge = useAuthStore((state) => state.clearChallenge);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);

  async function submit(value: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      await submitCode(value);
      toast.success('Verificacao concluida.');
    } catch (caught) {
      setError(apiErrorMessage(caught, 'Codigo invalido.'));
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="mb-8">
        <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">Verificacao em duas etapas</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {useRecovery
            ? 'Informe um dos codigos de recuperacao guardados no cadastro do 2FA.'
            : 'Digite o codigo de 6 digitos exibido no seu aplicativo autenticador.'}
        </p>
      </header>

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(code);
        }}
      >
        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {useRecovery ? (
          <div className="space-y-2">
            <Label htmlFor="recovery">Codigo de recuperacao</Label>
            <Input
              id="recovery"
              autoFocus
              autoComplete="off"
              placeholder="XXXX-XXXX"
              invalid={Boolean(error)}
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              className="tabular text-center text-lg tracking-widest"
            />
          </div>
        ) : (
          <OtpInput
            autoFocus
            value={code}
            onChange={setCode}
            onComplete={(value) => void submit(value)}
            disabled={submitting}
            invalid={Boolean(error)}
          />
        )}

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={submitting}
          disabled={useRecovery ? code.length < 8 : code.length < 6}
        >
          Verificar
        </Button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={clearChallenge}
          className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Voltar
        </button>
        <button
          type="button"
          onClick={() => {
            setUseRecovery((current) => !current);
            setCode('');
            setError(null);
          }}
          className="text-primary transition-opacity hover:opacity-80"
        >
          {useRecovery ? 'Usar o aplicativo' : 'Perdi o acesso ao aplicativo'}
        </button>
      </div>
    </>
  );
}
