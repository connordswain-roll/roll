import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Dices, Mail, Lock, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    navigate('/', { replace: true });
    return null;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate(loc.state?.from?.pathname || '/');
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-background">
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{
          background:
            'radial-gradient(900px circle at 25% -10%, hsl(var(--brand-wine) / 0.32), transparent 55%), radial-gradient(700px circle at 90% 0%, hsl(var(--brand-gold) / 0.18), transparent 50%)',
        }}
      />
      <div className="relative z-10 min-h-screen grid place-items-center px-4">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-md grid place-items-center bg-[hsl(var(--statblock-header))] text-white">
              <Dices className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl tracking-tight">Initiative</h1>
              <p className="text-xs text-muted-foreground font-mono">
                D&amp;D 5e Session Companion
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="font-display tracking-tight">Sign in</CardTitle>
              <CardDescription>
                Welcome back, adventurer. Pick up where you left off.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="secondary"
                className="w-full mb-4"
                onClick={onGoogle}
                data-testid="google-login-button"
              >
                <svg className="w-4 h-4 mr-2" viewBox="0 0 48 48">
                  <path
                    fill="#FFC107"
                    d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
                  />
                  <path
                    fill="#FF3D00"
                    d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
                  />
                </svg>
                Continue with Google
              </Button>
              <div className="flex items-center gap-3 my-2">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground">or</span>
                <Separator className="flex-1" />
              </div>
              <form onSubmit={onSubmit} className="space-y-4" data-testid="login-form">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9"
                      placeholder="dm@test.com"
                      required
                      data-testid="login-email-input"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9"
                      placeholder="••••••••"
                      required
                      data-testid="login-password-input"
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitting}
                  data-testid="login-submit-button"
                >
                  {submitting ? 'Signing in…' : 'Sign in'}
                  {!submitting && <ChevronRight className="w-4 h-4 ml-1" />}
                </Button>
              </form>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                Don't have an account?{' '}
                <Link to="/register" className="text-foreground font-medium underline-offset-2 hover:underline">
                  Create one
                </Link>
              </p>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground text-center mt-6">
            Test accounts: <span className="font-mono">dm@test.com</span> /{' '}
            <span className="font-mono">player@test.com</span> &middot; pw{' '}
            <span className="font-mono">test1234</span>
          </p>
        </div>
      </div>
    </div>
  );
}
