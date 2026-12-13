# Testing and Refactoring

## Core idea

**Testing** executes software to expose defects and to provide evidence that specified behaviour holds. **Refactoring** changes internal structure without changing observable behaviour, in order to keep the code understandable and modifiable. They are complementary: tests make refactoring safe, and refactoring keeps code testable. The goal of a test suite is not "coverage" in the abstract but fast, repeatable feedback about behaviour that matters.

## Mechanics of testing

A **unit test** exercises a small unit (a function/class) in isolation from databases, networks, and the file system; it should be fast, deterministic, and independent of test order. Tests are structured as arrange-act-assert (or given-when-then), with one behavioural claim per test and descriptive names. A good test suite is **FIRST**: fast, isolated, repeatable, self-checking, and timely (written with the code). JUnit and xUnit-family frameworks provide test discovery, assertions, fixtures, and parameterized tests (JUnit 5 user guide: https://junit.org/junit5/docs/current/user-guide/).

Test design matters more than test count. MIT's testing reading recommends **partitioning the input space** into subdomains that should behave similarly, then choosing representatives from each, plus boundary values where bugs cluster. **Black-box tests** derive from the specification without looking at the implementation; **white-box tests** use the code to find unexercised paths, but coverage is a floor, not a goal - 100% line coverage can still miss a wrong formula. **Regression tests** are added for every fixed defect and run automatically on every change (MIT 6.005 readings: https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/).

The **test pyramid** guides the mix: many unit tests at the base, fewer integration/service tests in the middle, and very few end-to-end UI tests at the top. Inverting the pyramid produces slow, flaky suites that teams stop trusting (Martin Fowler, practical test pyramid: https://martinfowler.com/articles/practical-test-pyramid.html).

**Test-driven development (TDD)** is the cycle **red -> green -> refactor**: write a failing test that defines a small behaviour, write the simplest code that passes, then improve the design while keeping tests green. TDD is a design technique as much as a testing technique: it forces a usable interface, small increments, and a fast feedback loop (Fowler, TDD: https://martinfowler.com/bliki/TestDrivenDevelopment.html).

## Mechanics of refactoring

Refactoring is behaviour-preserving transformation performed in small, compilable, testable steps. The safety condition is that the test suite passes after each step. The standard catalogue includes **extract function**, **rename**, **inline**, **move function/field**, **replace conditional with polymorphism**, **introduce parameter object**, and **remove duplication**. Each has a mechanical procedure and a motivation, usually a "code smell" such as long method, large class, feature envy, primitive obsession, or shotgun surgery (Fowler, refactoring resources: https://refactoring.com/).

The economic rule is to refactor continuously in small steps rather than scheduling a "big rewrite": when adding a feature, first refactor to make the change easy, then make the easy change. Refactoring is not performance tuning and not bug fixing, although it can expose both; if behaviour changes, it is not a pure refactoring.

## Minimal worked example (Python)

```python
# RED: write the test first
def test_shipping_free_above_threshold():
    assert shipping_cost(1200) == 0

# GREEN: simplest implementation
def shipping_cost(total):
    return 0 if total >= 1000 else 99

# REFACTOR: remove magic numbers, then re-run tests
FREE_SHIPPING_THRESHOLD = 1000
STANDARD_SHIPPING_FEE = 99

def shipping_cost(total):
    return 0 if total >= FREE_SHIPPING_THRESHOLD else STANDARD_SHIPPING_FEE
```

Adding a boundary test (`shipping_cost(1000) == 0`, `shipping_cost(999) == 99`) protects the off-by-one behaviour, and the refactoring changes no result.

## Common pitfalls

- Tests that depend on the network, clock, random seed, or execution order; they become flaky and are ignored.
- Testing implementation details rather than observable behaviour, so harmless refactoring breaks tests.
- Mocking everything: the test passes while the real integration is broken; keep a layer of integration tests.
- Refactoring without tests, or mixing refactoring with feature changes in one commit, making regressions hard to locate.
- Chasing coverage percentages; a test that cannot fail meaningfully adds maintenance cost, not confidence.

## Sources

- MIT OpenCourseWare 6.005, readings on testing, code review, and debugging: https://ocw.mit.edu/courses/6-005-software-construction-spring-2016/pages/readings/
- JUnit 5 user guide: https://junit.org/junit5/docs/current/user-guide/
- Martin Fowler, Test-Driven Development: https://martinfowler.com/bliki/TestDrivenDevelopment.html
- Martin Fowler, The Practical Test Pyramid: https://martinfowler.com/articles/practical-test-pyramid.html
- Refactoring.com (catalogue and principles): https://refactoring.com/