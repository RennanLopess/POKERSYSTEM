import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Copy, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import type { TwoFactorSetupResponse } from '@stackhouse/shared-types';
import { apiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { OtpInput } from './components/otp-input';

type Stage = 'qrcode' | 'recovery';

interface TwoFactorSetupProps {
  /** Chamado ao final, quando o cadastro parte do perfil de um usuario ja logado. */
  onFinished?: () => void;
}

/**
 * Cadastro do segundo fator.
 *
 * Fluxo em duas telas: escanear o QR Code e confirmar um codigo, depois guardar
 * os codigos de recuperacao. Os codigos aparecem uma unica vez — por isso o
 * botao de conclusao so libera depois que o usuario confirma que os salvou.
 */
export function TwoFactorSetup({ onFinished }: TwoFactorSetupProps) {
  const startSetup = useAuthStore((state) => state.startTwoFactorSetup);
  const confirmSetup = useAuthStore((state) => state.confirmTwoFactorSetup);
  const clearChallenge = useAuthStore((state) => state.clearChallenge);

  const [setup, setSetup] = useState<TwoFactorSetupResponse | null>(null);
  const [stage, setStage] = useState<Stage>('qrcode');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    startSetup()
      .then((data) => {
        if (active) setSetup(data);
      })
      .catch((caught) => {
        if (active) setLoadError(apiErrorMessage(caught, 'Nao foi possivel gerar o QR Code.'));
      });

    return () => {
      active = false;
    };
  }, [startSetup]);

  async function confirm(value: string) {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const { recoveryCodes: codes } = await confirmSetup(value);
      setRecoveryCodes(codes);
      setStage('recovery');
    } catch (caught) {
      setError(apiErrorMessage(caught, 'Codigo invalido.'));
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setCopied(true);
      setAcknowledged(true);
      toast.success('Codigos copiados.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Nao foi possivel copiar. Anote os codigos manualmente.');
    }
  }

  function finish() {
    onFinished?.();
    // No primeiro acesso o usuario ainda nao tem sessao: volta ao login e entra
    // com senha + o codigo que acabou de configurar.
    clearChallenge();
    toast.success('Segundo fator ativado. Entre novamente para continuar.');
  }

  if (stage === 'recovery') {
    return (
      <>
        <header className="mb-6">
          <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-success/15 text-success">
            <KeyRound className="size-5" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Guarde seus codigos</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Cada codigo serve uma unica vez e substitui o aplicativo se voce perder o celular.
          </p>
        </header>

        <Alert variant="warning" className="mb-5">
          <AlertCircle />
          <AlertDescription>
            Esta e a unica vez que eles serao exibidos. Depois de fechar, nao ha como recupera-los.
          </AlertDescription>
        </Alert>

        <ul className="tabular mb-5 grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-4 text-sm">
          {recoveryCodes.map((recoveryCode) => (
            <li key={recoveryCode} className="text-center font-medium tracking-wider">
              {recoveryCode}
            </li>
          ))}
        </ul>

        <div className="space-y-3">
          <Button variant="outline" className="w-full" onClick={() => void copyCodes()}>
            {copied ? <Check className="text-success" /> : <Copy />}
            {copied ? 'Copiados' : 'Copiar codigos'}
          </Button>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-0.5 size-4 rounded border-input accent-[hsl(var(--primary))]"
            />
            Guardei os codigos em um lugar seguro.
          </label>

          <Button className="w-full" size="lg" disabled={!acknowledged} onClick={finish}>
            Concluir
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="mb-6">
        <div className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">Ative o segundo fator</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Seu perfil de acesso exige verificacao em duas etapas. Escaneie o codigo abaixo com o
          Google Authenticator, Authy ou equivalente.
        </p>
      </header>

      {loadError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="mb-5 flex flex-col items-center gap-3">
            {setup ? (
              <img
                src={setup.qrCodeDataUrl}
                alt="QR Code para cadastro do segundo fator"
                className="size-[220px] rounded-lg border bg-white p-2"
              />
            ) : (
              <Skeleton className="size-[220px] rounded-lg" />
            )}

            <details className="w-full text-center text-xs text-muted-foreground">
              <summary className="cursor-pointer transition-colors hover:text-foreground">
                Nao consegue escanear?
              </summary>
              <p className="mt-2">Digite esta chave no aplicativo:</p>
              <code className="tabular mt-1 block break-all rounded bg-muted px-2 py-1.5 text-[11px] tracking-wider">
                {setup?.secret ?? '···'}
              </code>
            </details>
          </div>

          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void confirm(code);
            }}
          >
            {error && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium">Confirme com o codigo gerado</p>
              <OtpInput
                value={code}
                onChange={setCode}
                onComplete={(value) => void confirm(value)}
                disabled={!setup || submitting}
                invalid={Boolean(error)}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={submitting}
              disabled={!setup || code.length < 6}
            >
              Ativar segundo fator
            </Button>
          </form>
        </>
      )}

      {!onFinished && (
        <button
          type="button"
          onClick={clearChallenge}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Voltar ao login
        </button>
      )}
    </>
  );
}
