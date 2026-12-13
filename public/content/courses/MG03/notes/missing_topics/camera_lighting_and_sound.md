# Camera, Lighting and Sound

## Core idea

Production converts the plan into recorded signals. Three crafts must work together: **camera operation** controls what is framed and how motion is rendered; **lighting** controls exposure, contrast, depth, and mood; **sound recording** captures intelligible dialogue and usable ambience. The guiding principle is that acquisition quality is a ceiling - post-production can correct exposure or reduce noise only within the information actually recorded.

## Camera operation and composition

A camera image is determined by **lens choice, aperture, shutter speed, ISO/gain, focus, white balance, and frame rate**. Aperture controls depth of field (small f-number = shallow focus); shutter angle controls motion blur, with roughly 180 degrees (shutter speed about twice the frame rate, e.g. 1/50 s at 25 fps) giving natural motion; higher gain brightens the image but adds noise. Frame rate and resolution must be fixed before the shoot and matched to delivery, because mixed frame rates cause motion and conforming problems. White balance should be set manually per lighting setup rather than left on auto, which drifts within a shot.

Composition organizes the frame: the **rule of thirds** places subjects on third-lines; **headroom** and **lead room** leave space above the head and in the direction of gaze/movement; **depth** is built with foreground, subject, and background separation; **shot sizes** (wide, medium, close-up) and angles carry narrative meaning. The **180-degree rule** keeps the camera on one side of the action axis so screen direction is consistent, and the **30-degree rule** avoids jump cuts between similar shots. Movement - pan, tilt, tracking, handheld, gimbal - must be motivated and start/end on a steady frame. Focus, exposure, and recording checks (zebras, histogram, focus peaking, headphones) are part of operation, not optional extras.

## Lighting and sound recording

The classic setup is **three-point lighting**: a **key** (main source), **fill** (softens key shadows), and **back/rim light** (separates subject from background). The key-to-fill ratio sets contrast; hard sources create sharp shadows and soft/large sources create gradual ones. Practical constraints are colour temperature consistency (daylight and tungsten sources should not be mixed unintentionally), electrical safety, and heat/ventilation. Lighting is measured with a meter or camera scopes, not judged on an uncalibrated monitor.

For sound, use a directional microphone close to the speaker (often a boom just out of frame), set gain so peaks are below clipping (roughly -12 dBFS peaks for dialogue in 24-bit recording), and monitor with closed headphones. Record 30-60 seconds of **room tone** per location and **wild lines** for difficult dialogue. The signal chain is microphone -> preamp/recorder -> camera/audio recorder; every connection and battery is a failure point, so a backup recorder and a sync clap/slate are standard practice. Audio quality is judged by speech intelligibility and signal-to-noise ratio, not by waveform size alone.

## Minimal worked example

Interview at 25 fps, 1/50 s shutter. Camera A frames a medium close-up at f/2.8, 5600 K white balance, with the subject on the left third looking right. Key: a soft LED at 45 degrees camera-left; fill at lower intensity camera-right; a small backlight behind the subject. A second camera takes a wider safety shot from the same side of the axis. Sound: boom 0.5 m above the subject, recorder gain set for -12 dBFS peaks, camera scratch audio for sync, 60 s room tone, and a verbal/slate sync mark before the first answer. The editor now has matched colour, two cuttable angles, and clean dialogue with handles.

## Common pitfalls

- Auto exposure/white balance drifting during a take; lock settings after measurement.
- Crossing the 180-degree line or filming both shot sizes from nearly the same angle, producing jump cuts.
- Exposing for a bright background so faces are noisy; expose for the subject and control the background.
- Recording audio "hot" and clipping; digital clipping is not repairable. Peaks near 0 dBFS leave no headroom.
- Monitoring sound only from camera speakers; clothing rustle, hum, and wind are missed without headphones.

## Sources

- Blackmagic Design, DaVinci Resolve training (production-to-post workflow and Fairlight audio lessons): https://www.blackmagicdesign.com/products/davinciresolve/training