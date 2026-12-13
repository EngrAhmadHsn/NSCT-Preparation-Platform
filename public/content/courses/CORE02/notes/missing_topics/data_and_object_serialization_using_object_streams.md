# Data and Object Serialization Using Object Streams

## Definition and the problem solved

**Serialization** is the conversion of an object's in-memory state into a flat byte sequence written to a stream, and **deserialization** is the inverse. With C++ object streams this is done with the unformatted members `basic_ostream::write` and `basic_istream::read` on an `ofstream` / `ifstream` opened in binary mode. CS304 teaches `operator<<` / `operator>>` overloading for console text I/O but never covers writing a whole object to a file and reading it back.

The problem solved is **object lifetime vs. storage**: an object dies with its process, but its state must survive in a file, cross a socket, or be replayed later. Formatted text I/O is not enough — it is locale-dependent, loses floating-point precision, and cannot round-trip binary data. Unformatted byte I/O round-trips exactly.

## Mechanics

**The two primitives.**

- `basic_ostream<Elem,Tr>& write(const char_type* str, streamsize count)` — an unformatted output function that "inserts the sequence of `count` elements beginning at `str`". Unformatted output functions call `setstate(badbit)` if they encounter a failure while inserting elements ([MS Learn, basic_ostream Class](https://learn.microsoft.com/en-us/cpp/standard-library/basic-ostream-class?view=msvc-170)).
- `basic_istream<Char_T,Tr>& read(char_type* str, streamsize count)` — an unformatted input function that "extracts up to `count` elements and stores them in the array beginning at `str`. Extraction stops early on end of file, in which case the function calls `setstate(failbit)`" ([MS Learn, basic_istream Class](https://learn.microsoft.com/en-us/cpp/standard-library/basic-istream-class?view=msvc-170)).
- `streamsize gcount() const` — returns the extraction count of the *last unformatted input operation*, so a short read is detected as `gcount() != count`.

**Procedure.**

1. Open the file with `ios::binary` (plus `ios::out | ios::trunc` for writing, `ios::in` for reading). `binary` means "read/written as a binary stream, rather than as a text stream" ([MS Learn, ios_base Class](https://learn.microsoft.com/en-us/cpp/standard-library/ios-base-class?view=msvc-170)).
2. Write a fixed header (magic number + format version) before any record.
3. For each fixed-layout field, `write(reinterpret_cast<const char*>(&field), sizeof field)`.
4. For each variable-length field (a `std::string`, a `std::vector`), write a length prefix first, then the bytes; on read, allocate exactly that many bytes and `read` them.
5. After every read, verify `gcount()` and the state flags; after writing, `flush()` (which calls `rdbuf->pubsync` and sets `badbit` if that returns -1) or `close()`.

**Invariant.** For a record of `N` bytes, `write` emits exactly `N` bytes and a complete `read` consumes exactly `N` bytes with `gcount() == N`. Records must be self-framing: the reader must be able to compute every field's length from data already in the stream, and must never read past the record boundary.

## Minimal worked example

```cpp
#include <fstream>
#include <stdexcept>
#include <string>

struct Student { int id; double gpa; };   // trivially copyable, fixed layout

void save(const std::string& path, const Student& s, const std::string& name) {
    std::ofstream out(path, std::ios::out | std::ios::binary | std::ios::trunc);
    if (!out) throw std::runtime_error("open failed");
    out.write(reinterpret_cast<const char*>(&s), sizeof s);
    std::uint32_t n = static_cast<std::uint32_t>(name.size());
    out.write(reinterpret_cast<const char*>(&n), sizeof n);   // length prefix
    out.write(name.data(), n);                                // payload
    out.flush();
}

bool load(const std::string& path, Student& s, std::string& name) {
    std::ifstream in(path, std::ios::in | std::ios::binary);
    if (!in) return false;
    in.read(reinterpret_cast<char*>(&s), sizeof s);
    if (in.gcount() != static_cast<std::streamsize>(sizeof s)) return false;
    std::uint32_t n = 0;
    in.read(reinterpret_cast<char*>(&n), sizeof n);
    if (!in) return false;
    name.assign(n, '\0');
    in.read(&name[0], n);                                     // gcount() == n on success
    return static_cast<std::uint32_t>(in.gcount()) == n;
}
```

## Common pitfalls

- **Raw-writing a non-trivially-copyable type.** A `std::string` or `std::vector` member written with `sizeof` stores a *pointer*, which is dangling after the process restarts; a class with virtual functions also leaks its vptr. Serialize such members field by field.
- **Omitting `ios::binary`.** Text mode translates line endings and may treat a control byte as end-of-file, silently truncating the stream.
- **Ignoring `gcount()`.** A truncated file leaves a half-filled object and no exception — `read` only sets `failbit`.
- **No version field.** Changing the class layout makes every existing file unreadable in a way that is hard to detect; always write a version and check it before parsing.
- **Assuming portability.** Raw `sizeof` dumps encode struct padding, `int` width, endianness and compiler ABI. They are fine for a same-machine cache and wrong for cross-platform interchange.
- **Using `<<` / `>>` for persistence.** Locale-dependent number formatting and whitespace-delimited parsing break on strings containing spaces and lose precision for `double`.

## Sources

- Microsoft Learn, "basic_istream Class" (`read`, `gcount`, `readsome`). https://learn.microsoft.com/en-us/cpp/standard-library/basic-istream-class?view=msvc-170
- Microsoft Learn, "basic_ostream Class" (`write`, `flush`). https://learn.microsoft.com/en-us/cpp/standard-library/basic-ostream-class?view=msvc-170
- Microsoft Learn, "ios_base Class" (`openmode::binary`, `iostate`). https://learn.microsoft.com/en-us/cpp/standard-library/ios-base-class?view=msvc-170
