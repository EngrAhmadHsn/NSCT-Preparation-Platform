# The Pre-Standard `<iostream.h>` Header

## What is removed

The CS301 handout uses `#include <iostream.h>` nine times (for example in the linked-list, stack, and binary-search-tree listings). `<iostream.h>` is **not** an ISO C++ header: the `.h`-suffixed iostream headers belong to the pre-standard "old iostream" library that predates ISO/IEC 14882, and they have no place in the Standard C++ library. Microsoft documents the consequence explicitly: the old library can only be used by including the old headers and you "can't mix calls to the old iostream library and the new Standard C++ library" ([Microsoft Learn — FAQs about the C++ library](https://learn.microsoft.com/en-us/troubleshoot/developer/visualstudio/cpp/libraries/faq-standard-cpp-library)).

It is not merely unfashionable — the tooling is gone. Microsoft's own FAQ states that "the `iostream` functions have been removed from the C-Runtime library", and that the import libraries the old headers needed (`LIBCI.lib`, `LIBCIMT.lib`, `MSVCIRT.lib`) "have been removed from Visual C++", so any remaining old-iostream project fails to link with `LNK2001` unless you bypass the default libraries ([Microsoft Learn — FAQs about the C++ library](https://learn.microsoft.com/en-us/troubleshoot/developer/visualstudio/cpp/libraries/faq-standard-cpp-library)). The same FAQ names the removed header set — `FSTREAM.H`, `IOMANIP.H`, `IOS.H`, `IOSTREAM.H`, `ISTREAM.H`, `OSTREAM.H`, `STDIOSTR.H`, `STREAMB.H`, `STRSTREA.H` — and, for toolchains earlier than Visual C++ 2005, warns that even including the old and new headers in *different source files* of one project raises `C2371` redefinition errors ([Microsoft Learn — FAQs about the C++ library](https://learn.microsoft.com/en-us/troubleshoot/developer/visualstudio/cpp/libraries/faq-standard-cpp-library)). The practical effect today: on any GCC, Clang or modern MSVC toolchain `#include <iostream.h>` is a fatal "no such file or directory" error, so the handout's listings do not compile as written.

## Modern replacement

The replacement is the standard header `<iostream>`, which declares "objects that control reading from and writing to the standard streams" ([Microsoft Learn — `<iostream>`](https://learn.microsoft.com/en-us/cpp/standard-library/iostream?view=msvc-170)) and provides `std::basic_ostream` and `std::basic_iostream` ([cppreference — std::basic_iostream](https://en.cppreference.com/cpp/io/basic_iostream)). Two behavioural changes come with it: the names live in namespace `std`, so you must qualify them (`std::cout`) or add `using namespace std;` — Microsoft's FAQ answers the "'`cout'`: undeclared identifier" error with exactly that ([Microsoft Learn — FAQs about the C++ library](https://learn.microsoft.com/en-us/troubleshoot/developer/visualstudio/cpp/libraries/faq-standard-cpp-library)).

```cpp
// BEFORE — CS301 handout, BinarySearchTree.h (handout line 12092)
#include <iostream.h>       // For NULL

template <class EType>
class BinaryNode { /* ... */ };

// AFTER — standard C++
#include <iostream>         // cout / cin / cerr
#include <cstddef>          // std::NULL-equivalent: use nullptr instead

template <class EType>
class BinaryNode { /* ... */ };
```

Note that the handout's comment "For NULL" is itself superseded: `NULL` should be replaced by the `nullptr` keyword, introduced in C++11 ([cppreference — nullptr](https://en.cppreference.com/cpp/language/nullptr)).

## VU exam vs. modern practice

VU exam: write `#include <iostream.h>` and unqualified `cout`. Modern practice: write `#include <iostream>` and `std::cout` (or `using namespace std;` inside a `.cpp` only) — the `.h` form is removed tooling and will not compile.

## Sources

- [Microsoft Learn — FAQs about the C++ library](https://learn.microsoft.com/en-us/troubleshoot/developer/visualstudio/cpp/libraries/faq-standard-cpp-library)
- [Microsoft Learn — `<iostream>`](https://learn.microsoft.com/en-us/cpp/standard-library/iostream?view=msvc-170)
- [cppreference — std::basic_iostream](https://en.cppreference.com/cpp/io/basic_iostream)
- [cppreference — nullptr](https://en.cppreference.com/cpp/language/nullptr)
