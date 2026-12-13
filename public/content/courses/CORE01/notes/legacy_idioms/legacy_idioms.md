# CS201 legacy idioms — still works, not modern practice

These are idioms the CS201 handout uses that remain **valid, compiling C++**, but that a current C++ programmer would replace. They are not removed features (those are in `updated_content/`); they are the "you will be marked down for this in a code review" category.

## 1. Raw `new` / `delete` instead of smart pointers (RAII)

- **Handout usage:** `iptr = new int;` … `delete iptr;` and `iptr = new int[10];` … `delete iptr;` (dynamic memory allocation lecture).
- **Status:** still legal C++, but the manual `new`/`delete` pair is not exception-safe — an exception thrown between the two leaks the block. Modern C++ uses RAII smart pointers from `<memory>`: "Smart pointers … are used to help ensure that programs are free of memory and resource leaks and are exception-safe", and the smart pointer's destructor calls `delete` even when an exception unwinds the stack ([Microsoft Learn — Smart pointers (Modern C++)](https://learn.microsoft.com/en-us/cpp/cpp/smart-pointers-modern-cpp?view=msvc-170)).
- **Modern form:**

```cpp
// before
int* p = new int[10];
// ... use p ...
delete[] p;                 // note: the handout's `delete iptr;` for a new[] block is undefined behaviour

// after
#include <memory>
auto p = std::make_unique<int[]>(10);   // freed automatically at scope exit, even on exception
```

- **Rule of thumb:** the handout's `delete iptr;` on memory obtained with `new int[10]` is a genuine bug (mismatched `new[]`/`delete`), not just a style issue — the correct pair is `delete[]`.

## 2. `NULL` instead of `nullptr`

- **Handout usage:** "pointer initialized by NULL as `ptr = NULL;` is called null pointer", and `if (iptr == NULL)` tests.
- **Status:** `NULL` still compiles, but it is a macro that expands to `0` (an integer), so it overloads badly: "Avoid using NULL or zero (0) as a null pointer constant; nullptr is less vulnerable to misuse and works better in most situations. For example, given `func(std::pair<const char *, double>)`, then calling `func(std::make_pair(NULL, 3.14))` causes a compiler error" ([Microsoft Learn — nullptr](https://learn.microsoft.com/en-us/cpp/cpp/nullptr?view=msvc-170)). `nullptr` is a null pointer constant of type `std::nullptr_t`, convertible to any raw pointer type, and requires no header (only `<cstddef>` if you name `std::nullptr_t` explicitly). It has been standard since C++11.
- **Modern form:**

```cpp
// before
int* ptr = NULL;
if (iptr == NULL) { /* ... */ }

// after
int* ptr = nullptr;
if (iptr == nullptr) { /* ... */ }
```

## Sources

- [Microsoft Learn — Smart pointers (Modern C++)](https://learn.microsoft.com/en-us/cpp/cpp/smart-pointers-modern-cpp?view=msvc-170)
- [Microsoft Learn — nullptr](https://learn.microsoft.com/en-us/cpp/cpp/nullptr?view=msvc-170)
- [Microsoft Learn — new operator (C++)](https://learn.microsoft.com/en-us/cpp/cpp/new-operator-cpp?view=msvc-170)
- [Microsoft Learn — delete operator (C++)](https://learn.microsoft.com/en-us/cpp/cpp/delete-operator-cpp?view=msvc-170)
- [Microsoft Learn — Object lifetime and resource management (Modern C++)](https://learn.microsoft.com/en-us/cpp/cpp/object-lifetime-and-resource-management-modern-cpp?view=msvc-170)
