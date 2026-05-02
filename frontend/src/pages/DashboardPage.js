import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Users, Crown, Eye, ArrowRight, Sparkles, ScrollText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { campaigns as campaignsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const RoleBadge = ({ role, isOwner }) => {
  const map = {
    dm: { label: 'DM', icon: Crown, classes: 'bg-[hsl(var(--brand-wine)/0.18)] text-foreground border-[hsl(var(--brand-wine)/0.5)]' },
    player: { label: 'Player', icon: Users, classes: 'bg-accent/15 text-foreground border-accent/40' },
    observer: { label: 'Observer', icon: Eye, classes: 'bg-muted/50 text-muted-foreground border-border' },
  };
  const r = map[role] || map.player;
  const Icon = r.icon;
  return (
    <Badge className={`${r.classes} font-ui font-semibold`} variant="outline">
      <Icon className="w-3 h-3 mr-1" />
      {r.label}
      {isOwner && ' (Owner)'}
    </Badge>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    campaignsApi.list().then((r) => {
      if (!mounted) return;
      setList(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { mounted = false; };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Hero */}
      <div
        className="relative rounded-2xl border bg-card overflow-hidden"
        data-testid="dashboard-hero"
      >
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none opacity-90"
          style={{
            background:
              'radial-gradient(800px circle at 15% 0%, hsl(var(--brand-wine) / 0.30), transparent 50%), radial-gradient(700px circle at 90% 0%, hsl(var(--brand-gold) / 0.18), transparent 55%)',
          }}
        />
        <div className="relative px-6 md:px-10 py-8 md:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.18em] text-accent-foreground/80 font-ui font-semibold mb-2">
              Welcome back, {user?.name?.split(' ')[0]}
            </p>
            <h1 className="font-display text-3xl md:text-5xl tracking-tight">
              Roll for initiative.
            </h1>
            <p className="text-muted-foreground mt-3 max-w-xl">
              Run combat, manage characters, generate NPCs and track loot — all in one
              live-synced workspace. Every change reaches your players in real time.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <Button asChild data-testid="new-campaign-button">
                <Link to="/campaigns/new">
                  <Plus className="w-4 h-4 mr-1" /> New campaign
                </Link>
              </Button>
              <Button asChild variant="outline" data-testid="join-campaign-button">
                <Link to="/join">Join with code</Link>
              </Button>
              <Button asChild variant="ghost" data-testid="browse-spells-button">
                <Link to="/spells">
                  <Sparkles className="w-4 h-4 mr-1" /> Spell library
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Campaigns */}
      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display text-2xl tracking-tight">Your campaigns</h2>
          <span className="text-xs text-muted-foreground font-mono">
            {list.length} campaign{list.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-xl border skeleton-shimmer" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div
            className="rounded-xl border bg-card p-8 md:p-12 text-center"
            data-testid="empty-state"
          >
            <div className="mx-auto w-14 h-14 rounded-full bg-accent/15 grid place-items-center mb-4">
              <ScrollText className="w-6 h-6 text-accent" />
            </div>
            <h3 className="font-display text-xl mb-2">No campaigns yet</h3>
            <p className="text-muted-foreground mb-5 max-w-md mx-auto">
              Create your first campaign to start running sessions, or join an existing
              campaign with an invite code from your DM.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button asChild data-testid="empty-state-primary-cta">
                <Link to="/campaigns/new">
                  <Plus className="w-4 h-4 mr-1" /> Create campaign
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/join">Join with code</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {list.map((c) => (
              <Card
                key={c.id}
                data-testid="campaign-card"
                className="hover:border-accent/50 transition-colors duration-150 group cursor-pointer"
                onClick={() => navigate(`/campaigns/${c.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle
                      className="font-display text-xl tracking-tight leading-tight"
                      data-testid="campaign-card-name"
                    >
                      {c.name}
                    </CardTitle>
                    <RoleBadge
                      role={c.owner_id === user?.user_id ? 'dm' : 'player'}
                      isOwner={c.owner_id === user?.user_id}
                    />
                  </div>
                  <CardDescription className="font-body line-clamp-2 min-h-[2.5em]">
                    {c.description || 'No description.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                      <span>SRD {c.srd_version}</span>
                      <span>•</span>
                      <span data-testid="campaign-invite-code">{c.invite_code}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => { e.stopPropagation(); navigate(`/campaigns/${c.id}`); }}
                      data-testid="campaign-open-link"
                    >
                      Open <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
