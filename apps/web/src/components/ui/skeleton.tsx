import { cn } from '@/lib/utils';

/** Placeholder de carregamento. Mantem o layout estavel enquanto os dados chegam. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} {...props} />;
}
