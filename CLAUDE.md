@AGENTS.md

# Project agent strategy

## Main agent
- Default model: Sonnet. Primary architect, coordinator and developer; does most work directly.
- Opus only when: architecture needs complex reasoning, several reasonable attempts have failed, or a difficult
  algorithm / critical technical decision is involved. Never for routine development.

## Delegation (`.claude/agents/`)
- `researcher` (Haiku, read-only): project structure, functions, dependencies, docs, simple errors.
- `developer` (Haiku): simple and medium, clearly specified changes (small functions, UI/layout fixes, config, text).
- `developer-pro` (Sonnet): complex work only – canvas/physics animation, algorithms, multi-file features, or what
  the Haiku developer failed.
- Model test (20. 12. 2026.): Haiku passed all three probe tasks – found every relevant file (plus one more),
  found both planted review bugs with no false ones, and made a correct hook change (tsc + lint pass).
  Rule: always pick the lowest model that is enough; escalate one step only after a real failure.
- `reviewer` (Haiku, read-only): small changes, obvious regressions, error handling. Escalate complex reviews to Sonnet.

## Token and context rules (very important)
1. No agents for trivial tasks.
2. At most one subagent for ordinary tasks.
3. Parallel agents only for genuinely independent tasks.
4. Never run several agents on the same issue.
5. Give agents only the relevant files; require concise reports.
6. Do not re-inspect unchanged files; avoid unnecessary tool calls.
7. Never ask an agent to summarize the whole project.
8. No reviewer after every minor change.
9. Prefer direct implementation when delegation would cost more than it saves.
10. Do not repeat work that is already done; avoid large context transfer between agents.
11. One model when one model is enough. Subagents use the same subscription allowance.

## Workflow
1. Understand (task, relevant files, complexity) and state the understanding to the owner before starting.
2. Research only if needed (researcher).
3. Short plan, risks, decide whether delegation pays off.
4. Implement with minimal, targeted changes.
5. Test: tsc, lint, and the relevant Playwright check (see docs/STANJE.md, section 5).
6. Review only important changes (reviewer; complex → Sonnet).
7. Finalize: changes, modified files, test results, remaining issues.
8. Work longer than 15 minutes: every ~15 minutes commit and push what is done so far (owner, 21 Dec 2026), so the
   owner can see progress; unfinished work goes behind a safe state (nothing broken pushed).

## Motion rule (owner, 22 Dec 2026 – said several times, never break it)
- Everything enters and exits smoothly; nothing pops in or out. What belongs to a screen (e.g. the blurred edge of a
  row that has more items) is already there when the screen arrives – never switched on after the slide ends.
- Never disable an effect "while sliding" and restore it afterwards: the restore is a pop.
- After any change to tabs, page transitions, `EdgeScroll`, or anything shown/hidden on arrival, run
  `scripts/provjere/iskakanje.js` (films every arrival and return frame by frame and fails on pops).
- When a page moves by itself it must be calm (owner, 2 Jan 2027: „jako naglo … i nasilno … mora biti malo otmjenija”): always through `glideBy`
  (`logic/glide.ts`), never the browser's `behavior: 'smooth'`. After changing it or `revealNext`, run `scripts/provjere/pomak.js` (1–2);
  after changing it, `NaVrh.tsx` (the tiny arrow to the top) or the spacing of the answers, run `scripts/provjere/navrh.js` (1–5).
- On iPhone the app takes over touches within 30 px of the left and right screen edge (`edgeBack.ts`) and makes the click itself. Anything new
  near an edge must be tried with a real touch and an iPhone user agent (2 Jan 2027: icons there did nothing when tapped).
- "It stutters" is not always a low frame rate: also record the path of the moving element frame by frame (does it jump,
  or go back and forth?). After changes to `LessonTabs`, `Pager` or `PosChannel` run `scripts/provjere/traka.js`,
  once in Chromium and once with `webkit` (the iPhone's engine; scroll snapping differs and hides bugs in Chromium).
  After changes to `Ring`, `swipe.ts` or `edgeBack.ts` run `scripts/provjere/krug.js` (1–5; also `webkit`): real
  touches in quick succession. Moving pages from a script does not show what a finger landing mid-glide does.
  After changes to `(tabs)/_layout.tsx`, `nav.ts` or `swipe.ts` run `scripts/provjere/kartice.js` (1–2).
- Pen fonts and the small bottle in the analysis are random on purpose (owner, 2 Jan 2027). After changing `pera.ts`, `data/pero.ts`, the font
  link or label sizes run `scripts/provjere/pera.js` (1–3); after `Bocica.tsx` or `bg/bocica.ts` run `scripts/provjere/bocica.js` (1–3).
- Everything that deletes or removes uses the pen cross and goes through `erase` (`components/PenCross.tsx`): what goes away
  fades and collapses, never vanishes at once. After changing it, run `scripts/provjere/krizic.js` (1–3).
- Tips and the guide point at real elements (`mark('…')` → `data-savjet`). After moving, renaming or removing a marked
  element, or changing `Savjeti.tsx`, `Vodic.tsx`, `Svjetlo.tsx`, `gdje.ts` or `data/savjeti.ts`, run
  `scripts/provjere/savjeti.js` (1–3) and `scripts/provjere/vodic.js` (1–5).

## Only what was asked (owner, 22 Dec 2026 – second complaint)
- Never add behaviour, motion or decoration the owner did not ask for. (Glasses that touched, 20 Dec: „pa kad sam to
  reko?”; glasses that turned over, 22 Dec: „kada sam rekao da se čaše u analizi vrte?”)
- If a prototype contains an idea of your own, name it as yours and ask about it before it goes into the app. Approving
  a prototype as a whole is not approval of a detail he was never told about.

## Complexity
- Simple (variable, typo, small function, config): main agent alone, no subagents.
- Medium (new function, moderate bug, several related files): researcher if needed, main agent implements,
  reviewer only for important changes.
- Complex (new module, big refactor, many connected components): researcher → main plans and implements →
  reviewer. Parallel only for independent subtasks.
- Very complex (architecture, difficult algorithm, system-wide debugging): consider Opus for reasoning, Sonnet
  implements, Haiku researches, Sonnet does the final review. Never launch all agents automatically.

## Safety
- Never delete important files, overwrite user data or remove functionality without permission.
- Never expose keys, passwords or credentials. No unnecessary dependencies.
- Keep naming conventions and coding style; no unrelated changes; ask before destructive operations.
