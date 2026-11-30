'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {matcher} = require('../public/answer-check');

test('decimal input is exact, with signs, units, significant zeros and measurement errors', () => {
  const cases = [
    ['50', '+050,00', true], ['50', '5e1', false], ['50', '', false],
    ['−0,05', '-0.0500', true], ['0', '-0.0', true], ['001', '1', false],
    ['9007199254740993', '9007199254740992', false], ['360 нм', '360', true],
    ['9 эВ', '9 кэВ', false], ['(4,6 ± 0,2) В', '4.60 +/- 0,20', true],
    ['(4,6 ± 0,2) В', '4,6', false], ['38; 94', '38 94', true], ['38; 94', '94 38', false],
    ['Коллежский асессор', 'коллежский   асессор', true], ['6,9,18', '6, 9, 18', true]
  ];
  const ordered = matcher('7,21', 'text', [], 0, 'Укажите через запятую все основания');
  assert.equal(ordered(['7, 21']), true);
  assert.equal(ordered(['7.21']), false);
  for (const [key, input, result] of cases) assert.equal(matcher(key, 'text', [])([input]), result);
});

test('native choices use their option values and preserve order for matching', () => {
  assert.equal(matcher('34', 'checkbox', ['1','2','3','4'])(['4','3']), true);
  assert.equal(matcher('34', 'checkbox', ['1','2','3','4'])(['3']), false);
  assert.equal(matcher('1', 'radio', ['1','2'])(['2']), false);
  const check = matcher('БА', 'select', [['0','А','Б'], ['0','А','Б']]);
  assert.equal(check(['Б','А']), true);
  assert.equal(check(['А','Б']), false);
});

test('table values respect row and column boundaries, incomplete and conditional keys use self-check', () => {
  const check = matcher('(1; 22), (11; 2)', 'grid', Array(6), 2);
  assert.equal(check(['1','22','11','2']), true);
  assert.equal(check(['12','2','11','2']), false);
  assert.equal(check(['1','22']), false);
  assert.equal(matcher('1 2 3', 'grid', Array(4), 2), null);
  assert.equal(matcher('12 (при дополнительном условии).', 'checkbox', ['1','2']), null);
  assert.equal(matcher('При v = 2: 12', 'text', []), null);
});
