const { createHash } = require('node:crypto');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const corrections = require('./data/stereometry-corrections');

const database = process.env.EGE_SOLUTIONS_DB || path.join(__dirname, '..', 'storage', 'solutions.sqlite');
const db = new DatabaseSync(database);
const select = db.prepare('SELECT answer, solution, diagram_svg, diagram_caption FROM solutions WHERE task_id = ? AND published = 1');
const save = db.prepare('UPDATE solutions SET answer=?, solution=?, diagram_svg=?, diagram_caption=?, updated_at=? WHERE task_id=? AND published=1');
const now = new Date().toISOString();
let changed = 0;
try {
  db.exec('BEGIN IMMEDIATE');
  for (const [taskId, { previousHash, ...fields }] of Object.entries(corrections)) {
    const row = select.get(taskId);
    if (!row) throw new Error('Нет опубликованной задачи ' + taskId);
    const keys = Object.keys(fields);
    if (keys.every(key => row[key] === fields[key])) continue;
    const digest = createHash('sha256').update(JSON.stringify(keys.map(key => row[key]))).digest('hex');
    if (digest !== previousHash) throw new Error('Исходные поля изменились, нужна сверка ' + taskId);
    const next = { ...row, ...fields };
    save.run(next.answer, next.solution, next.diagram_svg, next.diagram_caption, now, taskId);
    changed++;
  }
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
} finally {
  db.close();
}
console.log('Обновлено решений стереометрии: ' + changed);
