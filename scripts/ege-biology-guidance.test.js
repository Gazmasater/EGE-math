const { test } = require('node:test');
const assert = require('node:assert/strict');
const { renderBiologyGuidance, renderBiologyHint } = require('../lib/ege-biology-solutions');
const studyHints = require('./data/ege-biology-hints.json');

function guidanceHtml(id) {
  const html = renderBiologyGuidance('EGEBIO' + id);
  assert.match(html, /<[a-z][^>]*>/i);
  assert.match(visibleText(html), /Как записать ответ на ЕГЭ/u);
  return html;
}

function visibleText(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/gu, ' ').trim();
}

const withoutSeparators = /слитно|подряд|без пробел|без разделител|по одной цифре в/u;
const shortAnswers = [
  { format: 'знак разности и минимумы', id: '6E40B1', answer: '13', hints: [/минимум/u, withoutSeparators] },
  { format: 'общая тенденция', id: '7C316C', answer: '25', hints: [/в целом/u, withoutSeparators] },
  { format: 'сравнение столбцов', id: 'C12CF9', answer: '25', hints: [/столбц/u, withoutSeparators] },
  { format: 'сравнение максимумов', id: 'CE7B17', answer: '13', hints: [/максимум/u, /разбор/u, withoutSeparators] },
  { format: 'выбор двух ответов', id: '7E0A0D', answer: '25', hints: [/дв[аеиу]|\b2\b/u, /цифр|номер/u, withoutSeparators] },
  { format: 'выбор трёх ответов', id: '0A024B', answer: '134', hints: [/тр[иёе]|\b3\b/u, /цифр|номер/u, withoutSeparators] },
  { format: 'соответствие', id: 'C0268B', answer: '314324', hints: [/букв|А\s*[,–—-]?\s*Б/iu, /поряд|очер[её]д|слева направо/u] },
  { format: 'последовательность', id: 'FF644F', answer: '623451', hints: [/поряд|последовательн|очер[её]д/u] },
  { format: 'таблица с пропусками', id: '400046', answer: '147', hints: [/ячейк|пропуск|таблиц/u, /букв|А\s*[,–—-]?\s*Б/iu] },
  { format: 'целое число', id: '40AD4B', answer: '18', hints: [/числ|чисел|цифр/u] },
  { format: 'десятичное число', id: '9FCE1D', answer: '0,5', hints: [/числ|чисел|дроб|запят/u] },
  { format: 'термин', id: '79DB45', answer: 'гибридологический', hints: [/термин|слов/u] },
  { format: 'один из допустимых синонимов', id: '1BB8F6', answer: 'наблюдение', hints: [/описание/u, /один|одно|любое из/u] },
  { format: 'изменения двух величин', id: '6A5944', answer: '21', hints: [/столбц|перв[а-я]* величин/u, /поряд|очер[её]д|слева направо/u] },
  { format: 'термин из двух слов', id: 'CBF502', answer: 'обменвеществ', hints: [/обмен веществ/u, withoutSeparators] }
];

for (const { format, id, answer, hints } of shortAnswers) {
  test('В подсказке для задания ' + id + ' указан образец записи (' + format + ')', () => {
    const html = guidanceHtml(id);
    const samples = [...html.matchAll(/<([a-z][\w-]*)\b[^>]*\bclass=["'][^"']*\bbiology-answer-sample\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi)];
    assert.deepEqual(samples.map(match => visibleText(match[2]).toLocaleLowerCase('ru')), [answer]);
    const instructions = visibleText(html.replace(samples[0][0], '')).toLocaleLowerCase('ru');
    for (const hint of hints) assert.match(instructions, hint);
  });
}

test('Для родословной 7E6648 разобраны два возможных генотипа мужчины 6', () => {
  const text = visibleText(guidanceHtml('7E6648'));
  assert.match(text, /генотип/iu);
  assert.match(text, /\b6\b/u);
  assert.match(text, /50\s*%|половин/iu);
  assert.match(text, /100\s*%|все дети/iu);
});

test('Для неизвестного задания подсказка отсутствует', () => {
  assert.equal(renderBiologyGuidance('EGEBIO000000'), '');
  assert.equal(renderBiologyHint('EGEBIO000000'), '');
});

test('Подсказки к условиям отделены от решений и образцов ответа', () => {
  for (const { id } of shortAnswers) assert.equal(renderBiologyHint('EGEBIO' + id), '');
  for (const { id, answerFormat } of studyHints) {
    const html = renderBiologyHint(id);
    assert.ok(html.includes('id="hint-' + id + '"'));
    assert.match(html, /<summary>Подсказка к заданию<\/summary>/u);
    assert.match(html, /Как записать ответ на ЕГЭ/u);
    assert.match(html, answerFormat === 'sequence' ? /каждый номер от 1 до 5/u : /подтверждают графики/u);
    assert.doesNotMatch(html, /biology-answer-sample/u);
    assert.equal(renderBiologyGuidance(id), '');
  }
});

test('У каждой подсказки есть свой вопрос, объяснение и ссылки на литературу', () => {
  const questions = new Set();
  for (const { id, question, explanation, sources } of studyHints) {
    const html = renderBiologyHint(id);
    const text = visibleText(html);
    assert.ok(!questions.has(question), id);
    questions.add(question);
    assert.ok(text.includes(question) && text.includes(explanation), id);
    assert.match(text, /Профильная литература/u);
    assert.ok(sources.length > 0, id);
    for (const {url, title} of sources) {
      assert.ok(html.includes('href="' + url + '"') && text.includes(title), id);
    }
  }
});

test('После редакторской замены ответа прежний образец для бланка скрыт', () => {
  assert.equal(renderBiologyGuidance('EGEBIO7E0A0D', 'новая редакция'), '');
});
