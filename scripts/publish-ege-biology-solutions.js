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
const hints = require('./data/ege-biology-hints.json');
const rows = selectedBiologySolutions(process.argv.slice(2));
const digest = value => createHash('sha256').update(value).digest('hex');
const seen = new Set();
const images = new Map();
const formatsByType = {
  'Краткий ответ': ['number', 'decimal', 'term', 'percent', 'statements', 'changes', 'ratio', 'figure'],
  'Установление соответствия': ['matching'],
  'Последовательность': ['sequence'],
  'Расстановка терминов': ['table'],
  'Выбор ответов из предложенных вариантов': ['choice'],
  'Развернутый ответ': ['extended', 'corrections', 'variables', 'cross', 'strands', 'pedigree', 'illustration', 'explain']
};
function verifyTask(row) {
  const task = bank.get(row.id);
  assert.ok(task && !seen.has(row.id), 'Неизвестный или повторный номер: ' + row.id);
  seen.add(row.id);
  assert.ok(formatsByType[task.answerType]?.includes(row.answerFormat), 'Формат подсказки не соответствует типу задания: ' + row.id);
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
for (const hint of hints) {
  verifyTask(hint);
  assert.ok(['sequence', 'choice'].includes(hint.answerFormat), 'Нет инструкции для формата: ' + hint.id);
  for (const field of ['hint', 'question', 'explanation']) {
    assert.ok(typeof hint[field] === 'string' && hint[field].trim(), 'Пустое поле ' + field + ' в подсказке ' + hint.id);
  }
  assert.ok(!('answer' in hint || 'solution' in hint), 'Ответ попал в подсказки: ' + hint.id);
}
for (const row of rows) {
  verifyTask(row);
  assert.ok(row.answer.trim() && row.solution.trim(), 'Нет ответа или решения: ' + row.id);
  if (row.answerFormat === 'choice') {
    assert.match(row.answer, /^[1-9]{2,3}$/, row.id);
    assert.equal(new Set(row.answer).size, row.answer.length, 'Повторён номер выбранного варианта: ' + row.id);
  }
  if (row.previousPublishedSha256 !== undefined) {
    assert.match(row.previousPublishedSha256, /^[a-f0-9]{64}$/, 'Некорректная контрольная сумма предыдущей редакции: ' + row.id);
  }
  assert.ok(!/\/|<\/?[a-z][^>]*>/i.test(row.solution + row.answer), 'Неподдерживаемое оформление: ' + row.id);
}
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const dbArg = args.indexOf('--db');
if (dbArg >= 0) assert.ok(args[dbArg + 1], 'Не задан путь к SQLite');
const filename = dbArg >= 0 ? args[dbArg + 1] : path.join(root, 'storage', 'solutions.sqlite');
const db = new DatabaseSync(filename, {readOnly: !apply});
let inserted = 0;
let existing = 0;
let updated = 0;
try {
  db.exec('PRAGMA busy_timeout = 10000');
  if (apply) db.exec('BEGIN IMMEDIATE');
  const read = db.prepare('SELECT answer, solution, published FROM solutions WHERE task_id = ?');
  const insert = apply && db.prepare('INSERT INTO solutions (task_id, answer, solution, published, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)');
  const update = apply && db.prepare('UPDATE solutions SET answer = ?, solution = ?, updated_at = ? WHERE task_id = ?');
  const now = new Date().toISOString();
  for (const row of rows) {
    const current = read.get(row.id);
    if (current) {
      assert.equal(current.published, 1, 'Задание снято с публикации: ' + row.id);
      if (current.answer === row.answer && current.solution === row.solution) {
        existing++;
      } else {
        const previous = digest(JSON.stringify([current.answer, current.solution]));
        assert.ok(apply && row.previousPublishedSha256 === previous, 'В базе другая редакция: ' + row.id);
        update.run(row.answer, row.solution, now, row.id);
        updated++;
      }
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
console.log(JSON.stringify({tasks: tasks.length, verified: rows.length, hints: hints.length, existing, inserted, updated, references: rows.filter(row => row.reference).length}));
