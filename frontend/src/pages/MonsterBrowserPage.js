import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Pin, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { srd } from '@/lib/api';
import StatBlock from '@/components/stat-block/StatBlock';
import { Badge } from '@/components/ui/badge';

export default function MonsterBrowserPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [crFilter, setCrFilter] = useState('');
  const [type, setType] = useState('');
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    setLoading(true);
    const p = {};
    if (query) p.q = query;
    if (type) p.type = type;
    if (crFilter !== '') {
      const [mn, mx] = crFilter.split('-').map(Number);
      p.cr_min = mn;
      p.cr_max = mx;
    }
    srd.monsters(p).then((r) => {
      setList(r.data);
      setLoading(false);
    });
  }, [query, type, crFilter]);

  return (
    <div className="space-y-5">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(`/campaigns/${campaignId}`)}
      >
        <ChevronLeft className="w-4 h-4 mr-1" /> Campaign
      </Button>

      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-ui font-semibold">
          DM Tools
        </p>
        <h1 className="font-display text-3xl md:text-4xl tracking-tight">Monsters</h1>
        <p className="text-muted-foreground mt-1">
          Browse the SRD. Click a monster for the canonical 5e stat block.
        </p>
      </div>

      <Card>
        <CardContent className="py-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Goblin, Tarrasque…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              data-testid="monster-search-input"
            />
          </div>
          <Select value={crFilter} onValueChange={(v) => setCrFilter(v === '__all__' ? '' : v)}>
            <SelectTrigger data-testid="monster-cr-filter"><SelectValue placeholder="Challenge rating" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Any CR</SelectItem>
              <SelectItem value="0-0.5">CR 0–1/2</SelectItem>
              <SelectItem value="1-4">CR 1–4</SelectItem>
              <SelectItem value="5-10">CR 5–10</SelectItem>
              <SelectItem value="11-16">CR 11–16</SelectItem>
              <SelectItem value="17-30">CR 17–30</SelectItem>
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={(v) => setType(v === '__all__' ? '' : v)}>
            <SelectTrigger data-testid="monster-type-filter"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All types</SelectItem>
              {['aberration','beast','celestial','construct','dragon','elemental','fey','fiend','giant','humanoid','monstrosity','ooze','plant','undead'].map((t) => (
                <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {[1,2,3,4,5,6].map((i) => <div key={i} className="h-16 rounded-xl border skeleton-shimmer" />)}
        </div>
      ) : list.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">No monsters found.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {list.map((m) => (
            <button
              key={m.slug}
              onClick={() => setActive(m)}
              className="text-left rounded-lg border bg-card hover:border-accent/50 transition-colors p-3 flex items-center justify-between gap-2"
              data-testid="monster-list-item"
            >
              <div>
                <p className="font-medium text-sm">{m.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{m.size} {m.type}</p>
              </div>
              <Badge variant="outline" className="font-mono">CR {m.cr_display || m.challenge_rating}</Badge>
            </button>
          ))}
        </div>
      )}

      <Sheet open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <SheetContent side="right" className="w-full sm:max-w-[600px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="font-display tracking-tight">{active?.name}</SheetTitle>
            <SheetDescription className="capitalize">
              {active?.size} {active?.type}{active?.alignment ? `, ${active.alignment}` : ''}
            </SheetDescription>
          </SheetHeader>
          {active && (
            <div className="mt-4">
              <StatBlock monster={active} />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
