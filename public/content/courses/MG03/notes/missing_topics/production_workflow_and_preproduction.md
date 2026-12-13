# Production Workflow and Pre-Production

## Core idea

Video production is a pipeline with three phases: **pre-production** (planning everything before the camera rolls), **production** (shooting picture and sound), and **post-production** (editing, sound, colour, and delivery). The reason to separate them is cost: a missing shot discovered in the edit suite forces a reshoot, whereas the same omission caught in a storyboard is a pencil mark. Pre-production converts an idea into a shootable plan; production executes it; post-production assembles the material into the final programme. A professional training curriculum mirrors this division of labour - editing, colour, Fairlight audio, and Fusion effects are taught as distinct post-production crafts with delivery as the final stage (Blackmagic Design training: https://www.blackmagicdesign.com/products/davinciresolve/training).

## Mechanics of pre-production

The standard sequence and its artefacts:

1. **Concept and brief**: define purpose, target audience, duration, aspect ratio, delivery platform, and budget. These constrain every later decision.
2. **Script**: the written blueprint. A two-column **AV script** pairs pictures (visuals) with sound (dialogue, narration, music, effects) and approximate timings; a screenplay uses scene headings, action, and dialogue. The script determines the shot list, not the other way around.
3. **Storyboard**: a sequence of sketches, one per shot, showing framing, camera angle, movement, action, and transitions. Storyboards test continuity and pacing cheaply before equipment is booked.
4. **Shooting script / shot list**: numbered shots derived from the storyboard, grouped by location and setup to minimize company moves. Each entry records shot size, camera movement, lens intent, sound requirements, and props.
5. **Logistics**: location recce and permissions, release forms, cast/crew call sheets, equipment list, lighting/sound plan, schedule, risk assessment, and contingency for weather.
6. **Production workflow**: slate/identify every take, record room tone, log good takes, and back up camera cards using a checksum-verified copy before formatting. Backups follow a 3-2-1 style principle: multiple copies, on different media, with one off-site.
7. **Post workflow**: ingest and sync, assembly/rough cut, fine cut, picture lock, then sound mix, colour grade, titles/VFX, quality control, and export.

The invariant is **traceability**: every storyboard panel maps to a shot number, every shot to a script line, and every take to file metadata, so the editor can find material and the producer can prove rights.

## Minimal worked example: 30-second awareness clip

Brief: 30 s, 16:9, social media, one presenter, one location. The AV script is timed as 0-3 s hook (close-up + question), 3-20 s three demonstration shots with voice-over, 20-27 s result shot, 27-30 s title card + call to action. The storyboard has six panels; the shot list becomes six setups (presenter CU, two insert shots, wide, result CU, locked-off title background). A two-hour shoot is scheduled by grouping all presenter shots before inserts, with 30 minutes reserved for room tone, wild tracks, and pickup shots. In post, the editor builds the rough cut to the voice-over first, then picture-locks before colour and mixing, avoiding wasted grading on shots later removed.

## Common pitfalls

- Skipping the script and "shooting coverage" without a plan; this produces hours of footage and no narrative spine.
- Storyboards that ignore screen direction and the 180-degree rule, causing confusing cuts.
- Under-budgeting sound: noisy locations, no release forms, and no room tone cannot be fixed cheaply later.
- No media-management plan; a single camera card is not a backup.
- Starting colour or VFX before picture lock, then redoing work after re-edits.

## Sources

- Blackmagic Design, DaVinci Resolve training (editing, colour, Fairlight, Fusion, delivery): https://www.blackmagicdesign.com/products/davinciresolve/training