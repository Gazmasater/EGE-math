const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

for (const failAsset of [false, true]) test(`Импорт ФИПИ: сессия и CSRF, ${failAsset ? 'сохранение прежней страницы при ошибке ресурса' : 'полная загрузка'}`, t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fipi-import-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, 'scripts'));
  fs.mkdirSync(path.join(directory, 'lib'));
  fs.copyFileSync(path.join(__dirname, 'fetch-oge.js'), path.join(directory, 'scripts/fetch-oge.js'));
  fs.writeFileSync(path.join(directory, 'lib/oge-catalog.js'), `module.exports = require(${JSON.stringify(path.resolve(__dirname, '../lib/oge-catalog.js'))});`);
  const target = path.join(directory, 'ege-biology-1.raw.html');
  fs.writeFileSync(target, 'previous snapshot');
  const preload = path.join(directory, 'transport.cjs');
  // An offline transport refuses the form without BOTH the issued cookie and token.
  // No real FIPI requests or repository source writes occur in these tests.
  fs.writeFileSync(preload, `
    const {EventEmitter} = require('node:events');
    const assert = require('node:assert/strict');
    let initialized = false;
    require('node:https').request = (url, options, callback) => {
      assert.equal(url.origin, 'https://ege.fipi.ru');
      assert.notEqual(options.rejectUnauthorized, false);
      const request = new EventEmitter();
      request.end = body => queueMicrotask(() => {
        const response = new EventEmitter();
        response.statusCode = 200;
        response.headers = {};
        let payload;
        if (url.pathname === '/bank/index.php') {
          assert.equal(options.method, 'GET');
          response.headers['set-cookie'] = ['PHPSESSID=public-session; Path=/; Secure; HttpOnly'];
          payload = '<input type="hidden" name="csrftoken" value="public-form-token">';
          initialized = true;
        } else if (url.pathname === '/bank/questions.php') {
          const form = new URLSearchParams(body);
          const valid = initialized && options.headers.cookie === 'PHPSESSID=public-session'
            && form.get('csrftoken') === 'public-form-token';
          assert.equal(options.method, 'POST');
          assert.equal(form.get('proj'), 'CA9D848A31849ED149D382C32A7A2BE4');
          assert.equal(options.headers.origin, url.origin);
          assert.equal(new URL(options.headers.referer).pathname, '/bank/index.php');
          response.statusCode = valid ? 200 : 403;
          payload = '<body><input type="hidden" name="csrftoken" value="public-form-token"><div class="qblock" id="qABCDEF"><img src="../../docs/cell.png"></div><script>setQCount(1,1,100)</script></body>';
        } else {
          assert.equal(url.pathname, '/docs/cell.png');
          response.statusCode = ${failAsset ? 404 : 200};
          payload = 'source image bytes';
        }
        callback(response);
        response.emit('data', Buffer.from(payload));
        response.emit('end');
      });
      return request;
    };
  `);
  const result = spawnSync(process.execPath, ['--require', preload, 'scripts/fetch-oge.js', 'ege-biology'], {
    cwd: directory, encoding: 'utf8', windowsHide: true, timeout: 10000,
    env: { ...process.env, NODE_OPTIONS: '' }
  });
  assert.equal(result.status, failAsset ? 1 : 0, result.stderr);
  if (failAsset) assert.equal(fs.readFileSync(target, 'utf8'), 'previous snapshot');
  else {
    const snapshot = fs.readFileSync(target, 'utf8');
    assert.match(snapshot, /qABCDEF/);
    assert.ok(!snapshot.includes('public-form-token'));
    assert.equal(fs.readFileSync(path.join(directory, 'fipi-assets/ege-biology/docs/cell.png'), 'utf8'), 'source image bytes');
  }
});
