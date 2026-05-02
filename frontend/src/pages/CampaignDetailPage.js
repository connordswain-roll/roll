import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Copy, Plus, Trash2, Crown, Users as UsersIcon, Eye, Sparkles, BookOpen, ScrollText, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { campaigns as campaignsApi, sessions as sessionsApi, characters as charsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const RoleIcon = ({ role }) => {
  if (role === 'dm') return <Crown className="w-3 h-3" />;
  if (role === 'observer') return <Eye className="w-3 h-3" />;
  return <UsersIcon className="w-3 h-3" />;
};

export default function CampaignDetailPage() {
  const { campaignId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [members, setMembers] = useState([]);
  const [sessionList, setSessionList] = useState([]);
  const [chars, setChars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [createSessionOpen, setCreateSessionOpen] = useState(false);

  const refreshAll = async () => {
    const [cRes, mRes, sRes, charRes] = await Promise.all([
      campaignsApi.get(campaignId),
      campaignsApi.members(campaignId),
      sessionsApi.list(campaignId),
      charsApi.listByCampaign(campaignId),
    ]);
    setCampaign(cRes.data);
    setMembers(mRes.data);
    setSessionList(sRes.data);
    setChars(charRes.data);
    setLoading(false);
  };

  useEffect(() => {
    refreshAll().catch(() => setLoading(false));
    // eslint-disable-next-line
  }, [campaignId]);

  const myRole = members.find((m) => m.user_id === user?.user_id)?.role;
  const isDm = myRole === 'dm';

  const onCreateSession = async () => {
    if (!newSessionTitle.trim()) return;
    try {
      const r = await sessionsApi.create(campaignId, { title: newSessionTitle.trim() });
      toast.success(`Session ${r.data.session_number} created`);
      setCreateSessionOpen(false);
      setNewSessionTitle('');
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed');
    }
  };

  const onCopyInvite = () => {
    if (!campaign) return;
    navigator.clipboard.writeText(campaign.invite_code);
    toast.success('Invite code copied!');
  };

  const onChangeRole = async (uid, newRole) => {
    try {
      await campaignsApi.updateMemberRole(campaignId, uid, newRole);
      toast.success('Role updated');
      refreshAll();
    } catch (err) {
      toast.error('Failed');
    }
  };

  const onRemoveMember = async (uid) => {
    try {
      await campaignsApi.removeMember(campaignId, uid);
      toast.success('Member removed');
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed');
    }
  };

  if (loading) {
    return <div className="h-40 rounded-xl border skeleton-shimmer" />;
  }
  if (!campaign) {
    return <div className="text-muted-foreground">Campaign not found.</div>;
  }

  return (
    <div className="space-y-6" data-testid="campaign-detail-page">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/')}
        data-testid="back-to-dashboard"
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> All campaigns
      </Button>

      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold mb-1">
            Campaign
          </p>
          <h1
            className="font-display text-3xl md:text-4xl tracking-tight"
            data-testid="campaign-title"
          >
            {campaign.name}
          </h1>
          {campaign.description && (
            <p className="font-body text-muted-foreground mt-2 max-w-2xl">
              {campaign.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 mt-3 text-xs font-mono text-muted-foreground">
            <span>SRD {campaign.srd_version}</span>
            <span>•</span>
            <span>{members.length} member{members.length !== 1 ? 's' : ''}</span>
            <span>•</span>
            <span>{sessionList.length} session{sessionList.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center gap-2 rounded-md border px-3 py-2 bg-card">
            <span className="text-xs text-muted-foreground">Invite</span>
            <span className="font-mono font-semibold" data-testid="campaign-invite-code-display">
              {campaign.invite_code}
            </span>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={onCopyInvite}
              data-testid="copy-invite-code"
            >
              <Copy className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions" data-testid="tab-sessions">
            <ScrollText className="w-4 h-4 mr-1" />Sessions
          </TabsTrigger>
          <TabsTrigger value="members" data-testid="tab-members">
            <UsersIcon className="w-4 h-4 mr-1" />Members
          </TabsTrigger>
          <TabsTrigger value="characters" data-testid="tab-characters">
            <BookOpen className="w-4 h-4 mr-1" />Characters
          </TabsTrigger>
          {isDm && (
            <>
              <TabsTrigger value="npcs" data-testid="tab-npcs">
                <Sparkles className="w-4 h-4 mr-1" />NPCs
              </TabsTrigger>
              <TabsTrigger value="monsters" data-testid="tab-monsters">
                Monsters
              </TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="sessions" className="mt-4 space-y-3">
          {isDm && (
            <Dialog open={createSessionOpen} onOpenChange={setCreateSessionOpen}>
              <DialogTrigger asChild>
                <Button data-testid="create-session-button">
                  <Plus className="w-4 h-4 mr-1" /> New session
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create session</DialogTitle>
                  <DialogDescription>Players will see this in the campaign timeline.</DialogDescription>
                </DialogHeader>
                <Input
                  placeholder="e.g. The Mists of Barovia"
                  value={newSessionTitle}
                  onChange={(e) => setNewSessionTitle(e.target.value)}
                  data-testid="new-session-title-input"
                />
                <DialogFooter>
                  <Button onClick={onCreateSession} data-testid="new-session-submit">Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
          {sessionList.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                No sessions yet. {isDm ? 'Create one to begin.' : 'Wait for your DM to create one.'}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sessionList.map((s) => (
                <Card
                  key={s.id}
                  className="hover:border-accent/50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/campaigns/${campaignId}/sessions/${s.id}`)}
                  data-testid="session-card"
                >
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-mono text-muted-foreground mb-1">
                        Session {s.session_number}
                      </p>
                      <h3 className="font-display text-lg tracking-tight">{s.title}</h3>
                      <Badge
                        variant="outline"
                        className={[
                          'mt-2 text-xs',
                          s.status === 'active' && 'border-[hsl(var(--sync-ok))] text-[hsl(var(--sync-ok))]',
                          s.status === 'completed' && 'text-muted-foreground',
                        ].filter(Boolean).join(' ')}
                      >
                        {s.status}
                      </Badge>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="members" className="mt-4">
          <Card>
            <CardContent className="divide-y">
              {members.map((m) => {
                const initials = (m.name || m.email || '?').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <div
                    key={m.user_id}
                    className="py-3 flex items-center justify-between"
                    data-testid="member-row"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9">
                        {m.picture && <AvatarImage src={m.picture} />}
                        <AvatarFallback className="text-xs font-semibold">{initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{m.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{m.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isDm && m.user_id !== user?.user_id ? (
                        <Select value={m.role} onValueChange={(v) => onChangeRole(m.user_id, v)}>
                          <SelectTrigger className="h-8 w-[120px]" data-testid="member-role-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="dm">DM</SelectItem>
                            <SelectItem value="player">Player</SelectItem>
                            <SelectItem value="observer">Observer</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="outline">
                          <RoleIcon role={m.role} />
                          <span className="ml-1 capitalize">{m.role}</span>
                        </Badge>
                      )}
                      {isDm && m.user_id !== user?.user_id && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => onRemoveMember(m.user_id)}
                          data-testid="member-remove"
                          aria-label={`Remove ${m.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="characters" className="mt-4 space-y-3">
          <Button asChild data-testid="create-character-button">
            <Link to={`/campaigns/${campaignId}/characters/new`}>
              <Plus className="w-4 h-4 mr-1" /> New character
            </Link>
          </Button>
          {chars.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                No characters yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {chars.map((c) => (
                <Card
                  key={c.id}
                  className="cursor-pointer hover:border-accent/50 transition-colors"
                  onClick={() => navigate(`/characters/${c.id}`)}
                  data-testid="character-card"
                >
                  <CardHeader>
                    <CardTitle className="font-display tracking-tight text-lg">{c.name}</CardTitle>
                    <CardDescription className="font-body">
                      Level {c.level} {c.race} {c.char_class}{c.subclass ? ` (${c.subclass})` : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between text-xs font-mono">
                    <span>HP {c.hp_current}/{c.hp_max}</span>
                    <span>AC {c.ac}</span>
                    <Badge variant="outline">{c.alignment}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {isDm && (
          <>
            <TabsContent value="npcs" className="mt-4 space-y-3">
              <Button asChild data-testid="create-npc-button">
                <Link to={`/campaigns/${campaignId}/npcs/new`}>
                  <Sparkles className="w-4 h-4 mr-1" /> Generate NPC with AI
                </Link>
              </Button>
              <Card>
                <CardContent className="py-6 text-sm text-muted-foreground">
                  Generated NPCs are saved to this campaign and can be pinned to any session.
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="monsters" className="mt-4">
              <Button asChild data-testid="browse-monsters-button">
                <Link to={`/campaigns/${campaignId}/monsters`}>
                  <BookOpen className="w-4 h-4 mr-1" /> Browse SRD monsters
                </Link>
              </Button>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}
