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

test('Все 2009 заданий химии имеют ровно один из 23 типов основного каталога', () => {
  const section = 'oge-chemistry';
  const {tasks} = readOgeCatalog(undefined, section);
  const {types} = ogeBank(section);
  const counts = Array(types.length).fill(0);
  assert.deepEqual(types.map(type => type.code), Array.from({length: 23}, (_, i) => `type.${i + 1}`));
  for (const task of tasks) {
    const matches = types.filter(type => ogeTaskMatchesTopic(task, type.code, section));
    assert.equal(matches.length, 1, task.id);
    counts[types.indexOf(matches[0])]++;
  }
  assert.deepEqual(counts, [74, 75, 75, 75, 75, 172, 76, 75, 79, 86, 77, 99, 92, 78, 75, 74, 87, 77, 77, 105, 77, 155, 74]);

  const examples = {
    OGECHEM21B54C: 2, OGECHEM7675B9: 9, OGECHEMCBF37E: 14,
    OGECHEM3AE64D: 13, OGECHEM65897C: 19, OGECHEM47D148: 16,
    OGECHEMB7044F: 15, OGECHEM5211BD: 20, OGECHEM6FF2DA: 18, OGECHEME82C5E: 19,
  };
  for (const [id, number] of Object.entries(examples)) {
    assert.ok(ogeTaskMatchesTopic(tasks.find(t => t.id === id), `type.${number}`, section), id);
  }
});
