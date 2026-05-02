import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Coins, X, RotateCcw, Trash2 } from 'lucide-react';

const RARITY_CLASSES = {
  common: 'border-border text-muted-foreground',
  uncommon: 'border-[hsl(var(--sync-ok))/0.6] text-[hsl(var(--sync-ok))]',
  rare: 'border-blue-400/60 text-blue-400',
  very_rare: 'border-purple-400/60 text-purple-300',
  legendary: 'border-amber-400/60 text-amber-300',
  artifact: 'border-rose-400/60 text-rose-300',
};

export default function LootCard({ loot, myCharacters = [], isDm, onClaim, onUnclaim, onDelete }) {
  const [chosen, setChosen] = useState(myCharacters[0]?.id || '');

  const claimedBy = loot.claimed_by_character_id;
  return (
    <Card data-testid="loot-card" className={claimedBy ? 'opacity-90' : 'border-accent/30'}>
      <CardContent className="py-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-accent" />
              <h3 className="font-ui font-semibold text-base">{loot.name}</h3>
              {loot.quantity > 1 && (
                <Badge variant="outline" className="font-mono text-xs">x{loot.quantity}</Badge>
              )}
              <Badge variant="outline" className={`text-xs ${RARITY_CLASSES[loot.rarity] || RARITY_CLASSES.common}`}>
                {loot.rarity.replace('_', ' ')}
              </Badge>
            </div>
            {loot.description && (
              <p className="text-sm text-muted-foreground mt-1">{loot.description}</p>
            )}
            {claimedBy && (
              <p className="text-xs text-muted-foreground mt-2" data-testid="loot-claimed-by">
                Claimed
              </p>
            )}
          </div>
          {isDm && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => onDelete?.(loot.id)}
              aria-label="Delete loot"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 justify-end">
          {!claimedBy && myCharacters.length > 0 && (
            <>
              {myCharacters.length > 1 && (
                <Select value={chosen} onValueChange={setChosen}>
                  <SelectTrigger className="h-8 w-[160px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {myCharacters.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <Button
                size="sm"
                onClick={() => onClaim?.(loot.id, chosen || myCharacters[0].id)}
                data-testid="loot-claim-button"
              >
                Claim
              </Button>
            </>
          )}
          {claimedBy && isDm && (
            <Button size="sm" variant="outline" onClick={() => onUnclaim?.(loot.id)}>
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Unclaim
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
