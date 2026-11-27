/**
 * Ready-to-use interactive Code Examples categorized by technology and difficulty.
 */

export const CODE_EXAMPLES = [
  // ================= JAVASCRIPT: BEGINNER =================
  {
    id: 'js-variables',
    techId: 'javascript',
    title: 'Variables & Heap References',
    difficulty: 'Beginner',
    category: 'Variables',
    description: 'See how primitives live in scope bindings while objects/arrays allocate on the Memory Heap.',
    explanation: 'Primitives copy by value, whereas user and scores store heap pointers (0x1004, 0x1008). Mutating scores updates the shared heap array.',
    code: `let score = 10;
const player = "Ada";
const scores = [10, 20];
scores.push(30);

const profile = { name: player, topScore: scores[2] };
score = score + 5;
console.log(profile.name, score, scores);`,
  },
  {
    id: 'js-datatypes',
    techId: 'javascript',
    title: 'Data Types & typeof',
    difficulty: 'Beginner',
    category: 'Data Types',
    description: 'Inspect string, number, boolean, null, undefined, array, and object representations.',
    explanation: 'JavaScript dynamically tags each value with its runtime type in the Variables Inspector.',
    code: `const count = 42;
const title = "CodeFlow";
const isReady = true;
let unassigned;
const empty = null;
const tags = ["js", "ast"];

console.log(typeof count, typeof title, typeof isReady);
console.log(typeof unassigned, empty, tags.length);`,
  },
  {
    id: 'js-operators',
    techId: 'javascript',
    title: 'Operators & Precedence',
    difficulty: 'Beginner',
    category: 'Operators',
    description: 'Trace arithmetic, comparison, logical short-circuiting, and ternary expressions.',
    explanation: 'Logical operators (&&, ||, ??) short-circuit before evaluating the right-hand expression when possible.',
    code: `const price = 100;
const discount = 0.2;
const total = price - price * discount;
const isVip = total < 90 && price >= 100;
const badge = isVip ? "VIP" : "Standard";
const label = null ?? "Fallback";

console.log("Total:", total, "Badge:", badge, label);`,
  },
  {
    id: 'js-conditions',
    techId: 'javascript',
    title: 'Conditional Branching (if / else)',
    difficulty: 'Beginner',
    category: 'Conditions',
    description: 'Follow how execution jumps into matching if/else if/else branches.',
    explanation: 'Only the first truthy condition branch executes; remaining branches are skipped.',
    code: `function gradeStudent(score) {
  if (score >= 90) {
    return "A";
  } else if (score >= 75) {
    return "B";
  } else {
    return "C";
  }
}

const grade = gradeStudent(82);
console.log("Grade:", grade);`,
  },
  {
    id: 'js-loops',
    techId: 'javascript',
    title: 'Loops & Accumulators',
    difficulty: 'Beginner',
    category: 'Loops',
    description: 'Step through every iteration of a for loop and watch local variables mutate.',
    explanation: 'Each iteration checks the loop condition, runs the body, and updates the loop counter.',
    code: `let sum = 0;
const numbers = [2, 4, 6, 8];

for (let i = 0; i < numbers.length; i++) {
  sum += numbers[i];
  console.log("Step", i, "sum =", sum);
}

console.log("Final Sum:", sum);`,
  },
  {
    id: 'js-functions',
    techId: 'javascript',
    title: 'Functions & Call Stack',
    difficulty: 'Beginner',
    category: 'Functions',
    description: 'Watch Function Execution Contexts push onto and pop off the Call Stack.',
    explanation: 'Calling multiply() pauses calculateTotal(), pushes a new frame, returns a value, and pops.',
    code: `function multiply(a, b) {
  const product = a * b;
  return product;
}

function calculateTotal(price, qty) {
  const subtotal = multiply(price, qty);
  return subtotal + 5;
}

const finalAmount = calculateTotal(12, 3);
console.log("Final:", finalAmount);`,
  },
  {
    id: 'js-arrays',
    techId: 'javascript',
    title: 'Array Methods (map & filter)',
    difficulty: 'Beginner',
    category: 'Arrays',
    description: 'Visualize higher-order callbacks running on each element and allocating new heap arrays.',
    explanation: 'filter() and map() do not mutate the original array; each allocates a brand new array on the heap.',
    code: `const nums = [1, 2, 3, 4, 5];
const evens = nums.filter(function isEven(n) {
  return n % 2 === 0;
});
const doubled = evens.map(function timesTwo(n) {
  return n * 2;
});

console.log("Original:", nums);
console.log("Doubled evens:", doubled);`,
  },
  {
    id: 'js-objects',
    techId: 'javascript',
    title: 'Objects & Destructuring',
    difficulty: 'Beginner',
    category: 'Objects',
    description: 'See object property mutation in the heap and destructuring into local variables.',
    explanation: 'Destructuring copies property values into new bindings, while nested objects remain heap references.',
    code: `const config = {
  host: "localhost",
  port: 4000,
  retries: 2
};
config.retries = 3;
const { host, port } = config;
console.log(host, port, config.retries);`,
  },

  // ================= JAVASCRIPT: INTERMEDIATE =================
  {
    id: 'js-closures',
    techId: 'javascript',
    title: 'Closures & Lexical Environment',
    difficulty: 'Intermediate',
    category: 'Closures',
    description: 'Inspect how an inner function retains access to outer variables after the outer frame pops.',
    explanation: 'Even after createCounter() pops off the Call Stack, increment() keeps a Closure reference to count in memory.',
    code: `function createCounter(start) {
  let count = start;
  return function increment() {
    count = count + 1;
    return count;
  };
}

const counter = createCounter(10);
const first = counter();
const second = counter();
console.log("Counts:", first, second);`,
  },
  {
    id: 'js-scope',
    techId: 'javascript',
    title: 'Lexical Scope & Shadowing',
    difficulty: 'Intermediate',
    category: 'Scope',
    description: 'Compare Global, Function, and Block scope lookups when identifiers share names.',
    explanation: 'Variable lookup walks outward from the innermost block/function scope to Global scope.',
    code: `const level = "global";

function inspectScope() {
  const level = "function";
  if (true) {
    const level = "block";
    console.log("Inside block:", level);
  }
  console.log("Inside function:", level);
}

inspectScope();
console.log("In global:", level);`,
  },
  {
    id: 'js-callbacks',
    techId: 'javascript',
    title: 'Callbacks & Higher-Order Functions',
    difficulty: 'Intermediate',
    category: 'Callbacks',
    description: 'Pass a function reference into another function and trace its execution on the Call Stack.',
    explanation: 'Functions are first-class objects on the heap and can be passed as arguments and invoked later.',
    code: `function formatName(name) {
  return "Dev " + name;
}

function greetUser(user, formatter) {
  const formatted = formatter(user);
  console.log("Hello,", formatted);
}

greetUser("Maya", formatName);`,
  },
  {
    id: 'js-promises',
    techId: 'javascript',
    title: 'Promises & Microtask Queue',
    difficulty: 'Intermediate',
    category: 'Promises',
    description: 'Trace Promise creation, resolution, .then() reactions, and Microtask Queue draining.',
    explanation: 'Promise .then() callbacks never run synchronously—they queue in the Microtask Queue until the Call Stack clears.',
    code: `console.log("1. Script start");

const fetchTask = new Promise(function executor(resolve) {
  console.log("2. Executor runs synchronously");
  resolve("User Data");
});

fetchTask.then(function onSuccess(data) {
  console.log("4. Microtask received:", data);
});

console.log("3. Script end");`,
  },
  {
    id: 'js-async-await',
    techId: 'javascript',
    title: 'Async / Await Suspension',
    difficulty: 'Intermediate',
    category: 'Async/Await',
    description: 'Watch an async function pause at await, yield control, and resume via the Microtask Queue.',
    explanation: 'await suspends loadProfile(), letting synchronous code finish before resuming in a microtask.',
    code: `async function loadProfile() {
  console.log("2. Inside async start");
  const user = await Promise.resolve("Grace Hopper");
  console.log("4. Resumed after await:", user);
  return user;
}

console.log("1. Before calling async");
loadProfile();
console.log("3. After calling async");`,
  },
  {
    id: 'js-recursion',
    techId: 'javascript',
    title: 'Recursion & Stack Frames',
    difficulty: 'Intermediate',
    category: 'Recursion',
    description: 'See multiple stack frames accumulate for factorial(4) and unwind on return.',
    explanation: 'Each recursive call creates its own Function Execution Context with its own parameter n.',
    code: `function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  const sub = factorial(n - 1);
  return n * sub;
}

const result = factorial(4);
console.log("4! =", result);`,
  },
  {
    id: 'js-classes',
    techId: 'javascript',
    title: 'Classes, Constructors & this',
    difficulty: 'Intermediate',
    category: 'Classes',
    description: 'Trace new instance allocation on the Memory Heap and method calls with this binding.',
    explanation: 'new BankAccount() allocates an instance on the heap and binds this inside constructor and deposit().',
    code: `class BankAccount {
  constructor(owner, balance) {
    this.owner = owner;
    this.balance = balance;
  }
  deposit(amount) {
    this.balance += amount;
    return this.balance;
  }
}

const acct = new BankAccount("Sam", 100);
acct.deposit(50);
console.log(acct.owner, acct.balance);`,
  },
  {
    id: 'js-error-handling',
    techId: 'javascript',
    title: 'Try / Catch Error Handling',
    difficulty: 'Intermediate',
    category: 'Error Handling',
    description: 'See how throw unwinds execution into a catch block and always runs finally.',
    explanation: 'Throwing an Error transfers control immediately to the nearest catch(err) handler.',
    code: `function divide(a, b) {
  if (b === 0) {
    throw Error("Cannot divide by zero");
  }
  return a / b;
}

try {
  const ans = divide(10, 0);
  console.log(ans);
} catch (err) {
  console.warn("Caught:", err.message);
} finally {
  console.log("Cleanup finished");
}`,
  },

  // ================= JAVASCRIPT: ADVANCED =================
  {
    id: 'js-event-loop',
    techId: 'javascript',
    title: 'Event Loop: Microtasks vs Macrotasks',
    difficulty: 'Advanced',
    category: 'Event Loop',
    description: 'Master the exact execution order across Call Stack, Web APIs, Microtask Queue, and Task Queue.',
    explanation: 'Microtasks (Promises, queueMicrotask) always drain completely before the Event Loop picks the next setTimeout macrotask.',
    code: `console.log("1. Sync Start");

setTimeout(function timerZero() {
  console.log("5. Macrotask (setTimeout 0ms)");
}, 0);

Promise.resolve("A").then(function firstMicro(v) {
  console.log("3. Microtask Promise", v);
});

queueMicrotask(function secondMicro() {
  console.log("4. queueMicrotask");
});

console.log("2. Sync End");`,
  },
  {
    id: 'js-hoisting',
    techId: 'javascript',
    title: 'Execution Context & Hoisting',
    difficulty: 'Advanced',
    category: 'Execution Context',
    description: 'Observe Creation Phase hoisting of var and function declarations before line 1 executes.',
    explanation: 'During Global Execution Context creation, function declarations are stored in full while var starts as undefined.',
    code: `console.log("var before assign:", hoistedVar);
console.log("fn call before decl:", greet("World"));

var hoistedVar = 99;
function greet(target) {
  return "Hi " + target;
}

console.log("var after assign:", hoistedVar);`,
  },
  {
    id: 'js-memory-refs',
    techId: 'javascript',
    title: 'Memory Management & Shared Aliasing',
    difficulty: 'Advanced',
    category: 'Memory Management',
    description: 'Understand shared heap pointers vs shallow copies when mutating nested objects.',
    explanation: 'Assigning original to alias copies the heap address, so mutating alias mutates the same heap object.',
    code: `const original = { theme: "yellow", step: 1 };
const alias = original;
alias.step = 2;

const copy = { ...original };
copy.step = 99;

console.log("original.step =", original.step);
console.log("copy.step =", copy.step);`,
  },
  {
    id: 'js-binary-search',
    techId: 'javascript',
    title: 'Algorithm: Binary Search',
    difficulty: 'Advanced',
    category: 'Algorithms',
    description: 'Watch low, mid, and high pointers converge in O(log n) steps.',
    explanation: 'Each loop iteration halves the search space by comparing nums[mid] against target.',
    code: `function binarySearch(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

const idx = binarySearch([3, 8, 12, 19, 25, 31], 19);
console.log("Found at index:", idx);`,
  },
  {
    id: 'js-stack-ds',
    techId: 'javascript',
    title: 'Data Structure: Stack LIFO',
    difficulty: 'Advanced',
    category: 'Data Structures',
    description: 'Implement a Stack class on the heap and trace push/pop LIFO operations.',
    explanation: 'Items pushed onto the internal array are popped in Last-In, First-Out order.',
    code: `class Stack {
  constructor() {
    this.items = [];
  }
  push(val) {
    this.items.push(val);
  }
  pop() {
    return this.items.pop();
  }
}

const st = new Stack();
st.push("A");
st.push("B");
console.log("Popped:", st.pop(), "Remaining:", st.items);`,
  },

  // ================= REACT.JS =================
  {
    id: 'react-usestate',
    techId: 'react',
    title: 'useState & Re-render Cycle',
    difficulty: 'Beginner',
    category: 'useState',
    description: 'See initial render, DOM commit, click trigger, state update, and Virtual DOM diffing.',
    explanation: 'Calling setCount(count + 1) schedules a re-render where React diffs the previous and new Virtual DOM.',
    code: `function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="card">
      <h2>Counter: {count}</h2>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </div>
  );
}`,
  },
  {
    id: 'react-useeffect',
    techId: 'react',
    title: 'useEffect & Component Lifecycle',
    difficulty: 'Intermediate',
    category: 'useEffect',
    description: 'Observe how useEffect registers during Render and runs after React commits to the DOM.',
    explanation: 'Effects never block painting—React commits JSX to the DOM first, then flushes useEffect hooks.',
    code: `function App() {
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    console.log("Effect committed");
  }, [status]);

  return (
    <section>
      <p>Status: {status}</p>
      <button onClick={() => setStatus("active")}>Activate</button>
    </section>
  );
}`,
  },
  {
    id: 'react-props',
    techId: 'react',
    title: 'Props & Component Tree',
    difficulty: 'Beginner',
    category: 'Props',
    description: 'Visualize parent-to-child prop passing and nested Virtual DOM tree composition.',
    explanation: 'Parent App passes title and count as props into child Badge, forming a multi-node Component Tree.',
    code: `function Badge({ label, count }) {
  return <span className="badge">{label}: {count}</span>;
}

function App() {
  const [items, setItems] = useState(3);
  return (
    <main>
      <Badge label="Cart" count={items} />
      <button onClick={() => setItems(items + 1)}>Add Item</button>
    </main>
  );
}`,
  },
  {
    id: 'react-useref',
    techId: 'react',
    title: 'useRef Mutable Container',
    difficulty: 'Intermediate',
    category: 'useRef',
    description: 'Inspect how useRef preserves a mutable .current object across renders.',
    explanation: 'useRef returns { current: initialValue } which stays identical across re-renders.',
    code: `function App() {
  const [clicks, setClicks] = useState(0);
  const renderRef = useRef("input-node");

  return (
    <div>
      <p>Ref target: {renderRef.current}</p>
      <button onClick={() => setClicks(clicks + 1)}>Clicks: {clicks}</button>
    </div>
  );
}`,
  },

  // ================= PYTHON =================
  {
    id: 'py-references',
    techId: 'python',
    title: 'Python Object References & id()',
    difficulty: 'Beginner',
    category: 'Memory & References',
    description: 'See how Python names bind to heap objects and why list aliasing mutates both names.',
    explanation: 'In Python, variables are labels pointing to objects. alias = nums points both names to the exact same object ID.',
    code: `nums = [10, 20]
alias = nums
alias.append(30)

print("nums:", nums)
print("same id:", id(nums) == id(alias))`,
  },
  {
    id: 'py-functions-loops',
    techId: 'python',
    title: 'Functions, Frames & Loops',
    difficulty: 'Intermediate',
    category: 'Functions',
    description: 'Step through Python stack frames, for-loops over range(), and return values.',
    explanation: 'Each call to square() pushes a new execution frame with its own local scope.',
    code: `def square(n):
    return n * n

total = 0
for i in range(1, 5):
    sq = square(i)
    total += sq
    print(f"i={i}, sq={sq}")

print("Sum of squares:", total)`,
  },

  // ================= NODE.JS =================
  {
    id: 'node-event-loop',
    techId: 'nodejs',
    title: 'Node.js Event Loop & Libuv I/O',
    difficulty: 'Intermediate',
    category: 'Event Loop',
    description: 'Watch fs.readFile offload to the Libuv thread pool while process.nextTick & sync code run.',
    explanation: 'Node offloads file I/O to Libuv worker threads so the main JS Event Loop stays non-blocking.',
    code: `const fs = require('fs');

console.log("1. Main script start");

fs.readFile("config.json", function onConfig(err, data) {
  console.log("4. Libuv I/O callback:", data);
});

process.nextTick(function tickCb() {
  console.log("3. process.nextTick ran first");
});

console.log("2. Main script end");`,
  },
  {
    id: 'node-http',
    techId: 'nodejs',
    title: 'HTTP Server Request Flow',
    difficulty: 'Beginner',
    category: 'HTTP Flow',
    description: 'Visualize an incoming HTTP request entering Node.js and returning a response.',
    explanation: 'http.createServer registers a request listener invoked when a client hits the listening port.',
    code: `const http = require('http');

const server = http.createServer(function handleReq(req, res) {
  console.log("Handling request:", req.url);
  res.end("{ ok: true }");
});

server.listen(3000);`,
  },

  // ================= PHP =================
  {
    id: 'php-lifecycle',
    techId: 'php',
    title: 'PHP Request Lifecycle & DB Query',
    difficulty: 'Beginner',
    category: 'Request Lifecycle',
    description: 'Trace PHP-FPM request handling, associative arrays, PDO database query, and echo output.',
    explanation: 'Each PHP HTTP request builds variables in fresh request memory, queries the DB, emits HTML/JSON, and cleans up.',
    code: `<?php
$appName = "CodeFlow API";
$meta = ["env" => "prod", "version" => 2];
$users = $pdo->query("SELECT id, name FROM users");

foreach ($users as $user) {
  echo "Loaded user record";
}
echo $appName;`,
  },

  // ================= SQL =================
  {
    id: 'sql-join-filter',
    techId: 'sql',
    title: 'SQL JOIN, WHERE & Query Plan',
    difficulty: 'Intermediate',
    category: 'Joins & Filtering',
    description: 'Watch SQL execute logically: FROM → JOIN → WHERE → ORDER BY → SELECT.',
    explanation: 'Even though SELECT is written first, SQL executes FROM and JOIN before filtering rows with WHERE.',
    code: `CREATE TABLE users (id INT, name TEXT, dept_id INT);
INSERT INTO users VALUES (1, 'Ada', 10), (2, 'Grace', 20), (3, 'Alan', 10);

CREATE TABLE depts (id INT, title TEXT);
INSERT INTO depts VALUES (10, 'Engineering'), (20, 'Research');

SELECT users.name, depts.title FROM users INNER JOIN depts ON users.dept_id = depts.id WHERE users.dept_id = 10 ORDER BY users.name ASC;`,
  },

  // ================= JAVA / C++ / C =================
  {
    id: 'java-stack-heap',
    techId: 'java',
    title: 'JVM Stack vs Heap Allocation',
    difficulty: 'Beginner',
    category: 'Memory',
    description: 'Compare primitive stack variables against heap object references created with new.',
    explanation: 'Primitives live directly in the JVM stack frame, while new User() allocates on the Heap.',
    code: `public class Main {
  public static void main(String[] args) {
    int count = 3;
    User admin = new User("Ada");
    for (int i = 0; i < count; i++) {
      System.out.println(i);
    }
    System.out.println(admin);
  }
}`,
  },
  {
    id: 'cpp-stack-heap',
    techId: 'cpp',
    title: 'C++ Stack Variables & Free Store',
    difficulty: 'Beginner',
    category: 'Memory',
    description: 'Trace stack primitives, loops, new heap allocation, and std::cout output.',
    explanation: 'Stack variables are automatically popped when main() exits, while new allocates on the free store.',
    code: `#include <iostream>
int main() {
  int total = 0;
  Node* head = new Node(42);
  for (int i = 1; i <= 3; i++) {
    total = total + i;
  }
  cout << "Total: " << total << endl;
}`,
  },
  {
    id: 'c-loops',
    techId: 'c',
    title: 'C Stack Frames & printf',
    difficulty: 'Beginner',
    category: 'Execution Flow',
    description: 'Step through C stack variable updates, loop iterations, and formatted printf output.',
    explanation: 'Each loop iteration updates stack memory directly and prints formatted integers.',
    code: `#include <stdio.h>
int main() {
  int sum = 0;
  for (int i = 1; i <= 4; i++) {
    sum = sum + i;
  }
  printf("Sum=%d\\n", sum);
}`,
  },

  // ================= HTML5 & CSS3 =================
  {
    id: 'html5-dom-tree',
    techId: 'html5',
    title: 'HTML5 DOM Tree & Attributes',
    difficulty: 'Beginner',
    category: 'DOM Parsing',
    description: 'Watch the browser tokenize HTML tags step-by-step and construct the nested DOM Tree.',
    explanation: 'Opening tags push elements onto the parser stack; closing tags pop back to the parent node.',
    code: `<section class="profile-card">
  <header>
    <h1>Ada Lovelace</h1>
    <span class="badge">Pioneer</span>
  </header>
  <p>First computer programmer in history.</p>
  <button type="button">View Notes</button>
</section>`,
  },
  {
    id: 'css3-specificity',
    techId: 'css3',
    title: 'CSS3 Specificity & Cascade',
    difficulty: 'Beginner',
    category: 'Cascade & Specificity',
    description: 'Inspect how CSS rules compute (ID, Class, Tag) specificity and apply live styles.',
    explanation: '#main-card has specificity (1, 0, 0), beating .card (0, 1, 0) regardless of source order.',
    code: `.card {
  background: #fef9c3;
  padding: 16px;
  border-radius: 10px;
  border: 2px solid #eab308;
}
#main-card .title {
  color: #1e3a8a;
  margin-top: 0;
}
.btn {
  background: #1677ff;
  color: #ffffff;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
}`,
  },
];

export function getExamplesForTech(techId) {
  // MySQL/PostgreSQL/SQLite share SQL examples cleanly
  const lookupId = ['mysql', 'postgresql', 'sqlite'].includes(techId) ? 'sql' : techId;
  return CODE_EXAMPLES.filter((ex) => ex.techId === lookupId);
}

export function getDefaultCodeForTech(tech) {
  const examples = getExamplesForTech(tech.id);
  if (examples.length > 0) return examples[0].code;
  return `// ${tech.name} (${tech.tagline})\n// Interactive execution visualizer for ${tech.name} is currently Planned / Coming Soon.\n// Explore ${tech.name} concepts in Learning Mode or switch to JavaScript, React, Node.js, Python, PHP, SQL, Java, C, or C++.`;
}
