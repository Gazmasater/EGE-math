'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createMockFeedbackDelivery } = require('../lib/mock-feedback-delivery');

test('новые сообщения пробников отправляются после сбоя и перезапуска, без повторной отправки другим работником', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mock-feedback-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'feedback.sqlite');
  let db = new DatabaseSync(file);
  db.exec(`CREATE TABLE site_feedback(id INTEGER PRIMARY KEY, task_id TEXT NOT NULL, kind TEXT, body TEXT, created_at TEXT);
    INSERT INTO site_feedback VALUES(1,'/probniki/oge-himiya/3','issue','Старое сообщение','2026-01-01')`);
  let now = Date.now();
  const options = { token: 'test-token', chatId: 'test-inbox', now: () => now };
  const texts = [];
  const rejected = createMockFeedbackDelivery(db, {
    ...options,
    fetch: async () => Response.json({ ok: false })
  });
  const body = 'В задании 7 неверная единица измерения.';
  db.prepare(
    "INSERT INTO site_feedback(task_id,kind,body,telegram_next_attempt_at) VALUES(?,'issue',?,?)"
  ).run('/probniki/oge-himiya/3', body, new Date(now).toISOString());
  await rejected.flush();
  assert.equal(
    db.prepare('SELECT telegram_attempts FROM site_feedback WHERE id=2').get().telegram_attempts,
    1
  );
  db.close();
  db = new DatabaseSync(file);
  const peer = new DatabaseSync(file);
  try {
    const send = async (url, init) => {
      assert.equal(url, 'https://api.telegram.org/bottest-token/sendMessage');
      const payload = JSON.parse(init.body);
      assert.equal(payload.chat_id, 'test-inbox');
      texts.push(payload.text);
      await new Promise((resolve) => setImmediate(resolve));
      return Response.json({ ok: true });
    };
    const a = createMockFeedbackDelivery(db, { ...options, fetch: send });
    const b = createMockFeedbackDelivery(peer, { ...options, fetch: send });
    await a.flush();
    assert.equal(texts.length, 0);
    now += 61_000;
    await Promise.all([a.flush(), b.flush(), a.flush()]);
    await b.flush();
    assert.equal(texts.length, 1);
    for (const part of [body, 'ОГЭ по химии · вариант 3', 'https://ege-fipi.ru/probniki/oge-himiya/3', '№ 2'])
      assert.ok(texts[0].includes(part));
    const rows = db.prepare('SELECT * FROM site_feedback ORDER BY id').all();
    assert.equal(rows[0].telegram_sent_at, null);
    assert.equal(rows[1].body, body);
    assert.equal(rows[1].telegram_attempts, 2);
    assert.equal(rows[1].telegram_next_attempt_at, null);
    assert.equal(rows[1].telegram_sent_at, new Date(now).toISOString());
  } finally {
    peer.close();
    db.close();
  }
});
