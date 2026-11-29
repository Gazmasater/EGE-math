const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readOgeCatalog } = require('./lib/oge-catalog');
const { ogeBank, ogePublicTaskId, ogeSourceTaskId, ogeTaskMatchesTopic, normalizeOgeSourceHtml } = require('../lib/oge-catalog');

test('Химия изолирует номера и ресурсы от других банков', () => {
  const section = 'oge-chemistry';
  const id = ogePublicTaskId('465498', section);
  assert.equal(id, 'OGECHEM465498');
  assert.notEqual(id, ogePublicTaskId('465498', 'oge-physics'));
  assert.equal(ogeSourceTaskId(id, section), '465498');
  const raw = '<body><div class="qblock" id="q465498"><p>H<sub>2</sub>SO<sub>4</sub></p><script>ShowPictureQ("docs/chemistry.png");</script></div></body>';
  const html = normalizeOgeSourceHtml(raw, section);
  assert.ok(html.includes('id="qOGECHEM465498"'));
  assert.ok(html.includes('/fipi/oge-chemistry/docs/chemistry.png'));
  assert.ok(html.includes('H<sub>2</sub>SO<sub>4</sub>'));
  assert.equal(normalizeOgeSourceHtml(html, section), html);
});

test('Полный снимок химии сохраняет все задания, общие условия и задания без КЭС', () => {
  const { tasks, pages } = readOgeCatalog(undefined, 'oge-chemistry');
  assert.equal(tasks.length, 2009);
  assert.equal(new Set(tasks.map(task => task.id)).size, 2009);
  assert.equal(pages.length, 21);
  assert.ok(tasks.every(task => task.id === 'OGECHEM' + task.sourceId));
  assert.equal(tasks.filter(task => ogeTaskMatchesTopic(task, 'practical', 'oge-chemistry')).length, 154);
  const unclassified = tasks.filter(task => ogeTaskMatchesTopic(task, 'unclassified', 'oge-chemistry'));
  assert.equal(unclassified.length, 1);
  assert.ok(ogeTaskMatchesTopic(unclassified[0], 'all', 'oge-chemistry'));
  const bank = ogeBank('oge-chemistry');
  assert.equal(bank.topics.length, 7);
  assert.equal(bank.topics.flatMap(group => group.children).length, 36);
});
