import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Plus, Crown, Trash2, Play, Sword, ScrollText, Pin, ChevronRight, Sparkles, Coins, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { sessions as sessionsApi, combat as combatApi, loot as lootApi, campaigns as campaignsApi, characters as charsApi, npcs as npcsApi, srd } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionWs } from '@/hooks/useSessionWs';
import ConnectionBanner from '@/components/realtime/ConnectionBanner';
import PresenceStack from '@/components/realtime/PresenceStack';
import LootCard from '@/components/loot/LootCard';

export default function SessionWorkspacePage() {
  const { campaignId, sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [session, setSession] = useState(null);
  const [members, setMembers] = useState([]);
  const [encounters, setEncounters] = useState([]);
  const [lootList, setLootList] = useState([]);
  const [pinnedNpcs, setPinnedNpcs] = useState([]);
  const [chars, setChars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newEncounterOpen, setNewEncounterOpen] = useState(false);
  const [newEncounterName, setNewEncounterName] = useState('');
  const [newLoot, setNewLoot] = useState('');
  const [slashCmd, setSlashCmd] = useState('');

  const refresh = async () => {
    const [sRes, mRes, eRes, lRes, charRes, nRes] = await Promise.all([
      sessionsApi.get(sessionId),
      campaignsApi.members(campaignId),
      combatApi.encounters(sessionId),
      lootApi.list(sessionId),
      charsApi.listByCampaign(campaignId),
      npcsApi.list(campaignId),
    ]);
    setSession(sRes.data);
    setMembers(mRes.data);
    setEncounters(eRes.data);
    setLootList(lRes.data);
    setChars(charRes.data);
    setPinnedNpcs(nRes.data.filter((n) => n.pinned));
    setLoading(false);
  };

  useEffect(() => {
    refresh().catch(() => setLoading(false));
    // eslint-disable-next-line
  }, [sessionId]);

  const onWsMessage = (msg) => {
    if (msg.type === 'loot_added' || msg.type === 'loot_claimed' || msg.type === 'loot_unclaimed' || msg.type === 'loot_deleted') {
      lootApi.list(sessionId).then((r) => setLootList(r.data));
    }
    if (msg.type === 'encounter_created' || msg.type === 'encounter_deleted' || msg.type === 'encounter_ended' || msg.type === 'encounter_started') {
      combatApi.encounters(sessionId).then((r) => setEncounters(r.data));
    }
  };

  const { state: wsState, presence } = useSessionWs(sessionId, onWsMessage);

  const myRole = members.find((m) => m.user_id === user?.user_id)?.role;
  const isDm = myRole === 'dm';

  const onCreateEncounter = async () => {
    if (!newEncounterName.trim()) return;
    try {
      const r = await combatApi.createEncounter(sessionId, { name: newEncounterName.trim() });
      setNewEncounterOpen(false);
      setNewEncounterName('');
      navigate(`/campaigns/${campaignId}/sessions/${sessionId}/encounters/${r.data.id}`);
    } catch (err) { toast.error('Failed'); }
  };

  const onAddLoot = async () => {
    if (!newLoot.trim()) return;
    try {
      await lootApi.add(sessionId, { name: newLoot.trim() });
      setNewLoot('');
      refresh();
    } catch { toast.error('Failed'); }
  };

  const onSlash = async (e) => {
    e.preventDefault();
    if (!slashCmd.trim()) return;
    try {
      await lootApi.addSlash(sessionId, slashCmd.trim());
      setSlashCmd('');
      refresh();
    } catch (err) { toast.error(err?.response?.data?.detail || 'Bad command'); }
  };

  const onClaim = async (lootId, characterId) => {
    try {
      await lootApi.claim(lootId, characterId);
      toast.success('Loot claimed');
      refresh();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Already claimed');
      refresh();
    }
  };

  const onUnclaim = async (lootId) => {
    try { await lootApi.unclaim(lootId); refresh(); } catch { toast.error('Failed'); }
  };

  const onDeleteLoot = async (lootId) => {
    try { await lootApi.delete(lootId); refresh(); } catch { toast.error('Failed'); }
  };

  const myCharacters = chars.filter((c) => c.owner_id === user?.user_id);

  if (loading || !session) {
    return <div className="h-40 rounded-xl border skeleton-shimmer" />;
  }

  return (
    <div className="space-y-6" data-testid="session-workspace">
      <ConnectionBanner state={wsState} />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(`/campaigns/${campaignId}`)}
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> Campaign
      </Button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold mb-1">
            Session {session.session_number}
          </p>
          <h1 className="font-display text-3xl md:text-4xl tracking-tight" data-testid="session-title">
            {session.title}
          </h1>
          <Badge
            variant="outline"
            className="mt-2 capitalize"
            data-testid="session-status-badge"
          >
            {session.status}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <PresenceStack users={presence} />
        </div>
      </div>

      <Tabs defaultValue="encounters">
        <TabsList>
          <TabsTrigger value="encounters" data-testid="tab-session-encounters">
            <Sword className="w-4 h-4 mr-1" /> Encounters
          </TabsTrigger>
          <TabsTrigger value="loot" data-testid="tab-session-loot">
            <Coins className="w-4 h-4 mr-1" /> Loot
          </TabsTrigger>
          <TabsTrigger value="pinned" data-testid="tab-session-pinned">
            <Pin className="w-4 h-4 mr-1" /> Pinned
          </TabsTrigger>
          <TabsTrigger value="players" data-testid="tab-session-players">
            <Crown className="w-4 h-4 mr-1" /> Party
          </TabsTrigger>
        </TabsList>

        <TabsContent value="encounters" className="mt-4 space-y-3">
          {isDm && (
            <Dialog open={newEncounterOpen} onOpenChange={setNewEncounterOpen}>
              <DialogTrigger asChild>
                <Button data-testid="new-encounter-button">
                  <Plus className="w-4 h-4 mr-1" /> New encounter
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create encounter</DialogTitle>
                  <DialogDescription>You'll add combatants on the next screen.</DialogDescription>
                </DialogHeader>
                <Input
                  placeholder="e.g. Goblin ambush"
                  value={newEncounterName}
                  onChange={(e) => setNewEncounterName(e.target.value)}
                  data-testid="new-encounter-name-input"
                />
                <DialogFooter>
                  <Button onClick={onCreateEncounter} data-testid="new-encounter-submit">Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
          {encounters.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">No encounters yet.</CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {encounters.map((e) => (
                <Card
                  key={e.id}
                  className="hover:border-accent/50 transition-colors cursor-pointer"
                  onClick={() => navigate(`/campaigns/${campaignId}/sessions/${sessionId}/encounters/${e.id}`)}
                  data-testid="encounter-card"
                >
                  <CardContent className="py-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-lg tracking-tight">{e.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          variant="outline"
                          className={[
                            'capitalize text-xs',
                            e.status === 'active' && 'border-[hsl(var(--sync-ok))] text-[hsl(var(--sync-ok))]',
                          ].filter(Boolean).join(' ')}
                        >
                          {e.status}
                        </Badge>
                        {e.status === 'active' && (
                          <span className="text-xs text-muted-foreground font-mono">
                            Round {e.round_number}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="loot" className="mt-4 space-y-3">
          {isDm && (
            <Card>
              <CardContent className="py-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Add loot item…"
                    value={newLoot}
                    onChange={(e) => setNewLoot(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onAddLoot()}
                    data-testid="loot-name-input"
                  />
                  <Button onClick={onAddLoot} data-testid="loot-add-button">
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </Button>
                </div>
                <form onSubmit={onSlash} className="flex items-center gap-2">
                  <Input
                    placeholder="Slash command e.g. /loot Sword of Wounding x1"
                    value={slashCmd}
                    onChange={(e) => setSlashCmd(e.target.value)}
                    className="font-mono"
                    data-testid="loot-slash-input"
                  />
                  <Button type="submit" variant="outline" data-testid="loot-slash-submit">
                    Run
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
          {lootList.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">No loot in this session yet.</CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {lootList.map((l) => (
                <LootCard
                  key={l.id}
                  loot={l}
                  myCharacters={myCharacters}
                  isDm={isDm}
                  onClaim={onClaim}
                  onUnclaim={onUnclaim}
                  onDelete={onDeleteLoot}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pinned" className="mt-4 space-y-3">
          {pinnedNpcs.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">
              No pinned NPCs. Generate one and pin it for quick reuse.
            </CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pinnedNpcs.map((n) => (
                <Card key={n.id}>
                  <CardHeader>
                    <CardTitle className="font-display tracking-tight text-lg">{n.stat_block.name}</CardTitle>
                    <CardDescription>
                      Lv {n.stat_block.level} {n.stat_block.race} {n.stat_block.char_class}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="font-body text-sm text-muted-foreground line-clamp-3">{n.personality}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="players" className="mt-4">
          <Card>
            <CardContent className="divide-y">
              {chars.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">No characters yet.</div>
              ) : (
                chars.map((c) => (
                  <div
                    key={c.id}
                    className="py-3 flex items-center justify-between"
                    data-testid="party-row"
                  >
                    <div>
                      <Link to={`/characters/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                      <p className="text-xs text-muted-foreground">
                        Lv {c.level} {c.race} {c.char_class}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
                      <span>HP {c.hp_current}/{c.hp_max}</span>
                      <span>AC {c.ac}</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
