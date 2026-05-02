import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookmarkPlus, BookmarkCheck } from 'lucide-react';

const LEVEL_LABEL = (l) => (l === 0 ? 'Cantrip' : `Lv ${l}`);

export default function SpellCard({ spell, isPrepared, onPrepare, onUnprepare }) {
  if (!spell) return null;
  const s = spell;
  return (
    <Card className="p-4 hover:border-accent/40 transition-colors" data-testid="spell-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-ui font-semibold text-base md:text-lg leading-tight">{s.name}</h3>
          <div className="flex flex-wrap gap-1.5 mt-1">
            <Badge variant="outline" className="text-[10px] font-mono">{LEVEL_LABEL(s.level)}</Badge>
            {s.school && <Badge variant="outline" className="text-[10px] font-mono">{s.school}</Badge>}
            {s.concentration && (
              <Badge variant="outline" className="text-[10px] font-mono border-accent/40 text-accent">
                Concentration
              </Badge>
            )}
            {s.ritual && (
              <Badge variant="outline" className="text-[10px] font-mono">Ritual</Badge>
            )}
          </div>
        </div>
        {(onPrepare || onUnprepare) && (
          <div className="shrink-0">
            {isPrepared ? (
              <Button size="sm" variant="outline" onClick={onUnprepare} data-testid="spell-remove-prepared-button">
                <BookmarkCheck className="w-4 h-4 mr-1" /> Prepared
              </Button>
            ) : (
              <Button size="sm" onClick={onPrepare} data-testid="spell-add-prepared-button">
                <BookmarkPlus className="w-4 h-4 mr-1" /> Prepare
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2 text-[11px] text-muted-foreground font-mono">
        <span><strong className="font-ui font-semibold not-italic text-foreground">Cast</strong> {s.casting_time || '—'}</span>
        <span><strong className="font-ui font-semibold not-italic text-foreground">Range</strong> {s.range || '—'}</span>
        <span><strong className="font-ui font-semibold not-italic text-foreground">Components</strong> {s.components || '—'}</span>
        <span className="col-span-2 md:col-span-3">
          <strong className="font-ui font-semibold not-italic text-foreground">Duration</strong> {s.duration || '—'}
        </span>
      </div>
      <p className="mt-3 font-body text-sm leading-7 text-foreground/90 line-clamp-6">
        {s.description}
      </p>
      {s.higher_levels && (
        <p className="mt-2 font-body text-sm leading-7 italic text-foreground/80">
          <strong className="font-ui font-semibold not-italic">At Higher Levels.</strong> {s.higher_levels}
        </p>
      )}
    </Card>
  );
}
