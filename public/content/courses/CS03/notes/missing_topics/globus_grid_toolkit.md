# Globus: managed, high-throughput data transfer for distributed science

## Core idea and the problem it solves

Globus is the grid/cyberinfrastructure software stack that grew out of the Globus Project (Foster, Kesselman, Argonne National Laboratory / University of Chicago). It exists to solve one recurring distributed-systems problem: moving *very large* file collections between heterogeneous storage systems that are separated by institutional firewalls, NAT and wide-area links, at a rate that saturates the link and survives the failure modes that kill `scp`/`rsync` on 100 TB jobs ([Globus.org](https://www.globus.org/)).

Two generations matter for an NSCT student. The **Globus Toolkit** (GRAM job submission, GridFTP, GSI certificates, GASS) was the reference grid middleware; support for the open-source Globus Toolkit **ended in January 2018** ([Globus Toolkit support changes](https://github.com/globus/globus-toolkit/blob/globus_6_branch/support-changes.md)). The **current Globus platform** is a hosted service: Globus Auth (federated identity), Globus Transfer, Globus Connect Server v5 / Connect Personal, plus Flows, Timers, Search and Compute ([Globus Docs](https://docs.globus.org/)).

## Mechanics

1. **Collections, not endpoints.** Since Globus Connect Server v5 the two jobs of the old endpoint are split: *collections* expose data, *Globus Connect Server endpoints* do administration ([Transfer FAQ](https://docs.globus.org/faq/transfer-sharing/)). Mapped collections expose a storage path; guest collections share a sub-tree of one. Connect Personal turns a laptop/desktop into a collection and works behind NAT because it only needs an *outbound* connection.
2. **The service orchestrates, the data never touches it.** A transfer task is submitted to the Globus service, which authenticates to both sides and then lets the data flow through a channel established **directly** between source and destination collections. Files never reside on, or pass through, Globus infrastructure; Globus sees only metadata (filename, size) for progress, security and integrity ([Transfer FAQ](https://docs.globus.org/faq/transfer-sharing/)).
3. **Protocols.** Managed transfers use **GridFTP**, extended with **UDT** for high-bandwidth/high-latency paths; HTTPS is used only for small browser-driven uploads and downloads.
4. **Concurrency vs parallelism.** *Concurrency* opens several GridFTP control-channel sessions, each in its own process, and spreads *many files* across them — the right knob when a task holds thousands of files, and it scales over CPU cores and multiple data transfer nodes. *Parallelism* splits *one large file* across multiple TCP data connections inside a single process — the right knob on a high bandwidth-delay-product path. Globus picks both automatically per task; they can be overridden per transfer or per collection.
5. **Load balancing.** Across multiple data transfer nodes it is applied only to tasks with **more than 10 files**; concurrent requests are round-robined.
6. **Integrity and retry.** Transfers carry sync levels (L0–L3) and checksum verification. On failure, resubmit with `--verify-checksum --sync-level checksum` so only files whose checksum differs are re-sent. Permission-denied / file-not-found errors pause the task and retry for **three days** before failing; quota-exceeded behaves the same unless "fail on quota error" is set. Detailed events are retained 30 days, task summaries 90 days.
7. **Hard limits.** 3 active and 100 pending tasks per user, 100,000,000 files per task, 100,000 entries per `ls`.
8. **Security.** Identity is brokered by Globus Auth (OAuth 2.0 / OIDC) across institutional IdPs ([Globus Auth API](https://docs.globus.org/api/auth/)). Path restrictions plus a symlink policy that *does not follow* links in recursive transfers stop a crafted symlink from escaping the allowed tree.

## Minimal example

```bash
# src/dst are collection UUIDs + paths
globus transfer "$SRC:/data/run42/" "$DST:/scratch/run42/" \
       --recursive --sync-level checksum --verify-checksum
globus task wait <TASK_ID>     # blocks until ACTIVE/SUCCEEDED/FAILED
globus task event-list --limit 5 <TASK_ID>   # diagnose a stalled task
```

## Common pitfalls

- **Permissions are not preserved.** Destination permissions come from the destination collection's configuration (`umask`, GridFTP `perms`, filesystem ACLs). Ownership cannot be preserved because the transferring user usually lacks it on the source.
- **Symlinks vanish silently.** A recursive directory transfer skips every symlink below the root and does *not* raise an error; only the root of the transfer is dereferenced.
- **"Effective Transfer Rate" is not bandwidth.** It is bytes over *wall-clock from submit to completion*, including queue time, retries, credential renewal and checksum time — it will read low even on a fast link.
- **Case and character collisions.** Two Linux files differing only by case collapse into one on NTFS/HFS; characters such as `<>:"\|?*` make Windows refuse the create.

## Sources

- [Globus.org — service overview](https://www.globus.org/)
- [Globus Docs — FAQs: Transfer and Sharing](https://docs.globus.org/faq/transfer-sharing/)
- [Globus Docs — Transfer API](https://docs.globus.org/api/transfer/)
- [Globus Docs — Auth API](https://docs.globus.org/api/auth/)
- [Globus Toolkit support changes (open-source Toolkit EOL, January 2018)](https://github.com/globus/globus-toolkit/blob/globus_6_branch/support-changes.md)
