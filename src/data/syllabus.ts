import type { LanguageId } from './languageTracks';

export interface SyllabusReference {
  label: string;
  source: string;
  url: string;
}

export interface SyllabusTopic {
  id: string;
  label: string;
}

export interface SyllabusModule {
  id: string;
  number: number;
  title: string;
  level: 'Foundations' | 'Core Logic' | 'Structures' | 'Idioms';
  summary: string;
  topics: SyllabusTopic[];
}

export interface TrackSyllabus {
  lang: LanguageId;
  title: string;
  description: string;
  references: SyllabusReference[];
  modules: SyllabusModule[];
}

export const LANGUAGE_SYLLABUS: Record<LanguageId, TrackSyllabus> = {
  js: {
    lang: 'js',
    title: 'JavaScript Open Syllabus',
    description:
      'Original learning outline mapped to standard web fundamentals—pair each interactive StoryCode chapter with free guides from MDN and W3Schools.',
    references: [
      { label: 'MDN JavaScript Guide', source: 'Mozilla', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
      { label: 'JavaScript Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/js/' },
    ],
    modules: [
      {
        id: 'js-m1',
        number: 1,
        title: 'Syntax, Variables & Types',
        level: 'Foundations',
        summary: 'Store values safely, format strings, and inspect runtime types.',
        topics: [
          { id: 'js-1-1', label: 'Statements, comments & console output' },
          { id: 'js-1-2', label: 'Block scope with let and const' },
          { id: 'js-1-3', label: 'Primitive types & strict equality (===)' },
          { id: 'js-1-4', label: 'Template literals & string methods' },
          { id: 'js-1-5', label: 'Type conversion & truthy/falsy rules' },
        ],
      },
      {
        id: 'js-m2',
        number: 2,
        title: 'Control Flow & Functions',
        level: 'Core Logic',
        summary: 'Branch decisions, loop over data, and compose reusable functions.',
        topics: [
          { id: 'js-2-1', label: 'if / else, ternary & switch branching' },
          { id: 'js-2-2', label: 'for, for...of & while loops' },
          { id: 'js-2-3', label: 'Function declarations & arrow syntax' },
          { id: 'js-2-4', label: 'Default parameters & lexical closures' },
          { id: 'js-2-5', label: 'Error handling with try / catch / throw' },
        ],
      },
      {
        id: 'js-m3',
        number: 3,
        title: 'Arrays, Objects & Pipelines',
        level: 'Structures',
        summary: 'Transform collections cleanly without fragile manual indexing.',
        topics: [
          { id: 'js-3-1', label: 'Object literals & property access' },
          { id: 'js-3-2', label: 'Destructuring & spread/rest syntax' },
          { id: 'js-3-3', label: 'Array map(), filter() & reduce()' },
          { id: 'js-3-4', label: 'JSON parsing & serialization' },
          { id: 'js-3-5', label: 'Set & Map built-in collections' },
        ],
      },
      {
        id: 'js-m4',
        number: 4,
        title: 'Async & Browser APIs',
        level: 'Idioms',
        summary: 'Connect logic to events, DOM state, and asynchronous requests.',
        topics: [
          { id: 'js-4-1', label: 'Classes & ES module import/export' },
          { id: 'js-4-2', label: 'DOM selection & event listeners' },
          { id: 'js-4-3', label: 'Promises & async / await flows' },
          { id: 'js-4-4', label: 'Fetch API & JSON error checks' },
          { id: 'js-4-5', label: 'Regular expressions & debugging tools' },
        ],
      },
    ],
  },
  ts: {
    lang: 'ts',
    title: 'TypeScript Open Syllabus',
    description:
      'Original typed-JavaScript roadmap covering everyday types, narrowing, interfaces, and generics—linked to the official handbook and W3Schools.',
    references: [
      { label: 'TypeScript Handbook', source: 'Microsoft', url: 'https://www.typescriptlang.org/docs/' },
      { label: 'TypeScript Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/typescript/' },
    ],
    modules: [
      {
        id: 'ts-m1',
        number: 1,
        title: 'Everyday Types & Inference',
        level: 'Foundations',
        summary: 'Catch bugs before runtime with clear type annotations.',
        topics: [
          { id: 'ts-1-1', label: 'Why static types & tsconfig basics' },
          { id: 'ts-1-2', label: 'Type inference vs explicit annotations' },
          { id: 'ts-1-3', label: 'string, number, boolean & arrays' },
          { id: 'ts-1-4', label: 'Tuples & readonly modifiers' },
          { id: 'ts-1-5', label: 'Avoiding any with unknown' },
        ],
      },
      {
        id: 'ts-m2',
        number: 2,
        title: 'Objects, Unions & Narrowing',
        level: 'Core Logic',
        summary: 'Model optional data and narrow union branches safely.',
        topics: [
          { id: 'ts-2-1', label: 'type aliases vs interface declarations' },
          { id: 'ts-2-2', label: 'Optional (?) and literal types' },
          { id: 'ts-2-3', label: 'Union types & intersection (&) types' },
          { id: 'ts-2-4', label: 'Type guards: typeof, in & instanceof' },
          { id: 'ts-2-5', label: 'Discriminated unions & exhaustive checks' },
        ],
      },
      {
        id: 'ts-m3',
        number: 3,
        title: 'Typed Functions & Classes',
        level: 'Structures',
        summary: 'Design self-documenting signatures and reusable contracts.',
        topics: [
          { id: 'ts-3-1', label: 'Parameter & return type contracts' },
          { id: 'ts-3-2', label: 'Function overloads & callback types' },
          { id: 'ts-3-3', label: 'Enums vs union string constants' },
          { id: 'ts-3-4', label: 'Access modifiers & implements' },
          { id: 'ts-3-5', label: 'Safe type assertions & non-null rules' },
        ],
      },
      {
        id: 'ts-m4',
        number: 4,
        title: 'Generics & Utility Types',
        level: 'Idioms',
        summary: 'Write flexible libraries that preserve full type safety.',
        topics: [
          { id: 'ts-4-1', label: 'Generic functions & constraints (extends)' },
          { id: 'ts-4-2', label: 'keyof & indexed access types' },
          { id: 'ts-4-3', label: 'Partial, Pick, Omit & Record utilities' },
          { id: 'ts-4-4', label: 'Readonly & ReturnType helpers' },
          { id: 'ts-4-5', label: 'Typing modules & declaration (.d.ts) files' },
        ],
      },
    ],
  },
  py: {
    lang: 'py',
    title: 'Python Open Syllabus',
    description:
      'Clean, readable Python roadmap spanning core syntax, built-in collections, comprehensions, and OOP—aligned with Python.org and W3Schools.',
    references: [
      { label: 'Official Python Tutorial', source: 'Python.org', url: 'https://docs.python.org/3/tutorial/' },
      { label: 'Python Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/python/' },
    ],
    modules: [
      {
        id: 'py-m1',
        number: 1,
        title: 'Core Syntax & Strings',
        level: 'Foundations',
        summary: 'Write clear indentation-based Python scripts and formatted text.',
        topics: [
          { id: 'py-1-1', label: 'Indentation, comments & print() output' },
          { id: 'py-1-2', label: 'Dynamic variables, ints, floats & bools' },
          { id: 'py-1-3', label: 'Type casting & input() conversion' },
          { id: 'py-1-4', label: 'f-strings, slicing & string methods' },
          { id: 'py-1-5', label: 'Arithmetic, comparison & logical operators' },
        ],
      },
      {
        id: 'py-m2',
        number: 2,
        title: 'Collections & Comprehensions',
        level: 'Structures',
        summary: 'Organize and transform data with Pythonic built-ins.',
        topics: [
          { id: 'py-2-1', label: 'Lists, indexing & common list methods' },
          { id: 'py-2-2', label: 'Tuples & sequence unpacking' },
          { id: 'py-2-3', label: 'Sets & membership testing' },
          { id: 'py-2-4', label: 'Dictionaries, .get() & .items()' },
          { id: 'py-2-5', label: 'List & dictionary comprehensions' },
        ],
      },
      {
        id: 'py-m3',
        number: 3,
        title: 'Control Flow & Functions',
        level: 'Core Logic',
        summary: 'Structure loops, reusable functions, and safe error handling.',
        topics: [
          { id: 'py-3-1', label: 'if / elif / else branching' },
          { id: 'py-3-2', label: 'for loops, range() & enumerate()' },
          { id: 'py-3-3', label: 'def functions, defaults & *args/**kwargs' },
          { id: 'py-3-4', label: 'Lambda expressions & sorting keys' },
          { id: 'py-3-5', label: 'Exceptions with try / except / finally' },
        ],
      },
      {
        id: 'py-m4',
        number: 4,
        title: 'Classes, Modules & Files',
        level: 'Idioms',
        summary: 'Package code cleanly and interact with files and JSON data.',
        topics: [
          { id: 'py-4-1', label: 'Classes, __init__ & methods' },
          { id: 'py-4-2', label: 'Inheritance & dataclasses' },
          { id: 'py-4-3', label: 'Iterators & generator functions (yield)' },
          { id: 'py-4-4', label: 'Context managers (with open(...))' },
          { id: 'py-4-5', label: 'Modules, json, datetime & virtual envs' },
        ],
      },
    ],
  },
  java: {
    lang: 'java',
    title: 'Java Open Syllabus',
    description:
      'Structured object-oriented Java roadmap from primitives and classes through collections and streams—paired with Oracle Docs and W3Schools.',
    references: [
      { label: 'Official Java Docs', source: 'Oracle', url: 'https://docs.oracle.com/en/java/' },
      { label: 'Java Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/java/' },
    ],
    modules: [
      {
        id: 'java-m1',
        number: 1,
        title: 'Syntax, Primitives & Strings',
        level: 'Foundations',
        summary: 'Master strongly typed variables, casting, and console output.',
        topics: [
          { id: 'java-1-1', label: 'Class structure & main() entry point' },
          { id: 'java-1-2', label: 'Primitive types vs reference types' },
          { id: 'java-1-3', label: 'Implicit & explicit type casting' },
          { id: 'java-1-4', label: 'String immutability & StringBuilder' },
          { id: 'java-1-5', label: 'Operators, Math helpers & booleans' },
        ],
      },
      {
        id: 'java-m2',
        number: 2,
        title: 'Control Flow & Methods',
        level: 'Core Logic',
        summary: 'Build clear branching logic and overloaded static/instance methods.',
        topics: [
          { id: 'java-2-1', label: 'if / else & enhanced switch expressions' },
          { id: 'java-2-2', label: 'for, for-each & while loops' },
          { id: 'java-2-3', label: 'Arrays & multi-dimensional grids' },
          { id: 'java-2-4', label: 'Method parameters & overloading' },
          { id: 'java-2-5', label: 'Variable scope & recursion basics' },
        ],
      },
      {
        id: 'java-m3',
        number: 3,
        title: 'Object-Oriented Design',
        level: 'Structures',
        summary: 'Model domain entities cleanly with encapsulation and interfaces.',
        topics: [
          { id: 'java-3-1', label: 'Classes, objects & constructors' },
          { id: 'java-3-2', label: 'Access modifiers & encapsulation' },
          { id: 'java-3-3', label: 'Inheritance, super & method overriding' },
          { id: 'java-3-4', label: 'Abstract classes, interfaces & records' },
          { id: 'java-3-5', label: 'Enums, packages & static members' },
        ],
      },
      {
        id: 'java-m4',
        number: 4,
        title: 'Collections, Streams & Safety',
        level: 'Idioms',
        summary: 'Use modern Java data structures, lambdas, and exception handling.',
        topics: [
          { id: 'java-4-1', label: 'ArrayList, HashMap & HashSet' },
          { id: 'java-4-2', label: 'Generics & wrapper classes' },
          { id: 'java-4-3', label: 'Exceptions (try / catch / throws)' },
          { id: 'java-4-4', label: 'Lambdas & Stream API pipelines' },
          { id: 'java-4-5', label: 'Optional<T> & basic file I/O' },
        ],
      },
    ],
  },
  cpp: {
    lang: 'cpp',
    title: 'C++ Open Syllabus',
    description:
      'Modern C++ learning outline from I/O and control flow to references, classes, and STL containers—linked to cppreference and W3Schools.',
    references: [
      { label: 'C++ Reference Wiki', source: 'cppreference', url: 'https://en.cppreference.com/' },
      { label: 'C++ Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/cpp/' },
    ],
    modules: [
      {
        id: 'cpp-m1',
        number: 1,
        title: 'Foundations & Console I/O',
        level: 'Foundations',
        summary: 'Work with compiled C++ syntax, auto inference, and streams.',
        topics: [
          { id: 'cpp-1-1', label: 'Compilation basics & main() structure' },
          { id: 'cpp-1-2', label: 'std::cout, std::cin & namespaces' },
          { id: 'cpp-1-3', label: 'Types, constants (constexpr) & auto' },
          { id: 'cpp-1-4', label: 'std::string operations & formatting' },
          { id: 'cpp-1-5', label: 'Operators, booleans & <cmath>' },
        ],
      },
      {
        id: 'cpp-m2',
        number: 2,
        title: 'Flow, Functions & References',
        level: 'Core Logic',
        summary: 'Pass data efficiently without unnecessary copies.',
        topics: [
          { id: 'cpp-2-1', label: 'if / else, switch & ternary' },
          { id: 'cpp-2-2', label: 'Range-based for & while loops' },
          { id: 'cpp-2-3', label: 'Function overloading & default args' },
          { id: 'cpp-2-4', label: 'References (&) vs const references' },
          { id: 'cpp-2-5', label: 'Pointers (*) & address semantics' },
        ],
      },
      {
        id: 'cpp-m3',
        number: 3,
        title: 'Structs, Classes & RAII',
        level: 'Structures',
        summary: 'Manage resource lifetimes safely through constructors and destructors.',
        topics: [
          { id: 'cpp-3-1', label: 'Structs vs classes & member access' },
          { id: 'cpp-3-2', label: 'Constructors, initializer lists & destructors' },
          { id: 'cpp-3-3', label: 'Encapsulation, const methods & static' },
          { id: 'cpp-3-4', label: 'Inheritance & virtual polymorphism' },
          { id: 'cpp-3-5', label: 'Smart pointers: unique_ptr & shared_ptr' },
        ],
      },
      {
        id: 'cpp-m4',
        number: 4,
        title: 'STL Containers & Algorithms',
        level: 'Idioms',
        summary: 'Write fast, expressive modern C++ with the Standard Library.',
        topics: [
          { id: 'cpp-4-1', label: 'std::vector, std::array & bounds safety' },
          { id: 'cpp-4-2', label: 'std::map, std::unordered_map & std::set' },
          { id: 'cpp-4-3', label: 'Iterators & <algorithm> (sort, count_if)' },
          { id: 'cpp-4-4', label: 'Lambda expressions & captures' },
          { id: 'cpp-4-5', label: 'Templates, exceptions & file streams' },
        ],
      },
    ],
  },
  c: {
    lang: 'c',
    title: 'C Open Syllabus',
    description:
      'Systems-first C curriculum focused on memory addresses, pointers, arrays, and structs—paired with cppreference C docs and W3Schools.',
    references: [
      { label: 'C Language Reference', source: 'cppreference', url: 'https://en.cppreference.com/w/c' },
      { label: 'C Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/c/' },
    ],
    modules: [
      {
        id: 'c-m1',
        number: 1,
        title: 'C Basics & Format Specifiers',
        level: 'Foundations',
        summary: 'Understand types, stdio formatting, and explicit memory sizes.',
        topics: [
          { id: 'c-1-1', label: 'Headers (#include), main() & compilation' },
          { id: 'c-1-2', label: 'printf() / scanf() format specifiers' },
          { id: 'c-1-3', label: 'int, float, double, char & sizeof' },
          { id: 'c-1-4', label: 'const qualifiers & preprocessor macros' },
          { id: 'c-1-5', label: 'Arithmetic, bitwise & logical operators' },
        ],
      },
      {
        id: 'c-m2',
        number: 2,
        title: 'Control Flow & Arrays',
        level: 'Core Logic',
        summary: 'Iterate deterministically across contiguous memory blocks.',
        topics: [
          { id: 'c-2-1', label: 'if / else & switch statements' },
          { id: 'c-2-2', label: 'for, while & do...while loops' },
          { id: 'c-2-3', label: 'One- & multi-dimensional arrays' },
          { id: 'c-2-4', label: 'Null-terminated strings & <string.h>' },
          { id: 'c-2-5', label: 'Function prototypes & header separation' },
        ],
      },
      {
        id: 'c-m3',
        number: 3,
        title: 'Pointers & Memory Addresses',
        level: 'Structures',
        summary: 'Work directly with addresses, dereferencing, and pass-by-pointer.',
        topics: [
          { id: 'c-3-1', label: 'Address-of (&) & dereference (*)' },
          { id: 'c-3-2', label: 'Pointer arithmetic & array decay' },
          { id: 'c-3-3', label: 'Passing pointers to mutate caller state' },
          { id: 'c-3-4', label: 'const pointers & NULL checks' },
          { id: 'c-3-5', label: 'Dynamic allocation: malloc, calloc & free' },
        ],
      },
      {
        id: 'c-m4',
        number: 4,
        title: 'Structs, Enums & Files',
        level: 'Idioms',
        summary: 'Bundle related fields and build safe low-level file utilities.',
        topics: [
          { id: 'c-4-1', label: 'struct definitions & arrow (->) access' },
          { id: 'c-4-2', label: 'typedef aliases & enums' },
          { id: 'c-4-3', label: 'File handles: fopen, fread, fwrite & fclose' },
          { id: 'c-4-4', label: 'Buffer bounds & defensive error codes' },
          { id: 'c-4-5', label: 'Debugging memory bugs cleanly' },
        ],
      },
    ],
  },
  go: {
    lang: 'go',
    title: 'Go Open Syllabus',
    description:
      'Pragmatic Go roadmap spanning short declarations, explicit errors, slices, interfaces, and goroutines—linked to A Tour of Go and W3Schools.',
    references: [
      { label: 'A Tour of Go', source: 'go.dev', url: 'https://go.dev/tour/' },
      { label: 'Go Tutorial', source: 'W3Schools', url: 'https://www.w3schools.com/go/' },
    ],
    modules: [
      {
        id: 'go-m1',
        number: 1,
        title: 'Packages, Types & Formatting',
        level: 'Foundations',
        summary: 'Get productive fast with Go’s minimal, uniform syntax.',
        topics: [
          { id: 'go-1-1', label: 'Modules (go.mod), packages & main()' },
          { id: 'go-1-2', label: 'var vs short declaration (:=)' },
          { id: 'go-1-3', label: 'Zero values, constants & basic types' },
          { id: 'go-1-4', label: 'fmt verbs (%v, %d, %s, %T)' },
          { id: 'go-1-5', label: 'Exported names & capitalization rules' },
        ],
      },
      {
        id: 'go-m2',
        number: 2,
        title: 'Flow, Functions & Errors',
        level: 'Core Logic',
        summary: 'Handle failure paths explicitly using multiple return values.',
        topics: [
          { id: 'go-2-1', label: 'if with init statements & switch' },
          { id: 'go-2-2', label: 'for as Go’s single loop keyword' },
          { id: 'go-2-3', label: 'Multiple return values & named returns' },
          { id: 'go-2-4', label: 'Idiomatic (value, error) returns' },
          { id: 'go-2-5', label: 'defer cleanup statements' },
        ],
      },
      {
        id: 'go-m3',
        number: 3,
        title: 'Slices, Maps & Structs',
        level: 'Structures',
        summary: 'Compose data without deep inheritance hierarchies.',
        topics: [
          { id: 'go-3-1', label: 'Arrays vs dynamic slices & append()' },
          { id: 'go-3-2', label: 'range loops over slices & strings' },
          { id: 'go-3-3', label: 'Maps & comma-ok existence checks' },
          { id: 'go-3-4', label: 'Structs, methods & pointer receivers' },
          { id: 'go-3-5', label: 'Implicit interfaces & composition' },
        ],
      },
      {
        id: 'go-m4',
        number: 4,
        title: 'Concurrency & Tooling',
        level: 'Idioms',
        summary: 'Ship concurrent services with lightweight goroutines and channels.',
        topics: [
          { id: 'go-4-1', label: 'Launching goroutines safely' },
          { id: 'go-4-2', label: 'Channels & buffered channel flows' },
          { id: 'go-4-3', label: 'select statements & timeouts' },
          { id: 'go-4-4', label: 'sync.WaitGroup & race prevention' },
          { id: 'go-4-5', label: 'gofmt, go test & JSON struct tags' },
        ],
      },
    ],
  },
  rs: {
    lang: 'rs',
    title: 'Rust Open Syllabus',
    description:
      'Memory-safe Rust curriculum from ownership and borrowing to enums, Option/Result, and iterators—linked directly to The Rust Book.',
    references: [
      { label: 'The Rust Book', source: 'rust-lang.org', url: 'https://doc.rust-lang.org/book/' },
      { label: 'Rust by Example', source: 'rust-lang.org', url: 'https://doc.rust-lang.org/rust-by-example/' },
    ],
    modules: [
      {
        id: 'rs-m1',
        number: 1,
        title: 'Bindings, Types & Cargo',
        level: 'Foundations',
        summary: 'Start with immutable-by-default bindings and clear compiler hints.',
        topics: [
          { id: 'rs-1-1', label: 'Cargo projects, build & test commands' },
          { id: 'rs-1-2', label: 'let, mut, shadowing & const' },
          { id: 'rs-1-3', label: 'Scalar & compound types (tuples, arrays)' },
          { id: 'rs-1-4', label: 'Expressions vs statements & return values' },
          { id: 'rs-1-5', label: 'if expressions, loop, while & for' },
        ],
      },
      {
        id: 'rs-m2',
        number: 2,
        title: 'Ownership & Borrowing',
        level: 'Core Logic',
        summary: 'Master Rust’s signature memory safety model without a garbage collector.',
        topics: [
          { id: 'rs-2-1', label: 'Stack vs heap & move semantics' },
          { id: 'rs-2-2', label: 'Immutable shared references (&T)' },
          { id: 'rs-2-3', label: 'Exclusive mutable references (&mut T)' },
          { id: 'rs-2-4', label: 'String vs string slice (&str)' },
          { id: 'rs-2-5', label: 'Slice borrowing & dangling prevention' },
        ],
      },
      {
        id: 'rs-m3',
        number: 3,
        title: 'Structs, Enums & Pattern Matching',
        level: 'Structures',
        summary: 'Make invalid states unrepresentable with exhaustive match checks.',
        topics: [
          { id: 'rs-3-1', label: 'Structs, tuple structs & impl blocks' },
          { id: 'rs-3-2', label: 'Enums carrying rich variant data' },
          { id: 'rs-3-3', label: 'match exhaustiveness & if let' },
          { id: 'rs-3-4', label: 'Option<T> instead of null values' },
          { id: 'rs-3-5', label: 'Result<T, E> & the ? operator' },
        ],
      },
      {
        id: 'rs-m4',
        number: 4,
        title: 'Traits, Collections & Iterators',
        level: 'Idioms',
        summary: 'Write zero-cost abstractions with generics and iterator adapters.',
        topics: [
          { id: 'rs-4-1', label: 'Vec<T>, HashMap<K, V> & ownership' },
          { id: 'rs-4-2', label: 'Generics & trait bounds' },
          { id: 'rs-4-3', label: 'Closures & Fn / FnMut traits' },
          { id: 'rs-4-4', label: 'Iterator chains: map, filter & collect' },
          { id: 'rs-4-5', label: 'Lifetime basics & unit tests (#[test])' },
        ],
      },
    ],
  },
};

export function getSyllabusForLanguage(lang: LanguageId): TrackSyllabus {
  return LANGUAGE_SYLLABUS[lang];
}
