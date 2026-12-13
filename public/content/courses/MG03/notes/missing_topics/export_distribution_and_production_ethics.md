# Export, Distribution and Production Ethics

## Core idea

**Export/delivery** converts the finished timeline into a file or stream that the target platform can decode, while **distribution** delivers that file with the right metadata, rights, and quality control. The choices are not aesthetic afterthoughts: codec, container, bitrate, resolution, frame rate, colour space, and audio loudness determine whether the audience sees the intended image and whether the platform accepts the upload. **Production ethics** runs through the whole pipeline: obtain consent, respect copyright and privacy, represent people and events truthfully, and disclose material manipulation.

## Mechanics: formats and compression

A **container** (MP4, MOV, MXF, WebM) packages video, audio, subtitles, and metadata; a **codec** (H.264/AVC, H.265/HEVC, VP9, AV1, ProRes, DNxHR) compresses each stream. The ISO base media file format underlies MP4-style containers, which is why ".mp4" describes a wrapper rather than a guarantee of codec or quality (Library of Congress format description: https://www.loc.gov/preservation/digital/formats/fdd/fdd000079.shtml). **Lossless** compression preserves every sample but produces large files; **lossy** compression discards information judged less visible/audible and is what makes web video practical. Intraframe codecs compress each frame separately and are easier to edit; interframe codecs such as H.264 use keyframes plus predicted frames and are much smaller for delivery but harder to decode.

The central trade-off is **bitrate versus quality versus file size**:

\[
\text{file size (bits)} \approx \text{total bitrate (bits/s)}\times\text{duration (s)}.
\]

A 10-minute video at 8 Mbps video plus 320 kbps audio is about $8.32\times10^6\times600/8\approx624$ MB. Resolution, frame rate, motion, grain, and codec efficiency all change the bitrate needed. Upscaling a low-resolution source does not create detail; it only increases file size. Delivery settings should match the sequence: same frame rate and frame size unless a platform preset requires otherwise, square pixels for web, Rec.709 colour for standard HD delivery (ITU-R BT.709: https://www.itu.int/rec/R-REC-BT.709), and audio sample rate/bit depth requested by the distributor. For YouTube, H.264 video, AAC-LC audio, MP4 container, and the platform's recommended bitrates are a safe baseline; YouTube publishes resolution-specific upload settings (https://support.google.com/youtube/answer/1722171?hl=en).

Before distribution, run **QC** on the exported file, not just the timeline: check first/last frames, sync, flash frames, offline media, spelling, captions, colour range, and audio peaks. Captions can be delivered as a sidecar WebVTT file or burned in; WebVTT is a W3C-standard timed-text format (https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format). Preserve a high-quality **mezzanine master** (e.g. ProRes/DNxHR) plus the delivery copy, project file, fonts/licences, cue sheet, and checksum. Distribution metadata - title, description, tags, thumbnail, rights, credits, captions - is part of the deliverable. A sensible release sequence is private/unlisted upload, playback test on phone and desktop, then public release with a versioned filename.

## Distribution ethics

- **Copyright and licensing**: footage, music, photographs, and fonts are not free merely because they are online. Keep licences and releases; credit where required. Fair use/fair dealing is a context-specific legal defence, not automatic permission for short clips or educational use (Stanford fair-use overview: https://fairuse.stanford.edu/overview/fair-use/what-is-fair-use/).
- **Consent and privacy**: obtain informed appearance/location releases, take extra care with minors and vulnerable people, and avoid revealing private information.
- **Truthfulness**: do not stage events as documentary fact, alter quotes by deceptive editing, or use synthetic/manipulated media without disclosure. Editorial guidelines emphasize accuracy, fairness, and minimizing harm (BBC Editorial Guidelines: https://www.bbc.co.uk/editorialguidelines/).

## Minimal worked example

For a 5-minute 1080p25 film destined for YouTube: master in 10-bit 4:2:2 edit codec; export an H.264 MP4 at the platform's recommended 1080p bitrate with AAC 48 kHz audio and Rec.709 tagging; also archive a ProRes master. Watch the actual MP4 end-to-end, upload unlisted, verify captions and mobile playback, then publish with credits and licence records stored beside the master.

## Common pitfalls

- Exporting with a mismatched frame rate, causing judder or audio drift.
- Assuming MP4 always means H.264; the container can hold other codecs.
- Judging quality only by bitrate; codec, content, and encoder settings matter as much.
- Using "copyright-free" music without reading the licence terms or keeping proof.
- Publishing before QC on the rendered file, so a blank first frame or clipped audio reaches the audience.

## Sources

- YouTube Help, recommended upload encoding settings: https://support.google.com/youtube/answer/1722171?hl=en
- Library of Congress, ISO Base Media File Format: https://www.loc.gov/preservation/digital/formats/fdd/fdd000079.shtml
- ITU-R BT.709 recommendation: https://www.itu.int/rec/R-REC-BT.709
- MDN, WebVTT: https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format
- BBC Editorial Guidelines: https://www.bbc.co.uk/editorialguidelines/
- Stanford Libraries, fair-use overview: https://fairuse.stanford.edu/overview/fair-use/what-is-fair-use/