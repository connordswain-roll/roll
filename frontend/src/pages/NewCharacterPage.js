import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { characters as charsApi } from '@/lib/api';

const RACES = ['Human', 'Half-Elf', 'Half-Orc', 'Dwarf', 'Elf', 'Halfling', 'Tiefling', 'Dragonborn', 'Gnome'];
const CLASSES = ['Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk', 'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'];
const ALIGNMENTS = ['Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'True Neutral', 'Chaotic Neutral', 'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'];

const AbilityInput = ({ id, label, value, onChange }) => (
  <div className="flex flex-col items-center rounded-lg border bg-card p-3">
    <Label htmlFor={id} className="text-xs uppercase tracking-wider text-muted-foreground font-ui font-semibold">
      {label}
    </Label>
    <Input
      id={id}
      type="number"
      value={value}
      onChange={onChange}
      className="text-center text-2xl font-display font-bold border-0 focus-visible:ring-0 mt-1 p-0 h-auto bg-transparent"
      data-testid={`new-character-ability-${label.toLowerCase()}`}
      min={1}
      max={30}
    />
  </div>
);

export default function NewCharacterPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [race, setRace] = useState('Human');
  const [charClass, setCharClass] = useState('Fighter');
  const [subclass, setSubclass] = useState('');
  const [level, setLevel] = useState(1);
  const [alignment, setAlignment] = useState('True Neutral');
  const [hp, setHp] = useState(10);
  const [ac, setAc] = useState(15);
  const [speed, setSpeed] = useState(30);
  const [str, setStr] = useState(15);
  const [dex, setDex] = useState(14);
  const [con, setCon] = useState(13);
  const [intScore, setIntScore] = useState(12);
  const [wis, setWis] = useState(10);
  const [cha, setCha] = useState(8);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await charsApi.create({
        campaign_id: campaignId,
        name,
        race,
        char_class: charClass,
        subclass,
        level: Number(level),
        alignment,
        abilities: { str: Number(str), dex: Number(dex), con: Number(con), int: Number(intScore), wis: Number(wis), cha: Number(cha) },
        hp_max: Number(hp),
        ac: Number(ac),
        speed: Number(speed),
      });
      toast.success('Character created');
      navigate(`/characters/${r.data.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Button variant="ghost" size="sm" onClick={() => navigate(`/campaigns/${campaignId}`)} className="mb-3">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back to campaign
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl tracking-tight">New character</CardTitle>
          <CardDescription>Create a player character to track HP, conditions, and spells in real time.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5" data-testid="new-character-form">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="cname">Name</Label>
                <Input id="cname" value={name} onChange={(e) => setName(e.target.value)} required data-testid="new-character-name-input" />
              </div>
              <div className="space-y-1.5">
                <Label>Alignment</Label>
                <Select value={alignment} onValueChange={setAlignment}>
                  <SelectTrigger data-testid="new-character-alignment-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALIGNMENTS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label>Race</Label>
                <Select value={race} onValueChange={setRace}>
                  <SelectTrigger data-testid="new-character-race-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RACES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select value={charClass} onValueChange={setCharClass}>
                  <SelectTrigger data-testid="new-character-class-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CLASSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub">Subclass</Label>
                <Input id="sub" value={subclass} onChange={(e) => setSubclass(e.target.value)} placeholder="Optional" data-testid="new-character-subclass-input" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lvl">Level</Label>
                <Input id="lvl" type="number" min={1} max={20} value={level} onChange={(e) => setLevel(e.target.value)} data-testid="new-character-level-input" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="hp">Max HP</Label>
                <Input id="hp" type="number" value={hp} onChange={(e) => setHp(e.target.value)} data-testid="new-character-hp-input" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ac">AC</Label>
                <Input id="ac" type="number" value={ac} onChange={(e) => setAc(e.target.value)} data-testid="new-character-ac-input" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="speed">Speed</Label>
                <Input id="speed" type="number" value={speed} onChange={(e) => setSpeed(e.target.value)} data-testid="new-character-speed-input" />
              </div>
            </div>

            <div>
              <Label className="mb-2 block">Ability scores</Label>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                <AbilityInput id="str" label="STR" value={str} onChange={(e) => setStr(e.target.value)} />
                <AbilityInput id="dex" label="DEX" value={dex} onChange={(e) => setDex(e.target.value)} />
                <AbilityInput id="con" label="CON" value={con} onChange={(e) => setCon(e.target.value)} />
                <AbilityInput id="int" label="INT" value={intScore} onChange={(e) => setIntScore(e.target.value)} />
                <AbilityInput id="wis" label="WIS" value={wis} onChange={(e) => setWis(e.target.value)} />
                <AbilityInput id="cha" label="CHA" value={cha} onChange={(e) => setCha(e.target.value)} />
              </div>
            </div>

            <Button type="submit" disabled={submitting} data-testid="new-character-submit">
              <Plus className="w-4 h-4 mr-1" />
              {submitting ? 'Creating…' : 'Create character'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
