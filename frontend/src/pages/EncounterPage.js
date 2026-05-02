import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useHotkeys } from 'react-hotkeys-hook';
import {
  ChevronLeft, Plus, Play, SkipForward, Square, Sword, Shield, Crown,
  Heart, Minus, Trash2, EyeOff, Eye, Skull, Dice5, Dices,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  ToggleGroup, ToggleGroupItem,
} from '@/components/ui/toggle-group';
import {
  combat as combatApi, sessions as sessionsApi, campaigns as campaignsApi,
  characters as charsApi, srd, npcs as npcsApi,
} from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionWs } from '@/hooks/useSessionWs';
import ConnectionBanner from '@/components/realtime/ConnectionBanner';
import PresenceStack from '@/components/realtime/PresenceStack';

const CONDITIONS = [
  'Blinded','Charmed','Deafened','Frightened','Grappled','Incapacitated','Invisible',
  'Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious',
];

const bloodyLabel = (cur, max) => {
  if (cur <= 0) return 'Down';
  const pct = cur / Math.max(1, max);
  if (pct >= 0.75) return 'Healthy';
  if (pct >= 0.5) return 'Lightly Wounded';
  if (pct >= 0.25) return 'Bloodied';
  return 'Critically Wounded';
};

export default function EncounterPage() {
  const { campaignId, sessionId, encounterId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [encounter, setEncounter] = useState(null);
  const [combatants, setCombatants] = useState([]);
  const [members, setMembers] = useState([]);
  const [chars, setChars] = useState([]);
  const [pinnedNpcs, setPinnedNpcs] = useState([]);
  const [pinnedMonsters, setPinnedMonsters] = useState([]);
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState('manual');
  const [addName, setAddName] = useState('');
  const [addInit, setAddInit] = useState(0);
  const [addDexTb, setAddDexTb] = useState(0);
  const [addHp, setAddHp] = useState(10);
  const [addAc, setAddAc] = useState(10);
  const [addCount, setAddCount] = useState(1);
  const [addLegendary, setAddLegendary] = useState(false);
  const [addLegendaryMax, setAddLegendaryMax] = useState(0);
  const [addHidden, setAddHidden] = useState(true);
  const [addSourceId, setAddSourceId] = useState('');

  const [hpInput, setHpInput] = useState({});
  const [deathSaveOpen, setDeathSaveOpen] = useState(null);

  const refresh = async () => {
    try {
      const [eRes, cRes, mRes, charsRes, sRes] = await Promise.all([
        combatApi.getEncounter(encounterId),
        combatApi.combatants(encounterId),
        campaignsApi.members(campaignId),
        charsApi.listByCampaign(campaignId),
        sessionsApi.get(sessionId),
      ]);
      setEncounter(eRes.data);
      setCombatants(cRes.data);
      setMembers(mRes.data);
      setChars(charsRes.data);
      // Load pinned NPCs + monsters from session
      const sess = sRes.data;
      if (sess.pinned_npc_ids?.length) {
        const allNpcs = await npcsApi.list(campaignId);
        setPinnedNpcs(allNpcs.data.filter((n) => sess.pinned_npc_ids.includes(n.id)));
      }
      if (sess.pinned_monster_slugs?.length) {
        const monsters = await Promise.all(
          sess.pinned_monster_slugs.map((slug) => srd.monster(slug).then((r) => r.data).catch(() => null))
        );
        setPinnedMonsters(monsters.filter(Boolean));
      }
      setLoading(false);
    } catch (err) {
      toast.error('Failed to load encounter');
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line
  }, [encounterId]);

  const onWsMessage = (msg) => {
    if (
      msg.type === 'combatant_updated' ||
      msg.type === 'combatant_hp_changed' ||
      msg.type === 'combatant_death_save'
    ) {
      setCombatants((prev) => {
        const idx = prev.findIndex((c) => c.id === msg.combatant.id);
        if (idx === -1) return [...prev, msg.combatant];
        const copy = [...prev];
        copy[idx] = msg.combatant;
        return copy;
      });
    } else if (msg.type === 'combatants_added') {
      setCombatants((prev) => [...prev, ...msg.combatants].sort((a, b) => a.sort_order - b.sort_order));
    } else if (msg.type === 'combatant_deleted') {
      setCombatants((prev) => prev.filter((c) => c.id !== msg.combatant_id));
    } else if (msg.type === 'turn_advanced' || msg.type === 'encounter_started' || msg.type === 'encounter_ended') {
      setEncounter(msg.encounter);
    } else if (msg.type === 'initiative_rolled') {
      refresh();
    }
  };

  const { state: wsState, presence } = useSessionWs(sessionId, onWsMessage);

  const myRole = members.find((m) => m.user_id === user?.user_id)?.role;
  const isDm = myRole === 'dm';

  const sorted = useMemo(() => {
    return [...combatants].sort((a, b) => a.sort_order - b.sort_order);
  }, [combatants]);

  const activeId = encounter?.status === 'active'
    ? sorted[encounter.current_turn_index]?.id
    : null;

  const onResetAdd = () => {
    setAddType('manual'); setAddName(''); setAddInit(0); setAddDexTb(0);
    setAddHp(10); setAddAc(10); setAddCount(1);
    setAddLegendary(false); setAddLegendaryMax(0); setAddHidden(true); setAddSourceId('');
  };

  const onSelectFromPCs = (cid) => {
    const c = chars.find((x) => x.id === cid);
    if (!c) return;
    setAddName(c.name); setAddHp(c.hp_max); setAddAc(c.ac);
    setAddDexTb(Math.floor((c.abilities?.dex - 10) / 2));
    setAddHidden(false);
    setAddSourceId(c.id);
  };

  const onSelectFromMonster = (slug) => {
    const m = pinnedMonsters.find((mm) => mm.slug === slug);
    if (!m) return;
    setAddName(m.name); setAddHp(m.hit_points); setAddAc(m.armor_class);
    setAddDexTb(Math.floor((m.dexterity - 10) / 2));
    setAddSourceId(slug);
    setAddLegendary(Array.isArray(m.legendary_actions) && m.legendary_actions.length > 0);
    setAddLegendaryMax(m.legendary_actions?.length || 0);
  };

  const onSelectFromNpc = (id) => {
    const n = pinnedNpcs.find((nn) => nn.id === id);
    if (!n) return;
    setAddName(n.stat_block.name); setAddHp(n.stat_block.hp_max); setAddAc(n.stat_block.ac);
    setAddDexTb(Math.floor((n.stat_block.abilities?.dex - 10) / 2));
    setAddSourceId(id);
  };

  const onAddCombatant = async () => {
    if (!addName.trim()) return;
    try {
      const type = addType === 'pc' ? 'pc' : (addType === 'npc' ? 'npc' : (addType === 'monster' ? 'monster' : 'monster'));
      await combatApi.addCombatant(encounterId, {
        name: addName,
        type,
        source_id: addSourceId || null,
        initiative: Number(addInit),
        dex_tiebreaker: Number(addDexTb),
        hp_max: Number(addHp),
        ac: Number(addAc),
        is_legendary: addLegendary,
        legendary_actions_max: Number(addLegendaryMax) || 0,
        hidden_hp: addHidden,
        count: Math.max(1, Number(addCount)),
      });
      setAddOpen(false);
      onResetAdd();
      refresh();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed');
    }
  };

  const onStart = async () => {
    if (combatants.length === 0) return toast.error('Add combatants first');
    try {
      await combatApi.startEncounter(encounterId);
      refresh();
    } catch { toast.error('Failed'); }
  };

  const onAutoRoll = async () => {
    try {
      await combatApi.autoRoll(encounterId);
      refresh();
      toast.success('Initiative rolled for monsters');
    } catch { toast.error('Failed'); }
  };

  const onNext = async () => {
    try {
      await combatApi.nextTurn(encounterId);
    } catch { toast.error('Failed'); }
  };

  const onEnd = async () => {
    try {
      await combatApi.endEncounter(encounterId);
      toast.success('Encounter ended');
      refresh();
    } catch { toast.error('Failed'); }
  };

  const onHp = async (id, delta) => {
    try {
      await combatApi.changeHp(id, delta);
    } catch (err) { toast.error(err?.response?.data?.detail || 'Cannot edit HP'); }
  };

  const onConditions = async (id, conds) => {
    try {
      await combatApi.updateCombatant(id, { conditions: conds });
    } catch { toast.error('Failed'); }
  };

  const onDelete = async (id) => {
    try {
      await combatApi.deleteCombatant(id);
    } catch { toast.error('Failed'); }
  };

  const onToggleHidden = async (c) => {
    try { await combatApi.updateCombatant(c.id, { hidden_hp: !c.hidden_hp }); } catch {}
  };

  const onConcentration = async (c, val) => {
    try { await combatApi.updateCombatant(c.id, { concentration_spell: val ? 'Active' : null }); } catch {}
  };

  const onLegendaryDelta = async (c, delta) => {
    try {
      const newVal = Math.max(0, Math.min(c.legendary_actions_max, (c.legendary_actions_remaining || 0) + delta));
      await combatApi.updateCombatant(c.id, { legendary_actions_remaining: newVal });
    } catch {}
  };

  const onDeathSave = async (id, roll) => {
    try {
      await combatApi.deathSave(id, roll);
      setDeathSaveOpen(null);
    } catch { toast.error('Failed'); }
  };

  // Hotkeys
  useHotkeys('n', () => {
    if (isDm && encounter?.status === 'active') onNext();
  }, { preventDefault: true, enableOnFormTags: false });

  useHotkeys('?', () => {
    toast.info('Shortcuts: n = next turn, ? = help');
  });

  if (loading || !encounter) {
    return <div className="h-40 rounded-xl border skeleton-shimmer" />;
  }

  const myPcsForCombatant = (c) => {
    if (c.type !== 'pc' || !c.source_id) return false;
    const ch = chars.find((x) => x.id === c.source_id);
    return ch && ch.owner_id === user?.user_id;
  };

  return (
    <div className="space-y-5" data-testid="initiative-tracker">
      <ConnectionBanner state={wsState} />
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/campaigns/${campaignId}/sessions/${sessionId}`)}
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Session
        </Button>
        <PresenceStack users={presence} />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold mb-1">
            Encounter {encounter.status}
          </p>
          <h1 className="font-display text-3xl md:text-4xl tracking-tight">{encounter.name}</h1>
          <div className="flex items-center gap-3 mt-2 text-xs font-mono text-muted-foreground">
            {encounter.status === 'active' && (
              <Badge
                variant="outline"
                className="border-[hsl(var(--initiative-active))/0.5] text-[hsl(var(--initiative-active))]"
                data-testid="initiative-round-counter"
              >
                Round {encounter.round_number}
              </Badge>
            )}
            {encounter.surprise_round && (
              <Badge variant="outline">Surprise round</Badge>
            )}
            {encounter.lair_action_active && (
              <Badge variant="outline">
                <Crown className="w-3 h-3 mr-1" /> Lair action
              </Badge>
            )}
          </div>
        </div>

        {isDm && (
          <div className="flex items-center gap-2 flex-wrap">
            {encounter.status === 'planned' && (
              <>
                <Button onClick={onAutoRoll} variant="outline" data-testid="auto-roll-button">
                  <Dices className="w-4 h-4 mr-1" /> Auto-roll monsters
                </Button>
                <Button onClick={onStart} data-testid="start-encounter-button">
                  <Play className="w-4 h-4 mr-1" /> Start
                </Button>
              </>
            )}
            {encounter.status === 'active' && (
              <>
                <Button onClick={onNext} data-testid="initiative-next-turn-button">
                  <SkipForward className="w-4 h-4 mr-1" /> Next turn (n)
                </Button>
                <Button onClick={onEnd} variant="outline" data-testid="end-encounter-button">
                  <Square className="w-4 h-4 mr-1" /> End
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {isDm && (
        <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) onResetAdd(); }}>
          <DialogTrigger asChild>
            <Button variant="outline" data-testid="add-combatant-button">
              <Plus className="w-4 h-4 mr-1" /> Add combatant
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add combatant</DialogTitle>
              <DialogDescription>Manual entry, party PC, pinned monster, or pinned NPC.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Select value={addType} onValueChange={(v) => { setAddType(v); setAddSourceId(''); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual entry</SelectItem>
                  <SelectItem value="pc">Party PC</SelectItem>
                  <SelectItem value="monster">Pinned monster ({pinnedMonsters.length})</SelectItem>
                  <SelectItem value="npc">Pinned NPC ({pinnedNpcs.length})</SelectItem>
                </SelectContent>
              </Select>

              {addType === 'pc' && (
                <Select value={addSourceId} onValueChange={onSelectFromPCs}>
                  <SelectTrigger><SelectValue placeholder="Select PC" /></SelectTrigger>
                  <SelectContent>
                    {chars.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} (Lv {c.level})</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {addType === 'monster' && (
                <Select value={addSourceId} onValueChange={onSelectFromMonster}>
                  <SelectTrigger><SelectValue placeholder="Select monster" /></SelectTrigger>
                  <SelectContent>
                    {pinnedMonsters.map((m) => <SelectItem key={m.slug} value={m.slug}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              {addType === 'npc' && (
                <Select value={addSourceId} onValueChange={onSelectFromNpc}>
                  <SelectTrigger><SelectValue placeholder="Select NPC" /></SelectTrigger>
                  <SelectContent>
                    {pinnedNpcs.map((n) => <SelectItem key={n.id} value={n.id}>{n.stat_block.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}

              <Input placeholder="Name" value={addName} onChange={(e) => setAddName(e.target.value)} data-testid="add-combatant-name-input" />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Initiative</Label>
                  <Input type="number" value={addInit} onChange={(e) => setAddInit(e.target.value)} data-testid="add-combatant-init-input" />
                </div>
                <div>
                  <Label className="text-xs">Dex tiebreaker</Label>
                  <Input type="number" value={addDexTb} onChange={(e) => setAddDexTb(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Max HP</Label>
                  <Input type="number" value={addHp} onChange={(e) => setAddHp(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">AC</Label>
                  <Input type="number" value={addAc} onChange={(e) => setAddAc(e.target.value)} />
                </div>
                {addType !== 'pc' && (
                  <div>
                    <Label className="text-xs">Copies</Label>
                    <Input type="number" min={1} max={20} value={addCount} onChange={(e) => setAddCount(e.target.value)} />
                  </div>
                )}
              </div>
              {addType !== 'pc' && (
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={addHidden} onCheckedChange={setAddHidden} />
                    Hidden HP from players
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={addLegendary} onCheckedChange={setAddLegendary} />
                    Legendary
                  </label>
                  {addLegendary && (
                    <Input className="w-20" type="number" min={0} max={5} value={addLegendaryMax} onChange={(e) => setAddLegendaryMax(e.target.value)} placeholder="Max LA" />
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={onAddCombatant} data-testid="add-combatant-submit">Add</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {sorted.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Sword className="w-8 h-8 mx-auto mb-3 text-muted-foreground/50" />
            <p>No combatants yet. {isDm ? 'Add some to begin.' : 'Waiting for the DM to set up combat.'}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {sorted.map((c) => {
            const isActive = c.id === activeId;
            const canEditAny = isDm || myPcsForCombatant(c);
            const showHp = !c.hidden_hp || isDm;
            const hpPct = Math.max(0, (c.hp_current / Math.max(1, c.hp_max)) * 100);
            const dangerClass = hpPct <= 25 ? 'danger' : hpPct <= 50 ? 'warn' : '';

            return (
              <div
                key={c.id}
                className={[
                  'rounded-xl border bg-card p-3 md:p-4 grid grid-cols-12 gap-3 items-center transition-colors',
                  isActive ? 'initiative-active' : 'hover:bg-muted/30',
                ].join(' ')}
                data-testid="initiative-combatant-row"
              >
                {/* Initiative + name */}
                <div className="col-span-12 md:col-span-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md grid place-items-center bg-muted text-foreground font-display font-bold text-lg shrink-0">
                    {c.initiative}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate" data-testid="combatant-name">{c.name}</p>
                      {c.type === 'pc' && <Badge variant="outline" className="text-[10px]">PC</Badge>}
                      {c.type === 'monster' && <Badge variant="outline" className="text-[10px]">Monster</Badge>}
                      {c.type === 'npc' && <Badge variant="outline" className="text-[10px]">NPC</Badge>}
                      {c.is_legendary && <Crown className="w-3.5 h-3.5 text-accent" />}
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      AC {c.ac}{c.dex_tiebreaker !== 0 && ` \u2022 Dex tb ${c.dex_tiebreaker}`}
                    </p>
                  </div>
                </div>

                {/* HP */}
                <div className="col-span-12 md:col-span-3">
                  {showHp ? (
                    <div className="flex items-center gap-2">
                      {canEditAny && (
                        <Input
                          type="number"
                          placeholder="\u00b1"
                          value={hpInput[c.id] ?? ''}
                          onChange={(e) => setHpInput((p) => ({ ...p, [c.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && hpInput[c.id]) {
                              onHp(c.id, Number(hpInput[c.id]));
                              setHpInput((p) => ({ ...p, [c.id]: '' }));
                            }
                          }}
                          className="w-16 h-8 text-xs font-mono"
                          data-testid="hp-delta-input"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Heart className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="font-mono text-sm tabular-nums">
                            {c.hp_current}/{c.hp_max}
                          </span>
                          {c.is_dead && <Skull className="w-3.5 h-3.5 text-destructive" />}
                        </div>
                        <div className="hp-bar mt-1">
                          <div
                            className={`hp-bar-fill ${dangerClass}`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                      </div>
                      {canEditAny && (
                        <>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onHp(c.id, -1)} aria-label="Damage 1" data-testid="initiative-hp-minus-button">
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onHp(c.id, 1)} aria-label="Heal 1" data-testid="initiative-hp-plus-button">
                            <Plus className="w-3 h-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Heart className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground italic">{bloodyLabel(c.hp_current, c.hp_max)}</span>
                    </div>
                  )}
                </div>

                {/* Conditions */}
                <div className="col-span-12 md:col-span-4">
                  <div className="flex items-center gap-1 flex-wrap" data-testid="initiative-conditions-toggle-group">
                    {(c.conditions || []).map((cd) => (
                      <Badge key={cd} variant="outline" className="text-[10px]">{cd}</Badge>
                    ))}
                    {canEditAny && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="ghost" className="h-6 text-xs">
                            + cond
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Conditions for {c.name}</DialogTitle>
                          </DialogHeader>
                          <ToggleGroup
                            type="multiple"
                            value={c.conditions || []}
                            onValueChange={(v) => onConditions(c.id, v)}
                            className="flex flex-wrap gap-1.5 justify-start"
                          >
                            {CONDITIONS.map((cd) => (
                              <ToggleGroupItem key={cd} value={cd} className="text-xs">{cd}</ToggleGroupItem>
                            ))}
                          </ToggleGroup>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                  {c.concentration_spell && (
                    <div className="mt-1 text-xs text-accent flex items-center gap-1">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent" />
                      Concentrating
                    </div>
                  )}
                  {c.is_legendary && c.legendary_actions_max > 0 && (
                    <div className="mt-1 flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">LA:</span>
                      {Array.from({ length: c.legendary_actions_max }).map((_, i) => (
                        <button
                          key={i}
                          onClick={isDm ? () => onLegendaryDelta(c, i < c.legendary_actions_remaining ? -1 : +1) : undefined}
                          className={[
                            'w-3 h-3 rounded-full border',
                            i < c.legendary_actions_remaining
                              ? 'bg-accent border-accent'
                              : 'border-border bg-muted/30',
                          ].join(' ')}
                          aria-label={`Legendary action ${i+1}`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="col-span-12 md:col-span-2 flex items-center justify-end gap-1">
                  {c.type === 'pc' && c.is_unconscious && !c.is_dead && canEditAny && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeathSaveOpen(c)}
                      data-testid="death-save-button"
                    >
                      <Dice5 className="w-3.5 h-3.5 mr-1" /> Save
                    </Button>
                  )}
                  {isDm && (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => onConcentration(c, !c.concentration_spell)}
                        aria-label="Toggle concentration"
                      >
                        <span className={`inline-block w-3 h-3 rounded-full ${c.concentration_spell ? 'bg-accent' : 'border border-border'}`} />
                      </Button>
                      {c.type !== 'pc' && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => onToggleHidden(c)}
                          aria-label="Toggle hidden HP"
                        >
                          {c.hidden_hp ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => onDelete(c.id)}
                        aria-label="Remove combatant"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                </div>

                {/* Death saves on its own row */}
                {c.type === 'pc' && c.is_unconscious && !c.is_dead && (
                  <div className="col-span-12 flex items-center gap-3 pt-2 mt-2 border-t" data-testid="initiative-death-saves">
                    <span className="text-xs uppercase tracking-wider text-muted-foreground font-ui font-semibold">
                      Death saves
                    </span>
                    <div className="flex items-center gap-1">
                      {[1,2,3].map((i) => (
                        <span
                          key={`s${i}`}
                          className={[
                            'w-5 h-5 rounded-full border grid place-items-center',
                            i <= (c.death_saves?.successes || 0)
                              ? 'border-[hsl(var(--presence-online))] bg-[hsl(var(--presence-online))/0.2]'
                              : 'border-border',
                          ].join(' ')}
                          aria-label={`Death save success ${i}`}
                        >
                          <span className="w-1 h-1 bg-[hsl(var(--presence-online))] rounded-full opacity-0" />
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground">/</span>
                    <div className="flex items-center gap-1">
                      {[1,2,3].map((i) => (
                        <span
                          key={`f${i}`}
                          className={[
                            'w-5 h-5 rounded-full border grid place-items-center',
                            i <= (c.death_saves?.failures || 0)
                              ? 'border-destructive bg-destructive/20'
                              : 'border-border',
                          ].join(' ')}
                          aria-label={`Death save failure ${i}`}
                        />
                      ))}
                    </div>
                    {canEditAny && (
                      <Button size="sm" variant="outline" onClick={() => setDeathSaveOpen(c)}>
                        <Dice5 className="w-3.5 h-3.5 mr-1" /> Roll save
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Death save dialog */}
      <Dialog open={!!deathSaveOpen} onOpenChange={(o) => !o && setDeathSaveOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Death save \u2014 {deathSaveOpen?.name}</DialogTitle>
            <DialogDescription>Enter your d20 roll. 10+ succeeds, 1 = 2 failures, 20 = regain 1 HP.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                variant="outline"
                onClick={() => onDeathSave(deathSaveOpen.id, n)}
                className="font-mono"
              >
                {n}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
