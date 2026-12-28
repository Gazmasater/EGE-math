'use strict';

const taskAnswerCheck = (() => {
  const number = /^[+\-−]?\d+(?:[.,]\d+)?$/u;
  const units = /^(.*?)\s+(мм рт\. ст\.|эВ|моль|мкмоль|%|мм|см|км|мкм|нм|м|с|мин|ч|мс|мкс|кг|мг|г|кПа|гПа|Па|Н|мА|А|В|Вт|Дж|Гц|Кл|Ом|К|°C|°С|раза|лет|года)$/u;

  // FIPI renders exponents as <sup>, and sometimes uses Latin H or c in a unit.
  // Keep case and prefixes significant. No conversion between different units.
  function unitName(value) {
    const label = value.trim().replace(/\s+/gu, ' ').replace(/[∙·⋅*]/gu, '·')
      .replace(/\s*([·/])\s*/gu, '$1').replace(/[º°][CС]/gu, '°С')
      .replace(/^H(?=$|\/)/u, 'Н').replace(/^c$/u, 'с')
      .replace(/²|\^2/gu, '2').replace(/³|\^3/gu, '3');
    if (/^(?:раз|раза|раз\(-?а\)|\(раз\)а)$/u.test(label)) return 'раз';
    if (/^(?:°|градус(?:а|ов|\(-?а, -ов\))?)$/u.test(label)) return 'градус';
    if (/^(?:клеток(?:\(-ки\))?|клетки|клетка)$/u.test(label)) return 'клетка';
    if (/^(?:лет(?: \(года\))?|года(?: \(лет\))?|год)$/u.test(label)) return 'год';
    if (/^мм рт\. ст\.?$/u.test(label)) return 'мм рт. ст.';
    return label;
  }

  const requestedUnits = new Map(Object.entries({
    градусах: '°', метрах: 'м', километрах: 'км', сантиметрах: 'см', миллиметрах: 'мм',
    'квадратных метрах': 'м²', 'квадратных сантиметрах': 'см²', 'кубических метрах': 'м³',
    килограммах: 'кг', граммах: 'г', миллиграммах: 'мг', литрах: 'л', минутах: 'мин',
    секундах: 'с', ньютонах: 'Н', омах: 'Ом', киловольтах: 'кВ', кельвинах: 'К',
    атмосферах: 'атм', рублях: 'руб', 'км/ч': 'км/ч', 'км/ч²': 'км/ч²', 'км/ч2': 'км/ч²',
    'м/с': 'м/с', МГц: 'МГц', процентах: '%'
  }));

  // Only an explicit instruction about the result can supply a missing label.
  // Shared conditions may mention many unrelated quantities, including percentages.
  function requestedUnit(prompt) {
    const text = prompt.replace(/\s+/gu, ' ').trim();
    const result = text.match(/(?:[Оо]твет (?:дайте |выразите |запишите |представьте |укажите )?|[Вв]ыразите ответ )в ([^.,!?;]{1,36}?)(?=[.!?]|\s+и округлите|$)/u);
    if (result) return requestedUnits.get(result[1].trim()) || '';
    return /[Сс]колько процентов [^?!.]+\?(?:\s*Результат округлите до [а-яё]+\.?)?$/u.test(text) ? '%' : '';
  }

  function decimal(value) {
    const s = value.trim().replace('−', '-').replace(',', '.');
    if (!number.test(s)) return null;
    const [digits, tail = ''] = s.replace(/^[+-]/, '').split('.');
    const whole = digits.replace(/^0+(?=\d)/, '');
    const fraction = tail.replace(/0+$/, '');
    return (s.startsWith('-') && (whole !== '0' || fraction) ? '-' : '') + whole + (fraction ? '.' + fraction : '');
  }

  function numericList(value) {
    const parts = value.trim().split(/\s*;\s*|\s+/u);
    return parts.length && parts.every(part => number.test(part)) ? parts.map(decimal) : null;
  }

  function sameValues(left, right) {
    return left?.length === right.length && right.every((value, i) => value === left[i]);
  }

  function matcher(answer, kind, choices, columns = 0, prompt = '', compactMeasurement = false, displayedUnit = '') {
    if (!answer) return null;
    const key = answer.trim();
    if (kind === 'radio' || kind === 'checkbox' || kind === 'select') {
      const expected = [...key];
      if (kind === 'select') {
        if (expected.length !== choices.length || !expected.every((v, i) => choices[i].includes(v))) return null;
      } else {
        if (kind === 'radio' && expected.length !== 1) return null;
        if (new Set(expected).size !== expected.length || !expected.every(v => choices.includes(v))) return null;
        expected.sort();
      }
      return values => sameValues(kind === 'select' ? values : [...values].sort(), expected);
    }
    if (kind === 'grid') {
      if (columns < 1) return null;
      const pairs = [...key.matchAll(/\(([^()]+)\)/g)];
      let expected;
      if (pairs.length && pairs.map(pair => pair[0]).join(', ') === key) {
        const rows = pairs.map(pair => numericList(pair[1]));
        if (rows.some(row => row?.length !== columns)) return null;
        expected = rows.flat();
      } else {
        expected = numericList(key);
      }
      if (!expected || expected.length > choices.length || expected.length % columns) return null;
      return values => sameValues(values.map(decimal), expected);
    }
    if (kind !== 'text') return null;
    // Some selection tasks have a single text input instead of checkboxes.
    const promptText = prompt.replace(/\s+/gu, ' ');
    if ((/^[1-6]{3}$/u.test(key) && /[Вв]ыберите (?:три предложения|из приведённого ниже текста три утверждения)/u.test(promptText))
        || (/^[1-5]{2}$/u.test(key) && /[Вв]ыберите дв[ае] .+Запишите номера выбранных ответов/u.test(promptText))) {
      const sorted = [...key].sort().join('');
      return ([value]) => {
        const input = value.trim();
        if (!/^\d(?:\s*[,;]?\s*\d){1,2}$/u.test(input)) return false;
        return [...input.replace(/\D/gu, '')].sort().join('') === sorted;
      };
    }
    if (/^\d+(?:,\d+)+$/.test(key) && (key.split(',').length > 2 || /через\s+запятую/iu.test(prompt))) {
      return ([value]) => sameValues(value.split(/\s*,\s*/), key.split(','));
    }
    // FIPI can put the unit in the cell after the input instead of the answer key.
    const measured = key.match(units);
    const text = measured ? measured[1].trim() : key;
    const stripUnit = value => measured && value.endsWith(measured[2]) ? value.slice(0, -measured[2].length).trim() : value;
    if (number.test(text)) {
      // A zero in front of an integer can be a digit in a code.
      if (/^0\d/.test(text)) return ([value]) => value === text;
      const expected = decimal(text);
      const unit = unitName(measured?.[2] || displayedUnit || requestedUnit(promptText));
      return ([value]) => {
        if (decimal(value) === expected) return true;
        if (!unit) return false;
        const parts = value.trim().match(/^([+\-−]?\d+(?:[.,]\d+)?)\s*([^\s\d].*)$/u);
        return !!parts && decimal(parts[1]) === expected && unitName(parts[2]) === unit;
      };
    }
    const uncertainty = value => value.replace(/^\((.*)\)$/u, '$1').split(/\s*(?:±|\+\/-)\s*/u);
    const parts = uncertainty(text);
    if (parts.length === 2 && parts.every(part => number.test(part))) {
      return ([value]) => (compactMeasurement && value === parts.join(''))
        || sameValues(uncertainty(stripUnit(value)).map(decimal), parts.map(decimal));
    }
    if (text.includes(';')) {
      const list = numericList(text);
      if (list) return ([value]) => sameValues(numericList(value), list);
    }
    // Case can distinguish identifiers, file names and codes in informatics.
    if (/^[А-Яа-яЁё]+(?:[ -][А-Яа-яЁё]+)*$/u.test(key)) {
      const word = value => value.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ru');
      return ([value]) => word(value) === word(key);
    }
    if (/^[\p{L}\d]+$/u.test(key)) {
      return ([value]) => value.normalize('NFC') === key.normalize('NFC');
    }
    return null;
  }

  function install(task, answer) {
    const legacy = task.header.querySelector('.answer-button[onclick*="checkButtonClick"]');
    const status = task.header.querySelector('.task-status');
    const form = task.content.querySelector('form[id^="checkform"]');
    if (!legacy || !status || !form) return;
    const fields = Array.from(form.elements).filter(el => ['radio', 'checkbox', 'text', 'select-one'].includes(el.type));
    const first = fields[0];
    const grid = first?.name.startsWith('ans_');
    const kind = grid ? 'grid' : first?.type === 'select-one' ? 'select' : first?.type;
    const choices = fields.map(el => kind === 'select' ? Array.from(el.options, o => o.value) : el.value);
    const columns = grid ? fields.filter(el => el.name.startsWith('ans_0_')).length : 0;
    const condition = form.querySelector('.cell_0');
    // The 2026 physics demo gives a single compact answer for this measurement.
    const compactMeasurement = task.id.toUpperCase() === 'A55E37';
    const displayedUnit = kind === 'text' && fields.length === 1
      ? first.closest('.varinats-block td')?.nextElementSibling?.textContent.trim() : '';
    const check = matcher(answer, kind, choices, columns, condition?.textContent || '', compactMeasurement, displayedUnit);
    const button = document.createElement('button');
    button.type = 'submit';
    button.className = 'answer-button';
    button.textContent = check ? 'Ответить' : 'Сверить с решением';
    button.setAttribute('form', form.id);
    legacy.replaceWith(button);
    status.setAttribute('role', 'status');
    fields.forEach((field, index) => {
      if (!field.labels?.length && !field.hasAttribute('aria-label')) {
        field.setAttribute('aria-label', fields.length === 1 ? 'Ответ на задание ' + task.id : 'Ответ на задание ' + task.id + ', поле ' + (index + 1));
      }
    });
    function render(code, message) {
      status.className = 'task-status task-status-' + code;
      status.textContent = message;
    }
    if (!check) {
      if (!answer && task.hint) {
        button.textContent = 'Подсказка';
        button.setAttribute('aria-controls', task.hint.id);
        render(0, 'Без автопроверки');
        form.addEventListener('submit', event => {
          event.preventDefault();
          task.hint.open = true;
          task.hint.querySelector('summary').focus({preventScroll: true});
          task.hint.scrollIntoView({block: 'start'});
        });
        return;
      }
      button.disabled = !answer;
      render(0, answer ? 'Самопроверка' : 'Ответ пока не опубликован');
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (answer) task.content.querySelector('.solution-button')?.click();
      });
      return;
    }

    const storageKey = 'ege:answer:' + task.id.toUpperCase();
    const isChoice = kind === 'radio' || kind === 'checkbox';
    function values() {
      if (isChoice) return fields.filter(el => el.checked).map(el => el.value);
      const entries = fields.map(el => (kind === 'select' && !el.selectedIndex) ? '' : el.value.trim());
      if (grid) {
        while (entries.length >= columns && entries.slice(-columns).every(v => !v)) entries.splice(-columns);
      }
      return entries;
    }
    function clear() {
      try { localStorage.removeItem(storageKey); } catch { /* Storage is optional. */ }
    }
    try {
      const stored = localStorage.getItem(storageKey);
      // The first version stored the accepted answer to D4F24A as plain text.
      const saved = task.id === 'D4F24A' && stored === '50' ? ['50'] : JSON.parse(stored);
      if (Array.isArray(saved) && saved.every(v => typeof v === 'string') && check(saved)) {
        fields.forEach((el, i) => {
          if (isChoice) {
            el.checked = saved.includes(el.value);
            el.closest('tr')?.classList.toggle('checked-distractor', el.checked);
          } else if (saved[i] !== undefined) el.value = saved[i];
        });
        render(1, 'РЕШЕНО');
      }
    } catch { /* A missing or obsolete saved answer cannot affect checking. */ }
    function edited() {
      clear();
      render(0, 'НЕ РЕШЕНО');
    }
    form.addEventListener('input', edited);
    // FIPI also allows choosing an option by clicking its row or table cell. The
    // inline handler updates checked programmatically without an input event.
    if (isChoice) form.addEventListener('click', event => {
      if (event.target.closest('[onclick*="selectVariant"]') &&
          !(status.classList.contains('task-status-1') && check(values()))) edited();
    });
    form.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target.type === 'text' && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit(button);
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const entered = values();
      if (!entered.length || entered.includes('')) {
        render(0, isChoice || kind === 'select' ? 'Выберите ответ' : 'Введите ответ');
        const empty = fields.find(el => kind === 'select' ? !el.selectedIndex : !el.value.trim());
        (empty || first)?.focus();
        clear();
      } else if (check(entered)) {
        render(1, 'РЕШЕНО');
        try { localStorage.setItem(storageKey, JSON.stringify(entered)); } catch { /* Optional. */ }
      } else {
        render(2, 'НЕВЕРНО');
        clear();
      }
    });
  }

  return {matcher, install};
})();

if (typeof module !== 'undefined') module.exports = taskAnswerCheck;
