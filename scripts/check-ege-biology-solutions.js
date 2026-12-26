'use strict';

const assert = require('node:assert/strict');
const {selectedBiologySolutions, renderBiologyGuidance, renderBiologyReference} = require('../lib/ege-biology-solutions');

const origin = process.env.OGE_SITE_ORIGIN || 'http://127.0.0.1:8877';

async function get(pathname) {
  const response = await fetch(origin + pathname, {signal: AbortSignal.timeout(30000)});
  assert.equal(response.status, 200, pathname);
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

async function main() {
  const rows = selectedBiologySolutions(process.argv.slice(2));
  const queue = rows.values();
  await Promise.all(Array.from({length: 4}, () => checkRows(queue)));
  console.log('Проверены ответы, разборы и ссылки в API и на страницах заданий: ' + rows.length);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
