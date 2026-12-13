# `#include <iostream.h>` — a removed pre-standard header

## What is deprecated/removed

`<iostream.h>` is the **pre-standard** C++ iostream header. It was never part of any ISO C++ standard: ISO/IEC 14882:1998 moved the iostreams into namespace `std` and renamed the header to `<iostream>` (no extension), and the extension-less form is the only one the standard defines ([Microsoft Learn — `<iostream>`](https://learn.microsoft.com/en-us/cpp/standard-library/iostream?view=msvc-170), [Microsoft Learn — C++ standard library header files](https://learn.microsoft.com/en-us/cpp/standard-library/cpp-standard-library-header-files?view=msvc-170)). Two concrete consequences in current toolchains:

- **libstdc++ no longer ships it.** GCC's libstdc++ still has a `backward/` compatibility directory, but in GCC 16.1 it contains only `auto_ptr.h`, `binders.h`, `hash_fun.h`, `hash_map`, `hash_set`, `hashtable.h`, `strstream` and the internal `backward_warning.h` — there is **no** `iostream.h` ([libstdc++ backward directory](https://gcc.gnu.org/onlinedocs/gcc-16.1.0/libstdc++/api/dir_6d6831bb3077fbd6563be3aecd4bf55b.html)). What the remaining backward headers do emit is `#warning This file includes at least one deprecated or antiquated header` ([backward_warning.h](https://gcc.gnu.org/onlinedocs/gcc-16.1.0/libstdc++/api/a01001_source.html)).
- **Where a vendor still has it, it is a compatibility mode, not standard mode.** Oracle/Sun Studio documentation: "In standard mode, you get standard iostreams by default. If you use the standard form of header names (without `.h`), you get the standard headers, with all declarations in namespace `std`"; the classic `<iostream.h>` form requires the explicit compatibility flag `-library=iostream` on every compilation *and* the final link, and "not all classic iostream code is compatible with standard iostreams" ([Oracle — Using Iostreams and Library Headers](https://docs.oracle.com/cd/E19422-01/819-3689/Ch4.Libs.html)).

**Effect on the CS201 handout:** it uses `#include <iostream.h>` in roughly 147 places and never mentions `std::` or `using namespace std;`. As printed, its programs therefore do not compile against a current GCC/Clang toolchain.

## Modern replacement — before / after

Before (handout form — pre-standard, global `cout`, no namespace):

```cpp
#include <iostream.h>          // removed header
void main()                   // non-standard return type
{
    cout << "Hello" << endl;
}
```

After (ISO C++98 and later — correct header, correct `main`, qualified names):

```cpp
#include <iostream>
int main()
{
    std::cout << "Hello\n";   // '\n' instead of std::endl unless you need a flush
}
```

If you must keep the unqualified names, say so explicitly and scope it:

```cpp
#include <iostream>
int main()
{
    using std::cout;           // a using-declaration, better than a file-wide
    using std::endl;           // `using namespace std;`
    cout << "Hello" << endl;
}
```

Note that `<iostream>` is "often the only header you need to do input and output", and it pulls in `<ios>`, `<streambuf>`, `<istream>` and `<ostream>` itself ([Microsoft Learn — `<iostream>`](https://learn.microsoft.com/en-us/cpp/standard-library/iostream?view=msvc-170)).

## VU exam vs. modern practice

**VU exam:** the handout's `cout`/`cin` semantics, stream operators and the "header includes declarations" idea all still hold; a grader will accept the printed form. **Modern practice:** include `<iostream>` (never `iostream.h`), return `int` from `main`, and qualify `std::cout`/`std::cin` (or use a narrow `using` declaration). `<iostream.h>` and `void main()` are the two things to change first when the handout's code is typed into a current compiler.

## Sources

- [Microsoft Learn — `<iostream>` (C++ standard library)](https://learn.microsoft.com/en-us/cpp/standard-library/iostream?view=msvc-170)
- [Microsoft Learn — C++ standard library header files](https://learn.microsoft.com/en-us/cpp/standard-library/cpp-standard-library-header-files?view=msvc-170)
- [GCC/libstdc++ 16.1 — `backward/` directory reference (no `iostream.h`)](https://gcc.gnu.org/onlinedocs/gcc-16.1.0/libstdc++/api/dir_6d6831bb3077fbd6563be3aecd4bf55b.html)
- [GCC/libstdc++ 16.1 — `backward_warning.h` source ("deprecated or antiquated header")](https://gcc.gnu.org/onlinedocs/gcc-16.1.0/libstdc++/api/a01001_source.html)
- [Oracle — Using Iostreams and Library Headers (standard vs. classic iostreams)](https://docs.oracle.com/cd/E19422-01/819-3689/Ch4.Libs.html)
