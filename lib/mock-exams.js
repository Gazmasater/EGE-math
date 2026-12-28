'use strict';

const { matcher } = require('../public/answer-check');
const { seoPlainText } = require('./seo-text');
const { chemistryVariant, chemistryCount } = require('./mock-chemistry');
const { assetUrl } = require('./web-assets');
const { UI_HEAD, renderSiteHeader, renderSiteFooter } = require('./site-ui');

const root = '/probniki';
const examYear = 2027;
const subjects = [
  ['oge-matematika', 'ОГЭ', 'Математика', 'математике', 19, 25, 235],
  ['oge-himiya', 'ОГЭ', 'Химия', 'химии', 19, 23, 180],
  ['oge-fizika', 'ОГЭ', 'Физика', 'физике', 16, 22, 180],
  ['oge-informatika', 'ОГЭ', 'Информатика', 'информатике', 12, 16, 150],
  ['ege-matematika', 'ЕГЭ', 'Профильная математика', 'профильной математике', 12, 19, 235],
  ['ege-himiya', 'ЕГЭ', 'Химия', 'химии', 28, 34, 210],
  ['ege-fizika', 'ЕГЭ', 'Физика', 'физике', 20, 26, 235],
  ['ege-informatika', 'ЕГЭ', 'Информатика', 'информатике', 27, 27, 235],
  ['ege-biologiya', 'ЕГЭ', 'Биология', 'биологии', 21, 28, 235]
].map(([slug, exam, name, subject, short, count, minutes]) => ({
  slug,
  exam,
  name,
  subject,
  short,
  count,
  minutes,
  variants: slug === 'ege-himiya' ? chemistryCount : require('../data-sources/probniki/' + slug + '.json').length,
  path: root + '/' + slug
}));

const numbers = (s) => Array.from({ length: s.variants }, (_, i) => i + 1);
const total = subjects.reduce((sum, s) => sum + s.variants, 0);
const urlList = [root, ...subjects.flatMap((s) => [s.path, ...numbers(s).map((n) => s.path + '/' + n)])];
const escape = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const countLabel = (n) =>
  n +
  ' ' +
  (n % 10 === 1 && n % 100 !== 11
    ? 'задание'
    : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
      ? 'задания'
      : 'заданий');

function variant(subject, number) {
  if (subject.slug === 'ege-himiya') return chemistryVariant(number);
  return require('../data-sources/probniki/' + subject.slug + '.json')[number - 1];
}

function route(path) {
  if (path === root) return {};
  const m = path.match(/^\/probniki\/([a-z-]+)(?:\/([1-9]\d*))?$/);
  const subject = m && subjects.find((s) => s.slug === m[1]);
  if (!subject || Number(m[2]) > subject.variants) return null;
  return { subject, number: m[2] ? Number(m[2]) : null };
}

function checkAnswer(task, key, entered) {
  if (task.mode === 'review' || !key) return null;
  if (!entered.trim()) return false;
  if (task.mode === 'pairs' || task.mode === 'numbers') {
    const columns = task.mode === 'pairs' ? 2 : key.trim().split(/\s+/).length;
    const values = entered.trim().replace(/\)\s*,\s*\(/g, ' ').replace(/^\(([^()]*)\)$/, '$1')
      .split(/\s*;\s*|\s+/);
    const test = matcher(key, 'grid', values, columns);
    return test ? test(values) : false;
  }
  if (task.mode === 'set' || task.mode === 'code') {
    const digits = entered.replace(/[\s,;]/g, '');
    if (!/^\d+$/.test(digits)) return false;
    return task.mode === 'set' ? [...digits].sort().join('') === [...key].sort().join('') : digits === key;
  }
  const test = matcher(key, 'text', [], 0, seoPlainText(task.body || task.prompt || ''), task.id === 'A55E37', task.unit);
  return test ? test([entered.trim()]) : null;
}

function grade(tasks, form, keys) {
  return tasks.map((task, i) => {
    const entered = String(form.get('q' + (i + 1)) || '')
      .trim()
      .slice(0, 3000);
    const key = task.answer ?? keys.get(task.id);
    return { entered, key, correct: checkAnswer(task, key, entered) };
  });
}

function paperDetails(s) {
  const hour = Math.floor(s.minutes / 60),
    minute = s.minutes % 60;
  return countLabel(s.count) + ' · ' + hour + ' ч' + (minute ? ' ' + minute + ' мин' : '');
}

