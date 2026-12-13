// CS 310 Fall 2026 Exam 1 — question text word for word from
// exams/CS 310 Fall 2026 Exam 1 - Answer Key.pdf, answers from the highlighted key.
// The exam prints no point values, so every question counts 1 point here.
import type { Question } from './types';

type P = Omit<Question, 'id' | 'topic' | 'num' | 'points'> & { n: number };
const q = (p: P): Question => ({ id: `exam1-${p.n}`, num: p.n, topic: 'cpp', points: 1, ...p });

const DEV = 'C++ PROGRAM DEVELOPMENT';
const FUNCS = 'FUNCTIONS and STREAMS';
const PTRS = 'POINTERS and DYNAMICALLY ALLOCATED MEMORY';

export const PRINTED1: Question[] = [
  q({
    n: 1,
    lead: DEV,
    multi: true,
    prompt: 'Which kind of C++ files would you expect to be able to print out, read, and make sense of? (Select all correct answers, one or more.)',
    options: ['.cpp files', '.h files', 'Executable files', '.o files', 'Makefiles'],
    answer: [0, 1],
    hint: 'Which of these are text written by a person, and which are machine code produced by the compiler?',
    solution: {
      why: '.cpp and .h files are C++ source code — plain text written by people. .o files and executables are machine code produced by g++: binary, not meant to be read.',
      steps: ['.cpp, .h: source text ✔', '.o, executable: binary machine code ✘', 'Makefiles are text too, but the key highlights only A and B — they are build instructions rather than C++ code.'],
      answer: 'A and B',
      next: 'Source (.cpp, .h) → g++ -c → object (.o) → link → executable. Only the first stage is human-readable C++.',
    },
  }),
  q({
    n: 2,
    multi: false,
    prompt: 'Which of the following is the best description of what the g++ compiler takes as input and produces as output (assuming the input is “correct”?) (Select one answer.)',
    options: [
      'g++ reads Makefiles, follows their rules/directions, and produces runnable programs',
      'g++ reads C++ source code and produces object code or executable code',
      'g++ reads user prompts in plain English and produces C++ source code as output',
      'g++ reads an executable file and executes it within a shell, producing as output whatever the code is programmed to do',
    ],
    answer: [1],
    hint: 'Don’t mix up g++ and make. Which one reads Makefiles?',
    solution: {
      why: 'g++ is the compiler (and linker driver): C++ source in, object code (`-c`) or an executable out.',
      steps: ['A describes make.', 'B ✔ g++.', 'C describes an AI assistant.', 'D describes the shell running a program.'],
      answer: 'B',
      next: '`g++ -c X.cpp` → X.o (compile). `g++ X.o Y.o -o prog` → executable (link).',
    },
  }),
  q({
    n: 3,
    multi: true,
    prompt: 'Which of the following is/are important benefit(s) of a correctly designed and implemented Makefile, for C++ program development? (Select all correct answers, one or more)',
    options: [
      'A Makefile helps reduce compilation time by compiling only the parts of the program that need to be recompiled',
      'A Makefile provides an abstraction that simplifies compilation, by allowing multiple potentially complex steps to be executed, in a special order, based on a very simple invocation',
      'A Makefile directly checks whether a C++ program is correctly formed, before calling g++ to compile that correct C++ code',
      'A Makefile takes as input one big C++ file that the programmer writes, and splits it into multiple source code files, so that the program is better organized and more manageable',
    ],
    answer: [0, 1],
    hint: 'make compares file timestamps and runs commands. Does it understand C++?',
    solution: {
      why: 'make rebuilds a target only when a dependency is newer (saves time), and one `make` runs all the right commands in the right order (abstraction). It knows nothing about C++ syntax and never splits files.',
      steps: ['A ✔ timestamps → rebuild only what changed.', 'B ✔ one command for many steps.', 'C ✘ g++ checks the code, not make.', 'D ✘ the programmer splits files.'],
      answer: 'A and B',
      next: 'Makefile line: `target: dependencies`, next line a tab + the rule (command).',
    },
  }),
  q({
    n: 4,
    multi: true,
    prompt:
      'Which of the following lines would you expect to find in a .h file, when using the code separation strategy advocated for CS 310? Assume all the lines below are included in the project somewhere, and select those that you would expect to be in a .h file as opposed to some other kind of file. (Select all correct answers, one or more.)',
    options: ['`g++ -c main.cpp -o main.o`', '`class MyClass {`', '`MyClass::~MyClass() {`', '`#ifndef __MyClass_H_`', '`MyClass.o: MyClass.h MyClass.cpp`'],
    answer: [1, 3],
    hint: 'Each line belongs to exactly one kind of file: header, implementation, or Makefile.',
    solution: {
      why: 'The header holds the include guard and the class definition (with signatures). Implementations with `MyClass::` go in the .cpp. Commands and dependency lines go in the Makefile.',
      steps: ['A: a rule → Makefile.', 'B: class definition → .h ✔', 'C: destructor body → .cpp.', 'D: include guard → .h ✔', 'E: dependency line → Makefile.'],
      answer: 'B and D',
      next: '.h = what (signatures). .cpp = how (bodies with ClassName::). Makefile = build.',
    },
  }),
  q({
    n: 5,
    multi: false,
    prompt: 'Which of the following best describes the organization of code (that is, whether and how the code is separated, which parts of the code go in which files, etc.) that is produced by AI?',
    options: [
      'It doesn’t matter how code is organized when it is produced by AI, because humans don’t need to understand it anyway.',
      'AI will organize code better than we know how, so we should not try to influence it one way or another',
      'AI always produces code in one big file; we should move it around directly if we want to organize it differently than that',
      'It is important to help AI organize code in a way that scales well, because humans still need to read and reason about, and when the code evolves it needs to remain manageable',
    ],
    answer: [3],
    hint: 'Who still has to read and maintain the code?',
    solution: {
      why: 'People still read, debug and extend AI-written code, so you should direct it toward the same well-organized structure (headers, implementation files, Makefile) you would write yourself.',
      steps: ['A, B: humans still need to understand it.', 'C: “always” is false — AI can split files when asked.', 'D ✔'],
      answer: 'D',
      next: 'Watch for absolute words (“always”, “doesn’t matter”) in opinion-style questions.',
    },
  }),
  q({
    n: 6,
    lead: FUNCS,
    multi: true,
    prompt:
      'Which of the following can you NOT tell from a member function’s signature only, without seeing its implementation / body, nor any comments or documentation that describe the function? (Select all that apply, one or more)',
    options: ['Whether each parameter is copied into the function, or passed instead “by reference”', 'How many parameters the function takes', 'The asymptotic runtime complexity (e.g. O()) of the function', 'The name of the function'],
    answer: [2],
    hint: 'A signature is return type + name + parameter list (with & and const). What’s missing?',
    solution: {
      why: 'The signature shows name, number of parameters and each parameter’s type, including `&` (by reference) or not (by value). How long the body takes is invisible.',
      steps: ['A: visible (`&` or not).', 'B: visible.', 'C: needs the body ✔', 'D: visible.'],
      answer: 'C',
      next: 'Signature = interface. Behavior and O() = implementation.',
    },
  }),
  q({
    n: 7,
    multi: true,
    prompt: 'Which of the following would result from calling `callMe()` as shown on the last line in the example below? (Select all correct answers, one or more.)',
    code: `bool callMe(int any, float &time, const std::string &message) {
     any = 2;
     time = 0.0;
     cout << message;
     return true;
}

std::string hello(“Hi”);
int one;
float t;
bool rval = callMe(one, t, hello);`,
    options: ['`one` becomes 2', '`t` becomes 0.0;', 'Nothing — this won’t compile because of the “`const`”', '`message` stores whatever is read from user input, but `hello` does not change'],
    answer: [1],
    hint: 'Which parameters are copies and which are aliases? Is anything assigned to the const one?',
    solution: {
      why: '`any` is a copy of one (by value), so `any = 2` does not change one. `time` is a reference to t, so `time = 0.0` sets t. `message` is a const reference, which is fine because it is only printed.',
      steps: ['A ✘ by value.', 'B ✔ by reference.', 'C ✘ const & is legal; the body never assigns to message.', 'D ✘ nothing reads input; message just prints “Hi”.'],
      answer: 'B',
      next: 'Same skill as Exam 4 Q1: changed in the caller ⇔ non-const reference.',
    },
  }),
  q({
    n: 8,
    multi: false,
    prompt: 'If we issue the following directive to AI, which function would you expect to be returned? (Select the one best answer.)',
    after: '*Give me a function named max that takes two pass by reference variables of type double, and returns the larger of the two.*',
    options: [
      'double max(double& a, double& b) {\n      if (a > b) return a;\n      else return b;\n}',
      'bool max(double& a, double& b) {\n      if (a > b) return true;\n      else return false;\n}',
      'double &max(double a, double b) {\n      if (a < b) return b;\n      return a;\n}',
      'max double(a, b) {\n      return max(a,b);\n}',
    ],
    answer: [0],
    hint: 'Check three things: name, parameters by reference, returns the larger *value*.',
    solution: {
      why: 'A takes two `double&` parameters and returns the larger as a double.',
      steps: ['B returns a bool, not the larger value.', 'C takes its parameters by value (and returns a reference to a local copy — dangerous).', 'D isn’t valid C++.'],
      answer: 'A',
      next: 'Reference parameters: `double &a` (or `double& a` — same thing).',
    },
  }),
  q({
    n: 9,
    multi: false,
    prompt: 'Which of the following operators is used to print an integer variable in C++? (Circle the one best answer)',
    options: ['`println()`', '`display()`', '`<<`', '`>>`'],
    answer: [2],
    hint: 'Think `cout … x`. Which way does the arrow point?',
    solution: {
      why: '`cout << x` inserts x into the output stream. `>>` extracts from an input stream (`cin >> x`).',
      steps: ['<< insertion (output) ✔', '>> extraction (input)', 'println/display are not C++ stream operators.'],
      answer: 'C',
      next: 'Arrows point the way data flows: cout << x (x → cout), cin >> x (cin → x).',
    },
  }),
  q({
    n: 10,
    multi: false,
    prompt: 'Which of the following correctly describes the signature of an overloaded binary operator (e.g. `+` or `-` for addition or subtraction) when it is implemented as a member function of the class? (Select the one best answer)',
    options: ['It must have exactly two explicit parameters', 'It normally has one explicit parameter', 'It can not have any parameters', 'The number of parameters depends only on the return type'],
    answer: [1],
    hint: 'In `a + b` as a member function, which object is `this`?',
    solution: {
      why: 'As a member, the left operand is the object the function is called on (`this`); only the right operand is a parameter: `Money operator+(const Money &rhs) const;`.',
      steps: ['a + b ≡ a.operator+(b).', 'One explicit parameter ✔.', 'As a non-member (free) function it would take two.'],
      answer: 'B',
      next: 'Copy assignment is the same pattern: `T &operator=(const T &rhs);` — one parameter.',
    },
  }),
  q({
    n: 11,
    multi: false,
    prompt: 'Consider the following C++ code. Select the one best answer from the choices below.:',
    code: `int x=10;
void test(){
    int x=20;
    if (x > 0){
         int y=30;
         cout < < x << ” ” << y << endl;
    }
    cout<<x<<endl;
}`,
    options: ['The `x` inside `test()` refers to the global  `x`', 'The x inside `test()` hides the global `x` within that function', 'The `x` inside `test()` is stored on the heap', 'The code will not compile because two variables cannot have the same name'],
    answer: [1],
    hint: 'Two variables named x in different scopes. Which one does a use of x inside test() find first?',
    solution: {
      why: 'A local variable *shadows* (hides) a global with the same name inside its scope. Both exist; inside test(), x means the local one (20). Locals live on the stack.',
      steps: ['A ✘ it’s a new local x.', 'B ✔ shadowing.', 'C ✘ stack, not heap (no new).', 'D ✘ different scopes may reuse names. (The global is still reachable as ::x.)'],
      answer: 'B',
      next: 'Stack = locals and parameters. Static area = globals. Heap = only what `new` makes.',
    },
  }),
  q({
    n: 12,
    lead: PTRS,
    multi: true,
    prompt: 'If `ptr` points to a `Movie` object that contains a member function named `play` with a single parameter of type `double`, with `seconds` declared as shown below, how could you call that function? (Select all correct answers, one or more.)',
    code: 'double seconds = 60.0;',
    options: ['`ptr.play(*seconds);`', '`ptr->play(seconds);`', '`&ptr.play(&seconds);`', '`(*ptr).play(seconds);`'],
    answer: [1, 3],
    hint: '`.` needs an object; `->` works on a pointer. And seconds is a plain double.',
    solution: {
      why: '`p->f(x)` is shorthand for `(*p).f(x)`: dereference the pointer to get the object, then call the member.',
      steps: ['A ✘ `.` on a pointer, and `*seconds` dereferences a double.', 'B ✔', 'C ✘ nonsense precedence; &seconds is a pointer, not a double.', 'D ✔'],
      answer: 'B and D',
      next: 'Object → `obj.f()`. Pointer → `ptr->f()` or `(*ptr).f()`.',
    },
  }),
  q({
    n: 13,
    multi: false,
    prompt: 'Which of the following variables is declared correctly to support a dynamically allocated C++ array of `string`s? (Select the one correct answer.)',
    options: ['`int *str_array[std::string];`', '`std::string str_array[100];`', '`std::string *str_array;`', '`std::string = new str_array[];`'],
    answer: [2],
    hint: 'A dynamic array is reached through a pointer to its first element.',
    solution: {
      why: '`std::string *str_array;` can later be set with `str_array = new std::string[n];`.',
      steps: ['A: not valid.', 'B: a *static* array of 100 (on the stack).', 'C ✔ pointer to string.', 'D: not valid syntax.'],
      answer: 'C',
      next: '`T *a = new T[n];` … `a[i]` … `delete [] a;`',
    },
  }),
  q({
    n: 14,
    multi: false,
    prompt:
      'Which of the following is the best explanation of how to use `new` and `delete` for dynamically allocated variables in C++ programs. (Select the one best answer.) (Expected answer is C. But full credit is given for option A and half credit is given for option B)',
    options: [
      'Every variable that is allocated with `new` should be destroyed at least once with a call to `delete`.',
      'For every line of code that uses `new` to allocate a variable, there should be a single line that uses `delete` to destroy that same variable.',
      'Every variable that is allocated with `new` should be destroyed exactly once with a call to `delete`',
      'Every data member of a C++ class should be destroyed with `delete` in that class’s destructor',
    ],
    answer: [2],
    hint: 'What goes wrong if you delete something zero times? Twice?',
    solution: {
      why: 'Zero deletes = memory leak; two deletes of the same memory = undefined behavior (crash). So exactly once.',
      steps: ['A “at least once” allows double delete.', 'B counts lines of code, not variables: one `new` in a loop makes many variables.', 'C ✔', 'D only *pointer* members that own heap memory are deleted.'],
      answer: 'C (the key also gave full credit for A, half for B)',
      next: 'Shallow copies lead to double deletes — that’s why the Rule of Three exists.',
    },
  }),
  q({
    n: 15,
    multi: false,
    prompt:
      'C++ `vector`s double in size when they run out of space for elements that are added to them, for example via the `push_back()` function. Which of the following is a defensible explanation for why the space doubles instead of just increasing by one element’s worth of space? (Select the one best answer.)',
    options: [
      'Adding space to a `vector`’s memory is a costly operation because elements need to be copied over; so although this might make more space than necessary, it avoids copies when the vector needs to keep growing.',
      'The size of `vector`s is expected to be so small that doubling is essentially very similar to adding one element.',
      'Memory needs to be allocated in powers of 2 on computers, and so the only sizes that can be allocated are 1, 2, 4, 8, 16, etc.',
      'It is much simpler to write code that simply doubles the memory allocated, rather than figuring out exactly how much is necessary for exactly one more element.',
    ],
    answer: [0],
    hint: 'Growing means: allocate a new array, copy everything, delete the old one. How often do you want to pay that?',
    solution: {
      why: 'Each resize copies all N elements. Growing by one would copy on every push → O(N²) total. Doubling makes resizes rare: total copying for N pushes < 2N → O(1) amortized per push.',
      steps: ['A ✔', 'B, D are not the reason.', 'C is false — `new int[7]` is fine.'],
      answer: 'A',
      next: 'Same idea: dynamic-array stacks and hash-table rehashing grow by a factor, not by one.',
    },
  }),
  q({
    n: 16,
    multi: false,
    prompt: 'Which of the following AI prompts do you think produced the following C++ code snippet? (Select the one best answer.)',
    code: 'string str;\nstring* ptr = &str;\n*ptr = "Hello, world!";\ncout << str << endl;',
    options: [
      '“show the declaration of a C++ string variable, make a pointer point to it, assign it through the pointer and then print the variable on its own line”',
      '“show the declaration of a C++ string variable, make a pointer point to it, assign it through the variable and then print it via the pointer, on its own line”',
      '“show the most efficient way to print a string variable in C++”',
      '“write some pointless code that I can use for a test question”',
    ],
    answer: [0],
    hint: 'Which line assigns, and through what? Which line prints, and through what?',
    solution: {
      why: '`*ptr = …` assigns through the pointer; `cout << str` prints the variable itself.',
      steps: ['Line 2: pointer to str.', 'Line 3: assigns through the pointer.', 'Line 4: prints str directly, with endl.', 'B has the roles reversed.'],
      answer: 'A',
      next: '`*ptr` and `str` are the same storage — writing one changes the other.',
    },
  }),
  q({
    n: 17,
    multi: false,
    prompt: 'Which of the following describes how a C++ compiler like g++ interprets the * character in a C++ program? (Select the one best answer.)',
    options: [
      '* is the dereferencing operator, it always causes the compiler to create code to evaluate the value at the address the pointer points to',
      '* is always used before a variable name to indicate that the variable is a pointer',
      '* is always used for multiplication',
      '* can be used for different reasons depending on the surrounding code (i.e. context)',
    ],
    answer: [3],
    hint: 'Every wrong option says “always”.',
    solution: {
      why: '`int *p;` declares a pointer; `*p` dereferences; `a * b` multiplies. Same character, three meanings by context.',
      steps: ['Declaration: pointer type.', 'Expression before a pointer: dereference.', 'Between two numbers: multiply.'],
      answer: 'D',
      next: '& too: `int &r` (reference), `&x` (address of), `a & b` (bitwise and).',
    },
  }),
  q({
    n: 18,
    multi: false,
    prompt: 'Assuming that ptr points to an object that contains 16 bytes, what does `++` do when applied to `ptr` as follows? (Select the one best answer.)',
    code: 'ptr++;',
    after: 'In the answers below, assume that “above” in memory means at a memory address that is greater. That is, for example, memory address 1020 is 20 bytes above memory address 1000.',
    options: [
      'Moves the value that the pointer points to into memory 16 bytes above where the pointer points, and then makes the pointer point to that new location.',
      'Makes the pointer point 4 bytes above where it currently points (because pointers are always 4 bytes).',
      'Adds 4 to whatever value the pointer points to.',
      'Adds 16 to whatever value the pointer points to.',
      'Makes the pointer point 16 bytes above where the pointer points, but does not move the value.',
    ],
    answer: [4],
    hint: '`ptr++` changes the pointer, not the object. By how much — the size of the pointer, or of what it points to?',
    solution: {
      why: 'Pointer arithmetic is scaled by the size of the pointed-to type: ptr + 1 is the address of the *next* object, sizeof(object) = 16 bytes later. Nothing in memory moves.',
      steps: ['ptr = 1000 → ptr++ → 1016.', 'The size of the pointer itself is irrelevant.', 'To change the value you’d write (*ptr)++.'],
      answer: 'E',
      next: 'Arrays rely on this: a[i] = *(a + i) lands on element i whatever its size.',
    },
  }),
  q({
    n: 19,
    multi: false,
    prompt: 'Which of the following lines of code dynamically allocates a new array of 16 integers on the heap? Assume that an int is stored in 4 bytes.',
    options: ['`int arr[16];`', '`int *arr = new int[16];`', '`int arr[4];`', '`int &arr = new int[4];`'],
    answer: [1],
    hint: 'Heap = `new`. And the count is elements, not bytes.',
    solution: {
      why: '`new int[16]` allocates 16 ints (64 bytes) on the heap and returns a pointer to the first.',
      steps: ['A: 16 ints on the stack (static array).', 'B ✔', 'C: 4 ints, stack.', 'D: a reference can’t hold a pointer; and 4 is the wrong count (the 4-bytes hint is a trap).'],
      answer: 'B',
      next: 'new takes an element count; the compiler multiplies by sizeof for you.',
    },
  }),
  q({
    n: 20,
    multi: false,
    prompt: 'Which of the following best describes variables that should be destroyed with `delete` before a program stops running? (Select the one best answer.)',
    options: ['Variables that reside on the stack', 'Global variables that reside in the static area of memory', 'Dynamically allocated variables that reside on the heap', 'Data members of C++ objects/classes'],
    answer: [2],
    hint: 'delete pairs with new. Which of these came from new?',
    solution: {
      why: 'Only memory obtained with `new` is returned with `delete`. Stack and static variables are cleaned up automatically.',
      steps: ['Stack: automatic at end of scope.', 'Static: automatic at program end.', 'Heap ✔.', 'Data members: only pointer members that own heap memory, and that’s the heap memory being deleted.'],
      answer: 'C',
      next: 'Compare Exam 4 Q4: *destructors* run for all three kinds; *delete* is only for the heap.',
    },
  }),
  q({
    n: 21,
    multi: true,
    prompt: 'Which function(s) should you definitely implement to correctly implement a C++ class that uses heap memory and requires a deep copy? (Select all correct answers, one or more.)',
    options: ['The default constructor', 'The destructor', 'The copy constructor', 'The ++ operator', 'The copy assignment operator (`operator=()`)'],
    answer: [1, 2, 4],
    hint: 'The Rule of Three.',
    solution: {
      why: 'The compiler-generated copy constructor and operator= copy pointers (shallow), and the default destructor doesn’t delete heap memory. A class that owns heap memory must write all three.',
      steps: ['Destructor: delete what you own ✔', 'Copy constructor: deep copy into a new object ✔', 'operator=: free old, deep copy, return *this ✔', 'Default constructor and ++ are optional.'],
      answer: 'B, C and E',
      next: 'Rule of Three: destructor + copy constructor + copy assignment.',
    },
  }),
  q({
    n: 22,
    multi: false,
    prompt: 'Which of the following is the correct signature of the copy assignment operator on C++ class `Market`? Assume the following definitions reside within the `Market` class definition. (Select the one correct answer.)',
    options: ['`Market assign(Market &);`', '`Market &operator=(const Market &);`', '`Market &operator=(Market &) const;`', '`Market(const Market &);`'],
    answer: [1],
    hint: 'It is called on an existing object, changes it, and returns it by reference so `a = b = c` works.',
    solution: {
      why: 'Copy assignment: named operator=, takes the source by const reference, returns *this by reference. It can’t be const — it modifies the object.',
      steps: ['A: not an operator.', 'B ✔', 'C: const would forbid changing *this.', 'D: that’s the copy constructor.'],
      answer: 'B',
      next: 'Copy constructor `Market(const Market &)`; assignment `Market &operator=(const Market &)`; destructor `~Market()`.',
    },
  }),
];
