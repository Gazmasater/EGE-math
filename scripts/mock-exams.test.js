'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { subjects, urlList, variant, route, grade, checkAnswer, page } = require('../lib/mock-exams');

test('девять комплектов и 150 постоянных вариантов со всеми условиями', () => {
  assert.equal(subjects.length, 9);
  assert.equal(new Set(urlList).size, 160);
  assert.equal(urlList.length, 160);
  for (const url of urlList) assert.ok(route(url), url);
  for (const bad of [
    '/probniki/oge-himiya/0',
    '/probniki/oge-himiya/21',
    '/probniki/ege-biologiya/11',
    '/probniki/ege-informatika/01',
    '/probniki/oge-informatika/11',
    '/probniki/constructor',
    '/probniki/x/1'
  ])
    assert.equal(route(bad), null);
  for (const s of subjects) {
    const ids = new Set(),
      papers = new Set();
    const expected = /-(?:informatika|biologiya)$/.test(s.slug) ? 10 : 20;
    assert.equal(s.variants, expected);
    for (let n = 1; n <= expected; n++) {
      const tasks = variant(s, n);
      assert.equal(tasks.length, s.count);
      papers.add(JSON.stringify(tasks));
      for (const [i, t] of tasks.entries()) {
        assert.equal(t.mode === 'review', i >= s.short);
        if (t.id) {
          assert.match(t.id, /^[A-Z\d]+$/);
          assert.ok(!ids.has(t.id), t.id);
          ids.add(t.id);
          const content = (t.shared || '') + t.body;
          assert.doesNotMatch(content, /�|<(?:script|iframe|form|input|select|mfenced)\b|\son\w+=/i);
          for (const [, url] of content.matchAll(/<a href="([^"]+)"/g)) {
            assert.match(url, /^\/fipi\/(?:oge|ege)-informatics\//);
            assert.ok(!decodeURIComponent(url).includes('..'));
          }
          for (const [, url] of content.matchAll(/<img[^>]+ src="([^"]+)"/g)) {
            assert.match(url, /^\/fipi\//);
            assert.ok(
              fs.existsSync(path.join(__dirname, '../fipi-assets', decodeURIComponent(url.slice(6)))),
              url
            );
          }
        } else {
          assert.ok(t.prompt && t.answer && t.explanation);
          if (t.options.length) {
            assert.equal(new Set(t.options).size, t.options.length);
            for (const digit of t.answer) assert.ok(Number(digit) > 0 && Number(digit) <= t.options.length);
          }
          if (i < s.short) assert.equal(checkAnswer(t, t.answer, t.answer), true);
        }
      }
      if (s.slug === 'oge-matematika')
        assert.ok(tasks[0].shared && tasks.slice(1, 5).every((t) => !t.shared));
      if (s.slug === 'oge-himiya') assert.ok(tasks[17].shared && !tasks[18].shared);
      if (s.slug === 'ege-biologiya') {
        assert.deepEqual(tasks.flatMap((t, i) => t.shared ? [i + 1] : []), [5, 9, 13, 22]);
        for (const i of [4, 8, 12]) assert.match(tasks[i].shared, /<img /);
      }
      if (s.slug.endsWith('-informatika')) {
        const files = s.exam === 'ЕГЭ' ? [3, 9, 10, 17, 18, 22, 24, 26, 27] : [11, 12, 14];
        for (const i of files) assert.match(tasks[i - 1].body, /<a href="\/fipi\//);
        if (s.exam === 'ЕГЭ') {
          assert.ok(tasks[18].shared && !tasks[18].body.includes(tasks[18].shared));
          assert.equal(tasks[24].mode, 'pairs');
        }
      }
    }
    assert.equal(papers.size, expected);
  }
});

test('в бланках всех предметов принимается только единица искомой величины', () => {
  let measurements = 0;
  for (const subject of subjects) {
    for (let n = 1; n <= subject.variants; n++) {
      for (const t of variant(subject, n)) {
        if (!t.unit) continue;
        measurements++;
        assert.equal(t.mode, 'text');
        const key = t.answer ?? '2,5';
        const wrong = t.unit === 'м' ? 'см' : 'м';
        for (const value of [key, key + t.unit, key + ' ' + t.unit]) assert.equal(checkAnswer(t, key, value), true);
        for (const value of [key + wrong, '999999 ' + t.unit]) assert.equal(checkAnswer(t, key, value), false);
      }
    }
  }
  assert.equal(measurements, 397);
  const physics = variant(subjects.find(s => s.slug === 'ege-fizika'), 1)[0];
  assert.equal(checkAnswer(physics, '40', '40 м/с'), true);
  assert.equal(checkAnswer(physics, '40', '40 м'), false);
  const math = variant(subjects.find(s => s.slug === 'oge-matematika'), 1)[15];
  assert.equal(checkAnswer(math, '104', '104°'), true);
  assert.equal(checkAnswer(math, '104', '104°С'), false);
});

test('у каждой индексируемой страницы пробников свои заголовок и описание', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const pathname of urlList) {
    const match = route(pathname);
    page(match, {
      tasks: [], breadcrumbs: () => '', breadcrumbData: () => ({}),
      meta({ title, description, robots }) {
        assert.equal(robots, 'index,follow');
        assert.ok(!titles.has(title), pathname);
        assert.ok(!descriptions.has(description), pathname);
        if (match.subject) assert.ok(description.includes(match.subject.subject), pathname);
        if (match.number) assert.ok(description.includes(`№ ${match.number} `), pathname);
        titles.add(title);
        descriptions.add(description);
        return '';
      }
    });
  }
  assert.equal(descriptions.size, urlList.length);
});