function intro(s) {
  if (s.slug === 'ege-informatika')
    return 'Выполняйте задания на компьютере. Скачайте файлы по ссылкам в условиях. После завершения варианта сайт проверит все 27 ответов и покажет ссылки на разборы.';
  if (s.slug === 'oge-informatika')
    return 'Для заданий 11–16 нужен компьютер. Скачайте архивы из условий и распакуйте их. Ответы на задания 1–12 проверяются автоматически. Работы 13–16 сохраните на своём компьютере и сверьте с разборами.';
  let text =
    'Решите задания первой части и запишите ход решения для второй. Краткие ответы проверяются после завершения варианта.';
  if (s.slug === 'oge-himiya' || s.slug === 'oge-fizika')
    text +=
      ' Для экспериментального задания на сайте можно записать план и выводы. Практическую часть с оборудованием оценивает учитель.';
  return text;
}

function publicationNotice(path) {
  return `<aside class="mock-publication"><strong>Тестовая публикация.</strong> Будем благодарны, если вы <a href="${path}/otzyv" target="_blank" rel="noopener">сообщите об ошибке</a> в условии, ответе или проверке задания.</aside>`;
}

function feedbackForm(path, title, { status, widget, maxLength }) {
  const heading = '<h1>Сообщить об ошибке</h1><p>' + escape(title) + '</p>';
  if (status === 'created')
    return (
      heading +
      '<p role="status">Спасибо! Мы получили ваше сообщение.</p><a href="' +
      path +
      '">Вернуться к пробникам</a>'
    );
  const errors = {
    rate: 'Слишком много сообщений. Попробуйте позже.',
    captcha: 'Подтвердите, что вы не робот, и отправьте сообщение ещё раз.',
    error: 'Опишите ошибку подробнее.'
  };
  return (
    heading +
    `<form class="mock-task" method="post" action="${path}/otzyv">
    <label for="mock-feedback">Где вы заметили ошибку?</label>
    <p id="mock-feedback-hint">Укажите номер задания, если он есть, и опишите, что нужно исправить.</p>
    <textarea id="mock-feedback" name="body" aria-describedby="mock-feedback-hint" rows="4" minlength="2" maxlength="${maxLength}" required></textarea>
    ${widget}
    ${Object.hasOwn(errors, status) ? '<p role="alert">' + errors[status] + '</p>' : ''}
    <p><button class="mock-submit" type="submit">Отправить сообщение</button></p>
  </form>`
  );
}

function catalog() {
  return (
    `<h1>Пробники ОГЭ и ЕГЭ ${examYear}</h1>` +
    publicationNotice(root) +
    `<p class="mock-lead">${total} тренировочных вариантов по пяти предметам. Выберите экзамен и предмет, решите вариант и проверьте краткие ответы.</p>` +
    ['ОГЭ', 'ЕГЭ']
      .map(
        (exam) =>
          '<section class="mock-group"><h2>' +
          exam +
          '</h2><div class="mock-subjects">' +
          subjects
            .filter((s) => s.exam === exam)
            .map(
              (s) =>
                '<a class="mock-card" href="' +
                s.path +
                '"><strong>' +
                s.name +
                '</strong><span>' +
                s.variants + ' вариантов</span><span>' +
                paperDetails(s) +
                '</span></a>'
            )
            .join('') +
          '</div></section>'
      )
      .join('')
  );
}

function subjectPage(s) {
  const description =
    s.slug === 'ege-himiya'
      ? 'Авторские учебные варианты по темам демонстрационной модели ФИПИ.'
      : 'Варианты составлены из заданий открытого банка ФИПИ с опубликованными решениями.';
  return (
    '<h1>Пробники ' +
    s.exam + ' ' + examYear +
    ' по ' +
    s.subject +
    '</h1>' +
    publicationNotice(s.path) +
    '<p class="mock-lead">' +
    description +
    ' ' +
    intro(s) +
    '</p><p>' +
    paperDetails(s) +
    ' в каждом варианте. <a href="https://fipi.ru/' +
    (s.exam === 'ЕГЭ' ? 'ege' : 'oge') +
    '/demoversii-specifikacii-kodifikatory">Демоверсия и спецификация ФИПИ</a>.</p>' +
    (s.variants > 10 ? `<p><a href="#variant-11">Перейти к вариантам 11–${s.variants} ↓</a></p>` : '') +
    '<div class="mock-numbers">' +
    numbers(s)
      .map(
        (n) =>
          '<a class="mock-card" id="variant-' + n + '" href="' +
          s.path +
          '/' +
          n +
          '"><strong>Вариант ' +
          n +
          '</strong><span>Открыть вариант →</span></a>'
      )
      .join('') +
    '</div>'
  );
}

