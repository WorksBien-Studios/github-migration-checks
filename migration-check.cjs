#!/usr/bin/env node
// WorksBien Studios Inc. | GitHub Migration Checks 1.0.0
'use strict';
const fs = require('node:fs');
const limit = 256 * 1024;
const help = [
  'WorksBien GitHub Migration Checks 1.0.0',
  'node migration-check.cjs FILE.json [--csv]',
  'One observation per file. See pipelines.json, azure.json, boards.json and bitbucket.json.',
  'Exit 0 sample matches, 1 discrepancy, 2 incomplete, 3 invalid input.'
].join('\n');

function requireValid(condition) {
  if (!condition) throw new Error('Invalid observation');
}

function decode(bytes) {
  requireValid(bytes.length <= limit);
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const data = JSON.parse(raw);
  requireValid(data && typeof data === 'object' && !Array.isArray(data));
  // Only flat, canonical field names are accepted. Scan whole JSON strings
  // so a quoted colon inside a value cannot introduce a field.
  // Match only simple integers outside string values, before rounding can hide a fraction.
  const bare = raw.replace(/"(?:[^"\\]|\\.)*"/g, '');
  requireValid(!/[.\-+]|\d[eE]/.test(bare));
  const keys = new Set();
  for (const token of raw.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) {
    if (token[1]) {
      const name = token[0].slice(1, -token[1].length - 1);
      requireValid(/^[a-zA-Z]+$/.test(name) && !keys.has(name));
      keys.add(name);
    }
  }
  requireValid(keys.size === Object.keys(data).length);
  return data;
}

const bool = x => typeof x === 'boolean';
const positive = x => Number.isSafeInteger(x) && x > 0;
const revision = x => typeof x === 'string' && /^[0-9a-f]{40}$/i.test(x) && !/^0+$/.test(x);
const count = x => Number.isSafeInteger(x) && x >= 0;
const choices = values => x => values.includes(x);
const links = x => Array.isArray(x) && x.length <= 1000 &&
  x.every(v => typeof v === 'string' && (/^pr:[1-9]\d*$/.test(v) && positive(Number(v.slice(3))) ||
    v.startsWith('commit:') && revision(v.slice(7))));
const policy = {
  sourceReviews: count, githubReviews: count,
  sourceBlocksForcePush: bool, githubBlocksForcePush: bool,
  sourceBlocksDeletion: bool, githubBlocksDeletion: bool
};
const schemas = {
  pipelines: {
    pr: positive, expectedRevision: revision,
    reason: choices(['pullRequest', 'manual', 'push', 'other', 'noRun']),
    runPr: positive, runRevision: revision,
    result: choices(['succeeded', 'failed', 'canceled', 'partiallySucceeded', 'pending'])
  },
  azure: policy,
  boards: { expectedLinks: links, actualLinks: links },
  bitbucket: { ...policy, projectRulesReviewed: bool }
};

