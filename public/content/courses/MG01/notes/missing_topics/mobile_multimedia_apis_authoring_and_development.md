# Mobile Multimedia APIs, Authoring Tools, and Development

**Core definition and problem solved.** Mobile multimedia APIs let an application capture, decode, process, render, and encode text, images, audio, video, and animation without implementing codecs or hardware drivers. The engineering problem is integrating time-based media with a touch UI under mobile constraints: permissions, lifecycle interruptions, real-time deadlines, hardware variability, battery, and network variability. Authoring tools produce optimized assets; application code then orchestrates playback/capture through platform frameworks.

**Mechanics: platform APIs.** On **Android**, `MediaRecorder` captures audio/video to a configured container, while `MediaCodec` exposes hardware-backed encoders/decoders operating on input/output buffers ([MediaRecorder](https://developer.android.com/media/platform/mediarecorder); [MediaCodec reference](https://developer.android.com/reference/android/media/MediaCodec)). `MediaPlayer` handles simple playback and `CameraX` provides a lifecycle-aware camera API with use cases for preview, image capture, and video capture ([MediaPlayer](https://developer.android.com/media/platform/mediaplayer); [CameraX](https://developer.android.com/media/camera/camerax)). **Apple's AVFoundation** supplies `AVAsset`/`AVURLAsset` for timed media, `AVPlayer` for playback, and capture sessions for camera/microphone; PhotoKit manages photo-library assets ([AVFoundation](https://developer.apple.com/documentation/avfoundation); [AVPlayer](https://developer.apple.com/documentation/avfoundation/avplayer); [PhotoKit](https://developer.apple.com/documentation/photokit)). On the **web**, HTML media elements, Web Audio API for graph-based audio processing, WebCodecs for low-level codec access, and WebRTC for real-time capture/transport provide the cross-platform layer ([Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API); [WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API); [WebRTC](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)). **FFmpeg** is the standard authoring/transcoding toolchain: it demuxes containers, decodes, filters (scale, resample, overlay), encodes, and muxes outputs ([FFmpeg](https://ffmpeg.org/ffmpeg.html)).

**Development pipeline.** A typical multimedia app follows: request runtime permissions → configure capture/session or load asset → prepare decoder asynchronously → render audio/video on the correct clock → respond to lifecycle events (pause, release, resume) → handle errors and route changes → release native resources. The key invariant is **A/V sync**: audio and video timestamps must map to one presentation clock, and frames arriving after their deadline are dropped rather than displayed late. Real-time audio callbacks must be bounded and non-blocking; buffer sizes trade latency against glitch probability. For capture, resolution, frame rate, bitrate, and codec determine compute, storage, and thermal load. Media files should be written with the correct container/codec combination and fast-start metadata for progressive playback.

**Worked example (FFmpeg authoring + Android playback).** Produce a mobile ladder and HLS segments:

```bash
ffmpeg -i input.mov -vf "scale=-2:720" -c:v libx264 -profile:v main \
  -b:v 2500k -maxrate 2675k -bufsize 5000k -c:a aac -b:a 128k \
  -movflags +faststart lecture_720p.mp4
```

`-2` preserves aspect ratio with an even dimension; `-movflags +faststart` moves MP4 metadata to the front for web playback. In Android, a minimal `MediaPlayer` flow is `setDataSource(path) → setDisplay(surfaceHolder) → prepareAsync() → start()`, with `OnPreparedListener`, `OnErrorListener`, and `release()` in `onStop()`/destruction. For real-time capture, use `MediaRecorder` with `setVideoSource(SURFACE)` from CameraX and configure H.264/AAC in an MP4 container.

**Authoring tools.** Audacity-style waveform editors cut and normalize audio; image editors crop, color-correct, and export PNG/JPEG/WebP; video editors trim, composite, add titles, and encode H.264/AAC; animation tools create keyframed assets exported as video or sprite sequences. Assets should be authored once at high quality, then transcoded per target profile; loudness normalization, captions, thumbnails, and multiple bitrate renditions are part of the deliverable, not afterthoughts.

**Common pitfalls.** Forgetting runtime camera/microphone permission or privacy disclosure; doing codec work on the UI thread; leaking `MediaCodec`/`AVPlayer` instances by not releasing them; recording with an orientation/container mismatch; using variable-frame-rate screen capture where fixed timestamps are expected; assuming emulator camera/codec behavior matches devices; shipping only one bitrate; hardcoding a codec profile unsupported on older hardware; and blocking audio callbacks with file I/O or network calls.

## Sources
- [Android — MediaRecorder](https://developer.android.com/media/platform/mediarecorder)
- [Android — MediaCodec reference](https://developer.android.com/reference/android/media/MediaCodec)
- [Android — MediaPlayer](https://developer.android.com/media/platform/mediaplayer)
- [Android — CameraX](https://developer.android.com/media/camera/camerax)
- [Apple — AVFoundation](https://developer.apple.com/documentation/avfoundation)
- [Apple — AVPlayer](https://developer.apple.com/documentation/avfoundation/avplayer)
- [Apple — PhotoKit](https://developer.apple.com/documentation/photokit)
- [MDN — Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [MDN — WebCodecs API](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API)
- [MDN — WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [FFmpeg — Documentation](https://ffmpeg.org/ffmpeg.html)