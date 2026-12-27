'use strict';

const fs = require('node:fs');
const path = require('node:path');
const directory = path.join(__dirname, '..', 'scripts', 'data', 'ege-biology-solutions');
const {biologyAnswerGuidance} = require('./ege-biology-guidance');
const individualGuidance = require('../scripts/data/ege-biology-solutions-guidance.json');
const hints = require('../scripts/data/ege-biology-hints.json');
const hintsByTask = new Map(hints.map(row => [row.id, row]));
const referenceLabels = {
  identical: 'Это задание на «Решу ЕГЭ»',
  'same-taxa-and-direction': 'Те же группы в том же порядке на «Решу ЕГЭ»',
  'same-taxa-reverse-direction': 'Те же группы в обратном порядке на «Решу ЕГЭ»',
  analogous: 'Похожее задание на «Решу ЕГЭ»'
};

function readBiologySolutions(names = fs.readdirSync(directory).filter(name => name.endsWith('.json')).sort()) {
  for (const name of names) {
    if (!/^[a-z0-9-]+\.json$/.test(name)) throw new Error('Неизвестный файл решений: ' + name);
  }
  return names.flatMap(name => JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')));
}

function selectedBiologySolutions(args) {
  const names = args.filter(arg => arg.startsWith('--file=')).map(arg => arg.slice('--file='.length));
  return names.length ? readBiologySolutions(names) : readBiologySolutions();
}

const guidanceByTask = new Map();
const comparisonByTask = new Map();
const literatureByTask = new Map();

function escapeText(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

for (const row of readBiologySolutions()) {
  const guidance = biologyAnswerGuidance(row.answerFormat, row.answer, individualGuidance[row.id]);
  guidanceByTask.set(row.id, {answer: row.answer, ...guidance});
  const comparisons = [row.reference, ...(row.additionalComparisons || [])].filter(Boolean);
  for (const {url, comparison} of comparisons) {
    if (!/^https:\/\/bio-ege\.sdamgia\.ru\/problem\?id=\d+$/.test(url) || !Object.hasOwn(referenceLabels, comparison)) {
      throw new Error('Проверьте ссылку для задания ' + row.id);
    }
  }
  if (comparisons.length) comparisonByTask.set(row.id, comparisons);
  if (row.sources !== undefined) {
    validateLiterature(row);
    literatureByTask.set(row.id, row.sources);
  }
}

for (const hint of hints) validateLiterature(hint);

function validateLiterature(row) {
  if (!Array.isArray(row.sources) || !row.sources.length) throw new Error('Пустой список литературы: ' + row.id);
  const links = new Set();
  for (const source of row.sources) {
    if (!source || typeof source.title !== 'string' || !source.title.trim() || typeof source.url !== 'string') {
      throw new Error('Неполное описание источника для ' + row.id);
    }
    const url = new URL(source.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.hostname === 'bio-ege.sdamgia.ru' || links.has(source.url)) {
      throw new Error('Проверьте адрес источника для ' + row.id);
    }
    links.add(source.url);
  }
}

for (const [id, text] of Object.entries(individualGuidance)) {
  if (!guidanceByTask.has(id) || typeof text !== 'string' || !text.trim()) {
    throw new Error('Проверьте индивидуальную рекомендацию для ' + id);
  }
}

function renderBiologyGuidance(taskId, publishedAnswer) {
  const guidance = guidanceByTask.get(taskId);
  if (!guidance || (publishedAnswer !== undefined && guidance.answer !== publishedAnswer)) return '';
  const example = guidance.sample ? `<p>В бланк № 1 впишите <strong class="biology-answer-sample">${escapeText(guidance.sample)}</strong>.</p>` : '';
  return `<div class="biology-answer-guidance"><strong>Как записать ответ на ЕГЭ</strong><p>${escapeText(guidance.text)}</p>${example}</div>`;
}

function renderBiologyHint(taskId) {
  const row = hintsByTask.get(taskId);
  if (!row) return '';
  const format = row.answerFormat === 'sequence'
    ? 'В бланк № 1 перенесите пять цифр подряд в выбранном порядке, без пробелов и запятых. Проверьте, что каждый номер от 1 до 5 встречается ровно один раз.'
    : 'В бланк № 1 впишите подряд номера только тех утверждений, которые подтверждают графики. Пробелы и запятые между цифрами не ставьте.';
  return `<details class="biology-answer-guidance biology-task-hint" id="hint-${escapeText(taskId)}">
    <summary>Подсказка к заданию</summary>
    <p>${escapeText(row.hint)}</p>
    <p><strong>${escapeText(row.question)}</strong></p>
    <p>${escapeText(row.explanation)}</p>
    <p><strong>Как записать ответ на ЕГЭ</strong></p>
    <p>${format}</p>
    ${renderLiterature(row.sources)}
  </details>`;
}

function renderBiologyReference(taskId) {
  const comparison = (comparisonByTask.get(taskId) || []).map(({url, comparison}) =>
    `<p><a href="${url}">${referenceLabels[comparison]}</a></p>`
  ).join('');
  return comparison + renderLiterature(literatureByTask.get(taskId));
}

function renderLiterature(literature) {
  if (!literature) return '';
  const items = literature.map(({url, title}) => `<li><a href="${escapeText(url)}">${escapeText(title)}</a></li>`).join('');
  return `<div class="biology-literature"><strong>Профильная литература</strong><ul>${items}</ul></div>`;
}

module.exports = {selectedBiologySolutions, renderBiologyGuidance, renderBiologyHint, renderBiologyReference};
