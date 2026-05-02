import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dices, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('player');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register({ email, password, name, default_role: role });
      toast.success('Welcome to Initiative!');
      navigate('/');
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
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
              <CardTitle className="font-display tracking-tight">Create account</CardTitle>
              <CardDescription>
                Roll for initiative on a new adventure.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4" data-testid="register-form">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Display name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Strahd, the Wise"
                    required
                    data-testid="register-name-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    data-testid="register-email-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={4}
                    required
                    data-testid="register-password-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Default role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger data-testid="register-role-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dm">Dungeon Master</SelectItem>
                      <SelectItem value="player">Player</SelectItem>
                      <SelectItem value="observer">Observer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitting}
                  data-testid="register-submit-button"
                >
                  {submitting ? 'Creating…' : 'Create account'}
                  {!submitting && <ChevronRight className="w-4 h-4 ml-1" />}
                </Button>
              </form>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="text-foreground font-medium underline-offset-2 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
