# Multithreaded Programming

## Core definition and problem solved

A **thread** is a basic unit of CPU utilisation within a process: it has its own thread ID, program counter, register set and stack, while sharing the process's code, data, open files and other resources with sibling threads. A conventional process has one thread of control; a multithreaded process has several, allowing one activity to proceed while another blocks. The programming problem is to obtain this concurrency without corrupting shared state. The handout identifies the trade-off directly: resource sharing is an advantage of threads, but "proper synchronization is needed between threads for accessing the shared resources", and multithreaded programs are harder to write, debug and maintain than sequential ones.

## Mechanics

**What is private and shared.** Each thread needs a separate stack, PC and register context; code, globals, heap, file descriptors and signal dispositions belong to the process. This makes thread creation and context switching cheaper than `fork()`-style process creation, but it also means a stray pointer in one thread can corrupt every other thread.

**User vs kernel threads.** A user-level library creates and schedules threads without kernel intervention, so management is fast; on a kernel that does not know about them, one blocking system call blocks the whole process. Kernel threads are created and scheduled by the OS, cost more to manage, but let the kernel run another thread of the same process when one blocks. Mapping models are many-to-one (many user threads on one kernel thread, no true parallelism), one-to-one (a kernel thread per user thread, true concurrency at higher creation cost), and many-to-many (multiplexing over a smaller or equal pool).

**POSIX threads.** `pthread_create()` creates a thread with attributes `attr` (NULL selects defaults) and starts it at `start_routine(arg)`; on success it returns zero and stores the new ID, while failure returns an error number such as `EAGAIN` when resources or thread limits are exhausted ([POSIX pthread_create](https://pubs.opengroup.org/onlinepubs/9799919799/functions/pthread_create.html)). Returning from the start routine acts like `pthread_exit()` with the return value as status. `pthread_join()` suspends the caller until the target terminates and retrieves its `void *` status; every joinable thread should eventually be joined or detached so its storage can be reclaimed ([POSIX pthread_join](https://pubs.opengroup.org/onlinepubs/9799919799/functions/pthread_join.html)).

**Synchronisation.** Shared data requires mutual exclusion (mutex), condition variables for waiting on a predicate, and care that the predicate is retested after wake-up. Compile pthread code with the header included and the library linked (`gcc ... -lpthread`); the VU handout also uses `-D_REENTRANT` for its examples.

## Minimal example

```c
#include <pthread.h>
#include <stdio.h>

void *work(void *arg) {
    int id = *(int *)arg;
    printf("thread %d\n", id);
    return NULL;
}

int main(void) {
    pthread_t t;
    int id = 1;
    if (pthread_create(&t, NULL, work, &id) != 0) return 1;
    pthread_join(t, NULL);   /* wait and reclaim */
    return 0;
}
```

For multiple workers, give each thread its own argument storage (for example, distinct array elements); passing the address of one reused loop variable is a data race.

## Common pitfalls

- Passing a pointer to a stack variable that is reused or goes out of scope before the child reads it.
- Forgetting to join or detach joinable threads, leaking their resources; joining a detached thread or self-join is invalid.
- Calling `exit()` (or returning from `main`) when only one thread should stop: that terminates the whole process. Use `pthread_exit()` for the calling thread.
- Assuming `pthread_create` success means the work is done. Ordering between parent and child requires `join` or explicit synchronisation.
- Sharing a non-reentrant library routine or global buffer across threads without a lock.

## Sources

- [POSIX.1-2024 — pthread_create](https://pubs.opengroup.org/onlinepubs/9799919799/functions/pthread_create.html)
- [POSIX.1-2024 — pthread_join](https://pubs.opengroup.org/onlinepubs/9799919799/functions/pthread_join.html)