const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readOgeCatalog } = require('./lib/oge-catalog');
const { ogeBank, ogePublicTaskId, ogeSourceTaskId, ogeTaskMatchesTopic, normalizeOgeSourceHtml, ogeTaskPart, ogeCataloguePath, ogeTaskNavigation } = require('../lib/oge-catalog');
const officialTopics = require('../data-sources/ege-biology/topics.json');
const { renderStudyRequest, validateStudyLead } = require('../lib/study-leads');

const section = 'ege-biology';

test('Обращение из каталога биологии сохраняет выбранный предмет', () => {
  assert.match(renderStudyRequest('ЕГЭ', 'биология'), /value="биология" selected/);
  const form = new URLSearchParams({ name: 'Ученик', contact: 'student@example.test', exam: 'ЕГЭ', subject: 'биология', message: 'Вопрос по генетике', consent: 'yes' });
  const result = validateStudyLead(form);
  assert.equal(result.error, undefined);
  assert.equal(result.lead.subject, 'биология');
});

test('Биология использует банк ЕГЭ и отдельные номера и рисунки', () => {
  const bank = ogeBank(section);
  assert.equal(bank.project, 'CA9D848A31849ED149D382C32A7A2BE4');
  assert.equal(bank.origin, 'https://ege.fipi.ru');
  assert.equal(bank.exam, 'ЕГЭ');
  assert.equal(ogePublicTaskId('465498', section), 'EGEBIO465498');
  assert.equal(ogeSourceTaskId('EGEBIO465498', section), '465498');
  const raw = '<body><div class="qblock" id="q465498"><p>ДНК: 5′–ААЦ–3′</p><script>ShowPictureQ("docs/cell.png");</script></div><div id="i465498"></div></body>';
  const html = normalizeOgeSourceHtml(raw, section);
  assert.ok(html.includes('id="qEGEBIO465498"'));
  assert.ok(html.includes('id="iEGEBIO465498"'));
  assert.ok(html.includes('/fipi/ege-biology/docs/cell.png'));
  assert.ok(html.includes('ДНК: 5′–ААЦ–3′'));
  assert.equal(normalizeOgeSourceHtml(html, section), html);
});

test('Краткие названия биологии сохраняют полный официальный набор кодов КЭС', () => {
  const bank = ogeBank(section);
  assert.equal(bank.topics.length, 7);
  assert.equal(bank.topics.flatMap(group => group.children).length, 39);
  for (const [index, group] of bank.topics.entries()) {
    assert.equal(group.name, officialTopics[index].name);
    assert.equal(group.code, officialTopics[index].code);
    assert.deepEqual(group.children.map(([code]) => code), officialTopics[index].children.map(([code]) => code));
    assert.ok(group.children.every(([, name]) => name.length > 0 && name.length < 100));
  }
});

test('Снимок биологии сохраняет общие схемы, шесть форматов ответа и вопросы без КЭС', () => {
  const { tasks, pages, assets } = readOgeCatalog(undefined, section);
  assert.equal(tasks.length, 2106);
  assert.equal(new Set(tasks.map(task => task.id)).size, 2106);
  assert.equal(pages.length, 22);
  assert.equal(assets.size, 670);
  assert.ok(tasks.every(task => task.id === 'EGEBIO' + task.sourceId));
  assert.equal(new Set(tasks.map(task => task.answerType)).size, 6);
  assert.equal(tasks.filter(task => ogeTaskMatchesTopic(task, 'practical', section)).length, 233);
  const unclassified = tasks.filter(task => ogeTaskMatchesTopic(task, 'unclassified', section));
  assert.equal(unclassified.length, 6);
  assert.ok(unclassified.every(task => ogeTaskMatchesTopic(task, 'all', section)));
  const shared = id => tasks.find(task => task.id === id).fragment.match(/<section class="oge-shared-condition"[\s\S]*?<\/section>/)?.[0];
  assert.ok(shared('EGEBIO7E14CF')?.includes('<img'));
  assert.equal(shared('EGEBIO7E14CF'), shared('EGEBIO66CD1D'));
  assert.notEqual(shared('EGEBIO7E14CF'), shared('EGEBIO19E999'));
});

test('Обе части ЕГЭ по биологии покрывают банк и сохраняют порядок при переходе между страницами', () => {
  const {tasks} = readOgeCatalog(undefined, section);
  const first = tasks.filter(task => ogeTaskPart(task) === '1');
  const second = tasks.filter(task => ogeTaskPart(task) === '2');
  assert.equal(first.length, 1618);
  assert.equal(second.length, 488);
  assert.equal(new Set([...first, ...second].map(task => task.id)).size, tasks.length);
  assert.deepEqual([...new Set(second.map(task => task.answerType))], ['Развернутый ответ']);
  assert.ok(first.every(task => task.answerType && task.answerType !== 'Развернутый ответ'));
  assert.equal(ogeCataloguePath({section, part: '2', topic: 'all'}), '/ege-biology?part=2');
  assert.equal(ogeCataloguePath({section: 'ege-informatics', part: '2', topic: 'all'}), '/ege-informatics?topic=all');
  const sample = second.filter(task => ogeTaskMatchesTopic(task, '1.3', section));
  assert.equal(sample.length, 45);
  const links = ogeTaskNavigation(sample, {section, part: '2', topic: '1.3'});
  assert.equal(links[sample[11].id].href, '/ege-biology?part=2&topic=1.3&page=2#q' + sample[12].id);
});
