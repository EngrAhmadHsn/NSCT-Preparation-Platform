# Editing and Post-Production

## Core idea

Editing turns raw takes into a coherent story, and post-production finishes that story to a delivery standard. The workflow is ordered to avoid rework: **ingest/sync -> assembly -> rough cut -> fine cut -> picture lock -> sound edit/mix + colour grade + titles/VFX -> final QC/export**. Picture lock means no further timing changes, so that sound, colour, and effects work is not invalidated. Training material for professional NLEs separates the craft into Edit, Color, Fairlight (audio), and Fusion (effects) pages, reflecting these distinct but linked stages (Blackmagic Design training: https://www.blackmagicdesign.com/products/davinciresolve/training).

## Mechanics

**Editing and transitions.** The assembly places takes in script order; the rough cut establishes structure; the fine cut trims pacing, performance, and continuity. Core operations are cuts, ripple/roll/slip/slide trims, J/L cuts (audio leads or follows picture), cutaways, and match-frame replacement. **Continuity editing** preserves screen direction, eyelines, and the 180-degree axis; **montage** compresses time or builds meaning by juxtaposition. Transitions should be motivated: a hard cut is the default; a dissolve suggests time passage or a soft connection; a wipe/iris is stylistic; a fade to/from black marks beginnings and ends. Overusing transitions weakens continuity. Multicam editing synchronizes angles by timecode or audio waveform before cutting between them (Blackmagic training, editing lessons: https://www.blackmagicdesign.com/products/davinciresolve/training).

**Colour correction and grading.** Correction comes first and is technical: set white balance and exposure, neutralize colour casts, match shots, and keep luma/chroma within legal delivery range using waveform, vectorscope, and parade scopes rather than a consumer monitor. Grading is creative: primary corrections affect the whole image; secondary corrections isolate a hue, brightness range, or masked region; a node-based pipeline makes the order of operations explicit. A still reference and shot matching are essential because the eye adapts to a cast after a few seconds (Blackmagic colour training: https://www.blackmagicdesign.com/products/davinciresolve/training).

**Titles and basic VFX.** Titles need legible type, sufficient contrast, adequate duration, and placement inside title-safe margins; lower thirds identify speakers, and end credits carry required attributions. Basic VFX include keying (green/blue screen), garbage mattes, tracking a mask or object, speed changes, stabilization, and simple compositing. Node-based compositing combines foreground, matte, and background with explicit merge operations and is the basis of Fusion-style work (https://www.blackmagicdesign.com/products/davinciresolve/fusion).

**Audio mixing.** Dialogue is the anchor: edit and clean it first, then add effects, ambience, and music. Set clip gain before fader moves, use subtractive EQ to reduce masking, compression to control dynamic range, panning to place sources, and buses to group dialogue/music/effects. Automation rides levels over time; a limiter on the master catches peaks. The mix must translate to small speakers and headphones, so check at low volume and in mono, not only on studio monitors (Fairlight training: https://www.blackmagicdesign.com/products/davinciresolve/training).

## Minimal worked example

A 60-second interview sequence: sync dual-system audio by waveform, assembly the answer, J-cut room tone under a cutaway, and trim pauses to the intended pace. Lock picture. In colour, balance the interview shot against a reference frame, match the cutaway, then apply a restrained warm look. Add a lower third for 5 seconds with the speaker's name. In Fairlight, dialogue bus -> light EQ/compression -> ambience under gaps -> music ducked beneath speech -> master limiter. Watch the full sequence once with scopes and once on a phone speaker before export.

## Common pitfalls

- Colour grading or mixing before picture lock, then repeating work after re-edits.
- Judging colour by eye on an uncalibrated display; scopes reveal clipping and casts that the eye adapts to.
- Titling too close to frame edges or leaving text up too briefly to read aloud.
- Keying without even screen lighting and spill suppression; edge chatter is harder to fix than a well-lit screen.
- Mixing only on loud studio monitors, producing dialogue that disappears on laptops and phones.

## Sources

- Blackmagic Design, DaVinci Resolve training (editing, colour, Fairlight, delivery): https://www.blackmagicdesign.com/products/davinciresolve/training
- Blackmagic Design, Fusion (node-based compositing and VFX): https://www.blackmagicdesign.com/products/davinciresolve/fusion