function report(results, subject, number) {
  const graded = results.filter((r) => r.correct !== null),
    correct = graded.filter((r) => r.correct).length;
  return (
    '<section class="mock-report" aria-labelledby="mock-result"><h2 id="mock-result">Результат варианта ' +
    number +
    '</h2>' +
    '<p class="mock-score">' +
    correct +
    ' из ' +
    graded.length +
    ' <span>верных кратких ответов</span></p><p>Без ответа — ' +
    results.filter((r) => !r.entered).length +
    '. Заданий для самостоятельной сверки — ' +
    (results.length - graded.length) +
    '. Это результат тренировки.</p>' +
    '<a href="' +
    subject.path +
    '">Выбрать другой вариант</a> · <a href="' +
    subject.path +
    '/' +
    number +
    '">Вернуться к бланку</a></section>'
  );
}

function renderTask(t, i, result, mathText) {
  const n = i + 1,
    label = 'Ответ на задание ' + n,
    id = 'mock-q' + n;
  const body =
    t.body ||
    '<p>' +
      escape(t.prompt) +
      '</p>' +
      (t.options?.length
        ? '<ol>' + t.options.map((o) => '<li>' + escape(o) + '</li>').join('') + '</ol>'
        : '');
  let action;
  if (result) {
    const status =
      result.correct === null
        ? 'Сверьте с решением'
        : !result.entered
          ? 'Без ответа'
          : result.correct
            ? 'Верно'
            : 'Ошибка';
    action =
      '<div class="mock-verdict" data-status="' +
      (result.correct === null ? 'review' : result.correct ? 'correct' : 'wrong') +
      '"><strong>' +
      status +
      '</strong>' +
      (result.entered
        ? '<p>Ваш ответ: <span class="mock-entered">' + escape(result.entered) + '</span></p>'
        : '') +
      (result.key
        ? '<p>Ответ для сверки: ' + (t.id ? mathText(result.key) : escape(result.key)) + '</p>'
        : '') +
      (t.id
        ? '<a href="/tasks/' + t.id + '#solution-' + t.id + '">Разбор задания ' + t.id + '</a>'
        : '<p class="mock-entered">' + escape(t.explanation) + '</p>') +
      '</div>';
  } else {
    const hint = {
      review: 'Развёрнутое решение',
      set: 'Номер или номера выбранных ответов',
      code: 'Цифры ответа по порядку',
      numbers: 'Числа по порядку через пробел',
      pairs: 'По одной паре чисел на строку, числа через пробел',
      text: 'Краткий ответ'
    }[t.mode];
    action =
      '<label for="' +
      id +
      '">' +
      hint +
      '</label>' +
      (t.mode === 'review' || t.mode === 'pairs'
        ? '<textarea id="' +
          id +
          '" rows="' + (t.mode === 'pairs' ? 6 : 3) + '" maxlength="3000" name="q' +
          n +
          '" aria-label="' +
          label +
          '"></textarea>'
        : '<input type="text" id="' +
          id +
          '" maxlength="100" name="q' +
          n +
          '" aria-label="' +
          label +
          '" autocomplete="off" spellcheck="false">');
  }
  return (
    (t.shared
      ? '<aside class="mock-shared"><h3>Общее условие</h3><div class="mock-condition">' +
        t.shared +
        '</div></aside>'
      : '') +
    '<article class="mock-task" id="zadanie-' +
    n +
    '"><h3>Задание ' +
    n +
    '</h3><div class="mock-condition">' +
    body +
    '</div>' +
    action +
    '</article>'
  );
}

