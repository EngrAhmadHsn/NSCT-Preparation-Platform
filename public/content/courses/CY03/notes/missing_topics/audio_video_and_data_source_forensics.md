# Audio, Video and Data Source Forensics

Audio/video evidence includes CCTV/DVR exports, body-worn cameras, phone recordings, conferencing files and streamed media. Its problem is interpretation: compression, proprietary containers and transcoding can remove or invent apparent detail, while timestamps and metadata may reflect device settings rather than reality. The forensic task is to preserve the original, document provenance, and distinguish what the recording shows from what it proves [1].

## Acquisition and format mechanics

Identify the source device, recording mode, time zone/clock offset, export method and user/account. Acquire the native/original export where possible, not a screen recording or a messaging-app copy. Preserve the player/codec supplied by the vendor only as an additional item; standard tools may not decode proprietary streams. Hash originals and work on copies. Record resolution, frame rate, codec/container, bitrate, audio channels and metadata, and check whether frames are duplicated, dropped or variable-rate [1][2].

Containers (MP4/MOV/AVI/MKV) hold streams and metadata; codecs (H.264/H.265/AAC etc.) compress them. Re-encoding can change quality and metadata, so never present a converted file as the original. For DVR systems, export the native clip plus the vendor player, configuration/audit logs and time source; note camera mapping and any gaps. Enhancement must be conservative, repeatable and disclosed: cropping, stabilisation or frame interpolation must not create detail used for identification. Keep both the untouched original and every derivative with processing steps [2].

## Authenticity and analysis

Authenticity is assessed from provenance, chain of custody, device logs, file structure, metadata consistency and independent corroboration. Compression artefacts, inconsistent timestamps, missing frames or abrupt audio changes are indicators to investigate, not automatic proof of tampering. A clock that is 12 minutes fast can be verified against a known event and corrected analytically. Corroborate with access-control logs, network records, witness accounts and other cameras. For audio, avoid claims about identity or exact words where noise, codec and enhancement make the content uncertain; use qualified transcription and, where needed, a specialist examiner.

## Other data sources

Investigations also use email headers and server logs, documents and revision history, databases, mobile backups, vehicle/telematics, badge/access control, cloud audit logs and backups. For each source record owner, system of record, retention, time basis, export method and completeness. A CSV export is a report, not the underlying database; preserve schema and query/parameters when the database is material.

## Common pitfalls

- Accepting a transcoded social-media clip as the original evidence.
- Treating metadata timestamps as trusted UTC without checking device settings.
- Over-enhancing faces/plates and then testifying to detail introduced by processing.
- Ignoring dropped frames, audio sync and variable frame rate.
- Reporting a single camera's view as the complete event.

## Sources

- [NIST SP 800-86](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)
- [NIST SP 800-101 Rev. 1](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-101r1.pdf)
- [NIST — Computer Forensics Tool Testing](https://www.nist.gov/itl/ssd/software-quality-group/computer-forensics-tool-testing-program-cftt)