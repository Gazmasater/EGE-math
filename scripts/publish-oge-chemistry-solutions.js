'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {DatabaseSync} = require('node:sqlite');
const {conditionHtml, conditionText} = require('../lib/seo-text');
const {ogeAssetPaths, ogeTaskMatchesTopic} = require('../lib/oge-catalog');
const {readOgeCatalog} = require('./lib/oge-catalog');

const root = path.resolve(__dirname, '..');
const source = path.join(__dirname, 'data', 'oge-chemistry-solutions');
const tasks = readOgeCatalog(root, 'oge-chemistry').tasks;
const byId = new Map(tasks.map(task => [task.id, task]));
const seen = new Set();
const records = fs.readdirSync(source).filter(name => name.endsWith('.json')).sort()
  .flatMap(name => JSON.parse(fs.readFileSync(path.join(source, name), 'utf8')));
for (const row of records) {
  const task = byId.get(row.id);
  assert.ok(task && !seen.has(row.id), 'Unknown or repeated task ' + row.id);
  seen.add(row.id);
  assert.ok(row.answer.trim() && row.solution.trim(), 'Incomplete solution for ' + row.id);
  assert.ok(row.solutionScope === undefined || row.solutionScope === 'theory', 'Unknown solution scope for ' + row.id);
  const theoryOnly = row.solutionScope === 'theory';
  assert.equal(row.solution.startsWith('Теоретическая часть.'), theoryOnly, 'Theory label and scope differ for ' + row.id);
  if (theoryOnly) {
    assert.ok(!row.reference, 'A theory-only review cannot confirm the complete answer for ' + row.id);
  }
  const hash = createHash('sha256').update(conditionText(task.fragment)).digest('hex');
  assert.equal(hash, row.conditionSha256, 'Condition changed for ' + row.id);
  if (['type.2', 'type.21'].some(topic => ogeTaskMatchesTopic(task, topic, 'oge-chemistry'))) {
    const images = [...ogeAssetPaths(conditionHtml(task.fragment), 'oge-chemistry')];
    const digests = images.map(relative => {
      const bytes = fs.readFileSync(path.join(root, 'fipi-assets', 'oge-chemistry', relative));
      return createHash('sha256').update(bytes).digest('hex');
    });
    assert.deepEqual(digests, row.diagramSha256 ? [row.diagramSha256] : [], 'Diagram changed for ' + row.id);
  }
}

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const dbArg = args.indexOf('--db');
if (dbArg >= 0) assert.ok(args[dbArg + 1], 'Missing database path');
const file = dbArg >= 0 ? path.resolve(args[dbArg + 1]) : path.join(root, 'storage', 'solutions.sqlite');
const db = new DatabaseSync(file, {readOnly: !apply});
let inserted = 0;
let corrected = 0;
try {
  db.exec('PRAGMA busy_timeout = 10000');
  if (apply) db.exec('BEGIN IMMEDIATE');
  const read = db.prepare('SELECT answer, solution, published FROM solutions WHERE task_id = ?');
  const insert = apply && db.prepare(`INSERT INTO solutions
    (task_id, answer, solution, published, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)`);
  const updateUnit = apply && db.prepare('UPDATE solutions SET solution = ?, updated_at = ? WHERE task_id = ?');
  const now = new Date().toISOString();
  for (const row of records) {
    let current = read.get(row.id);
    if (!current && apply) {
      insert.run(row.id, row.answer, row.solution, now, now);
      inserted++;
      current = read.get(row.id);
    } else if (current && apply && current.solution !== row.solution &&
        current.solution.replaceAll('г/моль', 'г на моль') === row.solution) {
      updateUnit.run(row.solution, now, row.id);
      corrected++;
      current = read.get(row.id);
    }
    assert.ok(current, 'Missing solution for ' + row.id);
    assert.equal(current.published, 1, row.id);
    assert.equal(current.answer, row.answer, row.id);
    assert.equal(current.solution, row.solution, row.id);
  }
  if (apply) db.exec('COMMIT');
} catch (error) {
  if (db.isTransaction) db.exec('ROLLBACK');
  throw error;
} finally {
  db.close();
}
const theoryOnly = records.filter(row => row.solutionScope === 'theory').length;
console.log(JSON.stringify({
  total: tasks.length,
  verified: records.length,
  fullSolutions: records.length - theoryOnly,
  theoryOnly,
  withoutReview: tasks.length - records.length,
  inserted,
  corrected
}));
