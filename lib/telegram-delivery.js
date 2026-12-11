'use strict';

function createTelegramDelivery(
  store,
  formatMessage,
  {
    token = process.env.TELEGRAM_BOT_TOKEN,
    chatId = process.env.TELEGRAM_ORDERS_CHAT_ID,
    fetch: request = globalThis.fetch,
    now = Date.now
  } = {}
) {
  let running = null;
  const flush = () => {
    if (running) return running;
    if (!token || !chatId) return Promise.resolve();
    running = (async () => {
      for (const record of store.pending(new Date(now()).toISOString())) {
        try {
          const response = await request(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: formatMessage(record),
              disable_web_page_preview: true
            }),
            signal: AbortSignal.timeout(10000)
          });
          const result = await response.json();
          if (!response.ok || !result.ok) throw new Error('Telegram rejected delivery');
          store.sent(record.id, new Date(now()).toISOString());
        } catch {
          // Keep the record in its inbox. Errors may contain private text or token-bearing URLs.
          const delay = Math.min(60 * 60 * 1000, 60 * 1000 * 2 ** Math.min(record.telegram_attempts, 6));
          store.retry(record.id, new Date(now() + delay).toISOString());
        }
      }
    })()
      .catch(() => {
        console.error('Telegram delivery queue unavailable; retry scheduled.');
      })
      .finally(() => {
        running = null;
      });
    return running;
  };
  return { flush };
}

module.exports = { createTelegramDelivery };
