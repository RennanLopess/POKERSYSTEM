import { cn } from '@/lib/utils';

interface LogoMarkProps {
  className?: string;
}

/**
 * Marca do StackHouse: uma pilha de fichas vista de lado, dentro de um contorno
 * que sugere o teto de uma casa — "a casa da pilha de fichas". Desenho proprio,
 * sem referencia a nenhuma marca existente.
 */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={cn('size-9', className)}
      role="img"
      aria-label="StackHouse"
    >
      <rect x="1" y="1" width="38" height="38" rx="11" className="fill-felt" />
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        className="stroke-primary/35"
        strokeWidth="1.5"
      />
      {/* Teto */}
      <path
        d="M8.5 17.5 20 8.5l11.5 9"
        className="stroke-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pilha de fichas */}
      <rect x="12" y="20.5" width="16" height="3.4" rx="1.7" className="fill-primary" />
      <rect x="13.6" y="25.2" width="12.8" height="3.4" rx="1.7" className="fill-primary/75" />
      <rect x="15.2" y="29.9" width="9.6" height="3.4" rx="1.7" className="fill-primary/50" />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  /** Oculta o nome, deixando apenas o simbolo (usado na sidebar recolhida). */
  markOnly?: boolean;
}

export function Logo({ className, markOnly = false }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      {!markOnly && (
        <div className="leading-tight">
          <span className="block text-base font-semibold tracking-tight">
            Stack<span className="text-primary">House</span>
          </span>
          <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Gestao do clube
          </span>
        </div>
      )}
    </div>
  );
}
