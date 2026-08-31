import * as React from 'react';
import { cn } from '@/lib/utils';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Chamado quando os 6 digitos sao preenchidos (envia sem exigir clique). */
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}

const LENGTH = 6;

/**
 * Campo de codigo de 6 digitos.
 *
 * Detalhes que importam na operacao do clube: colar o codigo inteiro funciona,
 * backspace anda para tras, e o envio acontece sozinho ao completar — o caixa
 * digita o codigo com uma mao so, sem procurar o botao.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  autoFocus,
}: OtpInputProps) {
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = value.padEnd(LENGTH, ' ').slice(0, LENGTH).split('');

  const emit = (next: string) => {
    onChange(next);
    if (next.length === LENGTH) onComplete?.(next);
  };

  const handleChange = (index: number, raw: string) => {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return;

    // Colar o codigo inteiro em qualquer posicao preenche tudo.
    if (typed.length > 1) {
      const next = typed.slice(0, LENGTH);
      emit(next);
      refs.current[Math.min(next.length, LENGTH - 1)]?.focus();
      return;
    }

    const chars = value.padEnd(LENGTH, ' ').split('');
    chars[index] = typed;
    const next = chars.join('').replace(/\s+$/, '').trimEnd();

    emit(next);
    if (index < LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const chars = value.padEnd(LENGTH, ' ').split('');

      if (chars[index] !== ' ' && chars[index] !== undefined) {
        chars[index] = ' ';
      } else if (index > 0) {
        chars[index - 1] = ' ';
        refs.current[index - 1]?.focus();
      }

      onChange(chars.join('').trimEnd());
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (event.key === 'ArrowRight' && index < LENGTH - 1) refs.current[index + 1]?.focus();
  };

  return (
    <div className="flex gap-2" role="group" aria-label="Codigo de verificacao de 6 digitos">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={LENGTH}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digito ${index + 1}`}
          aria-invalid={invalid || undefined}
          value={digit.trim()}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            'tabular h-14 w-full min-w-0 rounded-md border border-input bg-background text-center text-2xl font-semibold shadow-sm transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            'disabled:cursor-not-allowed disabled:opacity-50',
            invalid && 'border-destructive focus-visible:ring-destructive',
          )}
        />
      ))}
    </div>
  );
}
