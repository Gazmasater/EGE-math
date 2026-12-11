'use strict';

const { createTelegramDelivery } = require('./telegram-delivery');
const { route } = require('./mock-exams');

function createMockFeedbackDelivery(db, options) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(
      db
        .prepare('PRAGMA table_info(site_feedback)')
        .all()
        .map((row) => row.name)
    );
    for (const [name, type] of [
      ['telegram_next_attempt_at', 'TEXT'],
      ['telegram_attempts', 'INTEGER NOT NULL DEFAULT 0'],
      ['telegram_sent_at', 'TEXT']
    ]) {
      if (!columns.has(name)) db.exec(`ALTER TABLE site_feedback ADD COLUMN ${name} ${type}`);
    }
    db.exec(`CREATE INDEX IF NOT EXISTS site_feedback_telegram_due ON site_feedback(telegram_next_attempt_at)
      WHERE telegram_next_attempt_at IS NOT NULL`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  // Reserve the batch in one write. If a worker exits the lease expires.
  const claim = db.prepare(`UPDATE site_feedback SET telegram_next_attempt_at=?
    WHERE id IN (SELECT id FROM site_feedback WHERE telegram_next_attempt_at<=?
      ORDER BY telegram_next_attempt_at,id LIMIT 10)
    RETURNING id,task_id,body,telegram_attempts`);
  const markSent = db.prepare(`UPDATE site_feedback SET telegram_sent_at=?,telegram_next_attempt_at=NULL,
    telegram_attempts=telegram_attempts+1 WHERE id=?`);
  const retry =
    db.prepare(`UPDATE site_feedback SET telegram_next_attempt_at=?,telegram_attempts=telegram_attempts+1
    WHERE id=? AND telegram_sent_at IS NULL`);
  const store = {
    pending(now) {
      // Ten Telegram requests with a ten-second timeout fit within five minutes.
      const leaseUntil = new Date(Date.parse(now) + 5 * 60_000).toISOString();
      return claim.all(leaseUntil, now);
    },
    sent(id, now) {
      markSent.run(now, id);
    },
    retry(id, next) {
      retry.run(next, id);
    }
  };
  return createTelegramDelivery(
    store,
    (record) => {
      const { subject, number } = route(record.task_id);
      const page = subject ? `${subject.exam} по ${subject.subject}` : 'Каталог пробников';
      return [
        `Ошибка в пробниках ЕГЭ-ФИПИ · сообщение № ${record.id}`,
        number ? `${page} · вариант ${number}` : page,
        `https://ege-fipi.ru${record.task_id}`,
        '',
        record.body
      ].join('\n');
    },
    options
  );
}

module.exports = { createMockFeedbackDelivery };
