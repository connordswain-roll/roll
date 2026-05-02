import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles, ChevronLeft, Wand2, Pin } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { npcs as npcsApi } from '@/lib/api';
import StatBlock from '@/components/stat-block/StatBlock';

const RACES = ['Human', 'Half-Elf', 'Half-Orc', 'Dwarf', 'Elf', 'Halfling', 'Tiefling', 'Dragonborn', 'Gnome'];
const CLASSES = ['Commoner','Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard'];
const ALIGNMENTS = ['Lawful Good','Neutral Good','Chaotic Good','Lawful Neutral','True Neutral','Chaotic Neutral','Lawful Evil','Neutral Evil','Chaotic Evil'];

export default function NPCGeneratorPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState([]);

  const [name, setName] = useState('');
  const [race, setRace] = useState('Tiefling');
  const [klass, setKlass] = useState('Bard');
  const [subclass, setSubclass] = useState('');
  const [level, setLevel] = useState(4);
  const [alignment, setAlignment] = useState('Chaotic Good');
  const [roleHint, setRoleHint] = useState('traveling storyteller');

  const refresh = () => {
    npcsApi.list(campaignId).then((r) => setRecent(r.data));
  };
  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [campaignId]);

  const onGenerate = async () => {
    setGenerating(true);
    setResult(null);
    try {
      const r = await npcsApi.generate(campaignId, {
        campaign_id: campaignId,
        race, char_class: klass, subclass,
        level: Number(level), alignment, name: name || undefined,
        role_hint: roleHint,
      });
      setResult(r.data);
      toast.success('NPC generated');
      refresh();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const togglePin = async (id, currentlyPinned) => {
    try {
      await npcsApi.pin(id, !currentlyPinned);
      refresh();
      toast.success(!currentlyPinned ? 'Pinned' : 'Unpinned');
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(`/campaigns/${campaignId}`)}>
        <ChevronLeft className="w-4 h-4 mr-1" /> Campaign
      </Button>
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold">
          DM Tools
        </p>
        <h1 className="font-display text-3xl md:text-4xl tracking-tight">NPC Generator</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl">
          Deterministic 5e stat block + AI-written personality and backstory. Pin to your session for one-click reuse.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-xl tracking-tight">Generation Inputs</CardTitle>
            <CardDescription>Leave name blank for an auto-generated one.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Race</Label>
                <Select value={race} onValueChange={setRace}>
                  <SelectTrigger data-testid="npc-race-select"><SelectValue /></SelectTrigger>
                  <SelectContent>{RACES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select value={klass} onValueChange={setKlass}>
                  <SelectTrigger data-testid="npc-class-select"><SelectValue /></SelectTrigger>
                  <SelectContent>{CLASSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sub">Subclass</Label>
                <Input id="sub" value={subclass} onChange={(e) => setSubclass(e.target.value)} placeholder="Optional" data-testid="npc-subclass-input" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lvl">Level</Label>
                <Input id="lvl" type="number" min={1} max={20} value={level} onChange={(e) => setLevel(e.target.value)} data-testid="npc-level-input" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Alignment</Label>
              <Select value={alignment} onValueChange={setAlignment}>
                <SelectTrigger data-testid="npc-alignment-select"><SelectValue /></SelectTrigger>
                <SelectContent>{ALIGNMENTS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Name (optional)</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sable" data-testid="npc-name-input" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">Role hint</Label>
              <Input id="role" value={roleHint} onChange={(e) => setRoleHint(e.target.value)} placeholder="traveling storyteller in a port city" data-testid="npc-role-input" />
            </div>
            <Button onClick={onGenerate} disabled={generating} className="w-full" data-testid="npc-generate-button">
              <Wand2 className="w-4 h-4 mr-1" /> {generating ? 'Generating…' : 'Generate NPC'}
            </Button>
          </CardContent>
        </Card>

        <div>
          {generating ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">
              <Sparkles className="w-6 h-6 mx-auto mb-3 animate-pulse text-accent" />
              Forging an NPC…
            </CardContent></Card>
          ) : result ? (
            <NPCResult npc={result} onPin={() => togglePin(result.id, result.pinned)} />
          ) : (
            <Card><CardContent className="py-10 text-center text-muted-foreground">
              Set inputs and click Generate to see your NPC.
            </CardContent></Card>
          )}
        </div>
      </div>

      {recent.length > 0 && (
        <div>
          <h2 className="font-display text-2xl tracking-tight mb-3">Recent NPCs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recent.slice(0, 6).map((n) => (
              <NPCResult key={n.id} npc={n} compact onPin={() => togglePin(n.id, n.pinned)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const NPCResult = ({ npc, compact, onPin }) => (
  <Card data-testid="npc-result" className={npc.pinned ? 'border-accent' : ''}>
    <CardHeader className="flex flex-row items-start justify-between gap-3">
      <div>
        <CardTitle className="font-display tracking-tight text-xl">{npc.stat_block.name}</CardTitle>
        <CardDescription>
          Lv {npc.stat_block.level} {npc.stat_block.race} {npc.stat_block.char_class}{' '}
          · {npc.stat_block.alignment}
        </CardDescription>
      </div>
      <Button
        size="sm"
        variant={npc.pinned ? 'default' : 'outline'}
        onClick={onPin}
        data-testid="npc-pin-button"
      >
        <Pin className="w-3.5 h-3.5 mr-1" /> {npc.pinned ? 'Pinned' : 'Pin'}
      </Button>
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs font-mono">
        <Badge variant="outline">HP {npc.stat_block.hp_max}</Badge>
        <Badge variant="outline">AC {npc.stat_block.ac}</Badge>
        <Badge variant="outline">Speed {npc.stat_block.speed}ft</Badge>
      </div>
      {!compact && (
        <>
          <div className="font-body text-sm space-y-2">
            <p><strong>Personality:</strong> {npc.personality}</p>
            <p><strong>Ideal:</strong> {npc.ideal}</p>
            <p><strong>Bond:</strong> {npc.bond}</p>
            <p><strong>Flaw:</strong> {npc.flaw}</p>
            <p><strong>Mannerism:</strong> {npc.mannerism}</p>
          </div>
          <div className="font-body text-sm pt-2 border-t">
            <p>{npc.backstory}</p>
          </div>
        </>
      )}
      {compact && (
        <p className="font-body text-sm text-muted-foreground line-clamp-2">{npc.personality}</p>
      )}
    </CardContent>
  </Card>
);
