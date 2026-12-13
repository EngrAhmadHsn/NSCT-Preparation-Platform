# Legacy C++ Idioms in the CS301 Handout

Short entries for constructs that still compile and behave correctly, but that modern C++ has replaced with a safer or clearer equivalent. These are **not** removed features (see `updated_content/iostream_h.md` for those); they are working-but-dated idioms.

---

## 1. `NULL` instead of `nullptr`

**What the handout does.** `#include <iostream.h>       // For NULL` (handout line 12092) and similar `NULL` usage throughout the linked-list and tree listings.

**Modern equivalent.** Use the `nullptr` keyword (C++11). "The keyword `nullptr` denotes the pointer literal. It is a prvalue of type `std::nullptr_t`. There exist implicit conversions from `nullptr` to null pointer value of any pointer type and any pointer to member type. Similar conversions exist for any null pointer constant, which includes values of type `std::nullptr_t` as well as the macro `NULL`" ([cppreference — nullptr](https://en.cppreference.com/cpp/language/nullptr)).

```cpp
// legacy
Node *p = NULL;
if (p == NULL) { /* ... */ }

// modern
Node *p = nullptr;
if (p == nullptr) { /* ... */ }
```

**Why it is dated.** `NULL` is an implementation-defined macro, so it may expand to an integer literal. That makes `f(NULL)` ambiguous when overloads such as `f(int)` and `f(Node*)` both exist; `nullptr` has its own type and never overloads to an integer.

---

## 2. Raw `new` / `delete` instead of RAII smart pointers

**What the handout does.** `Node *p = new Node;` with a matching `delete p;` written by hand.

**Modern equivalent.** Bind the resource's lifetime to an object's lifetime: "Resource Acquisition Is Initialization or RAII, is a C++ programming technique which binds the life cycle of a resource that must be acquired before use (allocated heap memory, thread of execution, open socket, open file, locked mutex, disk space, database connection—anything that exists in limited supply) to the lifetime of an object" ([cppreference — RAII](https://en.cppreference.com/cpp/language/raii)). The standard tools are `std::unique_ptr` — "a smart pointer that owns (is responsible for) and manages another object via a pointer and subsequently disposes of that object when the `unique_ptr` goes out of scope" ([cppreference — std::unique_ptr](https://en.cppreference.com/cpp/memory/unique_ptr)) — and `std::shared_ptr` for shared ownership ([cppreference — std::shared_ptr](https://en.cppreference.com/cpp/memory/shared_ptr)).

```cpp
// legacy
Node *p = new Node(7);
if (!ready()) return;        // leak: nothing deletes p
delete p;

// modern
auto p = std::make_unique<Node>(7);
if (!ready()) return;        // p's destructor frees the Node
```

**Why it is dated.** Raw ownership makes every early return, `break`, and `throw` a potential leak; "If the original value of pointer is lost, the object becomes unreachable and cannot be deallocated: a memory leak occurs" ([cppreference — new expression](https://en.cppreference.com/cpp/language/new)).

---

## VU exam vs. modern practice

VU exam: write `NULL` and `new`/`delete` — these are still valid and are what the handout's listings expect. Modern practice: write `nullptr` and use `std::unique_ptr`/`std::shared_ptr`; they compile to the same thing but cannot leak.

## Sources

- [cppreference — nullptr](https://en.cppreference.com/cpp/language/nullptr)
- [cppreference — RAII](https://en.cppreference.com/cpp/language/raii)
- [cppreference — std::unique_ptr](https://en.cppreference.com/cpp/memory/unique_ptr)
- [cppreference — std::shared_ptr](https://en.cppreference.com/cpp/memory/shared_ptr)
- [cppreference — new expression](https://en.cppreference.com/cpp/language/new)
