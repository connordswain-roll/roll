import { Badge } from '@/components/ui/badge';

const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);
const mod = (s) => Math.floor((Number(s) - 10) / 2);

export default function StatBlock({ monster }) {
  if (!monster) return null;
  const m = monster;
  const speedStr = m.speed && typeof m.speed === 'object'
    ? Object.entries(m.speed).map(([k, v]) => `${k} ${v} ft.`).join(', ')
    : (m.speed || '');

  return (
    <section
      className="statblock-card"
      aria-label={`${m.name} stat block`}
      data-testid="stat-block"
    >
      <div className="statblock-header-bar">
        <h3
          className="font-display text-xl md:text-2xl leading-tight"
          data-testid="stat-block-name"
        >
          {m.name}
        </h3>
        <p className="font-ui text-xs md:text-sm opacity-90 capitalize">
          {m.size} {m.type}{m.subtype ? ` (${m.subtype})` : ''}{m.alignment ? `, ${m.alignment}` : ''}
        </p>
      </div>
      <div className="px-4 py-4 font-body text-sm space-y-2">
        <p data-testid="stat-block-armor-class">
          <strong className="font-ui font-semibold">Armor Class</strong>{' '}
          {m.armor_class}{m.armor_desc ? ` (${m.armor_desc})` : ''}
        </p>
        <p data-testid="stat-block-hit-points">
          <strong className="font-ui font-semibold">Hit Points</strong>{' '}
          {m.hit_points}{m.hit_dice ? ` (${m.hit_dice})` : ''}
        </p>
        <p data-testid="stat-block-speed">
          <strong className="font-ui font-semibold">Speed</strong> {speedStr}
        </p>
      </div>
      <div className="statblock-rule" />
      <div className="px-4 py-2 grid grid-cols-3 md:grid-cols-6 gap-3">
        {[
          ['STR', m.strength],
          ['DEX', m.dexterity],
          ['CON', m.constitution],
          ['INT', m.intelligence],
          ['WIS', m.wisdom],
          ['CHA', m.charisma],
        ].map(([label, score]) => (
          <div key={label} className="text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-ui font-semibold">
              {label}
            </p>
            <p className="font-display text-lg font-bold leading-tight">{score}</p>
            <p className="text-xs font-mono text-muted-foreground">({signed(mod(score))})</p>
          </div>
        ))}
      </div>
      <div className="statblock-rule" />
      <div className="px-4 py-3 font-body text-sm space-y-1">
        {m.damage_resistances && (
          <p><strong className="font-ui font-semibold">Damage Resistances</strong> {m.damage_resistances}</p>
        )}
        {m.damage_immunities && (
          <p><strong className="font-ui font-semibold">Damage Immunities</strong> {m.damage_immunities}</p>
        )}
        {m.damage_vulnerabilities && (
          <p><strong className="font-ui font-semibold">Damage Vulnerabilities</strong> {m.damage_vulnerabilities}</p>
        )}
        {m.condition_immunities && (
          <p><strong className="font-ui font-semibold">Condition Immunities</strong> {m.condition_immunities}</p>
        )}
        {m.senses && (
          <p><strong className="font-ui font-semibold">Senses</strong> {m.senses}</p>
        )}
        {m.languages && (
          <p><strong className="font-ui font-semibold">Languages</strong> {m.languages}</p>
        )}
        <p data-testid="stat-block-challenge-rating">
          <strong className="font-ui font-semibold">Challenge</strong> {m.cr_display || m.challenge_rating}
        </p>
      </div>
      <div className="statblock-rule" />
      {Array.isArray(m.special_abilities) && m.special_abilities.length > 0 && (
        <div className="px-4 pt-2 pb-3 space-y-2">
          {m.special_abilities.map((a, i) => (
            <p key={i} className="font-body text-sm">
              <strong className="font-ui font-semibold italic">{a.name}.</strong> {a.desc}
            </p>
          ))}
        </div>
      )}
      {Array.isArray(m.actions) && m.actions.length > 0 && (
        <>
          <div className="px-4 pt-3">
            <h4 className="font-display text-base text-[hsl(var(--statblock-header))] border-b border-[hsl(var(--statblock-rule))] pb-1">
              Actions
            </h4>
          </div>
          <div className="px-4 pt-2 pb-3 space-y-2">
            {m.actions.map((a, i) => (
              <p key={i} className="font-body text-sm">
                <strong className="font-ui font-semibold italic">{a.name}.</strong> {a.desc}
              </p>
            ))}
          </div>
        </>
      )}
      {Array.isArray(m.legendary_actions) && m.legendary_actions.length > 0 && (
        <>
          <div className="px-4 pt-3">
            <h4 className="font-display text-base text-[hsl(var(--statblock-header))] border-b border-[hsl(var(--statblock-rule))] pb-1">
              Legendary Actions
            </h4>
          </div>
          {m.legendary_desc && (
            <p className="px-4 pt-2 font-body text-sm italic text-muted-foreground">{m.legendary_desc}</p>
          )}
          <div className="px-4 pt-2 pb-4 space-y-2">
            {m.legendary_actions.map((a, i) => (
              <p key={i} className="font-body text-sm">
                <strong className="font-ui font-semibold italic">{a.name}.</strong> {a.desc}
              </p>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
