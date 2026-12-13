# Version Control, Build Automation and CI

## Core idea

**Version control** records snapshots of a project so that every change is attributable, reversible, and mergeable. It solves three problems at once: history (what changed and why), collaboration (several people editing the same codebase), and release management (reproducing the exact source that produced a build). **Build automation** turns source into a tested artefact with one command, and **continuous integration (CI)** runs that command plus tests on every shared change. Together they make integration a frequent, low-risk event instead of a late, painful phase.

## Mechanics

**Git model.** A repository is a graph of commits; each commit stores a complete tree snapshot plus parent pointer(s), author, message, and timestamp. A **branch** is just a movable name pointing at a commit, so creating one is O(1). `git merge` combines histories: a fast-forward moves the pointer when the target is an ancestor, while a true merge creates a commit with two parents and may conflict when both sides changed the same lines. The index (staging area) selects what enters the next commit, which is why a commit can be a coherent logical unit rather than "everything I touched" (Pro Git, basic branching and merging: https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging).

**Branching strategies.** A branching model is a team policy, not a Git feature:

- **Trunk-based development**: everyone integrates small changes into `main` at least daily, hiding incomplete work behind feature flags. It minimizes merge debt and is the natural partner of CI.
- **Feature branches**: short-lived branches isolate work until review; the risk is long-lived branches, which should be rebased/merged frequently.
- **GitFlow**: separate long-lived `develop` and `main` plus feature, release, and hotfix branches. It suits scheduled releases but adds ceremony and is often excessive for continuously deployed services (Git branching workflows: https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows).

**Build automation.** A build script encodes dependencies, compilation, code generation, packaging, and test execution in a repeatable form. It must be deterministic, run from a clean checkout, and return a non-zero exit code on failure. Dependency versions should be pinned or locked so that "works on my machine" is not the build specification.

**Continuous integration.** CI means developers integrate to a shared mainline frequently - at least daily - and every integration is verified by an automated build and test suite. The pipeline is typically: checkout -> restore/cache dependencies -> compile/static analysis -> unit tests -> package -> publish artefact. Fast feedback is essential: a 5-10 minute build is checked constantly, while a two-hour build is ignored. Martin Fowler's CI guidance emphasizes keeping the build fast, fixing broken builds immediately, and treating the mainline as always releasable (https://martinfowler.com/articles/continuousIntegration.html). GitHub Actions implements this with workflows triggered by events such as `push` and `pull_request`; jobs run on runners and can be made dependent, so deployment only occurs after tests pass (GitHub Actions docs: https://docs.github.com/en/actions/automating-builds-and-tests/about-continuous-integration).

**Configuration management (CM)** extends version control to the whole environment: source, build scripts, dependency manifests, infrastructure/configuration templates, and release identifiers. A release should be reproducible from a tagged commit plus recorded configuration; secrets belong in a secret store, not in the repository.

## Minimal worked example

```yaml
# .github/workflows/ci.yml
name: ci
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: make build
      - run: make test
```

A developer creates `feature/login`, commits small tested increments, opens a pull request, and CI runs `make build` and `make test` on the merge result. Reviewers merge only when the pipeline is green. The merge commit on `main` is tagged `v1.4.0`; the release artefact is the one CI built from that tag, not a binary built on a laptop.

## Common pitfalls

- Long-lived feature branches that diverge for weeks, producing a large conflict at merge and defeating CI.
- A CI job that only compiles; without tests it verifies syntax, not behaviour.
- Treating a red build as normal; once failures are ignored, the pipeline loses its signalling value.
- Committing generated binaries, credentials, or environment-specific config; use `.gitignore`, secret stores, and parameterized config.
- Manual release steps that are not in the build script, making the tagged source insufficient to reproduce the release.

## Sources

- Pro Git, branching workflows: https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows
- Pro Git, basic branching and merging: https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging
- Martin Fowler, Continuous Integration: https://martinfowler.com/articles/continuousIntegration.html
- GitHub Docs, about continuous integration with GitHub Actions: https://docs.github.com/en/actions/automating-builds-and-tests/about-continuous-integration
- GitHub Docs, workflow syntax: https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions