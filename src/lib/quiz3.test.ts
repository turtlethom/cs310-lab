import { describe, expect, it } from 'vitest';
import { QUESTIONS, gradeBlank, runQuestion, cppToJs, newProbeTask, probeAt, probeSteps, type BlankQ } from './quiz3';

const allPass = (q: string, input: string | string[]) => {
  const r = runQuestion(QUESTIONS[q], input);
  expect(r.error, r.js).toBeUndefined();
  for (const t of r.tests) expect(t, `${t.label}: got ${t.got} ${t.note ?? ''}`).toMatchObject({ ok: true });
  return r;
};
const someFail = (q: string, input: string | string[]) => {
  const r = runQuestion(QUESTIONS[q], input);
  expect(!!r.error || r.tests.some((t) => !t.ok)).toBe(true);
  return r;
};
const blanks = (id: string) => QUESTIONS[id] as BlankQ;
const answers = (id: string) => blanks(id).blanks.map((b) => b.answer);

describe('PDF solutions pass', () => {
  it('Q1 countNodes', () => {
    allPass('q1', `int countNodes(Node* head)
{
    int count = 0;
    while (head != nullptr) {
        count++;
        head = head->next;
    }
    return count;
}`);
    allPass('q1', 'int n = 0; for (Node* p = head; p; p = p->next) n++; return n;');
    allPass('q1', 'if (head == NULL) return 0; return 1 + countNodes(head->next);');
  });
  it('Q2 isBucketEmpty', () => {
    allPass('q2', 'return table[key % m] == nullptr;');
    allPass('q2', 'int b = key % m;\nif (table[b] == NULL) return true;\nelse return false;');
  });
  it('blank questions: every reference blank grades ok', () => {
    for (const id of ['q3', 'q4', 'q5', 'q6', 'x1', 'x2']) answers(id).forEach((a, k) => expect(gradeBlank(blanks(id), k, a), `${id} blank ${k}`).toEqual({ ok: true }));
  });
  it('Q5 and Q6 assembled from the key pass every table test', () => {
    allPass('q5', answers('q5'));
    allPass('q6', answers('q6'));
  });
  it('extra questions', () => {
    allPass('x3', 'int b = key % m;\nNode* n = new Node{key, table[b]};\ntable[b] = n;');
    allPass('x3', 'Node* n = new Node;\nn->key = key;\nn->next = table[key % m];\ntable[key % m] = n;');
    allPass('x4', 'for (Node* p = table[key % m]; p != nullptr; p = p->next)\n    if (p->key == key) return true;\nreturn false;');
    allPass('x5', `int h = key % m;
for (int i = 0; i < m; i++) {
    int index = (h + i) % m;
    if (table[index] == EMPTY_SINCE_START) return false;
    if (table[index] == key) { table[index] = EMPTY_AFTER_REMOVAL; return true; }
}
return false;`);
    allPass('x6', `int h1 = key % m;
int h2 = 1 + key % (m - 1);
for (int i = 0; i < m; i++) {
    int index = (h1 + i * h2) % m;
    if (table[index] == EMPTY_SINCE_START) return -1;
    if (table[index] == key) return index;
}
return -1;`);
  });
  it('equivalent forms are accepted', () => {
    expect(gradeBlank(blanks('q3'), 0, '(key + i) % m').ok).toBe(true);
    expect(gradeBlank(blanks('q4'), 0, '(h1(key) + i * h2(key)) % m').ok).toBe(true);
    expect(gradeBlank(blanks('q6'), 1, 'i <= m - 1').ok).toBe(true);
    expect(gradeBlank(blanks('q6'), 3, 'table[index] < 0').ok).toBe(true);
    expect(gradeBlank(blanks('q6'), 4, 'table[index] = key;').ok).toBe(true);
    expect(gradeBlank(blanks('q5'), 1, 'int index = (h + i) % m;').ok).toBe(true);
  });
});

