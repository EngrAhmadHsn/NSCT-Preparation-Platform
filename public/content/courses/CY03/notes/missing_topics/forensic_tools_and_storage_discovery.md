# Forensic Tools and Storage Discovery

Forensic tools automate extraction and correlation, but their output is only as reliable as the image, configuration and examiner interpretation behind it. The problem is coverage: modern media contain many file systems, deleted/ fragmented data and application formats, while manual parsing is infeasible. A validated tool plus independent corroboration makes the result defensible [1].

## Storage and file-system discovery

Begin by identifying the physical/logical device, interface, capacity, partitions and encryption. File systems such as NTFS, ext4 and APFS record metadata differently: NTFS uses the MFT and attributes; ext4 uses inode tables/extents and journaling; APFS uses containers, volumes, snapshots and copy-on-write. These structures determine where filenames, timestamps, permissions and data runs live, and what deletion or snapshot operations actually change. SSD TRIM/garbage collection and thin-provisioned/virtual disks make recovery less predictable than on magnetic media; do not promise recovery before examining the device [1][2].

**Deleted-file recovery** may use directory entries/inode metadata, journal history, file-system-aware recovery or **carving** by signatures and structure. Carving can recover content without a filename/path and is vulnerable to fragmentation and false positives. **Slack space** is the residual area between logical file end and allocated storage; unallocated space may contain remnants. Preserve the original image and record the exact recovery method and offsets.

## Toolchain and validation

Autopsy/The Sleuth Kit provide image ingestion, file-system analysis, keyword search, hash sets, timeline and reporting modules [1]. FTK Imager/Guymager-style tools acquire and preview images; Volatility analyses memory images (processes, handles, connections, injected code); Plaso/log2timeline builds super-timelines from many artefact types; Wireshark dissects network captures. These tools overlap but do not replace one another.

Validate the tool/version/function against a known test image before case use, check hash/known-answer results, and understand defaults (time zone, ignored files, hash sets). NIST's CFTT publishes test reports for specific forensic functions; a tool is not "validated for everything" because one function passed. Corroborate a surprising result with a second parser or manual structure inspection [2].

## Worked example

An examiner loads a verified E01 image into Autopsy with the correct UTC/local offset, runs hash lookup against a known-good/known-bad set, extracts event logs and browser artefacts, and exports a timeline. A carved JPEG has no original path, so the report labels it as carved with offset and does not invent a download source. A suspicious executable is checked in memory with Volatility and against disk Amcache/Prefetch-like artefacts where applicable.

## Common pitfalls

- Running tools against the original evidence instead of a verified copy.
- Accepting default time zones, hidden-file filters or keyword indexing as complete.
- Treating a hash match as proof of user intent, or a hash miss as proof of innocence.
- Reporting carved files without offsets/limitations.
- Installing unvetted plugins that alter or exfiltrate case data.

## Sources

- [Autopsy — digital forensics platform](https://www.autopsy.com/)
- [The Sleuth Kit](https://www.sleuthkit.org/)
- [Volatility Foundation](https://volatilityfoundation.org/)
- [NIST — Computer Forensics Tool Testing](https://www.nist.gov/itl/ssd/software-quality-group/computer-forensics-tool-testing-program-cftt)