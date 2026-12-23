'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { main, decode, inspect, render } = require('./migration-check.cjs');
const example = mode => require('./' + mode + '.json');
const a = example('azure'), b = example('boards'), p = example('pipelines'), k = example('bitbucket');
const green = { ...p, reason: 'pullRequest', runPr: 42 };
const linked = { ...b, actualLinks: [...b.expectedLinks].reverse() };
const defended = { ...a, githubReviews: 2 };
const sentinel = 'SENSITIVE_EXAMPLE_NEVER_ECHO';
const parse = raw => inspect(decode(Buffer.from(raw)));
let checks = 0;
function match(x, code) {
  const row = parse(JSON.stringify(x));
  assert.equal(row.code, code);
  assert(!render(row, true).includes(sentinel));
  checks++;
}
function invalid(raw) {
  assert.throws(() => parse(raw));
  checks++;
}

for (const [sample, code] of [[a, 'REVIEWS'], [b, 'MISSING_LINK'], [p, 'NOT_PR'], [k, 'FORCE_PUSH']]) {
  match(sample, code);
  match({ ...sample, complete: false }, 'SCOPE');
  for (const key of Object.keys(sample)) {
    const missing = { ...sample };
    delete missing[key];
    invalid(JSON.stringify(missing));
    invalid(JSON.stringify({ ...sample, [key]: sentinel }));
    invalid(JSON.stringify({ ...sample, [key]: {} }));
  }
  invalid(JSON.stringify({ ...sample, token: sentinel }));
  invalid(JSON.stringify({ ...sample, check: 'constructor' }));
  invalid(JSON.stringify({ ...sample, check: null }));
  invalid(JSON.stringify({ ...sample, complete: null }));
  invalid(JSON.stringify(sample).replace('"complete":true', '"complete":false,"complete":true'));
  invalid(JSON.stringify(sample).replace('"check"', '"ch\\u0065ck"'));
}
match(green, 'SAMPLE_ONLY');
match({ ...green, runRevision: 'A'.repeat(40) }, 'SAMPLE_ONLY');
for (const key of ['pr', 'expectedRevision', 'reason']) match({ ...green, [key]: null }, 'PR_SCOPE');
for (const key of ['runPr', 'runRevision']) match({ ...green, [key]: null }, 'RUN_ID');
for (const reason of ['manual', 'push', 'other']) match({ ...green, reason }, 'NOT_PR');
match({ ...green, reason: 'noRun', runPr: null, runRevision: null, result: null }, 'NO_RUN');
invalid(JSON.stringify({ ...green, reason: 'noRun' }));
match({ ...green, runPr: 7 }, 'WRONG_PR');
match({ ...green, runRevision: 'f'.repeat(40) }, 'REVISION');
for (const result of ['failed','canceled','partiallySucceeded']) match({ ...green, result }, 'RUN_RESULT');
for (const result of [null,'pending']) match({ ...green, result }, 'PENDING');
for (const pr of [0, 1.5, -1, false, true, '42', [], Number.MAX_SAFE_INTEGER + 1])
  invalid(JSON.stringify({ ...green, pr }));
for (const runRevision of ['0'.repeat(40),'A'.repeat(39),'F'.repeat(41),'z'.repeat(40),1,[]])
  invalid(JSON.stringify({ ...green, runRevision }));
for (const n of ['1.00000000000000001', '1e0', '-0'])
  invalid(JSON.stringify(green).replace('"pr":42', '"pr":' + n));

match(linked, 'SAMPLE_ONLY');
match({ ...linked, actualLinks: ['pr:42','commit:' + 'B'.repeat(40)] }, 'SAMPLE_ONLY');
match({ ...linked, actualLinks: ['pr:99', linked.expectedLinks[1]] }, 'MISSING_LINK');
match({ ...linked, actualLinks: [...linked.expectedLinks, 'pr:43'] }, 'EXTRA_LINK');
match({ ...linked, actualLinks: [] }, 'MISSING_LINK');
match({ ...linked, expectedLinks: [] }, 'LINK_SCOPE');
for (const key of ['expectedLinks','actualLinks']) {
  match({ ...linked, [key]: null }, 'LINK_SCOPE');
  match({ ...linked, [key]: ['pr:1','pr:1'] }, 'DUPLICATE');
  for (const value of [0, 'pr:0', 'pr:01', 'pr:9007199254740992', 'commit:ff', 'null', null, {}])
    invalid(JSON.stringify({ ...linked, [key]: [value] }));
}
const many = Array.from({length: 1000}, (_, i) => 'pr:' + (i + 1));
match({ ...b, expectedLinks: many, actualLinks: many }, 'SAMPLE_ONLY');
invalid(JSON.stringify({ ...b, expectedLinks: [...many, 'pr:1001'] }));

