# Stack rolling and unrolling (the call stack and activation records)

## Core definition and the problem it solves

"Stack rolling and unrolling" is the VU/CS201 name for what happens to the runtime stack when a function is entered (**rolling** — a new activation record is pushed) and left (**unrolling** — that record is popped and the caller's is restored). The problem it solves appears the moment recursion is allowed. A naive convention — pass arguments in a register, put the return address in a "linkage pointer" register, return the value in R0 — is correct for a single call, but a *nested* call overwrites the caller's return address ([MIT 6.004 §12.1](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c12/c12s1/)). Inlining does not work either: "the inlining process would not terminate" for a recursive procedure. The fix is to note that activation records are allocated and deallocated in strict **LIFO** order, so a **stack** with `PUSH`/`POP` is exactly the right structure.

## Mechanics

1. **Activation record (stack frame) contents.** Each active call needs its arguments, its return address (where execution resumes after the call), space for local variables, and space to save the caller's registers before the callee overwrites them. Early compilers recognised that a nested call's record is always discarded before the caller's — hence LIFO.
2. **Stack pointer and discipline.** One register is dedicated as the **stack pointer (SP)**; in MIT's Beta it is R29. SP points to the first *unused* stack location; a `PUSH` increments it, so the stack grows toward higher addresses, and locations below SP are the allocated words. The **stack discipline** is the invariant that any code sequence that pushes must pop the same words before it finishes, so SP has the same value after the sequence as before — otherwise intervening uses of the stack corrupt later references.
3. **Roll (call).** The caller evaluates the argument expressions, saves them where the callee expects them, pushes the return address, and transfers control to the callee's entry point. The callee's prologue pushes the caller's frame pointer and locals, then sets its own frame pointer.
4. **Unroll (return).** The callee places the result in the agreed location (a register such as R0), pops its locals and saved registers, pops the return address, and jumps to it. The caller continues with its own record at the top of the stack.
5. **Bounds.** Most systems require a maximum stack size at program start and signal an execution error (stack overflow) if a push exceeds it. So recursion depth is a real resource — `fact(3)` needs 4 active records, but a missing base case exhausts the region. C-style procedures only ever need the *top* activation record; other languages (Java) permit access to outer active records via the frame pointer.

## Minimal worked example

```c
int fact(int n) {
    if (n <= 0) return 1;      // base case: stop rolling
    return n * fact(n - 1);    // roll: push new record, unroll on return
}
// fact(3) rolls to 4 active records (3,2,1,0), then unrolls 1 -> 1 -> 2 -> 6
```

Each active `fact` keeps its own `n` and its own return address in its own record, which is why the register-only convention failed. Languages with **closures** (JavaScript) or **continuations** (Python's `yield`) need records that outlive the call, so plain LIFO is no longer enough there.

## Common pitfalls

- **Missing base case.** The stack grows until the run-time error; this is the single most common "unrolling never happens" bug.
- **Assuming the stack is unlimited.** Each record is real memory; deep recursion on a small default stack (e.g. a large linked list, or recursion in a thread with a small stack) fails even when the logic is right. Convert to iteration or use an explicit heap-allocated stack when depth is unbounded.
- **Returning pointers to locals.** The record is popped on unroll, so the storage is dead; an automatic-storage object outlives its frame only as garbage ([Microsoft Learn — storage classes](https://learn.microsoft.com/en-us/cpp/cpp/storage-classes-cpp?view=msvc-170)).
- **Confusing the call stack with the `stack` data structure the handout teaches.** CS201 also builds a templated `Stack` class; that is a *user* data structure, not the run-time call stack.
- **Expecting a frame pointer everywhere.** Optimising compilers elide it; the unroll may be done by adding a constant to SP rather than popping word by word.

## Sources

- [MIT OpenCourseWare 6.004 Computation Structures — 12 Procedures and Stacks](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c12/)
- [MIT OpenCourseWare 6.004 Computation Structures — 12.1 Annotated Slides (procedures, calling convention, activation records, stack discipline)](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c12/c12s1/)
- [MIT OpenCourseWare 6.004 Computation Structures — 9.1 The von Neumann Model (program counter, fetch/execute)](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c9/c9s1/)
- [Microsoft Learn — C++ storage classes (automatic storage duration)](https://learn.microsoft.com/en-us/cpp/cpp/storage-classes-cpp?view=msvc-170)