test('оценивание чисел, последовательностей, множеств, пропусков и самопроверки', () => {
  const tasks = [
    { id: 'A', mode: 'text' },
    { id: 'B', mode: 'code' },
    { id: 'C', mode: 'set' },
    { id: 'D', mode: 'review' },
    { id: 'E', mode: 'text' }
  ];
  const keys = new Map([
    ['A', '0,5'],
    ['B', '31'],
    ['C', '13'],
    ['D', '42'],
    ['E', '17']
  ]);
  const form = new URLSearchParams({ q1: ' 0.50 ', q2: '13', q3: '3 1', q4: 'доказательство' });
  assert.deepEqual(
    grade(tasks, form, keys).map((r) => r.correct),
    [true, false, true, null, false]
  );
  assert.equal(checkAnswer(tasks[2], '13', '113'), false);
  assert.equal(checkAnswer(tasks[1], '01', '1'), false);
});

test('информатика сохраняет порядок чисел и пар, проверяет пропущенные и лишние значения', () => {
  const task = { mode: 'pairs' }, key = '(101; 3), (112; 5)';
  for (const answer of [key, '101 3\n112 5', '101 3 112 5']) assert.equal(checkAnswer(task, key, answer), true);
  for (const answer of ['101 3', '112 5\n101 3', '101 3 112 5 0', '101 3 112 x'])
    assert.equal(checkAnswer(task, key, answer), false);
  assert.equal(checkAnswer({ mode: 'numbers' }, '423 42', '423; 42'), true);
  assert.equal(checkAnswer({ mode: 'numbers' }, '423 42', '42 423'), false);
  assert.equal(checkAnswer({ mode: 'numbers' }, '423 42', '42342'), false);
});

test('химия ЕГЭ: независимая проверка расчётов, общих рядов и цепочек', () => {
  const chem = subjects.find((s) => s.slug === 'ege-himiya');
  const atomic = new Map(
    'Li:2:1 Be:2:2 B:2:3 C:2:4 N:2:5 O:2:6 F:2:7 Na:3:1 Mg:3:2 Al:3:3 Si:3:4 P:3:5 S:3:6 Cl:3:7 K:4:1 Ca:4:2 Br:4:7'
      .split(' ')
      .map((row) => {
        const [s, p, g] = row.split(':');
        return [s, [+p, +g]];
      })
  );
  const num = (s) => Number(s.replace(',', '.'));
  const prompts = new Set();
  for (let n = 1; n <= chem.variants; n++) {
    const t = variant(chem, n);
    for (const { prompt } of t) {
      if (n > 10) assert.ok(!prompts.has(prompt), prompt);
      prompts.add(prompt);
    }
    const row = [...t[1].prompt.matchAll(/\d\) ([A-Z][a-z]?)/g)].map((m) => m[1]);
    const period = Number(t[1].prompt.match(/элемента (\d)-го/)[1]);
    const ordered = row
      .filter((s) => atomic.get(s)[0] === period)
      .sort((a, b) => atomic.get(a)[1] - atomic.get(b)[1]);
    assert.equal(ordered.length, 3);
    assert.equal(ordered.map((s) => row.indexOf(s) + 1).join(''), t[1].answer);
    assert.equal(t[2].answer.length, 2);
    const state = Number(t[2].prompt.match(/окисления ([+−]\d)/)[1].replace('−', '-'));
    const expectedPair = row.flatMap((symbol, j) => {
      const group = atomic.get(symbol)[1];
      return (group <= 4 ? group : group - 8) === state ? [j + 1] : [];
    });
    assert.equal(expectedPair.join(''), t[2].answer);
    assert.equal(t[30].answer.split(' → ').length, 5);
    assert.equal(t[31].answer.split(' → ').length, 5);
    const [mass, percent, water] = [...t[25].prompt.matchAll(/(\d+) (?:г|%)/g)].map((m) => Number(m[1]));
    assert.equal(num(t[25].answer), (mass * percent) / (mass + water));
    const [feed, yieldPercent] = [...t[27].prompt.matchAll(/(\d+) (?:г|%)/g)].map((m) => Number(m[1]));
    assert.ok(yieldPercent > 0 && yieldPercent <= 100);
    assert.equal(num(t[27].answer), feed * yieldPercent * 56 / 10000);
    const [sample, purity, acidSolution, acidPercent] = [...t[33].prompt.matchAll(/(\d+) (?:г|%)/g)]
      .slice(0, 4)
      .map((m) => Number(m[1]));
    assert.ok(purity > 0 && purity <= 100 && acidPercent > 0 && acidPercent <= 100);
    const massReacted = (sample * purity) / 100;
    assert.ok((acidSolution * acidPercent) / 100 >= (massReacted * 73) / 100);
    const product = (massReacted * 111) / 100;
    const final = acidSolution + (massReacted * 56) / 100;
    assert.equal(num(t[33].answer.replace(' %', '')), Number(((product / final) * 100).toFixed(2)));
  }
});
