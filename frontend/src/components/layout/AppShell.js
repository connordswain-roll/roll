import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { Dices, Scroll, BookMarked, LogOut, Sun, Moon, Palette, ShieldHalf, Plus, UsersRound, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const NavLink = ({ to, icon: Icon, label, active, testId }) => (
  <Link
    to={to}
    data-testid={testId}
    className={[
      'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150',
      active
        ? 'bg-accent/15 text-accent-foreground border border-accent/40'
        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
    ].join(' ')}
  >
    <Icon className="w-4 h-4" />
    <span className="hidden md:inline">{label}</span>
  </Link>
);

const AppShell = () => {
  const { user, logout } = useAuth();
  const { theme, cycle } = useTheme();
  const navigate = useNavigate();
  const loc = useLocation();

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-background relative z-10">
      <header className="sticky top-0 z-40 border-b bg-card/80 backdrop-blur-sm">
        <div className="max-w-[1500px] mx-auto px-4 md:px-6 py-3 flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 mr-2"
            data-testid="app-logo-link"
          >
            <div className="w-9 h-9 rounded-md grid place-items-center bg-[hsl(var(--statblock-header))] text-white">
              <Dices className="w-5 h-5" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-bold tracking-tight">
                Initiative
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">
                D&D 5e Companion
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 ml-2">
            <NavLink
              to="/"
              icon={ShieldHalf}
              label="Campaigns"
              active={loc.pathname === '/' || loc.pathname.startsWith('/campaigns')}
              testId="nav-campaigns"
            />
            <NavLink
              to="/spells"
              icon={Sparkles}
              label="Spells"
              active={loc.pathname === '/spells'}
              testId="nav-spells"
            />
            <NavLink
              to="/join"
              icon={UsersRound}
              label="Join"
              active={loc.pathname === '/join'}
              testId="nav-join"
            />
          </nav>

          <div className="flex-1" />

          <TooltipProvider delayDuration={250}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={cycle}
                  data-testid="theme-toggle"
                  aria-label="Cycle theme"
                >
                  {theme === 'theme-dark' && <Moon className="w-4 h-4" />}
                  {theme === 'theme-light' && <Sun className="w-4 h-4" />}
                  {theme === 'theme-parchment' && <Palette className="w-4 h-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Theme: {theme.replace('theme-', '')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/50"
                data-testid="user-menu-trigger"
              >
                <Avatar className="w-8 h-8">
                  {user?.picture && <AvatarImage src={user.picture} />}
                  <AvatarFallback className="bg-accent/20 text-foreground text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:flex flex-col leading-tight items-start">
                  <span className="text-sm font-medium">{user?.name}</span>
                  <span className="text-[11px] text-muted-foreground capitalize">
                    {user?.default_role}
                  </span>
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[200px]">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                {user?.email}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 max-w-[1500px] w-full mx-auto px-4 md:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
};

export default AppShell;
