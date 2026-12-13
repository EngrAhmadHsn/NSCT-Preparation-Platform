# Prototyping, Playtesting, Monetisation and Publishing

**Prototyping** builds the cheapest artefact that can falsify a design assumption; **playtesting** observes representative players to learn whether the game communicates, challenges and engages as intended. **Monetisation** chooses how the game earns revenue, and **publishing** packages, certifies and releases it. These are linked: the business model shapes session design and content cadence, while playtests must test the actual model's effect on behaviour and trust [1].

## Prototyping and playtesting mechanics

Use paper prototypes for rules/economy, digital greyboxes for movement/camera, and Wizard-of-Oz prototypes for systems not yet implemented. Write the question before building: "Can players predict the guard's next position?" is testable; "Is it fun?" is too broad. Keep prototypes disposable and timeboxed; do not let them silently become production code [1][2].

A playtest plan defines participant profile, build/version, tasks, metrics, observation method and consent. Combine behavioural telemetry (completion, deaths, time, retries, quit points) with observation and interviews. Ask neutral questions ("What did you think the symbol meant?") rather than leading ones ("Wasn't the jump obvious?"). Separate usability defects, balance issues and preference. Small repeated tests with the right audience usually beat one large late test; beware friends/family bias, expert bias and testing only the tutorial.

Iterate one hypothesis at a time where possible: change the cue, rerun the same task, compare. Keep a decision log and regression-test earlier fixes.

## Monetisation and publishing

**Premium** sells the full game up front; **free-to-play** lowers entry friction and earns through cosmetics, expansions, battle passes, subscriptions or advertising; **in-app purchases** can be consumable or permanent. Evaluate impact on design: energy timers, loot boxes and pay-to-win pressure can damage trust and may trigger regulation/platform rules. Prefer transparent prices, clear odds where required, parental controls and no dark patterns; ethical monetisation is also a retention strategy [2].

Publishing requires a store page (capsule art, screenshots, trailer, description, tags), age ratings (e.g., ESRB/PEGI/IARC processes), privacy/data disclosures, controller/platform support, achievements/cloud saves as applicable, localisation and certification. A **soft launch** in a limited market tests retention, stability, economy and support before global release. Track acquisition, conversion, retention (D1/D7/D30 as appropriate), session length, ARPDAU, crash-free sessions and refund/complaint reasons — but never at the expense of player privacy or wellbeing.

## Common pitfalls

- Prototyping the whole game instead of the risky assumption.
- Treating playtester suggestions as requirements; diagnose the underlying problem.
- Adding monetisation after design and discovering it breaks progression.
- Launching globally without device/network/support/load testing.
- Optimising short-term conversion while destroying trust and long-term retention.

## Sources

- [Game Developer — design and playtesting articles](https://www.gamedeveloper.com/design/)
- [Unity Learn — prototyping and production](https://learn.unity.com/)
- [ESRB — Ratings guide](https://www.esrb.org/ratings-guide/)