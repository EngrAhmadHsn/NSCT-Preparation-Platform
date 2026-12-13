# SIMD and GPU Architectures

## Core definition and problem solved

Data-level parallelism (DLP) applies one operation to many independent data elements. Three related organisations exploit it. A **vector processor** executes a vector instruction over a vector register under a vector-length register. **SIMD/multimedia extensions** pack several narrow subwords into a fixed-width scalar register and operate on all lanes. A **GPU** executes massively parallel threads using SIMT (Single-Instruction, Multiple-Thread). The goal is to amortise instruction fetch/decode and control over many elements while keeping functional units busy.

## Mechanics

**Vector machines.** MIT's model has vector registers, a vector length register `VLR`, vector arithmetic, and vector load/store with a base and stride ([MIT 6.823 L22](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l22_vector/)). One short instruction encodes `N` independent operations, and the same code scales across more parallel pipelines called **lanes**. Dependent vector instructions can be **chained**: the consumer starts as soon as the first result element appears, the vector analogue of bypassing. Loops longer than the physical register length use **stripmining**, processing `VLR`-sized chunks plus a remainder. Conditional execution uses a one-bit-per-element mask; masked-off elements do not write results. Gather/scatter handles indirect addresses, and reductions re-associate a loop-carried sum into partial vector sums ([MIT 6.823 L22](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l22_vector/)).

**Multimedia SIMD.** Short vectors are added to an existing ISA: for example 64-bit registers split into 2x32, 4x16, or 8x8 lanes, with later 128-bit designs. Compared with full vector ISAs, these typically lack vector-length control, strided/scatter-gather loads, and require aligned unit-stride accesses; compilers use unrolling and superscalar issue to keep units busy ([MIT 6.823 L22](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l22_vector/)).

**GPUs.** CUDA organises threads into blocks and blocks into a grid; all threads of a block run on one streaming multiprocessor (SM) and can share its on-chip shared memory. Within a block, threads form 32-thread **warps**. All lanes execute the same instruction, but each thread has its own state and control flow; divergent paths are masked off in turn (**warp divergence**). SIMT differs from fixed-width SIMD: SIMD follows one control-flow path, whereas SIMT permits per-thread branches ([CUDA Programming Model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)). Performance depends on coalesced global accesses and enough resident warps to hide latency; `__syncthreads()` orders shared-memory accesses within a block ([CUDA SIMT Kernels](https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/writing-cuda-kernels.html)).

## Worked example

For `C[i] = A[i] + B[i]` with 64 elements, scalar code repeats load, load, add, store for each `i`. Vector code sets `VLR = 64`, then issues `LV V1, A`, `LV V2, B`, `ADDV.D V3, V1, V2`, and `SV V3, C`: four memory/arithmetic instructions (plus the VLR setup) instead of 256 scalar instruction executions, with no per-element loop branch ([MIT 6.823 L22](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l22_vector/)). The CUDA equivalent computes `i = blockIdx.x*blockDim.x + threadIdx.x`, guards `i < n`, and writes `C[i]`; consecutive threads touch consecutive addresses, giving coalesced accesses.

## Common pitfalls

- Treating a GPU warp as a rigid SIMD vector. Per-thread branches are legal in SIMT, but divergence serialises masked paths and wastes lanes.
- Ignoring memory layout. Strided or scattered global accesses inflate memory transactions even when arithmetic is perfectly parallel.
- Forgetting stripmining or boundary guards when the problem length is not a multiple of the vector length, block size, or warp size.
- Assuming mask/gather support in multimedia SIMD; those operations may require extra instructions or are absent.
- Omitting `__syncthreads()` after shared-memory writes, creating a race that may appear only on some schedules.

## Sources

- [MIT 6.823 L22 — Vector Computers](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l22_vector/)
- [NVIDIA CUDA Programming Guide — Programming Model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)
- [NVIDIA CUDA Programming Guide — Writing SIMT Kernels](https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/writing-cuda-kernels.html)