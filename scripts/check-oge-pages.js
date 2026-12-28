// Uses the same local Chrome/CDP approach as the existing page checks.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const { readOgeCatalog } = require('./lib/oge-catalog');
const { ogeBank, ogeTopicStats, ogeTaskMatchesTopic } = require('../lib/oge-catalog');
const section = process.argv[2] || 'oge';
const bank = ogeBank(section);

const origin = process.env.OGE_SITE_ORIGIN || 'http://127.0.0.1:8877';
const output = path.resolve(process.env.OGE_BROWSER_REPORT || `storage/${section}-browser`);
const chrome = process.env.CHROME_BIN || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/opt/google/chrome/chrome');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'oge-browser-'));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const processChrome = spawn(chrome, ['--headless=new', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
let launchError;
processChrome.on('error', error => { launchError = error; });
let socket;

async function main() {
  fs.mkdirSync(output, { recursive: true });
  let port;
  for (let i = 0; i < 100; i++) {
    if (launchError) throw launchError;
    try { port = Number(fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch {}
    if (port) break;
    await delay(100);
  }
  assert.ok(port, 'Chrome не запустился');
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  const pending = new Map();
  let counter = 0;
  socket.onmessage = event => {
    const data = JSON.parse(event.data);
    if (pending.has(data.id)) { const [resolve, reject] = pending.get(data.id); pending.delete(data.id); data.error ? reject(new Error(JSON.stringify(data.error))) : resolve(data.result); }
  };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++counter;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Chrome timeout: ${method}`)); }, 30000);
    pending.set(id, [result => { clearTimeout(timer); resolve(result); }, error => { clearTimeout(timer); reject(error); }]);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const response = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  };
  await call('Page.enable'); await call('Network.enable');
  await call('Network.setBlockedURLs', { urls: ['*mc.yandex*', '*challenges.cloudflare*', '*an.yandex*', '*yandex.ru/ads/system/*'] });
  const waitForPage = async url => {
    let ready = false;
    for (let i = 0; i < 150; i++) {
      ready = await evaluate(`location.href.split('#')[0] === ${JSON.stringify(url)} && document.readyState === 'complete'`);
      if (ready) break;
      await delay(100);
    }
    assert.ok(ready, `Страница не загрузилась: ${url}`);
    await evaluate(`Promise.all(Array.from(document.images, image => { image.loading = 'eager'; return image.decode().catch(() => false); }))`);
    await evaluate('document.fonts.ready.then(() => true)');
  };
  const navigate = async url => { await call('Page.navigate', { url: origin + url }); await waitForPage(origin + url); };
  const screenshot = async name => {
    const result = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(output, name), Buffer.from(result.data, 'base64'));
  };
  const { tasks } = readOgeCatalog(undefined, section);
  const stats = ogeTopicStats(tasks, section);
  const picture = tasks.find(task => task.fragment.includes('class="fipi-picture"'));
  const shared = tasks.find(task => ogeTaskMatchesTopic(task, 'practical', section));
  const sampleTopic = bank.topics.flatMap(group => group.children.map(([code]) => code)).find(code => stats.counts[code] > 12);
  const lastPage = Math.ceil(tasks.length / 12);
  // Use real topics with both formats and a second page of long-answer tasks.
  const partTopic = { oge: '3.1', 'oge-physics': '1.19', 'oge-chemistry': '1.6',
    'oge-informatics': '3', 'ege-biology': '1.3' }[section];
  const sample = partTopic ? tasks.filter(task => ogeTaskMatchesTopic(task, partTopic, section)) : [];
  const longAnswers = sample.filter(task => task.answerType === 'Развернутый ответ');
  const topicPath = part => bank.path + '?part=' + part + '&topic=' + partTopic;
  if (bank.hasParts) assert.ok(longAnswers.length > 12 && sample.length > longAnswers.length);
  const report = { pages: [], interactions: [], noJavaScript: [], errors: [] };
  const answerTypes = [...new Set(tasks.map(task => task.answerType))];
  const representatives = answerTypes.map(type => tasks.find(task => task.answerType === type));
  if (section === 'ege-informatics') for (const id of ['EGEINFF126F9','EGEINF0AB846','EGEINFF738F0']) representatives.push(tasks.find(task => task.id === id));
  if (section === 'ege-biology') {
    // Cover each official topic, matching tables, shared illustrations and missing KES.
    for (const group of bank.topics) for (const [code] of group.children) {
      const task = tasks.find(task => ogeTaskMatchesTopic(task, code, section));
      if (task) representatives.push(task);
    }
    for (const id of ['EGEBIO400046', 'EGEBIO6D7F49', 'EGEBIO3F0668']) representatives.push(tasks.find(task => task.id === id));
    representatives.push(tasks.find(task => ogeTaskMatchesTopic(task, 'unclassified', section)));
  }
  if (section.endsWith('-informatics')) {
    // Cover every populated KES topic and both archive formats, including code tables.
    for (const group of bank.topics) for (const [code] of group.children) {
      const task = tasks.find(task => ogeTaskMatchesTopic(task, code, section));
      if (task) representatives.push(task);
    }
    for (const extension of ['zip', 'rar']) {
      const task = tasks.find(task => task.fragment.includes('class="fipi-attachment"') && task.fragment.includes(`.${extension}"`));
      if (task) representatives.push(task);
    }
  }
  const typePaths = (bank.types || []).flatMap(type => {
    const sample = tasks.find(task => ogeTaskMatchesTopic(task, type.code, section));
    return sample ? [`${bank.path}?topic=${type.code}`, `/tasks/${sample.id}`] : [];
  });
  const paths = [...new Set([bank.path, `${bank.path}?topic=all`, `${bank.path}?topic=${sampleTopic}&page=2`, `${bank.path}?topic=all&page=${lastPage}`, ...(shared ? [`${bank.path}?topic=practical`, `/tasks/${shared.id}`] : []), `${bank.path}?topic=all&q=${tasks[0].sourceId}`, `/tasks/${picture.id}`, ...representatives.filter(Boolean).map(task => `/tasks/${task.id}`), ...typePaths])];
  for (const width of [1280, 390]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const url of paths) {
      await navigate(url);
      const info = await evaluate(`({ title: document.title, width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        h1: document.querySelectorAll('h1').length, tasks: document.querySelectorAll('.qblock[id]').length,
        controls: document.querySelectorAll('.solution-controls').length, images: Array.from(document.images).filter(image => image.src.includes(${JSON.stringify(bank.assetPrefix)})).length,
        broken: Array.from(document.images).filter(image => image.src.includes(${JSON.stringify(bank.assetPrefix)}) && !image.naturalWidth).map(image => image.src),
        clipped: Array.from(document.querySelectorAll('.qblock[id]')).flatMap(task => {
          const bounds = task.getBoundingClientRect();
          return Array.from(task.querySelectorAll('form, p, input[type="text"], select, .fipi-picture')).filter(element => {
            const rect = element.getBoundingClientRect();
            // Wide source data tables scroll locally, so every column stays accessible.
            const table = element.closest('table');
            if (table && getComputedStyle(table).overflowX === 'auto') return false;
            return rect.width > 0 && (rect.right > bounds.right + 1 || rect.left < bounds.left - 1 || element.scrollWidth > element.clientWidth + 1);
          }).map(element => ({ task: task.id, tag: element.tagName, width: element.clientWidth, scrollWidth: element.scrollWidth }));
        }),
        hiddenCondition: Array.from(document.querySelectorAll('.qblock .cell_0 p')).filter(p => p.textContent.trim() && !p.checkVisibility()).map(p => p.textContent.trim()),
        hidden: document.documentElement.classList.contains('page-loading') })`);
      if (info.h1 !== 1 || info.hidden || info.tasks !== info.controls || info.scrollWidth > width + 1 || info.broken.length || info.clipped.length || info.hiddenCondition.length) report.errors.push({ url, width, info });
      report.pages.push({ url, width, ...info });
      if (url === bank.path || url === `/tasks/${picture.id}` || (shared && url === `/tasks/${shared.id}`) || ((section.endsWith('-informatics') || section === 'ege-biology') && url.startsWith('/tasks/'))) {
        if (url.startsWith('/tasks/')) await evaluate(`(() => {
          const header = document.querySelector('.local-header');
          const offset = getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().height + 12 : 12;
          window.scrollTo(0, document.querySelector('.qblock[id]').getBoundingClientRect().top + window.scrollY - offset);
        })()`);
        await screenshot(`${url === bank.path ? 'hub' : url.slice(7)}-${width}.png`);
      }
    }
    await navigate(bank.path + '?topic=all');
    await evaluate(`document.querySelector('.oge-pager a[rel="next"]').click()`);
    await waitForPage(origin + bank.path + '?topic=all&page=2');
    assert.equal(await evaluate('document.querySelectorAll(".qblock[id]").length'), 12);
    report.interactions.push({ width, action: 'next-page', passed: true });
    await evaluate(`document.querySelector('#oge-query').value = ${JSON.stringify(tasks[0].sourceId)}; document.querySelector('#oge-query').form.requestSubmit()`);
    await waitForPage(origin + `${bank.path}?topic=all&q=${tasks[0].sourceId}`);
    assert.equal(await evaluate('document.querySelectorAll(".qblock[id]").length'), 1);
    report.interactions.push({ width, action: 'search', passed: true });
    const solutionResponse = await fetch(origin + '/api/solutions/' + tasks[0].id);
    assert.ok([200, 404].includes(solutionResponse.status), 'Ответ API решений');
    const published = solutionResponse.ok ? await solutionResponse.json() : null;
    if (published) assert.equal(published.taskId, tasks[0].id);
    await evaluate('document.querySelector(".solution-button").click()');
    const resultCheck = published
      ? 'document.querySelector(".solution-controls")?.dataset.loaded === "true" && document.querySelector(".solution-modal")?.checkVisibility()'
      : 'document.querySelector(".solution-result")?.textContent.includes("Решение ещё не опубликовано.")';
    let displayed = false;
    for (let i = 0; i < 50; i++) {
      displayed = await evaluate(resultCheck);
      if (displayed) break;
      await delay(100);
    }
    assert.ok(displayed, 'Отображение ответа соответствует состоянию публикации');
    if (published) {
      if (section === 'ege-biology') {
        assert.ok(await evaluate('document.querySelector(".solution-modal-body .biology-answer-guidance")?.checkVisibility()'), 'Подсказка видна в решении');
      }
      const links = [...published.solutionHtml.matchAll(/href="([^"]+)"/g)].map(match => match[1].replace(/&amp;/g, '&'));
      const visibleLinks = await evaluate('Array.from(document.querySelectorAll(".solution-modal-body a[href]"), a => a.getAttribute("href"))');
      for (const link of links) assert.ok(visibleLinks.includes(link), link);
      await evaluate('document.querySelector(".solution-modal-close").click()');
    }
    report.interactions.push({ width, action: published ? 'published-solution' : 'unpublished-solution', passed: true });
    if (bank.hasParts) {
      await navigate(bank.path);
      await evaluate(`document.querySelector('.exam-parts a[href$="part=2"]').click()`);
      await waitForPage(origin + bank.path + '?part=2');
      assert.ok(await evaluate(`(() => {
        const tabs = [...document.querySelectorAll('.exam-parts > *')];
        const topic = document.querySelector('.oge-topic-switcher > summary');
        const jump = document.querySelector('.exam-jump');
        return tabs.length === 3 && tabs.every(tab => tab.scrollWidth <= tab.clientWidth + 1)
          && tabs[2].getAttribute('aria-current') === 'true'
          && topic.getBoundingClientRect().right < jump.getBoundingClientRect().left;
      })()`), 'Выбор второй части и доступ к меню тем');
      await screenshot('part-2-' + width + '.png');
      await evaluate(`(() => {
        document.querySelector('.oge-topic-switcher > summary').click();
        const link = document.querySelector('.math-topic-children a[href$="topic=${partTopic}"]');
        link.closest('details').open = true;
        link.click();
      })()`);
      await waitForPage(origin + topicPath('2'));
      assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.exam-parts strong'), el => Number(el.textContent))`),
        [sample.length, sample.length - longAnswers.length, longAnswers.length]);
      const last = longAnswers[11];
      if ((await fetch(origin + '/api/solutions/' + last.id)).ok) {
        await evaluate(`document.querySelectorAll('.solution-button')[11].click()`);
        for (let i = 0; i < 50 && !await evaluate('!!document.querySelector(".solution-modal .task-next-action")'); i++) await delay(100);
        const nextHref = await evaluate(`document.querySelector('.solution-modal .task-next-action').getAttribute('href')`);
        assert.equal(nextHref, topicPath('2') + '&page=2#q' + longAnswers[12].id);
        await evaluate(`document.querySelector('.solution-modal .task-next-action').click()`);
      } else {
        await evaluate(`document.querySelector('.oge-pager [rel="next"]').click()`);
      }
      await waitForPage(origin + topicPath('2') + '&page=2');
      assert.equal(await evaluate(`document.querySelector('.qblock[id]').id`), 'q' + longAnswers[12].id);
      await evaluate(`document.querySelector('.exam-parts a[href*="part=1"]').click()`);
      await waitForPage(origin + topicPath('1'));
      const firstPartId = await evaluate(`document.querySelector('.qblock[id]').id.slice(1)`);
      await evaluate(`document.querySelector('#oge-query').value = ${JSON.stringify(firstPartId)}; document.querySelector('#oge-query').form.requestSubmit()`);
      await waitForPage(origin + topicPath('1') + '&q=' + firstPartId);
      assert.equal(await evaluate('document.querySelectorAll(".qblock[id]").length'), 1);
      assert.ok(await evaluate(`!!document.querySelector('.exam-parts > [aria-disabled="true"]')`));
      await evaluate(`document.querySelector('.exam-parts a').click()`);
      await waitForPage(origin + bank.path + '?topic=' + partTopic + '&q=' + firstPartId);
      assert.equal(await evaluate(`document.querySelector('.qblock[id]').id`), 'q' + firstPartId);
      report.interactions.push({width, action: 'exam-parts-topic-page-search', passed: true});
    }
    if (section === 'ege-biology') {
      const hints = require('./data/ege-biology-hints.json');
      for (const format of ['sequence', 'choice']) {
        const sample = hints.find(row => row.answerFormat === format);
        if (!sample) continue;
        await navigate('/tasks/' + sample.id);
        const opened = await evaluate(`(() => {
          const hint = document.querySelector('.solution-controls .biology-task-hint');
          const button = document.querySelector('.answer-panel .answer-button');
          const status = document.querySelector('.answer-panel .task-status');
          if (!hint || !button || !status || button.getAttribute('aria-controls') !== hint.id) return false;
          if (status.getBoundingClientRect().left + status.scrollWidth > button.getBoundingClientRect().left) return false;
          button.click();
          return hint.open && hint.querySelector('p').checkVisibility() && !document.querySelector('.solution-button')
            && hint.scrollWidth <= hint.clientWidth + 1;
        })()`);
        assert.ok(opened, 'Подсказка открывается без наложения кнопки на статус ' + sample.id);
        report.interactions.push({ width, action: 'study-hint-' + format, passed: true });
      }
    }
    await call('Emulation.setScriptExecutionDisabled', { value: true });
    const attachment = tasks.find(task => task.fragment.includes('class="fipi-attachment"'));
    for (const url of [bank.path + (shared ? '?topic=practical' : '?topic=all'), `/tasks/${shared?.id || picture.id}`, ...(attachment ? [`/tasks/${attachment.id}`] : []), ...(bank.hasParts ? [topicPath('2')] : [])]) {
      await navigate(url);
      const info = await evaluate(`({ tasks: document.querySelectorAll('.qblock[id]').length,
        shared: document.querySelectorAll('.oge-shared-condition').length,
        visible: Array.from(document.querySelectorAll('.qblock[id]')).every(task => task.getBoundingClientRect().height > 0 && getComputedStyle(task).visibility !== 'hidden'),
        broken: Array.from(document.images).filter(image => image.src.includes(${JSON.stringify(bank.assetPrefix)}) && !image.naturalWidth).length })`);
      if (url.includes('?part=2')) {
        assert.equal(info.tasks, 12);
        assert.equal(await evaluate('document.querySelector(".exam-parts [aria-current] strong").textContent'), String(longAnswers.length));
      }
      const sharedExpected = url.includes('topic=practical') || url === `/tasks/${shared?.id}`;
      assert.ok(info.visible && (!sharedExpected || info.shared === info.tasks) && info.broken === 0, `${url}: условие и рисунки без JavaScript`);
      if (attachment && url === `/tasks/${attachment.id}`) {
        const href = await evaluate('document.querySelector(".fipi-attachment")?.href');
        assert.ok(href?.startsWith(bank.origin + '/docs/'), 'Архив доступен без JavaScript');
      }
      report.noJavaScript.push({ width, url, ...info });
    }
    await call('Emulation.setScriptExecutionDisabled', { value: false });
    const interactions = report.interactions.filter(item => item.width === width).length;
    console.log(`width=${width} pages=${paths.length} interactions=${interactions} noJavaScript=${report.noJavaScript.filter(item => item.width === width).length}`);
  }
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  assert.deepEqual(report.errors, []);
  console.log(JSON.stringify({ pages: report.pages.length, interactions: report.interactions.length, noJavaScript: report.noJavaScript.length, errors: 0, artifacts: output }));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  socket?.close();
  // Preserve the isolated profile with the report; no shared browser data is touched.
  if (processChrome.exitCode === null) {
    const stopped = new Promise(resolve => processChrome.once('exit', resolve));
    processChrome.kill();
    await stopped;
  }
});
