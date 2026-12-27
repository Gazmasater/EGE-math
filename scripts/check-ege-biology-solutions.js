'use strict';

const assert = require('node:assert/strict');
const {selectedBiologySolutions, renderBiologyGuidance, renderBiologyHint, renderBiologyReference} = require('../lib/ege-biology-solutions');
const hints = require('./data/ege-biology-hints.json');

const origin = process.env.OGE_SITE_ORIGIN || 'http://127.0.0.1:8877';

async function get(pathname, expectedStatus = 200) {
  const response = await fetch(origin + pathname, {signal: AbortSignal.timeout(30000)});
  assert.equal(response.status, expectedStatus, pathname);
  return response;
}

async function checkRows(rows) {
  for (const {id, answer, solution} of rows) {
    const data = await (await get('/api/solutions/' + id)).json();
    assert.equal(data.taskId, id);
    assert.equal(data.answer, answer, id);
    assert.equal(data.solution, solution, id);
    const page = await (await get('/tasks/' + id)).text();
    assert.ok(page.includes('id="solution-' + id + '"'), id);
    assert.ok(page.includes(data.solutionHtml), id);
    const guidance = renderBiologyGuidance(id, answer);
    assert.ok(guidance && data.solutionHtml.includes(guidance), id);
    const references = renderBiologyReference(id);
    if (references) assert.ok(data.solutionHtml.includes(references), id);
  }
}

async function checkHints() {
  for (const {id} of hints) {
    const hint = renderBiologyHint(id);
    assert.ok(hint, id);
    await (await get('/api/solutions/' + id, 404)).text();
    for (const path of ['/tasks/' + id, '/ege-biology?topic=all&q=' + id]) {
      const page = await (await get(path)).text();
      assert.equal(page.split(hint).length, 2, path);
      assert.ok(!page.includes('id="solution-' + id + '"'), path);
    }
  }
  console.log('Проверены подсказки в каталоге и на страницах заданий: ' + hints.length);
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.some(arg => arg.startsWith('--file='))) await checkHints();
  const rows = selectedBiologySolutions(args);
  const queue = rows.values();
  await Promise.all(Array.from({length: 4}, () => checkRows(queue)));
  console.log('Проверены ответы, разборы и ссылки в API и на страницах заданий: ' + rows.length);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