function paper(s, number, tasks, results, mathText, title) {
  const headings = s.short === s.count
    ? { 0: 'Задания' }
    : s.slug === 'oge-informatika'
      ? { 0: 'Часть 1. Краткие ответы', 10: 'Часть 2. Работа на компьютере' }
      : { 0: 'Часть 1. Краткие ответы', [s.short]: 'Часть 2. Развёрнутые решения' };
  const tasksHtml = tasks
    .map((t, i) => (headings[i] ? '<h2>' + headings[i] + '</h2>' : '') + renderTask(t, i, results?.[i], mathText))
    .join('');
  return (
    '<h1>' +
    title +
    '</h1>' +
    publicationNotice(s.path + '/' + number) +
    '<p class="mock-meta">' +
    paperDetails(s) +
    '</p>' +
    (results
      ? report(results, s, number) + tasksHtml
      : '<p class="mock-lead">' +
        intro(s) +
        '</p><form method="post" action="' +
        s.path +
        '/' +
        number +
        '" class="ym-hide-content" data-mock-form>' +
        '<div class="mock-progress" hidden><span data-counter></span><span data-clock></span></div>' +
        tasksHtml +
        '<button class="mock-submit" type="submit">Завершить и проверить</button><p class="mock-local" hidden>Черновик сохраняется в этом браузере. <button type="button" data-reset>Очистить бланк</button></p></form>')
  );
}

function page(
  { subject: s, number },
  { meta, breadcrumbs, breadcrumbData, tasks, results, mathText, feedback, analyticsHead = '', analyticsBody = '' }
) {
  const path = number ? s.path + '/' + number : s?.path || root;
  const examSubject = s && `${s.exam} ${examYear} по ${s.subject}`;
  const title = number
    ? `Пробник ${examSubject} — вариант № ${number}`
    : s
      ? `Пробники ${examSubject} — ${s.variants} вариантов`
      : `Пробники ОГЭ и ЕГЭ ${examYear} — ${total} вариантов по пяти предметам`;
  const desc = number
    ? `Решите вариант № ${number} для подготовки к ${examSubject}. ` +
      (s.slug.endsWith('-informatika')
        ? `${countLabel(s.count)} с файлами и разборами. Автоматическая проверка ответов на задания 1–${s.short}.`
        : `В первой части ${countLabel(s.short)} с проверкой кратких ответов. Во второй — ${countLabel(s.count - s.short)} с разборами для самопроверки.`)
    : s
      ? `${s.variants} тренировочных вариантов для подготовки к ${examSubject}. В каждом — ${countLabel(s.count)}. Решайте онлайн, проверяйте ответы и изучайте разборы.`
      : `${total} пробников для подготовки к ОГЭ и ЕГЭ ${examYear} по математике, химии, физике, информатике и биологии. Онлайн-проверка кратких ответов и разборы.`;
  const crumbs = [
    { name: 'Главная', path: '/' },
    { name: 'Пробники', path: root }
  ];
  if (s) crumbs.push({ name: s.exam + ' · ' + s.name, path: s.path });
  if (number) crumbs.push({ name: 'Вариант ' + number, path });
  if (feedback) crumbs.push({ name: 'Сообщить об ошибке', path: path + '/otzyv' });
  const pageTitle = feedback ? 'Сообщить об ошибке · ' + title : title;
  return (
    '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    escape(pageTitle) +
    '</title>' +
    meta({
      title: pageTitle,
      description: desc,
      pathname: feedback ? path + '/otzyv' : path,
      robots: feedback || results ? 'noindex,nofollow' : 'index,follow',
      structuredData: feedback || results ? null : { '@context': 'https://schema.org', ...breadcrumbData(crumbs) }
    }) +
    analyticsHead +
    UI_HEAD +
    '<link rel="stylesheet" href="' +
    assetUrl('mock-exams.css') +
    '">' +
    (feedback ? feedback.script : '') +
    (number && !results && !feedback
      ? '<script defer src="' + assetUrl('mock-exams.js') + '"></script>'
      : '') +
    '</head><body class="mock-page">' +
    analyticsBody +
    renderSiteHeader({ pathname: path }) +
    '<main class="mock-main">' +
    breadcrumbs(crumbs) +
    (feedback
      ? feedbackForm(path, title, feedback)
      : number
        ? paper(s, number, tasks, results, mathText, title)
        : s
          ? subjectPage(s)
          : catalog()) +
    '</main>' +
    renderSiteFooter() +
    '</body></html>'
  );
}
module.exports = { root, subjects, urlList, route, variant, grade, page, checkAnswer };
