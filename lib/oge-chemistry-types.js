'use strict';

const {conditionText} = require('./seo-text');

// Primary numbered categories in https://chem-oge.sdamgia.ru/prob_catalog, 29 November 2026.
const types = [
  [1, 'Атомы и молекулы. Химический элемент. Простые и сложные вещества'],
  [2, 'Строение атома. Строение электронных оболочек атомов'],
  [3, 'Периодический закон и Периодическая система элементов'],
  [4, 'Валентность и степень окисления химических элементов'],
  [5, 'Строение молекул. Химическая связь'],
  [6, 'Строение электронных оболочек атомов. Закономерности изменения свойств элементов'],
  [7, 'Простые и сложные вещества. Неорганические вещества'],
  [8, 'Химические свойства простых веществ. Химические свойства оксидов'],
  [9, 'Химические свойства простых и сложных неорганических веществ'],
  [10, 'Химические свойства простых и сложных веществ'],
  [11, 'Химические реакции и уравнения'],
  [12, 'Условия и признаки протекания химических реакций'],
  [13, 'Электролиты и неэлектролиты. Катионы и анионы'],
  [14, 'Реакции ионного обмена и условия их осуществления'],
  [15, 'Окислительно-восстановительные реакции'],
  [16, 'Безопасность в лаборатории. Смеси. Химическое загрязнение'],
  [17, 'Среда водных растворов. Качественные реакции неорганических соединений'],
  [18, 'Вычисление массовой доли химического элемента в веществе'],
  [19, 'Вычисления массы элемента по его массовой доле в веществе'],
  [20, 'Окислительно-восстановительные реакции'],
  [21, 'Химические свойства простых и сложных веществ'],
  [22, 'Вычисление массовой доли растворенного вещества'],
  [23, 'Экспериментальная задача']
].map(([number, title]) => ({code: `type.${number}`, name: `${number}. ${title}`}));

// Match the question students actually answer. The common passage in paired
// calculations is identical, and several unrelated questions share a FIPI KES.
function classify(task) {
  const text = (task.condition || conditionText(task.fragment)).toLowerCase().replaceAll('ё', 'е');
  if (text.startsWith('общее условие')) {
    const question = text.split('впишите правильный ответ.')[1];
    if (!question) return null;
    if (/(?:вычислите|определите)[^.]{0,25}массовую долю/.test(question)) return 18;
    if (/(?:масс|грамм|килограмм|миллиграмм)/.test(question)) return 19;
    return null;
  }

  // Discard answer options; names mentioned only in an option are not a topic.
  const question = text.split(/\s1\)|\s1\.\s|к каждой позиции|запишите номера выбранных/)[0];
  if (question.includes('для проведения эксперимента выданы')) return 23;
  if (question.includes('метод электронного баланса')) return 20;
  if (question.includes('схема превращений')) return 21;
  if (task.ogeCodes?.includes('7.2') && /(?:вычислите|рассчитайте|определите|вычисления)/.test(text)) return 22;

  if (question.includes('установите соответствие')) {
    if (/степен(?:ь|и|ью) окисления|валентност/.test(question)) return 4;
    if (/схемой процесса|схемой окислительно/.test(question)) return 15;
    if (/различить|распознать|определить наличие/.test(question)) return 17;
    if (question.includes('признак')) return 12;
    if (/реагентами/.test(question)) return 10;
    if (/продукт/.test(question)) return 9;
    return null;
  }

  if (/модель (?:строения ядра |ядра |атома)|схема распределения электронов|ячейка периодической/.test(question)) return 2;
  if (/расположите химические элементы/.test(question)) return 3;
  if (/верных продолжения|верны для характеристики|верные для характеристики|верными для характеристики/.test(question)) return 6;
  if (/утверждения|высказывания/.test(question) && /простом веществе|химическом элементе|выделенное/.test(question)) return 1;
  if (/перечисленных суждений о (?:правилах|чистых веществах|назначении лабораторного оборудования)/.test(question)) return 16;
  if (/электролит|диссоци|проводят электрический ток|образуются хлорид-анионы/.test(question)) return 13;
  if (/ионное уравнение|ионному уравнению|два иона|две формулы ионов|растворимых (?:веществ|соединений)/.test(question)) return 14;
  if (/связь|связью|связи/.test(question)) return 5;
  if (task.ogeCodes?.includes('4.1') && /выберите|укажите/.test(question)) return 7;
  if (task.ogeCodes?.includes('4.2') && /реагиру|реакци|взаимодейств/.test(question)) return 8;
  if (task.ogeCodes?.some(code => code === '5.1' || code === '1.6') && /реакци|уравнени/.test(question)) return 11;
  return null;
}

const cache = new WeakMap();
function chemistryTaskType(task) {
  const saved = cache.get(task);
  if (saved && saved.fragment === task.fragment) return saved.code;
  const number = classify(task);
  const code = number ? `type.${number}` : null;
  cache.set(task, {fragment: task.fragment, code});
  return code;
}

module.exports = {types, chemistryTaskType};