function inspect(d) {
  requireValid(typeof d.check === 'string' && Object.hasOwn(schemas, d.check) && bool(d.complete));
  const fields = Object.entries(schemas[d.check]);
  requireValid(Object.keys(d).length === fields.length + 2);
  for (const [key, valid] of fields) {
    requireValid(Object.hasOwn(d, key) && (d[key] === null || valid(d[key])));
  }
  const report = (status, code, next) => ({ check: d.check, status, code, next });
  const unknown = (code, next) => report('incomplete', code, next);
  const gap = (code, next) => report('difference', code, next);
  if (!d.complete) return unknown('SCOPE', 'Confirm the sample scope and missing evidence.');
  if (d.check === 'pipelines') {
    if (d.pr === null || d.expectedRevision === null || d.reason === null)
      return unknown('PR_SCOPE', 'Identify the intended PR and tested revision and establish the run reason.');
    if (d.reason === 'noRun') {
      requireValid([d.runPr, d.runRevision, d.result].every(v => v === null));
      return gap('NO_RUN', 'Check the observation window and PR trigger configuration.');
    }
    if (d.reason !== 'pullRequest')
      return gap('NOT_PR', 'Find a pull request validation run. A push or manual build is insufficient.');
    if (d.runPr === null || d.runRevision === null)
      return unknown('RUN_ID', 'Confirm the run PR number and full tested revision.');
    if (d.pr !== d.runPr) return gap('WRONG_PR', 'Select the run for the intended pull request.');
    if (d.expectedRevision.toLowerCase() !== d.runRevision.toLowerCase())
      return gap('REVISION', 'Resolve the tested merge or head revision and capture the matching run.');
    if (d.result === null || d.result === 'pending')
      return unknown('PENDING', 'Collect the final run result.');
    if (d.result !== 'succeeded')
      return gap('RUN_RESULT', 'The PR run was observed. Investigate its unsuccessful result.');
  } else if (d.check === 'boards') {
    if (d.expectedLinks === null || d.actualLinks === null || !d.expectedLinks.length)
      return unknown('LINK_SCOPE', 'Map at least one expected target and enumerate the work item links.');
    const unique = list => new Set(list.map(x => x.toLowerCase()));
    const wanted = unique(d.expectedLinks);
    const found = unique(d.actualLinks);
    if (wanted.size !== d.expectedLinks.length || found.size !== d.actualLinks.length)
      return unknown('DUPLICATE', 'Resolve repeated links before comparing the samples.');
    if ([...wanted].some(x => !found.has(x)))
      return gap('MISSING_LINK', 'Check the mapped destination PR or commit for this work item.');
    if (wanted.size !== found.size)
      return gap('EXTRA_LINK', 'Reconcile extra relations for this work item.');
  } else {
    if (d.check === 'bitbucket' && d.projectRulesReviewed !== true)
      return unknown('PROJECT_RULES', 'Resolve inherited Data Center restrictions before comparison.');
    if (fields.some(([key]) => d[key] === null))
      return unknown('POLICY_SCOPE', 'Capture all six effective control values for this branch.');
    if (d.githubReviews < d.sourceReviews)
      return gap('REVIEWS', 'Review the lower required approval count on GitHub.');
    if (d.sourceBlocksForcePush && !d.githubBlocksForcePush)
      return gap('FORCE_PUSH', 'Check whether the target permits force pushes.');
    if (d.sourceBlocksDeletion && !d.githubBlocksDeletion)
      return gap('DELETION', 'Check whether the target permits branch deletion.');
    if (d.githubReviews !== d.sourceReviews || d.sourceBlocksForcePush !== d.githubBlocksForcePush ||
        d.sourceBlocksDeletion !== d.githubBlocksDeletion)
      return gap('STRICTER', 'Confirm that tighter target rules are intentional.');
  }
  return report('sample_match', 'SAMPLE_ONLY', 'Verify the remaining scope before approving a migration.');
}

function render(row, csv) {
  if (!csv) return JSON.stringify(row, null, 2) + '\n';
  return 'check,status,code,next\r\n' +
    Object.values(row).map(x => '"' + x.replaceAll('"', '""') + '"').join(',') + '\r\n';
}

function main(args, write, warn) {
  if (args.length === 1 && args[0] === '--help') {
    write(help + '\n');
    return 0;
  }
  try {
    requireValid(args.length === 1 || (args.length === 2 && args[1] === '--csv'));
    const file = args[0];
    requireValid(!file.startsWith('-') && /\.json$/i.test(file));
    const stat = fs.lstatSync(file);
    requireValid(stat.isFile() && stat.size <= limit);
    const row = inspect(decode(fs.readFileSync(file)));
    write(render(row, args[1] === '--csv'));
    return { sample_match: 0, difference: 1, incomplete: 2 }[row.status];
  } catch {
    warn('Invalid input. Use a regular UTF-8 JSON file up to 256 KiB matching an example. Use --help for syntax.\n');
    return 3;
  }
}

module.exports = { inspect, decode, render, main };
if (require.main === module) {
  process.exitCode = main(process.argv.slice(2), x => process.stdout.write(x), x => process.stderr.write(x));
}
