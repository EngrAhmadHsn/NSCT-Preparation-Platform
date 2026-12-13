# Multimedia Representation, Formats, and Compression

**Core definition and problem solved.** Multimedia is the integrated use of text, still images, audio, video, and animation. Raw media is enormous, so the field's central problem is representation: converting continuous analog signals into bits, then compressing them enough for storage and mobile delivery while preserving acceptable perceptual quality. Digital representation always involves **sampling** (discretizing an axis), **quantization** (mapping samples to finite levels), and **coding** (assigning bit patterns). Quality is bounded by sampling rate and bits per sample; compression exploits redundancy (spatial, temporal, statistical) and irrelevancy (human perception).

**Mechanics.**

- **Text** is coded as character sequences; Unicode assigns code points and UTF-8/UTF-16 encode them. A 1,000-character ASCII string is about 1 KB in UTF-8; the same text with non-Latin scripts may need 2–4 bytes per character ([Unicode 16.0](https://www.unicode.org/versions/Unicode16.0.0/)). Fonts/vector outlines render glyphs, unlike bitmap images.
- **Images** are pixel grids with width × height × bit depth. An 8-bit RGB image at 1920×1080 needs `1920×1080×24 = 49,766,400 bits ≈ 6.22 MB` uncompressed. Formats include lossless PNG, lossy JPEG, GIF, and WebP ([MDN image types](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Image_types); [PNG specification](https://www.libpng.org/pub/png/spec/)).
- **Audio** uses pulse-code modulation: sample rate, bit depth, and channels determine rate. CD audio is 44,100 samples/s × 16 bits × 2 channels = 1.411 Mbit/s. Nyquist requires a sampling rate above twice the highest frequency; telephone speech at 8 kHz captures roughly 300–3,400 Hz. MP3 is MPEG-1/2 Audio Layer III, using a filter bank/MDCT, psychoacoustic masking, and Huffman coding; 128 kbit/s stereo is a common delivery target ([MDN audio codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Audio_codecs)).
- **Video** is a timed image sequence plus audio. Uncompressed 1080p30 at 24 bpp is `6.22 MB × 30 ≈ 187 MB/s`. MPEG/H.264 removes spatial redundancy with transform/quantization and temporal redundancy with motion-compensated prediction. Frames form a GOP: **I** frames are intra-coded, **P** frames predict from past references, **B** frames use bi-directional prediction. H.264 (ITU-T H.264 / MPEG-4 AVC) uses integer transforms, variable block sizes, multiple reference frames, and a deblocking filter; its NAL unit structure supports packetized transport ([ITU-T H.264](https://www.itu.int/rec/T-REC-H.264)). Compression ratio is `uncompressed size / compressed size`; bitrate is `compressed bits / duration` ([MDN video codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Video_codecs)).
- **Animation** is synthetic timed imagery: keyframe interpolation, vector/raster sprites, or rendered frames, packaged as GIF, animated PNG/WebP, or video. The same frame-rate/resolution/bitrate bounds apply.

**Worked example.** A 10-second 1920×1080, 30 fps, 24-bpp clip is `6.22 MB × 300 = 1.866 GB`. Encoding at 4 Mbit/s yields `4 × 10 / 8 = 5 MB`, a ratio of about 373:1. Reducing to 1280×720 and 2 Mbit/s halves dimensions per axis (one-quarter pixels) and lowers delivery bandwidth, at visible quality cost.

**Common pitfalls.** Confusing container (MP4, WebM, MKV) with codec (H.264, AAC, VP9); assuming JPEG is lossless or repeated saves are safe; ignoring chroma subsampling (4:2:0 halves chroma resolution and is not ideal for sharp colored text); choosing sample rate below Nyquist and aliasing high frequencies; comparing quality only by bitrate across different codecs/resolutions; and forgetting that B-frames improve compression but add reordering delay.

## Sources
- [MDN — Image file types](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Image_types)
- [MDN — Audio codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Audio_codecs)
- [MDN — Video codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Video_codecs)
- [JPEG — Standard](https://jpeg.org/jpeg/)
- [PNG Specification](https://www.libpng.org/pub/png/spec/)
- [Unicode 16.0](https://www.unicode.org/versions/Unicode16.0.0/)
- [ITU-T — H.264 Advanced video coding](https://www.itu.int/rec/T-REC-H.264)