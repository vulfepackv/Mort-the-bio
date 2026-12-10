# Mortabio for Owlbear Rodeo

A dice roller and character sheet for the Mortabio ruleset, built as an Owlbear Rodeo extension. It has not been tested inside Owlbear yet, so expect to fix small things.

## Install

1. Host this folder as static files somewhere public (Netlify, Cloudflare Pages, Vercel, or GitHub Pages). Host at the root of a domain if you can.
2. In Owlbear Rodeo, open your profile, choose Extensions, then Add Extension, and paste the URL of `manifest.json`.
3. Open the Mortabio action from the toolbar.

If the icon or popover doesn't load from a sub-folder URL, change the paths in `manifest.json` to start with `/` or host at the root.

The page imports the Owlbear SDK from a CDN (`@3`). Pin an exact version once it works.

## What it does

- **Roll:** any stat or skill, with bonus dice. A pool of 0 rolls one die and rerolls it if it succeeds, so it needs two successes.
- **Contest:** your pool against an opponent's. Most successes wins, then the higher dice total, then a coin flip.
- **Resist:** Stun (Resolve), Blind (Senses), and Fire (Movement), rolling the stat itself and needing 2 successes.
- **Initiative:** 1d6 plus Movement.
- **Damage:** a formula like `2d6+3`, minus armor unless Crit is ticked.
- **Sheet:** stats, skills, HP, armor, fatigue, niche, mutations, and status counters. It saves in your browser.
- **Shared log:** rolls are sent to everyone else in the room as notifications.

## Rules choices to review

- Critical hit: two or more 6s and no 1s.
- Fumble: two or more 1s and no successes (the old rule, since no new one was set).
- Contest tie-break: higher total of all dice, then a coin flip.

All rules and data live in `rules.js`, so you can change them there.
