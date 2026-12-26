const chapters = require('./parameter-lessons');

const coursePath = '/parameters/kurs';
const pdfPath = coursePath + '/posobie.pdf';
const sourcePdf = 'https://cmiso.ru/wp-content/uploads/2017/09/zadachi-s-parametrami_Prokofiev.pdf';
const title = 'Задачи с параметром';
const description = 'Учебное пособие по профильной математике. Разбор примеров А. А. Прокофьева и 28 авторских задач с пошаговыми решениями.';
const items = [
  {id: 'primery', title: 'Как устроены примеры Прокофьева'},
  {id: 'nepreryvnost', title: 'Практикум по книге. Непрерывность'},
  ...chapters
].map(item => ({name: item.title, path: coursePath + '#' + item.id}));

const readings = [
  ['Когда нельзя делить', 7, '§ 1.1, пример 1', [
    'В неравенстве a(a − 2)x > 2 − a сначала подставим a = 0 и a = 2. Получаются 0 > 2 и 0 > 0. Ни одно значение x не подходит.',
    'Для остальных a частное правой части и коэффициента при x равно −⟦1¦a⟧. Если a < 0 или a > 2, коэффициент положителен и x > −⟦1¦a⟧. Между 0 и 2 он отрицателен и x < −⟦1¦a⟧. Разбор знака определяет направление неравенства.'
  ]],
  ['Что означает сечение графика', 92, '§ 4.4, пример 1', [
    'В равенстве |x| + |a| = 1 зафиксируем a. Тогда |x| = 1 − |a|. При |a| < 1 положительная правая часть даёт два значения x. При |a| = 1 остаётся только x = 0. При |a| > 1 решений нет.',
    'На плоскости с осями x и a эти пары образуют контур ромба. Число корней равно числу точек на горизонтальном сечении. Именно поэтому верхнюю и нижнюю вершины нужно проверить отдельно.'
  ]],
  ['Почему кандидата надо проверить', 213, '§ 5.4, пример 1', [
    'Выражение x¹⁰ − a|x| + a² − a чётно по x. Если ненулевой x обращает его в ноль, то −x тоже корень. Значит, единственным корнем может быть только 0.',
    'Подстановка нуля даёт a(a − 1) = 0. При a = 0 остаётся x¹⁰ = 0. При a = 1 положим t = |x|. Тогда t¹⁰ = t даёт t = 0 или t = 1, откуда x = 0, −1, 1. Единственность получаем только при a = 0.'
  ]]
];

const continuity = [
  ['а', 'Слева и в точке 2 действует формула x + a, поэтому f(2) = 2 + a. Предел справа для x² равен 4. Из 2 + a = 4 получаем a = 2.'],
  ['б', 'В той же точке левая формула ax + 2 даёт 2a + 2. Правая ветвь снова стремится к 4. Равенство 2a + 2 = 4 даёт a = 1.'],
  ['в', 'Слева от 1 числитель дроби равен (x − 1)(x + 1)(x − 2). После сокращения предел при x → 1 равен −2. Правая формула при x = 1 даёт 1 − 4a + a². Получаем a² − 4a + 3 = 0, откуда a = 1 или a = 3. Оба значения дают одинаковые пределы и значение функции.'],
  ['г', 'При x = 1 левая формула x − 1 даёт 0. Предел справа для ax² + bx равен a + b. Условие непрерывности равносильно b = −a при любом действительном a.'],
  ['д', 'Справа от 2 модуль многочлена стремится к |4 − 10 + 6| = 0. В точке 2 линейная ветвь даёт 2a − b. Поэтому b = 2a при любом действительном a.']
];

