# FUSE: filesystems in userspace

## Core idea and the problem it solves

FUSE is a **userspace filesystem framework**: a kernel module (`fuse.ko`), a userspace library (`libfuse`) and a mount utility (`fusermount`) ([Kernel FUSE documentation](https://www.kernel.org/doc/Documentation/filesystems/fuse.rst)). It solves the problem that writing a filesystem in the kernel is slow to develop, impossible to debug with ordinary tools, and a single bug panics the machine. With FUSE the filesystem *daemon* is an ordinary process that answers requests over `/dev/fuse`, so it can be written in C, Python, Go or Rust, run under gdb, and restarted without rebooting. A second, equally important feature is **secure non-privileged mount**: a normal user can mount their own filesystem (the classic example is `sshfs` over SFTP), which is what makes FUSE the substrate for cloud object stores, archive formats, overlay/union layers and container volume plugins.

## Mechanics

1. **The connection.** The daemon opens `/dev/fuse` and passes that file descriptor to `mount(2)` with `fd=N`, plus `rootmode`, `user_id` and `group_id` for a non-privileged mount ([Kernel FUSE documentation](https://www.kernel.org/doc/Documentation/filesystems/fuse.rst)). The *filesystem connection* lives until the daemon dies or the filesystem is unmounted — note that a lazy umount does **not** break it; the connection persists until the last reference is released.
2. **Request/response loop.** A VFS operation on the mount becomes a request queued on the connection; the kernel blocks the calling thread; the daemon reads the request, executes the matching callback, and writes a reply. That means *every* metadata and data operation costs at least one round trip and two context switches.
3. **Two filesystem types.** `fuse` for normal filesystems (the first mount argument is a free-form string the kernel ignores) and `fuseblk` for block-device-backed ones (the argument names the device).
4. **The vtable.** The daemon fills a `struct fuse_operations` of function pointers — `getattr`, `readlink`, `mknod`, `mkdir`, `unlink`, `rename`, `chmod`, `truncate`, `open`, `read`, `write`, `statfs`, `fsync`, `getxattr`, `opendir`/`readdir`, `init`/`destroy`, `access`, `create`, `lock`, `flock`, `fallocate`, `copy_file_range`, `lseek`, `statx` ([libfuse `fuse_operations`](https://libfuse.github.io/doxygen/structfuse__operations.html)). Any pointer left `NULL` is filled with a default that returns `ENOSYS`/`EROFS`, so a minimal daemon only implements what it needs.
5. **Mounting.** `fuse_main()` wires the vtable, the argument vector and the daemon loop; in the FUSE 3 series `fusermount3` performs the setuid mount helper step.
6. **Caching.** The kernel's page cache and `getattr`/`lookup` caches sit above the daemon; a daemon can opt out of readahead or invalidate entries, which is the main performance lever.
7. **Where it is used.** `sshfs`, `s3fs`/`gcsfuse`, `ntfs-3g`, `fuse-overlayfs`, `virtiofs`, `lxcfs`.

## Minimal example

```c
#include <fuse3/fuse.h>
#include <string.h>
#include <errno.h>
#include <stdio.h>

static const char *hello = "Hello, FUSE!\n";

static int h_getattr(const char *p, struct stat *st, struct fuse_file_info *fi) {
    memset(st, 0, sizeof *st);
    if (strcmp(p, "/") == 0) { st->st_mode = S_IFDIR | 0755; st->st_nlink = 2; }
    else if (strcmp(p, "/hello") == 0) { st->st_mode = S_IFREG | 0444;
                                        st->st_nlink = 1; st->st_size = strlen(hello); }
    else return -ENOENT;
    return 0;
}
static int h_readdir(const char *p, void *b, fuse_fill_dir_t fill,
                     off_t o, struct fuse_file_info *fi, enum fuse_readdir_flags fl) {
    fill(b, ".", NULL, 0, 0); fill(b, "..", NULL, 0, 0); fill(b, "hello", NULL, 0, 0);
    return 0;
}
static int h_read(const char *p, char *buf, size_t sz, off_t off,
                  struct fuse_file_info *fi) {
    size_t n = strlen(hello);
    if (off >= (off_t)n) return 0;
    if (sz > n - off) sz = n - off;
    memcpy(buf, hello + off, sz);
    return (int)sz;
}
static const struct fuse_operations ops = { .getattr = h_getattr,
                                            .readdir = h_readdir, .read = h_read };
int main(int argc, char **argv) { return fuse_main(argc, argv, &ops, NULL); }
```

## Common pitfalls

- **Expecting kernel-filesystem performance.** Each op is a userspace round trip; metadata-heavy workloads (many small files, deep `stat` chains) pay most. Set `attr_timeout`/`entry_timeout` and disable readahead deliberately.
- **Blocking the daemon loop.** A single-threaded FUSE daemon that does a network call per request serialises the whole mount; use a multithreaded loop or `fuse_lowlevel` with a worker pool.
- **Forgetting that a daemon crash hangs the mount.** Without the daemon, pending VFS calls block; design for restart and use `destroy`/`init` cleanly.
- **Ignoring the connection lifetime.** A lazy umount leaves the connection alive until the last reference drops, so "restart the daemon" is not instantaneous.

## Sources

- [Linux kernel — FUSE documentation (Documentation/filesystems/fuse.rst)](https://www.kernel.org/doc/Documentation/filesystems/fuse.rst)
- [libfuse — API documentation (doxygen)](https://libfuse.github.io/doxygen/)
- [libfuse — `struct fuse_operations` reference](https://libfuse.github.io/doxygen/structfuse__operations.html)
- [libfuse — project repository](https://github.com/libfuse/libfuse)
