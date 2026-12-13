# Construction Fundamentals and Defensive Coding

## Core idea

**Software construction** is the detailed creation of working software: design at the code level, coding, debugging, integration, and unit verification. It sits between architecture and testing in the life cycle, and it dominates both cost and defect count because every requirement eventually becomes a line of code. Construction is not "typing"; the central problem is managing complexity so that a human can reason about behaviour. MIT's Software Construction course organizes the subject around exactly these concerns: static checking, testing, specifications, avoiding/debugging errors, abstraction, and safe use of mutability (MIT 6.005 readings: https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/).

Three properties make code constructible: **safety** (it does the right thing, and fails fast when it cannot), **understandability** (another programmer can reason about it), and **changeability** (it can be modified without breaking unrelated behaviour). Good construction practice is a set of habits that produce these properties by default.

## Mechanics

**Coding standards** are team-wide conventions for names, formatting, file organization, and idioms. Their value is not aesthetic: consistent code reduces the reader's search cost and makes diffs reveal intent. Effective standards require meaningful names, one purpose per variable, named constants instead of magic numbers, small methods with a single responsibility, no duplicated logic (DRY), and comments that explain *why* rather than restate *what*. Automated formatters and linters enforce the mechanical parts so reviews can focus on design.

**Defensive programming** assumes callers, input files, and future maintainers will violate expectations. Its first line is to make illegal states unrepresentable (strong types, immutability, encapsulation, validated constructors). The second is **contracts**: a method's specification states a precondition (what the caller must provide), a postcondition (what it guarantees), and exceptions for invalid use. The third is **fail fast**: check arguments at module boundaries and throw immediately rather than letting corrupted state propagate. Assertions document and check internal invariants during development; they are not a substitute for user-input validation. MIT's "Avoiding Debugging" reading calls these the first and second defenses - make bugs impossible, then localize them with assertions, incremental development, and modularity (https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/).

**Debugging** is a scientific process, not random editing: (1) reproduce the failure reliably and minimize the input; (2) form a hypothesis about location/cause; (3) inspect state with a debugger, logging, or binary search over the change history; (4) fix the root cause; (5) add a regression test. A useful distinction is between the **defect** (the faulty code), the **infection** (corrupted state), and the **failure** (observable wrong behaviour); the failure may be far from the defect.

## Minimal worked example (Python)

```python
def mean(xs: list[float]) -> float:
    """Return the arithmetic mean. Requires xs non-empty; raises ValueError otherwise."""
    if not xs:
        raise ValueError("mean of empty sequence")   # fail fast at the boundary
    return sum(xs) / len(xs)

def test_mean_rejects_empty():
    try:
        mean([])
        assert False, "expected ValueError"
    except ValueError:
        pass
```

The precondition is explicit, the exception prevents a later division-by-zero mystery, and the regression test preserves the behaviour. If a bug report says "mean crashes on empty file", the minimized reproduction is `mean([])`, the defect is a missing guard, and the test prevents recurrence.

## Common pitfalls

- Catching exceptions and continuing with a default value; this converts a loud failure into silent corruption.
- Defensive checks duplicated everywhere instead of validated once at a trusted boundary.
- Using assertions for user input; assertions may be disabled in production.
- "Fixing" the observed failure (e.g. clamping a bad output) without finding the defect that produced it.
- Standards enforced by review comments alone; automate formatting and lint checks in CI.

## Sources

- MIT OpenCourseWare 6.005, Software Construction readings (static checking, code review, avoiding debugging, debugging): https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/
- Martin Fowler, refactoring and clean-code resources: https://refactoring.com/