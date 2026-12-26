'use strict';

const fs = require('node:fs');
const path = require('node:path');
const directory = path.join(__dirname, '..', 'scripts', 'data', 'ege-biology-solutions');
const referenceLabels = {
  identical: 'Это задание на «Решу ЕГЭ»',
  'same-taxa-and-direction': 'Те же группы в том же порядке на «Решу ЕГЭ»',
  'same-taxa-reverse-direction': 'Те же группы в обратном порядке на «Решу ЕГЭ»',
  analogous: 'Похожее задание на «Решу ЕГЭ»'
};

function readBiologySolutions() {
  return fs.readdirSync(directory).filter(name => name.endsWith('.json')).sort()
    .flatMap(name => JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')));
}

const sources = new Map();
for (const row of readBiologySolutions()) {
  if (!row.reference) continue;
  const {url, comparison} = row.reference;
  if (!/^https:\/\/bio-ege\.sdamgia\.ru\/problem\?id=\d+$/.test(url) || !Object.hasOwn(referenceLabels, comparison)) {
    throw new Error('Проверьте ссылку для задания ' + row.id);
  }
  sources.set(row.id, {url, label: referenceLabels[comparison]});
}

function renderBiologyReference(taskId) {
  const source = sources.get(taskId);
  return source ? `<p><a href="${source.url}">${source.label}</a></p>` : '';
}

module.exports = {readBiologySolutions, renderBiologyReference};