for (const projectRulesReviewed of [false,null]) match({ ...k, projectRulesReviewed }, 'PROJECT_RULES');
for (const property of Object.keys(defended).slice(2)) match({ ...defended, [property]: null }, 'POLICY_SCOPE');
const bits = [true,false];
for (const check of ['azure','bitbucket']) {
  for (const sourceReviews of [0,1,3]) for (const githubReviews of [0,1,3])
  for (const sf of bits) for (const gf of bits) for (const sd of bits) for (const gd of bits) {
    const item = { ...(check === 'azure' ? a : k), sourceReviews, githubReviews,
      sourceBlocksForcePush: sf, githubBlocksForcePush: gf, sourceBlocksDeletion: sd, githubBlocksDeletion: gd };
    const same = sourceReviews === githubReviews && sf === gf && sd === gd;
    const expected = same ? 'SAMPLE_ONLY' : githubReviews < sourceReviews ? 'REVIEWS' :
      sf && !gf ? 'FORCE_PUSH' : sd && !gd ? 'DELETION' : 'STRICTER';
    match(item, expected);
  }
}
for (const bad of ['', 'null','{}','[]','true','42','[1,]','{','{"check":0}', '{"__proto__":1}',
  '{"a":1,"b":"x\\\"y:z"}', '{"x":"a","x":"b"}', Buffer.from([0xff]), Buffer.alloc(262145)])
  invalid(bad);
const raw = JSON.stringify(green);
match(JSON.parse(raw), 'SAMPLE_ONLY');
assert.equal(parse(raw.padEnd(262144, ' ')).code, 'SAMPLE_ONLY');
assert.equal(parse('\ufeff' + raw).code, 'SAMPLE_ONLY');
checks += 2;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migration-checks-'));
try {
  function make(name, content) {
    const file = path.join(dir, name + '.json');
    fs.writeFileSync(file, content);
    return file;
  }
  const good = make('match', raw);
  const incomplete = make('incomplete', JSON.stringify({ ...green, complete: false }));
  const malformed = make(sentinel, '{"foo":"' + sentinel + '"}');
  const oversized = make('oversize', raw.padEnd(262145, ' '));
  const wrong = path.join(dir, 'absent.json');
  const folder = path.join(dir, 'nested.json');
  fs.mkdirSync(folder);
  const args = [[['--help'],0], [[good],0], [[incomplete],2], [[malformed],3], [[oversized],3],
    [[folder],3], [[wrong],3], [[],3], [['--bad.json'],3], [['a.txt'],3], [[good,'--bad'],3],
    [[good,'--csv','--csv'],3]];
  if (process.platform !== 'win32') {
    const link = path.join(dir, 'link.json');
    fs.symlinkSync(good, link);
    args.push([[link],3]);
  }
  for (const m of ['pipelines','azure','boards','bitbucket'])
    for (const flags of [[],['--csv']]) args.push([[path.join(__dirname, m + '.json'), ...flags],1]);
  for (const [argv, expected] of args) {
    let stdout = '', stderr = '';
    const status = main(argv, s => stdout += s, s => stderr += s);
    assert.equal(status, expected);
    assert.equal(stdout === '', expected === 3);
    assert.equal(stderr === '', expected !== 3);
    assert(!(stdout + stderr).includes(sentinel));
    if (expected === 1 && argv[1]) assert.match(stdout, /^check,status,code,next\r\n".+"\r\n$/);
    const child = spawnSync(process.execPath, [path.join(__dirname, 'migration-check.cjs'), ...argv],
      {encoding:'utf8', timeout:60000});
    assert.ifError(child.error);
    assert.equal(child.status, status, 'Subprocess ' + args.findIndex(pair => pair[0] === argv) + ' ' + child.signal);
    assert.equal(child.stdout, stdout);
    assert.equal(child.stderr, stderr);
    checks++;
  }
  console.log(checks + ' checks passed including ' + args.length + ' subprocess comparisons.');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
