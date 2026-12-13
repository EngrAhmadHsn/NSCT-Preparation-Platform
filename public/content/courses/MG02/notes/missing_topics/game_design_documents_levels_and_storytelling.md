# Game Design Documents, Levels and Storytelling

A **game design document (GDD)** is the shared, evolving description of a game's vision, mechanics, content, interfaces and production assumptions. Its problem is coordination: programmers, artists, writers, audio and QA need one current source of truth. A GDD is not a novel or a frozen contract; it should be as detailed as the team needs, versioned, and updated when playtests change the design [1].

## GDD structure and use

A practical GDD starts with a one-page concept: high concept, target audience/platform, player role, core loop, distinctive hook, scope and references. It then expands only the systems being built: controls and camera, rules/state, progression/economy, level list, UI/UX flows, art/audio direction, accessibility, save/telemetry, technical constraints and acceptance criteria. Each mechanic should state purpose, inputs, rules, feedback, edge cases and tuning parameters. Use diagrams and tables for state machines and data; link to prototypes rather than describing feel abstractly. Keep a decision log so old choices are not relitigated without new evidence [1][2].

## Level design and storytelling

Level design turns mechanics into a sequence of spaces and situations. **Greyboxing** builds a level from primitive geometry to test scale, routes and timing before art. Teach safely, test simply, then combine ideas and twist them. Control **pacing** by alternating tension and release; use landmarks, lighting, affordances and enemy/hazard placement to guide attention without text. Difficulty should come from new combinations and execution demands, not hidden information. Metrics include completion time, death locations, backtracking, resource use and where players stop understanding the objective [2].

Environmental storytelling communicates history through props, damage, layout and juxtaposition. Integrate narrative with play: a locked door, a recorded message and the player's need for a key can tell a story while advancing the objective. Ludonarrative dissonance arises when the story says one thing (scarcity, urgency, character values) and repeated mechanics reward the opposite. Preserve player agency: critical information should not depend on missing one collectible.

## Worked example

A GDD entry for a grappling hook states input, range, valid anchors, cooldown, failure feedback and camera behaviour. The greybox level first lets the player swing over a safe pit, then adds a moving anchor, then combines both with an enemy. A playtest shows players missing anchors because the reticle is unclear; the fix is a readability cue, not more tutorial text. The document records the new anchor-highlight rule and the test evidence.

## Common pitfalls

- Writing a large GDD before the core loop is fun.
- Building final art before greybox timing and scale are proven.
- Using collectibles as the only channel for essential plot or instructions.
- Treating playtest confusion as player failure rather than design feedback.

## Sources

- [Game Developer — design and production postmortems](https://www.gamedeveloper.com/design/)
- [Unity Learn — level design and prototyping resources](https://learn.unity.com/)