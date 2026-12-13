# Object Streams (C++ Stream Class Hierarchy and File Streams)

## Definition and the problem solved

An **object stream** is an instance of a class derived from `basic_ios` that mediates insertion (`operator<<`) and extraction (`operator>>`) of character data between a program and a device or buffer. The VU CS304 handout covers console streams and overloading `<<` / `>>` for user types, but never introduces the *file* stream classes declared in `<fstream>` — `basic_ifstream`, `basic_ofstream`, `basic_fstream` — so persistent object I/O is missing.

The problem the hierarchy solves is **device independence**: without it, formatted I/O code would be hard-wired to `cin`/`cout` or to C `FILE*`. With it, one `basic_ostream` interface drives the console, a file, or an in-memory `basic_stringstream` ([MS Learn, Input-Output Streams](https://learn.microsoft.com/en-us/cpp/standard-library/input-output-streams?view=msvc-170)).

## Mechanics

**Hierarchy and headers.**

- `ios_base` (`<ios>`) — non-template; holds format flags (`fmtflags`), the exception mask and stream state (`iostate`), field width, precision, a `locale`, two extensible arrays, and a callback stack ([MS Learn, ios_base Class](https://learn.microsoft.com/en-us/cpp/standard-library/ios-base-class?view=msvc-170)).
- `basic_ios<Elem, Tr>` — adds the stream-buffer pointer and the state/query members (`good`, `fail`, `bad`, `eof`, `clear`, `setstate`).
- `basic_istream` / `basic_ostream` → `basic_iostream` (declared in `<istream>`).
- `basic_fstream : public basic_iostream<Elem, Tr>` (declared in `<fstream>`), which *stores an object of class `basic_filebuf<Elem, Tr>`* and controls insertion and extraction through it ([MS Learn, basic_fstream Class](https://learn.microsoft.com/en-us/cpp/standard-library/basic-fstream-class?view=msvc-170)).
- Typedefs: `fstream` = `basic_fstream<char>`, `wfstream` = `basic_fstream<wchar_t>`; `iostream` = `basic_iostream<char>`, `wiostream` = `basic_iostream<wchar_t>`.

**Open modes** (`ios_base::openmode`, a bitmask): `in` open for reading; `out` open for writing; `app` seek to the end of the stream before each write; `ate` seek to the end immediately after open; `trunc` delete the contents of the file after open; `binary` open in binary mode rather than text mode.

**State flags** (`ios_base::iostate`): `badbit` records a loss of integrity of the stream buffer; `eofbit` records end-of-file while extracting; `failbit` records a failure to extract a valid field; `goodbit` means none of these is set and is guaranteed to be zero. Opening is **not** an exception by default: `basic_fstream::open` (and the filename constructor) calls `setstate(failbit)` when the underlying `basic_filebuf::open` returns a null pointer. To convert failure into an exception call `file.exceptions(ios::failbit)`, which makes a failed open throw `ios_base::failure` (derived from `std::system_error`).

**Members:** `open`, `close`, `is_open`, `rdbuf` (returns `basic_filebuf<Elem,Tr>*`), `swap`, plus move construction/assignment.

**Critical invariant:** "The get pointer and put pointer of an fstream object are **NOT** independent of each other. If the get pointer moves, so does the put pointer." ([MS Learn, basic_fstream Class](https://learn.microsoft.com/en-us/cpp/standard-library/basic-fstream-class?view=msvc-170)). Interleaved reads and writes on one `fstream` therefore require an explicit `seekg`/`seekp` between them.

## Minimal worked example

```cpp
#include <fstream>
#include <iostream>
#include <string>

int main() {
    std::ofstream out("marks.txt", std::ios::out | std::ios::trunc);
    if (!out) { std::cerr << "cannot open for writing\n"; return 1; }
    out << "Ali 87\n" << "Sana 91\n";
    out.close();                                   // flush + release the filebuf

    std::ifstream in("marks.txt", std::ios::in);
    std::string name; int mark;
    while (in >> name >> mark)                    // stops when extraction sets failbit
        std::cout << name << ' ' << mark << '\n';
}
```

The loop terminates because the final failed extraction sets `eofbit`/`failbit`, which makes the `while` condition false.

## Common pitfalls

- **Not testing the stream.** A failed open sets `failbit` silently; the object is still usable-looking. Check `is_open()` or `if (!in)`.
- **`app` vs `ate`.** `app` re-seeks to the end before *every* write; `ate` seeks once, after open. Using `ate` when you want append semantics loses data.
- **Tied get/put pointers.** Never `in >> x` then `in << y` on the same `fstream` without a seek in between.
- **Text mode for raw bytes.** Omitting `ios::binary` lets the platform translate line endings and treat a control byte as EOF, silently truncating binary data.
- **Mixing `iostream` with `stdio`.** `FILE*`/`fwrite` (as used in the handout's file examples) and streams on the same file are only ordered if `ios_base::sync_with_stdio(true)` is in effect.
- **Assuming `<<` handles every type.** Overloaded `operator<<`/`operator>>` must be defined for user classes, or the compiler will not find an inserter.

## Sources

- Microsoft Learn, "Input-Output Streams" (C++ Standard Library). https://learn.microsoft.com/en-us/cpp/standard-library/input-output-streams?view=msvc-170
- Microsoft Learn, "basic_fstream Class". https://learn.microsoft.com/en-us/cpp/standard-library/basic-fstream-class?view=msvc-170
- Microsoft Learn, "ios_base Class" (`openmode`, `iostate`). https://learn.microsoft.com/en-us/cpp/standard-library/ios-base-class?view=msvc-170
