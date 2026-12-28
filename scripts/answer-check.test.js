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

test('6EC247 accepts the number alone or with the unit printed next to it', () => {
  const check = matcher('150', 'text', [], 0, '', false, 'м');
  for (const value of ['150', '150,0', '150 м', '150м', '150\u00a0м']) assert.equal(check([value]), true);
  for (const value of ['15', '151 м', '150 см', '150мм', '150 м/с', 'м']) assert.equal(check([value]), false);
  assert.equal(matcher('150', 'text', [])(['150 м']), false);
  assert.equal(matcher('150', 'text', [], 0, '', false, 'текст м')(['150']), true);
  assert.equal(matcher('001', 'text', [], 0, '', false, 'м')(['1 м']), false);
  assert.equal(matcher('150 см', 'text', [], 0, '', false, 'м')(['150 м']), false);
});

test('only the displayed unit is optional, including exponents, products and inflected labels', () => {
  for (const [label, accepted, wrong] of [
    ['м/с2', 'м/с²', 'м/с'], ['кг/м3', 'кг/м^3', 'кг/м²'], ['кДж', 'кДж', 'Дж'],
    ['МДж', 'МДж', 'мДж'], ['мкВ', 'мкВ', 'мВ'], ['H/м', 'Н/м', 'Н'],
    ['кг ∙ м/с', 'кг·м/с', 'кг/с'], ['Дж/(кг · К)', 'Дж/(кг·К)', 'Дж/кг'],
    ['раз(-а)', 'раза', 'лет'], ['(раз)а', 'раз', 'м'], ['клеток(-ки)', 'клетки', 'клетки/с'],
    ['градус(а, -ов)', 'градусов', '°С'], ['ºС', '°C', 'К'], ['мм рт. ст', 'мм рт. ст.', 'мм']
  ]) {
    const check = matcher('2,5', 'text', [], 0, '', false, label);
    for (const input of ['2.50', '2,5 ' + label, '2,5' + accepted]) assert.equal(check([input]), true, input);
    for (const input of ['25', '3 ' + accepted, '2,5 ' + wrong, '2,5 ' + accepted + ' 2']) assert.equal(check([input]), false, input);
  }
});

test('a unit in the key accepts equivalent forms of the printed label', () => {
  for (const [key, label, accepted, wrong] of [
    ['4 раза', 'раз(а)', '4раз', '4 года'],
    ['78 лет', 'лет (года)', '78 лет (года)', '78 раз'],
    ['3 года', 'года (лет)', '3года (лет)', '3 мес']
  ]) {
    const check = matcher(key, 'text', [], 0, '', false, label);
    for (const input of [key, key.split(' ')[0], accepted]) assert.equal(check([input]), true, input);
    assert.equal(check([wrong]), false, wrong);
  }
});

test('only the requested result supplies a unit when the input has no label', () => {
  for (const [instruction, label, wrong] of [
    ['Ответ дайте в градусах.', '°', '°C'],
    ['Ответ выразите в квадратных метрах.', 'м²', 'м'],
    ['Ответ дайте в миллиметрах и округлите до ближайшего целого.', 'мм', 'см'],
    ['Ответ дайте в км/ч2.', 'км/ч²', 'км/ч'],
    ['На сколько процентов выросла площадь? Результат округлите до десятых.', '%', 'м²']
  ]) {
    const check = matcher('12', 'text', [], 0, instruction);
    for (const input of ['12', '12 ' + label, '12' + label]) assert.equal(check([input]), true, input);
    for (const input of ['13' + label, '12 ' + wrong]) assert.equal(check([input]), false, input);
  }
  const prompt = 'В таблице дана частота в процентах. Сколько исходов возможно?';
  assert.equal(matcher('12', 'text', [], 0, prompt)(['12%']), false);
  assert.equal(matcher('12', 'text', [], 0, 'Ответ дайте в метрах.', false, 'см')(['12 м']), false);
});

test('unordered selections in text fields keep the same set, without repetitions', () => {
  const biology = matcher('135', 'text', [], 0, 'Выберите три предложения, в которых даны описания признака.');
  for (const input of ['135', '531', '3 1 5', '5, 1, 3']) assert.equal(biology([input]), true);
  for (const input of ['115', '1355', '53', '135.0', '5,,13', '135,']) assert.equal(biology([input]), false);
  const chemistry = matcher('24', 'text', [], 0, 'Выберите два оксида. Запишите номера выбранных ответов.');
  assert.equal(chemistry(['42']), true);
  assert.equal(chemistry(['44']), false);
  const ordered = matcher('24', 'text', [], 0, 'Выберите соль и кислоту. Сначала запишите номер соли.');
  assert.equal(ordered(['42']), false);
  assert.equal(matcher('135', 'text', [], 0, 'Установите последовательность.')(['531']), false);
});

test('A55E37 accepts the scale reading with uncertainty and the official exam entry', () => {
  const {answer} = require('./data/physics-measurement-direct').records.A55E37;
  const check = matcher(answer, 'text', [], 0, '', true);
  for (const value of ['136 ± 3', '(136 ± 3) мм рт. ст.', '1363']) assert.equal(check([value]), true);
  for (const value of ['138 ± 3', '1383', '136 ± 2', '136']) assert.equal(check([value]), false);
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
