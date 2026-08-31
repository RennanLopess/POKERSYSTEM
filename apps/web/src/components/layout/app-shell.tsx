import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, LogOut, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { STAFF_ROLE_LABELS } from '@stackhouse/shared-types';
import { cn, initials } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useTheme } from '@/providers/theme-provider';
import { Logo } from '@/components/brand/logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Permissao necessaria para o item aparecer no menu. */
  permission?: string;
}

/**
 * Navegacao do painel.
 *
 * Por enquanto so o Painel existe — os modulos de negocio entram aqui conforme
 * as proximas fases forem entregues. Cada item declara a permissao que o libera,
 * entao o menu ja nasce filtrado pelo acesso do funcionario.
 */
const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Painel', icon: LayoutDashboard, permission: 'dashboard:visualizar' },
];

export function AppShell() {
  const user = useAuthStore((state) => state.user);
  const can = useAuthStore((state) => state.can);

  const visibleItems = NAV_ITEMS.filter((item) => !item.permission || can(item.permission));

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-card/40 lg:flex">
        <div className="flex h-16 items-center border-b px-5">
          <Logo />
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Modulos do sistema">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )
              }
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t p-3">
          <p className="px-3 text-[11px] text-muted-foreground">
            {user?.groups[0]?.name ?? STAFF_ROLE_LABELS[user?.staffRole ?? 'CASHIER']}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Topbar() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { resolvedTheme, toggle } = useTheme();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b bg-card/40 px-4 lg:px-8">
      <div className="lg:hidden">
        <Logo markOnly />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={resolvedTheme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
        >
          {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2.5 rounded-md p-1 pr-2 transition-colors hover:bg-accent"
              aria-label="Menu do usuario"
            >
              <Avatar>
                {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                <AvatarFallback>{initials(user?.name ?? '?')}</AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium sm:block">{user?.name}</span>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="secondary">{STAFF_ROLE_LABELS[user?.staffRole ?? 'CASHIER']}</Badge>
                {user?.twoFactorEnabled ? (
                  <Badge variant="success" className="gap-1">
                    <ShieldCheck className="size-3" />
                    2FA ativo
                  </Badge>
                ) : (
                  <Badge variant="warning">2FA inativo</Badge>
                )}
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem disabled>
              <User />
              Meu perfil
              <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground">
                Fase 1
              </span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem destructive onSelect={() => void logout()}>
              <LogOut />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
