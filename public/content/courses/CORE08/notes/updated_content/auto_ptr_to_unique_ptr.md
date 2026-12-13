# `auto_ptr` Has Been Removed — Use `unique_ptr`

## What is removed, and when

The CS504 handout uses `auto_ptr` in its exception-safety discussion (handout p. 193) as the "third attempt" at a function that returns a heap object without leaking when an exception fires. That facility no longer exists:

- "`auto_ptr` was deprecated in C++11 and removed in C++17." ([Microsoft Learn, `auto_ptr` Class](https://learn.microsoft.com/en-us/cpp/standard-library/auto-ptr-class?view=msvc-170))
- "Starting in C++11, use `unique_ptr` instead of `auto_ptr`." (same page)

This is a removal, not merely an old example: any code written from the handout's snippet fails to compile under `-std=c++17` and later, because the name is gone from `<memory>`.

## Why it was removed

`auto_ptr` gave ownership transfer on *copy*. Its copy constructor and copy assignment take a non-const reference and null out the source: "The `auto_ptr` transfers ownership if its stored value is assigned to another object. (It replaces the stored value after a transfer with a null pointer.)" ([Microsoft Learn](https://learn.microsoft.com/en-us/cpp/standard-library/auto-ptr-class?view=msvc-170))

That silently violates the copy contract. Microsoft's own example shows a by-value call that compiles and then empties the caller's object:

```cpp
void f(auto_ptr<C> arg) { }
auto_ptr<C> iap(new C(2));
f(iap);   // compiles, but gives up ownership of pointer
*iap = 5; // BOOM - iap now owns a destroyed pointer
```

The same page states the constraint the handout never reaches: "An `auto_ptr` can't be an element of any Standard Library container. You can't reliably manage a sequence of `auto_ptr<Type>` objects with a C++ Standard Library container." ([Microsoft Learn](https://learn.microsoft.com/en-us/cpp/standard-library/auto-ptr-class?view=msvc-170)) Because `std::vector` copies elements on reallocation, a container of `auto_ptr` would destroy the objects it is meant to hold. `auto_ptr` was therefore not just awkward but unusable in the most common ownership container.

## Modern replacement

`unique_ptr` keeps the single-owner guarantee but makes transfer *explicit* through rvalue references: "A `unique_ptr` object may be moved, but not copied"; its copy constructor and copy assignment are declared `= delete`. Crucially, "The `unique_ptr` class supersedes `auto_ptr`, and can be used as an element of C++ Standard Library containers." ([Microsoft Learn, `unique_ptr` Class](https://learn.microsoft.com/en-us/cpp/standard-library/unique-ptr-class?view=msvc-170))

Before (handout idiom — does not compile in C++17 and later):

```cpp
#include <memory>
auto_ptr<String> EvaluateSalaryAndReturnName(Employee e) {
    auto_ptr<String> result = new String(e.First() + " " + e.Last());
    if (e.Title() == "CEO" || e.Salary() > 10000) { throw ...; }
    return result;   // ownership moves out on copy
}
```

After:

```cpp
#include <memory>
std::unique_ptr<String> EvaluateSalaryAndReturnName(Employee e) {
    auto result = std::make_unique<String>(e.First() + " " + e.Last());
    if (e.Title() == "CEO" || e.Salary() > 10000) { throw ...; }
    return result;   // implicit move on return; no raw new
}
```

The exception-safety argument the handout makes is preserved and strengthened: "The stored `deleter` object `stored_deleter` occupies no space in the object if the `deleter` is stateless," so the RAII guarantee costs nothing at runtime, and `make_unique` removes the separate `new` that made the handout's "second attempt" leak ([Microsoft Learn](https://learn.microsoft.com/en-us/cpp/standard-library/unique-ptr-class?view=msvc-170)).

## VU exam vs. modern practice

VU exam: write the three-attempt exception-safety progression and explain why `auto_ptr` ownership semantics make the return value safe. Modern practice: the same RAII reasoning applies, but the mechanism is `std::unique_ptr` with `std::make_unique`; the `auto_ptr` version is a compile error, not a style preference.

## Sources

- Microsoft Learn — `auto_ptr` Class (MSVC) — https://learn.microsoft.com/en-us/cpp/standard-library/auto-ptr-class?view=msvc-170
- Microsoft Learn — `unique_ptr` Class (MSVC) — https://learn.microsoft.com/en-us/cpp/standard-library/unique-ptr-class?view=msvc-170
- Microsoft Learn — How to create and use unique_ptr instances — https://learn.microsoft.com/en-us/cpp/cpp/how-to-create-and-use-unique-ptr-instances?view=msvc-170
- Bjarne Stroustrup — C++11 FAQ (ISO C++11 standard background) — https://www.stroustrup.com/C++11FAQ.html