describe('common mistakes are caught', () => {
  it('Q1: forgetting to advance → infinite loop message', () => {
    const r = someFail('q1', 'int c = 0; while (head != nullptr) c++; return c;');
    expect(r.tests.some((t) => /never ends/.test(t.note ?? ''))).toBe(true);
  });
  it('Q1: off by one', () => {
    someFail('q1', 'int c = 0; while (head->next != nullptr) { c++; head = head->next; } return c;');
  });
  it('Q2: searching the chain for the key', () => {
    someFail('q2', 'for (Node* p = table[key % m]; p; p = p->next) if (p->key == key) return false; return true;');
  });
  it('Q3 / Q4 slips', () => {
    expect(gradeBlank(blanks('q3'), 0, 'key % m + i').ok).toBe(false);
    const v = gradeBlank(blanks('q4'), 0, '(key % m + i * (1 + key % m - 1)) % m');
    expect(v.ok).toBe(false);
    expect(v.msg).toMatch(/parentheses/);
  });
  it('Q5: stopping at a removed slot / never stopping', () => {
    const v = gradeBlank(blanks('q5'), 2, 'table[index] == EMPTY_SINCE_START || table[index] == EMPTY_AFTER_REMOVAL');
    expect(v.ok).toBe(false);
    expect(v.msg).toMatch(/keep probing/);
    const a = answers('q5');
    someFail('q5', [a[0], a[1], 'table[index] < 0', a[3], a[4]]);
    const never = someFail('q5', [a[0], a[1], 'false', a[3], a[4]]);
    expect(never.tests.some((t) => /too many slots/.test(t.note ?? ''))).toBe(true);
    expect(gradeBlank(blanks('q5'), 4, 'table[index]').msg).toMatch(/index/);
  });
  it('Q6: not reusing removed slots, = vs ==', () => {
    const a = answers('q6');
    someFail('q6', [a[0], a[1], a[2], 'table[index] == EMPTY_SINCE_START', a[4]]);
    someFail('q6', [a[0], a[1], a[2], a[3], 'table[index] == key']);
    someFail('q6', [a[0], 'i <= m', 'h + i', a[3], a[4]]);
  });
  it('out-of-range index is explained', () => {
    const a = answers('q5');
    const r = someFail('q5', [a[0], 'h + i', a[2], a[3], a[4]]);
    expect(r.tests.some((t) => /% m/.test(t.note ?? ''))).toBe(true);
  });
  it('syntax errors are reported, not thrown', () => {
    const r = runQuestion(QUESTIONS.q1, 'int c = 0 while (head) { c++; head = head->next; } return c;');
    expect(r.error).toMatch(/Couldn't read/);
  });
});

describe('translation and probe drill', () => {
  it('declarations and pointers', () => {
    expect(cppToJs('Node* p = head; int x = 0;')).toBe('let p = head; let x = 0;');
    expect(cppToJs('p->next = nullptr;')).toBe('p.next = null;');
  });
  it('probe steps agree with probeAt', () => {
    for (let r = 0; r < 200; r++) {
      const t = newProbeTask();
      const steps = probeSteps(t);
      for (let i = 0; i < 4; i++) expect(steps[steps.length - 4 + i].endsWith(`= ${probeAt(t, i)}`)).toBe(true);
    }
  });
});

describe('Quiz B', () => {
  it('reference answers pass', () => {
    allPass('b1', 'int n = 0;\nfor (Node* p = table[key % m]; p; p = p->next) n++;\nreturn n;');
    allPass('b2', 'int h = 0;\nfor (int i = 0; i < s.length(); i++)\n    h = (h * 31 + s[i]) % m;\nreturn h;');
    allPass('b2', 'int h = 0;\nfor (char c : s) h = (h * 31 + c) % m;\nreturn h;');
    for (const id of ['b3', 'b4', 'b5']) answers(id).forEach((a, k) => expect(gradeBlank(blanks(id), k, a), `${id} blank ${k}`).toEqual({ ok: true }));
    allPass('b5', answers('b5'));
    allPass('b6', answers('b6'));
    allPass('b7', `int b = key % m;
Node* cur = table[b];
Node* prev = nullptr;
while (cur != nullptr && cur->key != key) {
    prev = cur;
    cur = cur->next;
}
if (cur == nullptr) return false;
if (prev == nullptr) table[b] = cur->next;
else prev->next = cur->next;
delete cur;
return true;`);
    allPass('b8', `for (int j = 0; j < oldM; j++) {
    int k = oldT[j];
    if (k == EMPTY_SINCE_START || k == EMPTY_AFTER_REMOVAL) continue;
    int h = k % newM;
    for (int i = 0; i < newM; i++) {
        int index = (h + i) % newM;
        if (newT[index] == EMPTY_SINCE_START) { newT[index] = k; break; }
    }
}`);
  });
  it('mistakes are caught', () => {
    someFail('b2', 'int h = 0;\nfor (int i = 0; i < s.length(); i++) h = h * 31 + s[i];\nreturn h % m;');
    const a = answers('b6');
    // returning on the first removed slot inserts a duplicate
    someFail('b6', [a[0], a[1], a[2], a[3], 'false']);
    someFail('b6', [a[0], 'true', a[2], a[3], a[4]]);
    someFail('b7', 'int b = key % m;\nNode* cur = table[b];\nwhile (cur->next != nullptr) {\n if (cur->next->key == key) { cur->next = cur->next->next; return true; }\n cur = cur->next;\n}\nreturn false;');
    someFail('b8', 'for (int j = 0; j < oldM; j++) if (oldT[j] >= 0) newT[oldT[j] % newM] = oldT[j];');
    expect(gradeBlank(blanks('b4'), 0, '(key % m + 1 + key % (m - 1)) % m').ok).toBe(false);
  });
});

it('an answer that starts with a loop is not mistaken for a function header', () => {
  allPass('q1', 'int c = 0;\nwhile (head) { c++; head = head->next; }\nreturn c;');
  allPass('x4', 'for (Node* p = table[key % m]; p; p = p->next) {\n    if (p->key == key) return true;\n}\nreturn false;');
});
