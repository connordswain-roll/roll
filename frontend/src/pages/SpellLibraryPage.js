import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { srd, characters as charsApi } from '@/lib/api';
import SpellCard from '@/components/spells/SpellCard';

const CLASSES = ['', 'Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
const SCHOOLS = ['', 'Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];

export default function SpellLibraryPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [klass, setKlass] = useState(params.get('class') || '');
  const [level, setLevel] = useState(params.get('level') || '');
  const [school, setSchool] = useState(params.get('school') || '');
  const [spells, setSpells] = useState([]);
  const [loading, setLoading] = useState(false);
  const [myChars, setMyChars] = useState([]);
  const [activeChar, setActiveChar] = useState('');
  const [preparedSlugs, setPreparedSlugs] = useState(new Set());

  useEffect(() => {
    charsApi.listMine().then((r) => {
      setMyChars(r.data);
      if (r.data.length > 0) setActiveChar(r.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!activeChar) return;
    charsApi.prepared(activeChar).then((r) => {
      setPreparedSlugs(new Set(r.data.map((s) => s.slug)));
    });
  }, [activeChar]);

  useEffect(() => {
    setLoading(true);
    const p = {};
    if (query) p.q = query;
    if (klass) p.class = klass;
    if (level !== '') p.level = level;
    if (school) p.school = school;
    srd.spells(p).then((r) => {
      setSpells(r.data);
      setLoading(false);
    });
  }, [query, klass, level, school]);

  useEffect(() => {
    const u = new URLSearchParams();
    if (query) u.set('q', query);
    if (klass) u.set('class', klass);
    if (level !== '') u.set('level', level);
    if (school) u.set('school', school);
    setParams(u, { replace: true });
    // eslint-disable-next-line
  }, [query, klass, level, school]);

  const grouped = useMemo(() => {
    const out = {};
    spells.forEach((s) => {
      out[s.level] = out[s.level] || [];
      out[s.level].push(s);
    });
    return out;
  }, [spells]);

  const onPrepare = async (slug) => {
    if (!activeChar) return;
    await charsApi.addPrepared(activeChar, slug);
    setPreparedSlugs((p) => new Set([...p, slug]));
  };
  const onUnprepare = async (slug) => {
    if (!activeChar) return;
    await charsApi.removePrepared(activeChar, slug);
    setPreparedSlugs((p) => { const n = new Set(p); n.delete(slug); return n; });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold">
            Library
          </p>
          <h1 className="font-display text-3xl md:text-4xl tracking-tight">Spells</h1>
          <p className="text-muted-foreground mt-1 font-body">
            Search the full SRD. Prepare spells to your character to track slot expenditure during combat.
          </p>
        </div>
        {myChars.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Prepare for:</span>
            <Select value={activeChar} onValueChange={setActiveChar}>
              <SelectTrigger className="min-w-[200px]" data-testid="prepare-character-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {myChars.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} (Lv {c.level} {c.char_class})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="py-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search spells…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              data-testid="spell-search-input"
            />
          </div>
          <Select value={klass} onValueChange={(v) => setKlass(v === '__all__' ? '' : v)}>
            <SelectTrigger data-testid="spell-class-filter"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All classes</SelectItem>
              {CLASSES.filter(Boolean).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Select value={String(level)} onValueChange={(v) => setLevel(v === '__all__' ? '' : v)}>
              <SelectTrigger data-testid="spell-level-filter"><SelectValue placeholder="Level" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Any level</SelectItem>
                {[0,1,2,3,4,5,6,7,8,9].map((l) => <SelectItem key={l} value={String(l)}>{l === 0 ? 'Cantrip' : `Level ${l}`}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={school} onValueChange={(v) => setSchool(v === '__all__' ? '' : v)}>
              <SelectTrigger data-testid="spell-school-filter"><SelectValue placeholder="School" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All schools</SelectItem>
                {SCHOOLS.filter(Boolean).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1,2,3,4].map((i) => <div key={i} className="h-32 rounded-xl border skeleton-shimmer" />)}
        </div>
      ) : spells.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">No spells match your filters.</CardContent></Card>
      ) : (
        <div className="space-y-5">
          {Object.keys(grouped).map(Number).sort((a, b) => a - b).map((lvl) => (
            <div key={lvl}>
              <h2 className="font-ui font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-2">
                {lvl === 0 ? 'Cantrips' : `Level ${lvl}`} — {grouped[lvl].length}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {grouped[lvl].map((s) => (
                  <SpellCard
                    key={s.slug}
                    spell={s}
                    isPrepared={preparedSlugs.has(s.slug)}
                    onPrepare={activeChar ? () => onPrepare(s.slug) : undefined}
                    onUnprepare={activeChar ? () => onUnprepare(s.slug) : undefined}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
