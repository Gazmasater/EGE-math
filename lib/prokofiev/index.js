'use strict';

const pages = require('./pages');
const parabola = require('./parabola');
const examples = require('./examples');
const sections = [...require('./chapter-1'), ...require('./chapter-2'), ...require('./chapter-3'), ...require('./chapter-4'), ...require('./chapter-5')];
const coursePath = '/parameters/kurs/prokofiev';
const pdfPath = coursePath + '/resheniya.pdf';
const filename = 'prokofiev-resheniya.pdf';
const title = 'Решения упражнений из книги А. А. Прокофьева';
const description = 'Самостоятельные упражнения из пособия «Задачи с параметрами». Исходная нумерация, вывод ответов и проверка особых значений.';
const sourcePdf = 'https://cmiso.ru/wp-content/uploads/2017/09/zadachi-s-parametrami_Prokofiev.pdf';
const anchor = number => 'n-' + number.replaceAll('.', '-');
const items = sections.flatMap(s => s.exercises.map(([n, name]) => ({name: n + '. ' + name, path: coursePath + '#' + anchor(n)})));

function renderCourse(math, print) {
  const sourceLink = page => '<a href="' + sourcePdf + '#page=' + page + '">с. ' + page + '</a>';
  const entries = sections.map(s => {
    const [examplePage, exampleTitle, analysis] = examples[s.section];
    const exercises = s.exercises.map(([n, name, steps, figures]) =>
      `<article id="${anchor(n)}"><h3>№ ${n}. ${name}</h3><div class="pc-ref">Условие в книге, ${sourceLink(pages.get(n))}</div>${steps.map(step => '<p>' + math(step) + '</p>').join('')}${figures ? '<div class="pc-plots">' + figures.map(f => parabola(f, math)).join('') + '</div>' : ''}</article>`).join('');
    return `<section class="pc-panel pc-chapter" id="${anchor(s.section)}"><h2>§ ${s.section}. ${s.title}</h2><aside class="pc-method"><h3>Разбор примера. ${exampleTitle}</h3><div class="pc-ref">Пример 1 из этого параграфа, ${sourceLink(examplePage)}</div><p>${math(analysis)}</p></aside>
      <p>Самостоятельные упражнения начинаются на ${sourceLink(s.page)}.</p>${exercises}
      ${print ? '' : '<a class="pc-return" href="#oglavlenie">К оглавлению ↑</a>'}</section>`;
  }).join('');
  return `<div class="pc-book pc-supplement"><section class="pc-panel pc-cover"><h1>${title}</h1>
    <p class="pc-subtitle">Задачи с параметрами · МИЭТ, 2004</p>
    <p>В каждом из ${sections.length} параграфов сначала разберите пример из книги, затем переходите к самостоятельным упражнениям. Здесь собраны все ${items.length} пронумерованных упражнений. У каждого есть ссылка на страницу с условием. Расхождения с книжными ответами поясняются в соответствующих решениях.</p>
    ${print ? '' : `<p class="pc-actions"><a class="pc-download" href="${pdfPath}" download>Скачать решения в PDF</a><a href="/parameters/kurs#primery">Разбор примеров из книги</a><a href="/parameters/kurs#nepreryvnost">№ 5.1.17. Непрерывность</a></p>`}
    <nav id="oglavlenie" aria-label="Оглавление решений"><h2>Разобранные упражнения</h2><ul>
    ${sections.map(s => `<li><a href="#${anchor(s.section)}">§ ${s.section}. ${s.title}</a></li>`).join('')}
    </ul></nav></section>${entries}</div>`;
}

module.exports = {title, description, coursePath, pdfPath, filename, items, renderCourse};
