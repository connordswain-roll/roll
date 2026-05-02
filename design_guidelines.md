{
  "meta": {
    "product": "Real-time D&D 5e Session Companion",
    "audience": "DM + 3–6 players on tablets (iPad-first) + desktop",
    "north_star": "A single live-synced workspace that feels like premium tabletop software (Foundry-level power) with D&D 5e-canonical stat blocks and a combat HUD initiative tracker.",
    "design_personality": [
      "premium tabletop tool (not cosplay)",
      "canon-respecting (5e stat block look)",
      "high-density but calm",
      "fast, tactile controls for combat",
      "accessible + keyboard-first"
    ]
  },

  "brand_voice": {
    "tone": ["confident", "tactical", "lore-adjacent", "uncluttered"],
    "microcopy": {
      "principles": [
        "Use D&D terms (AC, HP, CR, Long Rest, Concentration)",
        "Prefer short verbs for actions (Add, Reveal, Claim, Pin, End Turn)",
        "System feedback is explicit (Saved, Syncing…, Reconnecting…)",
        "Empty states teach next step with 1 primary CTA"
      ],
      "examples": {
        "empty_initiative": {
          "title": "No combatants yet",
          "body": "Add monsters or players to start tracking turns, HP, and conditions in real time.",
          "cta": "Add combatant"
        },
        "reconnecting": "Reconnecting… changes will sync when you’re back online.",
        "autosave": "Saved"
      }
    }
  },

  "inspiration_refs": {
    "ui_patterns": [
      {
        "name": "Foundry VTT – Argon Combat HUD (module)",
        "why": "Best-in-class combat HUD patterns: vertical action panels, clear turn focus, tablet-friendly controls.",
        "url": "https://foundryvtt.com/packages/enhancedcombathud"
      },
      {
        "name": "D&D Beyond – combat tracking/maps posts",
        "why": "Spoiler-safe initiative patterns (hide unrevealed creatures), canonical terminology.",
        "url": "https://www.dndbeyond.com/posts/1841-roll-for-initiative-combat-tracking-comes-to-the"
      },
      {
        "name": "Foundry – Tidy 5e Sheets (layout density)",
        "why": "Information density + readable grouping for 5e sheets.",
        "url": "https://github.com/kgar/foundry-vtt-tidy-5e-sheets"
      }
    ],
    "layout_principles": [
      "Tablet-first: 768/1024 are primary breakpoints",
      "Combat HUD: persistent left initiative rail + right detail drawer",
      "Stat blocks: canonical red header + two-column at >=1280, single column on tablet",
      "Avoid gimmicks: no heavy textures, no fake shadows"
    ]
  },

  "themes": {
    "implementation": {
      "approach": "Use CSS variables (HSL) in index.css; theme is applied via html/body class: .theme-dark (default), .theme-light, .theme-parchment. Keep shadcn tokens but extend with app-specific semantic tokens.",
      "notes": [
        "No hardcoded colors in components; use Tailwind with CSS vars: bg-[hsl(var(--background))] etc.",
        "Keep gradients decorative only (<=20% viewport).",
        "Dark mode default: set <html class=\"theme-dark\"> on boot; allow user toggle."
      ]
    },

    "tokens": {
      "shared_semantic_tokens": {
        "--background": "page background",
        "--foreground": "primary text",
        "--card": "surface",
        "--card-foreground": "surface text",
        "--popover": "menus",
        "--popover-foreground": "menu text",
        "--primary": "primary action",
        "--primary-foreground": "text on primary",
        "--secondary": "secondary surface",
        "--secondary-foreground": "text on secondary",
        "--muted": "muted surface",
        "--muted-foreground": "muted text",
        "--accent": "accent surface",
        "--accent-foreground": "text on accent",
        "--destructive": "danger",
        "--destructive-foreground": "text on danger",
        "--border": "borders",
        "--input": "inputs",
        "--ring": "focus ring",

        "--brand-wine": "fantasy accent (deep wine)",
        "--brand-gold": "tarnished gold accent",
        "--ink": "ink-like text for parchment",
        "--parchment": "parchment base",

        "--statblock-header": "canonical red header",
        "--statblock-rule": "thin rule lines",
        "--initiative-active": "active turn outline",
        "--presence-online": "presence dot",
        "--sync-ok": "saved",
        "--sync-warn": "reconnecting",
        "--sync-busy": "syncing"
      },

      "dark_default": {
        "class": "theme-dark",
        "palette_hex": {
          "bg": "#0E0F12",
          "bg2": "#12141A",
          "surface": "#151824",
          "surface2": "#1B2030",
          "text": "#F2F3F5",
          "muted_text": "#A7ADBA",
          "border": "#2A3142",
          "wine": "#6E1F2B",
          "wine2": "#8B2A3A",
          "gold": "#C7A76A",
          "gold2": "#A88A52",
          "danger": "#D24B4B",
          "success": "#3FBF8A",
          "warn": "#E0B04E",
          "focus": "#C7A76A"
        },
        "css_vars_hsl": {
          "--background": "225 22% 6%",
          "--foreground": "210 20% 96%",
          "--card": "226 24% 10%",
          "--card-foreground": "210 20% 96%",
          "--popover": "226 24% 10%",
          "--popover-foreground": "210 20% 96%",
          "--primary": "350 55% 28%",
          "--primary-foreground": "210 20% 98%",
          "--secondary": "226 20% 14%",
          "--secondary-foreground": "210 20% 96%",
          "--muted": "226 18% 14%",
          "--muted-foreground": "220 10% 70%",
          "--accent": "40 45% 58%",
          "--accent-foreground": "225 22% 10%",
          "--destructive": "0 65% 55%",
          "--destructive-foreground": "210 20% 98%",
          "--border": "224 20% 20%",
          "--input": "224 20% 20%",
          "--ring": "40 45% 58%",

          "--brand-wine": "350 55% 28%",
          "--brand-gold": "40 45% 58%",
          "--statblock-header": "350 60% 30%",
          "--statblock-rule": "40 25% 45%",
          "--initiative-active": "40 45% 58%",
          "--presence-online": "155 55% 48%",
          "--sync-ok": "155 55% 48%",
          "--sync-warn": "40 75% 58%",
          "--sync-busy": "210 10% 70%"
        },
        "gradient_usage": {
          "allowed": [
            "Top-of-page hero strip only (<= 160px height)",
            "Decorative corner vignette overlays"
          ],
          "examples": [
            "bg-[radial-gradient(1200px_circle_at_20%_-10%,hsla(var(--brand-wine)/0.35),transparent_55%),radial-gradient(900px_circle_at_90%_0%,hsla(var(--brand-gold)/0.18),transparent_50%)]"
          ]
        }
      },

      "light": {
        "class": "theme-light",
        "palette_hex": {
          "bg": "#FAFAF8",
          "surface": "#FFFFFF",
          "surface2": "#F3F4F6",
          "text": "#14161B",
          "muted_text": "#5B6472",
          "border": "#D7DCE5",
          "wine": "#7A1F2E",
          "gold": "#B8944E",
          "danger": "#C83E3E",
          "success": "#1F8A62",
          "focus": "#B8944E"
        },
        "css_vars_hsl": {
          "--background": "40 20% 98%",
          "--foreground": "225 18% 10%",
          "--card": "0 0% 100%",
          "--card-foreground": "225 18% 10%",
          "--popover": "0 0% 100%",
          "--popover-foreground": "225 18% 10%",
          "--primary": "350 58% 30%",
          "--primary-foreground": "0 0% 100%",
          "--secondary": "220 20% 96%",
          "--secondary-foreground": "225 18% 12%",
          "--muted": "220 20% 96%",
          "--muted-foreground": "220 10% 40%",
          "--accent": "40 55% 50%",
          "--accent-foreground": "225 18% 12%",
          "--destructive": "0 70% 50%",
          "--destructive-foreground": "0 0% 100%",
          "--border": "220 18% 86%",
          "--input": "220 18% 86%",
          "--ring": "40 55% 50%",

          "--brand-wine": "350 58% 30%",
          "--brand-gold": "40 55% 50%",
          "--statblock-header": "350 62% 32%",
          "--statblock-rule": "40 25% 45%",
          "--initiative-active": "350 58% 30%",
          "--presence-online": "155 55% 40%",
          "--sync-ok": "155 55% 40%",
          "--sync-warn": "40 75% 45%",
          "--sync-busy": "220 10% 40%"
        }
      },

      "parchment": {
        "class": "theme-parchment",
        "palette_hex": {
          "bg": "#F5E8C7",
          "surface": "#FBF2DA",
          "surface2": "#EFE0BE",
          "ink": "#2A1A12",
          "muted_ink": "#5A4638",
          "border": "#D2BE93",
          "walnut": "#4A3427",
          "red": "#8E1F2D",
          "gold": "#B08A3C",
          "focus": "#8E1F2D"
        },
        "css_vars_hsl": {
          "--background": "40 62% 88%",
          "--foreground": "20 40% 12%",
          "--card": "40 70% 92%",
          "--card-foreground": "20 40% 12%",
          "--popover": "40 70% 92%",
          "--popover-foreground": "20 40% 12%",
          "--primary": "350 64% 34%",
          "--primary-foreground": "40 70% 94%",
          "--secondary": "38 45% 82%",
          "--secondary-foreground": "20 40% 14%",
          "--muted": "38 45% 82%",
          "--muted-foreground": "25 22% 28%",
          "--accent": "40 55% 46%",
          "--accent-foreground": "20 40% 12%",
          "--destructive": "0 65% 45%",
          "--destructive-foreground": "40 70% 94%",
          "--border": "38 35% 70%",
          "--input": "38 35% 70%",
          "--ring": "350 64% 34%",

          "--ink": "20 40% 12%",
          "--parchment": "40 62% 88%",
          "--statblock-header": "350 64% 34%",
          "--statblock-rule": "25 22% 38%",
          "--initiative-active": "350 64% 34%",
          "--presence-online": "155 45% 34%",
          "--sync-ok": "155 45% 34%",
          "--sync-warn": "40 65% 40%",
          "--sync-busy": "25 22% 28%"
        },
        "texture": {
          "rule": "Texture must be subtle, non-repeating-looking, and never reduce contrast. Apply as a low-opacity overlay on page background only.",
          "css_example": "bg-[hsl(var(--background))] before:content-[''] before:fixed before:inset-0 before:pointer-events-none before:opacity-[0.08] before:bg-[url('/assets/textures/parchment.jpg')] before:bg-cover before:bg-center",
          "recommended_assets": [
            {
              "category": "parchment_background",
              "url": "https://images.unsplash.com/photo-1656055450593-5f9fc1e88b65?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85",
              "notes": "Warm beige subtle texture; use as fixed overlay at 6–10% opacity."
            }
          ]
        }
      }
    }
  },

  "typography": {
    "google_fonts": {
      "display_heading": {
        "family": "Cinzel",
        "weights": [600, 700],
        "usage": "Brand headings, campaign titles, stat block name header"
      },
      "body_serif": {
        "family": "Spectral",
        "weights": [400, 500, 600],
        "usage": "Long-form reading: spell descriptions, stat block traits"
      },
      "ui_sans": {
        "family": "Manrope",
        "weights": [500, 600, 700],
        "usage": "UI labels, buttons, tabs, tables, initiative rows"
      },
      "mono": {
        "family": "IBM Plex Mono",
        "weights": [500, 600],
        "usage": "Dice notation, inline commands (/loot), IDs"
      }
    },
    "tailwind_mapping": {
      "recommendation": "Set CSS variables for font families and map in tailwind.config if available; otherwise use utility classes via arbitrary values.",
      "css_vars": {
        "--font-display": "'Cinzel', ui-serif, Georgia, serif",
        "--font-body": "'Spectral', ui-serif, Georgia, serif",
        "--font-ui": "'Manrope', ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        "--font-mono": "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
      },
      "utility_examples": {
        "display": "font-[var(--font-display)]",
        "body": "font-[var(--font-body)]",
        "ui": "font-[var(--font-ui)]",
        "mono": "font-[var(--font-mono)]"
      }
    },
    "type_scale": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-[var(--font-display)] tracking-tight",
      "h2": "text-base md:text-lg font-[var(--font-ui)] text-muted-foreground",
      "section_title": "text-xl md:text-2xl font-[var(--font-ui)] font-semibold",
      "card_title": "text-lg font-[var(--font-ui)] font-semibold",
      "body": "text-sm md:text-base font-[var(--font-body)] leading-7",
      "ui_small": "text-xs md:text-sm font-[var(--font-ui)]",
      "mono_small": "text-xs font-[var(--font-mono)]"
    }
  },

  "layout": {
    "breakpoints": {
      "tablet_portrait": 768,
      "tablet_landscape": 1024,
      "desktop": 1280,
      "wide": 1920
    },
    "grid": {
      "container": "max-w-[1400px] px-4 md:px-6 lg:px-8",
      "workspace": {
        "pattern": "3-region",
        "regions": {
          "left_rail": "Initiative / navigation (sticky)",
          "main": "Primary content (stat blocks, sheets)",
          "right_drawer": "Details / quick edit / chat-like activity"
        },
        "tablet": "On 768–1024: left rail collapses to Drawer; right drawer becomes Sheet overlay.",
        "desktop": "On >=1280: show left rail + main + right drawer simultaneously."
      }
    },
    "density_rules": [
      "Use 2–3x more spacing than feels comfortable: prefer gap-3/4/6 over gap-2.",
      "For dense lists (initiative, spells): use ScrollArea with sticky headers.",
      "Never center-align whole pages; use left-aligned reading flow."
    ]
  },

  "iconography": {
    "primary": {
      "library": "lucide-react",
      "usage": "All general UI icons (search, settings, tabs, chevrons, plus/minus)."
    },
    "fantasy_specific": {
      "recommendation": "Use a small curated set of SVG icons for conditions/classes (not a huge pack). Keep them monochrome and token-colored.",
      "options": [
        {
          "name": "game-icons.net (curate + self-host SVGs)",
          "why": "Large fantasy icon library; pick only what you need (conditions, classes).",
          "url": "https://game-icons.net/"
        }
      ],
      "rules": [
        "Do not mix styles: keep stroke weight consistent with Lucide (2px-ish).",
        "Icons inherit currentColor; color via semantic tokens (muted/primary/destructive)."
      ]
    }
  },

  "components": {
    "component_path": {
      "shadcn": {
        "button": "/app/frontend/src/components/ui/button.jsx",
        "card": "/app/frontend/src/components/ui/card.jsx",
        "tabs": "/app/frontend/src/components/ui/tabs.jsx",
        "badge": "/app/frontend/src/components/ui/badge.jsx",
        "toggle_group": "/app/frontend/src/components/ui/toggle-group.jsx",
        "toggle": "/app/frontend/src/components/ui/toggle.jsx",
        "switch": "/app/frontend/src/components/ui/switch.jsx",
        "select": "/app/frontend/src/components/ui/select.jsx",
        "command": "/app/frontend/src/components/ui/command.jsx",
        "dialog": "/app/frontend/src/components/ui/dialog.jsx",
        "sheet": "/app/frontend/src/components/ui/sheet.jsx",
        "drawer": "/app/frontend/src/components/ui/drawer.jsx",
        "scroll_area": "/app/frontend/src/components/ui/scroll-area.jsx",
        "separator": "/app/frontend/src/components/ui/separator.jsx",
        "progress": "/app/frontend/src/components/ui/progress.jsx",
        "tooltip": "/app/frontend/src/components/ui/tooltip.jsx",
        "table": "/app/frontend/src/components/ui/table.jsx",
        "input": "/app/frontend/src/components/ui/input.jsx",
        "textarea": "/app/frontend/src/components/ui/textarea.jsx",
        "calendar": "/app/frontend/src/components/ui/calendar.jsx",
        "sonner": "/app/frontend/src/components/ui/sonner.jsx"
      },
      "custom_to_build": {
        "StatBlock": "src/components/stat-block/StatBlock.js",
        "InitiativeTracker": "src/components/initiative/InitiativeTracker.js",
        "SpellCard": "src/components/spells/SpellCard.js",
        "LootCard": "src/components/loot/LootCard.js",
        "CharacterSheet": "src/components/characters/CharacterSheet.js",
        "ConnectionBanner": "src/components/realtime/ConnectionBanner.js",
        "AutosaveIndicator": "src/components/realtime/AutosaveIndicator.js",
        "PresenceStack": "src/components/realtime/PresenceStack.js",
        "CommandPalette": "src/components/command/CommandPalette.js",
        "ShortcutHelp": "src/components/command/ShortcutHelpDialog.js"
      }
    },

    "StatBlock": {
      "goal": "Canonical D&D 5e look: red header, serif body, tight rules, ability score boxes; responsive 2-column at >=1280, single column on tablet.",
      "structure": {
        "header": ["Name", "Size type, alignment"],
        "core_lines": ["Armor Class", "Hit Points", "Speed"],
        "abilities": ["STR", "DEX", "CON", "INT", "WIS", "CHA"],
        "details": ["Saving Throws", "Skills", "Damage Resistances", "Senses", "Languages", "Challenge"],
        "traits": ["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions", "Lair Actions"]
      },
      "visual_specs": {
        "container": "rounded-lg border bg-card text-card-foreground overflow-hidden",
        "header_bar": "bg-[hsl(var(--statblock-header))] text-[hsl(var(--primary-foreground))] px-4 py-3",
        "header_name": "font-[var(--font-display)] text-xl md:text-2xl leading-tight",
        "subline": "font-[var(--font-ui)] text-xs md:text-sm opacity-90",
        "body": "px-4 py-4 font-[var(--font-body)]",
        "rule": "h-px bg-[hsl(var(--statblock-rule))]/40 my-3",
        "label": "font-[var(--font-ui)] font-semibold tracking-wide",
        "stat_line": "flex items-baseline justify-between gap-3 text-sm md:text-base",
        "two_column": "lg:columns-2 lg:gap-8 [column-fill:_balance]",
        "avoid_column_breaks": "[break-inside:avoid]"
      },
      "accessibility": {
        "screen_reader": [
          "Wrap stat block in <section aria-label=\"Monster stat block\">",
          "Use <dl> for labeled stats (AC/HP/Speed) and ability scores",
          "Ensure header contrast AA in all themes"
        ]
      },
      "data_testids": {
        "root": "stat-block",
        "name": "stat-block-name",
        "ac": "stat-block-armor-class",
        "hp": "stat-block-hit-points",
        "speed": "stat-block-speed",
        "cr": "stat-block-challenge-rating"
      }
    },

    "InitiativeTracker": {
      "goal": "Marquee combat HUD: unmistakable active turn, fast inline edits, spoiler-safe toggles, and real-time presence.",
      "layout": {
        "desktop": "Left rail list (sticky) + main detail panel + optional right activity drawer",
        "tablet": "List in main; detail opens in Sheet/Drawer",
        "list_item_height": "min-h-[72px] (touch target)"
      },
      "states": {
        "active_turn": {
          "style": "2px outline + subtle pulse glow (reduced-motion safe)",
          "classes": "relative rounded-lg border bg-card px-3 py-3 outline outline-2 outline-[hsl(var(--initiative-active))] shadow-[0_0_0_1px_hsl(var(--initiative-active)/0.25)]",
          "motion": "animate only box-shadow opacity; no transform"
        },
        "inactive": {
          "classes": "rounded-lg border bg-card px-3 py-3 hover:bg-muted/40"
        },
        "hidden_hp": {
          "player_view": "Show HP as ‘—’ or ‘Unknown’ with tooltip ‘Hidden by DM’",
          "dm_view": "Toggle Switch labeled ‘Hide HP from players’"
        }
      },
      "subcomponents": {
        "turn_controls": {
          "next_turn": "Primary Button (n shortcut)",
          "round_counter": "Badge + small stepper",
          "surprise_round": "Badge variant=secondary",
          "lair_action": "Marker row at initiative 20 with crown icon"
        },
        "hp_controls": {
          "pattern": "Inline -/+ buttons + numeric input; Progress bar for %",
          "classes": {
            "hp_bar": "h-2 rounded-full bg-muted overflow-hidden",
            "hp_fill": "h-full rounded-full bg-[hsl(var(--presence-online))]"
          },
          "micro_interaction": "On HP change: flash background (fade) + announce via aria-live"
        },
        "conditions": {
          "pattern": "ToggleGroup multi-select with pill badges",
          "pill": "rounded-full px-2.5 py-1 text-xs font-[var(--font-ui)] border bg-muted/40 hover:bg-muted",
          "color": "Use semantic: destructive for ‘Poisoned’ etc only if it improves clarity; otherwise muted + icon"
        },
        "concentration": {
          "pattern": "Small Switch + ring indicator",
          "indicator": "Left border accent: border-l-4 border-l-[hsl(var(--brand-gold))]"
        },
        "death_saves": {
          "pattern": "3 success + 3 fail pips (clickable)",
          "pip": "w-6 h-6 rounded-full border grid place-items-center",
          "success": "bg-[hsl(var(--presence-online))]/15 border-[hsl(var(--presence-online))]",
          "fail": "bg-[hsl(var(--destructive))]/15 border-[hsl(var(--destructive))]",
          "a11y": "Each pip is a button with aria-pressed and label ‘Death save success 1’"
        },
        "legendary_actions": {
          "pattern": "Counter chips (0–3) with +/−",
          "chip": "rounded-md border px-2 py-1 font-[var(--font-mono)] text-xs"
        }
      },
      "realtime_affordances": {
        "presence": "Avatar stack with green dot; show ‘typing…’ in activity drawer",
        "update_flash": "When a row updates from another user: brief left-edge highlight (opacity fade)",
        "claim_events": "Loot claims appear as toast + activity log entry"
      },
      "keyboard": {
        "shortcuts": {
          "help": "?",
          "next_turn": "n",
          "focus_search": "/",
          "command_palette": "cmd+k / ctrl+k"
        },
        "focus_management": [
          "Active turn row gets tabindex=0 and is focusable",
          "n triggers next turn only when not typing in an input",
          "Command palette traps focus while open"
        ]
      },
      "data_testids": {
        "root": "initiative-tracker",
        "next_turn": "initiative-next-turn-button",
        "round_counter": "initiative-round-counter",
        "combatant_row": "initiative-combatant-row",
        "hp_minus": "initiative-hp-minus-button",
        "hp_plus": "initiative-hp-plus-button",
        "conditions": "initiative-conditions-toggle-group",
        "concentration": "initiative-concentration-switch",
        "death_saves": "initiative-death-saves"
      }
    },

    "SpellCard": {
      "goal": "Readable long descriptions with quick metadata; supports prepared lists + slot tracking.",
      "layout": {
        "header": "Spell name + level/school badge + casting time",
        "meta_grid": "2 columns on tablet, 3 on desktop",
        "description": "Serif body, comfortable line-height"
      },
      "classes": {
        "card": "rounded-xl border bg-card p-4",
        "title": "font-[var(--font-ui)] font-semibold text-base md:text-lg",
        "badge": "font-[var(--font-mono)] text-[11px]",
        "desc": "mt-3 font-[var(--font-body)] text-sm md:text-base leading-7 text-foreground/90"
      },
      "prepared_interactions": {
        "add_remove": "Use Button variant=secondary; show toast ‘Added to prepared’",
        "slot_pips": "Clickable circles (ToggleGroup) per level; filled uses accent"
      },
      "data_testids": {
        "root": "spell-card",
        "add_prepared": "spell-add-prepared-button",
        "remove_prepared": "spell-remove-prepared-button"
      }
    },

    "LootCard": {
      "goal": "Fast claim flow with clear ownership + audit trail.",
      "layout": "Card with item name, rarity badge, quantity, DM notes; Claim button right-aligned.",
      "states": {
        "available": "Primary Claim button",
        "claimed": "Disabled button + ‘Claimed by X’ line",
        "contested": "If multiple claims: show AlertDialog resolution for DM"
      },
      "classes": {
        "rarity_badge": "rounded-full border px-2 py-0.5 text-xs font-[var(--font-ui)]",
        "claim_button": "min-w-[96px]"
      },
      "data_testids": {
        "root": "loot-card",
        "claim": "loot-claim-button",
        "claimed_by": "loot-claimed-by"
      }
    },

    "CharacterSheet": {
      "goal": "Tablet-friendly sheet with quick-edit stats and spell slots.",
      "layout": {
        "top": "Name + class/level + AC/HP quick tiles",
        "middle": "Ability scores grid (2x3 on tablet, 3x2 on desktop)",
        "bottom": "Tabs: Features / Spells / Inventory"
      },
      "components": {
        "tabs": "Use shadcn Tabs",
        "ability_tile": "Card with big score + small mod",
        "slot_tracker": "Row of clickable pips per level + Long Rest button"
      },
      "data_testids": {
        "root": "character-sheet",
        "hp_current": "character-hp-current",
        "ac": "character-armor-class",
        "long_rest": "character-long-rest-button"
      }
    },

    "CampaignCard": {
      "goal": "Dashboard scanning: campaign name, role badge, next session date, presence.",
      "layout": "Card with left title stack + right role badge; footer shows members avatars.",
      "data_testids": {
        "root": "campaign-card",
        "open": "campaign-open-link",
        "invite": "campaign-invite-code"
      }
    },

    "EmptyStates": {
      "rules": [
        "Always include: title, 1–2 lines body, 1 primary CTA, optional secondary link",
        "Use illustration only if subtle and monochrome; avoid cheesy fantasy art",
        "Keep within Card; do not use large gradients"
      ],
      "classes": {
        "wrap": "rounded-xl border bg-card p-6 md:p-8",
        "title": "font-[var(--font-ui)] font-semibold text-lg",
        "body": "mt-2 text-sm md:text-base text-muted-foreground font-[var(--font-body)]",
        "cta_row": "mt-5 flex flex-wrap gap-3"
      },
      "data_testids": {
        "root": "empty-state",
        "primary_cta": "empty-state-primary-cta"
      }
    },

    "Toasts": {
      "library": "sonner",
      "rules": [
        "Use for: loot claimed, saved, reconnecting, invite copied",
        "Keep copy short; include action when reversible (Undo claim if allowed)"
      ],
      "styles": {
        "success": "border-[hsl(var(--sync-ok))]/40",
        "warning": "border-[hsl(var(--sync-warn))]/40",
        "error": "border-[hsl(var(--destructive))]/40"
      }
    },

    "ConnectionIndicator": {
      "goal": "Always-visible connection state without being noisy.",
      "pattern": "Top banner (sticky) only when reconnecting/offline; otherwise show small dot + ‘Live’ in header.",
      "banner": {
        "classes": "sticky top-0 z-50 border-b bg-[hsl(var(--card))] text-[hsl(var(--card-foreground))]",
        "content": "Left: spinner + ‘Reconnecting…’ Right: ‘Retry now’ button"
      },
      "data_testids": {
        "banner": "connection-state-banner",
        "status": "connection-state-status"
      }
    },

    "AutosaveIndicator": {
      "pattern": "Small inline status near page title: ‘Saving…’ → ‘Saved’ with timestamp.",
      "a11y": "Use aria-live=polite",
      "data_testids": {
        "root": "autosave-indicator",
        "text": "autosave-indicator-text"
      }
    }
  },

  "motion": {
    "principles": [
      "Premium + subtle: opacity/blur/outline changes, not bouncy transforms",
      "Respect prefers-reduced-motion: disable pulses and smooth scrolling",
      "Use motion to clarify state: active turn, updated values, opened drawers"
    ],
    "durations": {
      "fast": "120ms",
      "base": "180ms",
      "slow": "240ms"
    },
    "easings": {
      "standard": "cubic-bezier(0.2, 0.8, 0.2, 1)",
      "emphasis": "cubic-bezier(0.2, 0.9, 0.2, 1)"
    },
    "no_universal_transition": "Never use transition: all. Only transition color/background-color/border-color/opacity/box-shadow.",
    "examples": {
      "button": "transition-colors duration-150",
      "card_hover": "transition-[background-color,border-color,box-shadow] duration-180",
      "active_turn_pulse": "Use keyframes that animate box-shadow opacity only"
    }
  },

  "accessibility": {
    "wcag": "AA",
    "focus": {
      "ring": "Use ring-2 ring-[hsl(var(--ring))] ring-offset-2 ring-offset-[hsl(var(--background))]",
      "never_remove_outline": true
    },
    "keyboard_navigation": {
      "requirements": [
        "All controls reachable via Tab",
        "Initiative list supports arrow-key navigation (roving tabindex recommended)",
        "Dialogs/Sheets trap focus",
        "Cmd/Ctrl+K opens Command palette"
      ]
    },
    "screen_readers": {
      "requirements": [
        "Use aria-labels on icon-only buttons (HP +/−, next turn)",
        "Use aria-live for autosave + connection state",
        "Stat blocks use semantic <dl>/<dt>/<dd> and headings"
      ]
    },
    "reduced_motion": {
      "css": "@media (prefers-reduced-motion: reduce) { .motion-safe-only { animation: none !important; transition-duration: 0ms !important; scroll-behavior: auto; } }",
      "behavior": [
        "Disable active turn pulse; keep static outline",
        "Avoid parallax; keep simple fades"
      ]
    },
    "contrast_pairings": {
      "rules": [
        "Never place gold text on parchment without dark ink",
        "Stat block header must keep AA: use near-white text in dark theme; in parchment use parchment-foreground with sufficient contrast"
      ]
    }
  },

  "realtime_patterns": {
    "presence": {
      "component": "Avatar stack + tooltip list",
      "colors": "Online dot uses --presence-online",
      "data_testids": {
        "root": "presence-stack",
        "user": "presence-user"
      }
    },
    "activity_log": {
      "pattern": "Right drawer timeline: ‘A claimed Potion of Healing’ with timestamp",
      "a11y": "Use <ol> with time elements"
    }
  },

  "command_palette": {
    "component": "shadcn Command",
    "behavior": [
      "Cmd/Ctrl+K opens palette",
      "Search supports fuzzy match",
      "Group actions: Navigation, Combat, Loot, Characters",
      "Show shortcuts on right"
    ],
    "data_testids": {
      "open": "command-palette-open",
      "input": "command-palette-input",
      "item": "command-palette-item"
    }
  },

  "image_urls": {
    "background_textures": [
      {
        "category": "parchment_theme_overlay",
        "description": "Subtle parchment texture overlay for parchment theme only (6–10% opacity).",
        "url": "https://images.unsplash.com/photo-1656055450593-5f9fc1e88b65?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      }
    ],
    "decorative_dark": [
      {
        "category": "dark_theme_vignette_reference",
        "description": "Optional subtle vignette/noise reference image (do not use as heavy background).",
        "url": "https://images.unsplash.com/photo-1608471551011-69c5cac6d910?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      }
    ]
  },

  "libraries": {
    "recommended": [
      {
        "name": "framer-motion",
        "why": "Optional for subtle presence/enter transitions and reduced-motion handling.",
        "install": "npm i framer-motion",
        "usage_notes": "Use only for opacity/blur transitions; avoid layout-jank transforms. Wrap with prefers-reduced-motion checks."
      },
      {
        "name": "react-hotkeys-hook",
        "why": "Clean keyboard shortcut handling for ?, n, /, cmd+k.",
        "install": "npm i react-hotkeys-hook",
        "usage_notes": "Ignore shortcuts when focus is inside input/textarea/contenteditable."
      }
    ]
  },

  "instructions_to_main_agent": {
    "critical": [
      "Create theme classes (.theme-dark default, .theme-light, .theme-parchment) and move existing .dark tokens to theme-dark or keep .dark but ensure default is dark.",
      "Remove/avoid App.css centered header patterns; do not use .App { text-align:center }.",
      "All interactive + key informational elements MUST include data-testid (kebab-case).",
      "StatBlock must follow canonical layout: red header, serif body, ability boxes, rules, responsive columns.",
      "InitiativeTracker must be tablet-first: 72px min row height, big touch targets, ScrollArea.",
      "Connection banner + autosave indicator must use aria-live and be visible.",
      "Do not use gradients beyond 20% viewport; never on text-heavy areas; never on small UI elements."
    ],
    "suggested_app_shell": [
      "Top app bar: campaign/session title left; presence + connection dot center/right; theme toggle + user menu right.",
      "Session workspace: Tabs (Encounters/Loot/Pinned/Players) with keyboard shortcuts shown in Command palette.",
      "Encounter page: left initiative rail + main detail; right drawer for activity log."
    ]
  },

  "general_ui_ux_design_guidelines_appendix": "- You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals."
}
