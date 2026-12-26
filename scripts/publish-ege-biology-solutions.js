'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const {conditionText, conditionHtml} = require('../lib/seo-text');
const {ogeAssetPaths} = require('../lib/oge-catalog');
const {readOgeCatalog} = require('./lib/oge-catalog');

const root = path.resolve(__dirname, '..');
const section = 'ege-biology';
const {tasks} = readOgeCatalog(root, section);
const bank = new Map(tasks.map(t => [t.id, t]));
const {selectedBiologySolutions} = require('../lib/ege-biology-solutions');
const rows = selectedBiologySolutions(process.argv.slice(2));
const digest = value => createHash('sha256').update(value).digest('hex');
const seen = new Set();
const images = new Map();
for (const row of rows) {
  const task = bank.get(row.id);
  assert.ok(task && !seen.has(row.id), 'Неизвестный или повторный номер: ' + row.id);
  seen.add(row.id);
  assert.ok(row.answer.trim() && row.solution.trim(), 'Нет ответа или решения: ' + row.id);
  assert.ok(!/\/|<\/?[a-z][^>]*>/i.test(row.solution + row.answer), 'Неподдерживаемое оформление: ' + row.id);
  assert.equal(row.conditionSha256, digest(conditionText(task.fragment)), 'Изменилось условие: ' + row.id);
  const files = [...ogeAssetPaths(conditionHtml(task.fragment), section)];
  const imageHashes = files.map(file => {
    if (!images.has(file)) {
      const target = path.join(root, 'fipi-assets', section, file, file.endsWith('/') ? 'index.html' : '');
      images.set(file, digest(fs.readFileSync(target)));
    }
    return images.get(file);
  });
  assert.deepEqual(row.assetSha256 || [], imageHashes, 'Изменился рисунок: ' + row.id);
}
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const dbArg = args.indexOf('--db');
if (dbArg >= 0) assert.ok(args[dbArg + 1], 'Не задан путь к SQLite');
const filename = dbArg >= 0 ? args[dbArg + 1] : path.join(root, 'storage', 'solutions.sqlite');
const db = new DatabaseSync(filename, {readOnly: !apply});
let inserted = 0;
let existing = 0;
try {
  db.exec('PRAGMA busy_timeout = 10000');
  if (apply) db.exec('BEGIN IMMEDIATE');
  const read = db.prepare('SELECT answer, solution, published FROM solutions WHERE task_id = ?');
  const insert = apply && db.prepare('INSERT INTO solutions (task_id, answer, solution, published, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)');
  const now = new Date().toISOString();
  for (const row of rows) {
    const current = read.get(row.id);
    if (current) {
      assert.ok(current.published === 1 && current.answer === row.answer && current.solution === row.solution, 'В базе другая редакция: ' + row.id);
      existing++;
    } else if (apply) {
      insert.run(row.id, row.answer, row.solution, now, now);
      inserted++;
    }
  }
  if (apply) db.exec('COMMIT');
} catch (error) {
  if (apply && db.isTransaction) db.exec('ROLLBACK');
  throw error;
} finally {
  db.close();
}
console.log(JSON.stringify({tasks: tasks.length, verified: rows.length, existing, inserted, references: rows.filter(row => row.reference).length}));
