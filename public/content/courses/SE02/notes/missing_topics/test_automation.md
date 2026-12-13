# Test Automation

Test automation executes checks, compares observed behaviour with expected behaviour, and reports results with little or no human intervention. It solves the feedback-latency problem: manual regression cost grows with every change, whereas automated tests can run on each commit and make refactoring safer. Automation does **not** establish absence of defects; expected results still require an oracle, and poorly chosen tests can faithfully automate the wrong behaviour ([The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)).

The test pyramid supplies the mechanics and bounds. Write many small, fast unit tests; fewer integration/service tests across process or component boundaries; and very few end-to-end UI tests. Higher-level tests provide broader confidence but are slower, less deterministic and more expensive to diagnose. Each test should be independent and repeatable, follow Arrange–Act–Assert (given–when–then), and assert observable behaviour rather than incidental implementation. For browser automation, keep tests isolated, use fresh browser state where practical, generate application state through APIs rather than long UI setup, and encapsulate page structure with page objects and deliberate locator choices ([Selenium test practices](https://www.selenium.dev/documentation/test_practices/); [encouraged behaviours](https://www.selenium.dev/documentation/test_practices/encouraged/)).

**Worked example (Python/pytest).**

```python
def final_price(amount, tax_rate):
    if amount < 0 or not 0 <= tax_rate <= 1:
        raise ValueError("invalid amount or tax rate")
    return round(amount * (1 + tax_rate), 2)

@pytest.mark.parametrize("amount,rate,expected", [
    (100, 0.17, 117.00), (0, 0.17, 0.00), (19.99, 0.0, 19.99)])
def test_final_price(amount, rate, expected):
    assert final_price(amount, rate) == expected       # Act + Assert

def test_rejects_invalid_tax_rate():
    with pytest.raises(ValueError):
        final_price(100, -0.01)
```

Run `pytest -q` on every commit. This suite is fast and local; add an integration test only when the function crosses a real boundary (database, filesystem, HTTP), and reserve browser tests for critical user journeys.

Common pitfalls:
- **Ice-cream-cone suites:** many brittle UI tests and few unit tests create long feedback and flaky builds. Push checks to the lowest layer that can detect the defect.
- **Flakiness hidden by reruns:** sleeps, shared data, order dependence and live third-party services cause non-determinism. Quarantine and fix the cause; never treat “rerun until green” as a pass criterion.
- **Coverage as quality:** line execution is not assertion quality. Include boundary values, error paths, expected failures and invariants.
- **Over-mocking:** mocks can certify a design while real integration is broken. Retain contract/integration checks at each genuine external boundary.
- Automating exploratory, accessibility and usability judgement without human review; automation complements manual testing.

## Sources
- [Ham Vocke, The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
- [Selenium documentation — Test Practices](https://www.selenium.dev/documentation/test_practices/)
- [Selenium documentation — Encouraged behaviours](https://www.selenium.dev/documentation/test_practices/encouraged/)