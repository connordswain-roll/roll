import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Heart, Shield, Zap, Coffee, Plus, Minus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { characters as charsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import SpellCard from '@/components/spells/SpellCard';

const CONDITIONS = ['Blinded','Charmed','Deafened','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious'];
const abilityMod = (s) => Math.floor((Number(s) - 10) / 2);
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);

const AbilityTile = ({ label, score }) => (
  <div className="rounded-lg border bg-card p-3 text-center min-w-[68px]">
    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-ui font-semibold">
      {label}
    </p>
    <p className="font-display text-2xl font-bold leading-tight">{score}</p>
    <p className="text-xs font-mono text-muted-foreground">{signed(abilityMod(score))}</p>
  </div>
);

export default function CharacterSheetPage() {
  const { characterId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [char, setChar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [prepared, setPrepared] = useState([]);
  const [inventory, setInventory] = useState([]);

  const refresh = async () => {
    try {
      const [c, p, i] = await Promise.all([
        charsApi.get(characterId),
        charsApi.prepared(characterId),
        charsApi.inventory(characterId),
      ]);
      setChar(c.data);
      setPrepared(p.data);
      setInventory(i.data);
    } catch {
      toast.error('Failed to load character');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line
  }, [characterId]);

  const isOwner = char && user?.user_id === char.owner_id;
  const canEdit = isOwner; // also DM—let API gate

  const onUpdate = async (patch) => {
    setChar((c) => ({ ...c, ...patch }));
    try {
      await charsApi.update(characterId, patch);
    } catch (err) {
      toast.error('Save failed');
      refresh();
    }
  };

  const onHpChange = (delta) => {
    if (!char) return;
    const newHp = Math.max(0, Math.min(char.hp_max, (char.hp_current || 0) + delta));
    onUpdate({ hp_current: newHp });
  };

  const onLongRest = async () => {
    try {
      await charsApi.longRest(characterId);
      toast.success('Long rest complete');
      refresh();
    } catch (err) {
      toast.error('Failed');
    }
  };

  const onSlotToggle = (levelKey) => {
    if (!char?.spell_slots?.[levelKey]) return;
    const cur = char.spell_slots[levelKey];
    const newSlots = { ...char.spell_slots };
    newSlots[levelKey] = { ...cur, current: cur.current > 0 ? cur.current - 1 : cur.max };
    onUpdate({ spell_slots: newSlots });
  };

  const onConditionsChange = (val) => {
    onUpdate({ conditions: val });
  };

  const onUnprepare = async (slug) => {
    try {
      await charsApi.removePrepared(characterId, slug);
      setPrepared((p) => p.filter((s) => s.slug !== slug));
    } catch {
      toast.error('Failed');
    }
  };

  const groupedPrepared = useMemo(() => {
    const groups = {};
    prepared.forEach((s) => {
      const key = s.level || 0;
      groups[key] = groups[key] || [];
      groups[key].push(s);
    });
    return groups;
  }, [prepared]);

  if (loading || !char) {
    return <div className="h-40 rounded-xl border skeleton-shimmer" />;
  }

  return (
    <div className="space-y-6" data-testid="character-sheet">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(`/campaigns/${char.campaign_id}`)}
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> Campaign
      </Button>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold mb-1">
            Character
          </p>
          <h1 className="font-display text-3xl md:text-4xl tracking-tight" data-testid="character-name">
            {char.name}
          </h1>
          <p className="text-muted-foreground">
            Level {char.level} {char.race} {char.char_class}
            {char.subclass ? ` (${char.subclass})` : ''} • {char.alignment}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* HP tile */}
          <div className="rounded-lg border bg-card px-4 py-3 min-w-[160px]">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Heart className="w-3.5 h-3.5" /> HP
            </div>
            <div className="flex items-center gap-2 mt-1">
              {canEdit && (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onHpChange(-1)} data-testid="character-hp-minus">
                  <Minus className="w-3 h-3" />
                </Button>
              )}
              <p className="font-display text-2xl font-bold" data-testid="character-hp-current">
                {char.hp_current}/{char.hp_max}
              </p>
              {canEdit && (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onHpChange(1)} data-testid="character-hp-plus">
                  <Plus className="w-3 h-3" />
                </Button>
              )}
            </div>
            <div className="hp-bar mt-2">
              <div
                className={['hp-bar-fill', char.hp_current <= char.hp_max * 0.25 && 'danger', char.hp_current > char.hp_max * 0.25 && char.hp_current <= char.hp_max * 0.5 && 'warn'].filter(Boolean).join(' ')}
                style={{ width: `${Math.max(0, (char.hp_current / Math.max(1, char.hp_max)) * 100)}%` }}
              />
            </div>
          </div>
          {/* AC tile */}
          <div className="rounded-lg border bg-card px-4 py-3 min-w-[80px]">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="w-3.5 h-3.5" /> AC
            </div>
            <p className="font-display text-2xl font-bold" data-testid="character-armor-class">
              {char.ac}
            </p>
          </div>
          {/* Speed */}
          <div className="rounded-lg border bg-card px-4 py-3 min-w-[80px]">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Zap className="w-3.5 h-3.5" /> Speed
            </div>
            <p className="font-display text-2xl font-bold">{char.speed} ft.</p>
          </div>
          {canEdit && (
            <Button onClick={onLongRest} variant="outline" data-testid="character-long-rest-button">
              <Coffee className="w-4 h-4 mr-1" /> Long Rest
            </Button>
          )}
        </div>
      </div>

      {/* Abilities */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        <AbilityTile label="STR" score={char.abilities?.str ?? 10} />
        <AbilityTile label="DEX" score={char.abilities?.dex ?? 10} />
        <AbilityTile label="CON" score={char.abilities?.con ?? 10} />
        <AbilityTile label="INT" score={char.abilities?.int ?? 10} />
        <AbilityTile label="WIS" score={char.abilities?.wis ?? 10} />
        <AbilityTile label="CHA" score={char.abilities?.cha ?? 10} />
      </div>

      {/* Conditions */}
      <Card>
        <CardHeader>
          <CardTitle className="font-ui text-base">Conditions</CardTitle>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            type="multiple"
            value={char.conditions || []}
            onValueChange={canEdit ? onConditionsChange : undefined}
            className="flex flex-wrap gap-1.5 justify-start"
            disabled={!canEdit}
            data-testid="character-conditions"
          >
            {CONDITIONS.map((c) => (
              <ToggleGroupItem key={c} value={c} className="text-xs" data-testid={`condition-${c.toLowerCase()}`}>
                {c}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {char.concentration_spell && (
            <div className="mt-3 flex items-center gap-2 text-sm text-accent">
              <span className="inline-block w-2 h-2 rounded-full bg-accent animate-pulse" />
              Concentrating on <strong>{char.concentration_spell}</strong>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="spells">
        <TabsList>
          <TabsTrigger value="spells">Spells</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="slots">Slots</TabsTrigger>
        </TabsList>

        <TabsContent value="spells" className="mt-4">
          {prepared.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No prepared spells. Browse the <strong>Spell library</strong> and click “Add to prepared”.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {Object.keys(groupedPrepared)
                .map(Number).sort((a, b) => a - b)
                .map((lvl) => (
                  <div key={lvl}>
                    <h3 className="font-ui font-semibold text-sm mb-2 uppercase tracking-wide text-muted-foreground">
                      {lvl === 0 ? 'Cantrips' : `Level ${lvl}`}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {groupedPrepared[lvl].map((s) => (
                        <SpellCard
                          key={s.slug}
                          spell={s}
                          isPrepared
                          onUnprepare={canEdit ? () => onUnprepare(s.slug) : undefined}
                        />
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="mt-4">
          {inventory.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Inventory is empty. Claim loot from your DM during sessions.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="divide-y">
                {inventory.map((it) => (
                  <div key={it.id} className="py-3 flex items-center justify-between" data-testid="inventory-item">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{it.name}</p>
                        {it.quantity > 1 && (
                          <Badge variant="outline" className="font-mono text-xs">x{it.quantity}</Badge>
                        )}
                        {it.source === 'loot' && (
                          <Badge variant="outline" className="text-xs text-accent border-accent/40">Loot</Badge>
                        )}
                      </div>
                      {it.description && <p className="text-xs text-muted-foreground mt-1">{it.description}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {canEdit && (
                        <>
                          <div className="flex items-center gap-1.5">
                            <Switch
                              checked={it.equipped}
                              onCheckedChange={async (v) => {
                                try {
                                  await charsApi.toggleEquip(it.id, v);
                                  refresh();
                                } catch { toast.error('Failed'); }
                              }}
                              data-testid="inventory-equip-toggle"
                            />
                            <span className="text-xs text-muted-foreground">Equip</span>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={async () => {
                              try {
                                await charsApi.deleteInventory(it.id);
                                refresh();
                              } catch { toast.error('Failed'); }
                            }}
                            data-testid="inventory-delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="slots" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-ui text-base">Spell slots</CardTitle>
              <CardDescription>Click a filled circle to expend; “Long Rest” restores all slots.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(!char.spell_slots || Object.keys(char.spell_slots).length === 0) ? (
                <p className="text-sm text-muted-foreground">No spell slots for this class.</p>
              ) : (
                Object.keys(char.spell_slots).sort().map((lk) => {
                  const lvl = lk.replace('level_', '');
                  const s = char.spell_slots[lk];
                  return (
                    <div key={lk} className="flex items-center justify-between">
                      <span className="text-sm font-medium">Level {lvl}</span>
                      <div className="flex gap-1.5" data-testid={`spell-slots-${lvl}`}>
                        {Array.from({ length: s.max }).map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={canEdit ? () => onSlotToggle(lk) : undefined}
                            disabled={!canEdit}
                            aria-label={`Slot ${i + 1} of level ${lvl}`}
                            className={[
                              'w-5 h-5 rounded-full border transition-colors',
                              i < s.current
                                ? 'bg-accent border-accent'
                                : 'border-border bg-muted/30',
                            ].join(' ')}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