function graph(id) {
  // Координаты функций вычисляются в их собственных декартовых осях.
  const modulus = id === 'modul';
  const xmin = modulus ? -3 : -2.05, xmax = modulus ? 5 : 2.05;
  const ymin = modulus ? -0.5 : -3.2, ymax = modulus ? 8.5 : 3.2;
  const X = x => 36 + (x - xmin) * 312 / (xmax - xmin);
  const Y = y => 15 + (ymax - y) * 130 / (ymax - ymin);
  const f = modulus ? x => Math.abs(x + 1) + Math.abs(x - 3) : x => x ** 3 - 3*x;
  const points = Array.from({length: 161}, (_, i) => {
    const x = xmin + (xmax - xmin)*i/160;
    return X(x).toFixed(2) + ',' + Y(f(x)).toFixed(2);
  }).join(' ');
  const path = (x1,y1,x2,y2,attrs='') => '<line x1="'+X(x1)+'" y1="'+Y(y1)+'" x2="'+X(x2)+'" y2="'+Y(y2)+'" '+attrs+'/>';
  const labels = modulus ? [[-1,4],[3,4]] : [[-1,2],[1,-2]];
  const caption = modulus ? 'График суммы расстояний. На уровне 4 лежит весь отрезок от −1 до 3.' : 'График кубической функции. Уровень между −2 и 2 пересекает все три ветви.';
  return `<figure class="pc-figure"><svg viewBox="0 0 380 165" role="img" aria-label="${caption}">
    <g stroke="#798797">${path(xmin,0,xmax,0)}${path(0,ymin,0,ymax)}</g>
    <g stroke="#a13e25" stroke-dasharray="4 4">${[...new Set(labels.map(p => p[1]))].map(y => path(xmin,y,xmax,y)).join('')}${labels.map(([x,y])=>path(x,0,x,y)).join('')}</g>
    <polyline points="${points}" fill="none" stroke="#12685e" stroke-width="2.6"/>
    <g font-size="12" font-family="sans-serif" fill="#243749">
      <text x="355" y="${Y(0)+3}">x</text><text x="${X(0)+5}" y="12">y</text>
      ${labels.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="3" fill="#12685e"/><text x="${X(x)}" y="${Y(0)+14}" text-anchor="middle">${x<0?'−'+(-x):x}</text>`).join('')}
      ${[...new Set(labels.map(p=>p[1]))].map(y=>`<text x="${X(0)+4}" y="${Y(y)-4}">${y<0?'−'+(-y):y}</text>`).join('')}
    </g></svg><figcaption>${caption}</figcaption></figure>`;
}

function renderCourse(math, print = false) {
  const numTasks = chapters.reduce((n, c) => n + c.tasks.length, 0);
  const paragraphs = list => list.map(s => '<p>' + math(s) + '</p>').join('');
  const source = (page, label) => `<a href="${sourcePdf}#page=${page}">${label}</a>`;
  const sections = chapters.map((chapter, i) => {
    const tasks = chapter.tasks.map((t, j) => {
      const number = (i+1) + '.' + (j+1);
      const solution = paragraphs(t.steps) + '<p class="pc-answer"><strong>Ответ.</strong> ' + math(t.answer) + '</p>';
      const figure = j === 0 && ['modul', 'proizvodnaya'].includes(chapter.id) ? graph(chapter.id) : '';
      return `<article id="zadacha-${number.replace('.', '-')}"><h3>Задача ${number}</h3><p class="pc-question">${math(t.question)}</p>
        ${print ? '<h4>Решение</h4>' + solution + figure : '<details><summary>Показать решение</summary>' + solution + figure + '</details>'}</article>`;
    }).join('');
    return `<section class="pc-panel pc-chapter" id="${chapter.id}"><h2>${i+1}. ${chapter.title}</h2><p class="pc-method">${chapter.method}</p>${tasks}
      ${print ? '' : '<a class="pc-return" href="#soderzhanie">К оглавлению ↑</a>'}</section>`;
  }).join('');
  return `<div class="pc-book">
    <section class="pc-panel pc-cover"><h1>${title}</h1><p class="pc-subtitle">Учебное пособие по профильной математике ЕГЭ</p>
      <p>Три примера из книги А. А. Прокофьева показывают, как выбрать метод. Затем разберите упражнение на непрерывность и попробуйте решить ${numTasks} авторских задач — от линейных уравнений до подсчёта корней на нескольких ветвях.</p>
      <p>В каждой задаче a и x действительны, если в условии не указано другое. Сначала выпишите ограничения и найдите значения a, при которых может измениться ответ. Проверьте каждую границу в исходном условии.</p>
      ${print ? '' : `<p class="pc-actions"><a class="pc-download" href="${pdfPath}" download>Скачать пособие в PDF</a><a href="/parameters/kurs/prokofiev">Решения упражнений из книги Прокофьева</a><a href="/parameters">Задачи из банка ФИПИ</a></p>`}
      <nav id="soderzhanie" aria-label="Оглавление пособия"><h2>Оглавление</h2>
      <a href="#primery">Как устроены примеры Прокофьева</a><br><a href="#nepreryvnost">Практикум по книге. Непрерывность</a>
      <ol>${chapters.map(c => `<li><a href="#${c.id}">${c.title}</a></li>`).join('')}</ol></nav></section>
    <section class="pc-panel pc-chapter" id="primery"><h2>Как устроены примеры Прокофьева</h2>
      <p>По книге А. А. Прокофьева «Задачи с параметрами» (МИЭТ, 2004). Ссылки ведут к соответствующим страницам издания.</p>
      ${readings.map(([heading,page,label,steps])=>`<article><h3>${heading}</h3><div class="pc-ref">${source(page, label + ', с. ' + page)}</div>${paragraphs(steps)}</article>`).join('')}
    </section>
    <section class="pc-panel pc-chapter" id="nepreryvnost"><h2>Практикум по книге. Непрерывность</h2>
      <p>${source(181,'Упражнение 5.1.17, с. 181')}. Во всех пяти пунктах требуется подобрать параметры так, чтобы кусочно заданная функция была непрерывна на всей числовой прямой. В конце книги к этим пунктам даны ответы. Ниже приведены вычисления.</p>
      <p class="pc-method">Каждая ветвь непрерывна на своей части области. В точке смены формул левый предел, правый предел и значение функции должны совпасть. Этого здесь достаточно для непрерывности на всей прямой.</p>
      ${continuity.map(([letter, s]) => `<p><b>${letter})</b> ${math(s)}</p>`).join('')}
    </section>${sections}</div>`;
}

module.exports = {filename: 'zadachi-s-parametrom.pdf', title, description, coursePath, pdfPath, items, renderCourse};
