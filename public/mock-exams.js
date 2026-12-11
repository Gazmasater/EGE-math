'use strict';

(() => {
  const form = document.querySelector('[data-mock-form]');
  if (!form) return;
  const key = 'probniki:v1:' + location.pathname;
  const fields = Array.from(form.querySelectorAll('input[name], textarea[name]'));
  let start = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    for (const field of fields)
      if (typeof saved?.answers?.[field.name] === 'string')
        field.value = saved.answers[field.name].slice(0, field.maxLength);
    if (Number.isFinite(saved?.start) && saved.start > 0 && saved.start <= Date.now()) start = saved.start;
  } catch {
    /* Storage is optional. */
  }
  const counter = form.querySelector('[data-counter]'),
    clock = form.querySelector('[data-clock]');
  const draw = () => {
    counter.textContent = 'Заполнено ' + fields.filter((f) => f.value.trim()).length + ' из ' + fields.length;
    const minutes = start ? Math.floor((Date.now() - start) / 60000) : 0;
    clock.textContent = 'Прошло ' + Math.floor(minutes / 60) + ' ч ' + (minutes % 60) + ' мин';
  };
  form.addEventListener('input', () => {
    if (!start) start = Date.now();
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ start, answers: Object.fromEntries(fields.map((f) => [f.name, f.value])) })
      );
    } catch {}
    draw();
  });
  form.querySelector('[data-reset]').addEventListener('click', () => {
    if (!window.confirm('Очистить все ответы в этом варианте?')) return;
    form.reset();
    start = 0;
    try {
      localStorage.removeItem(key);
    } catch {}
    draw();
  });
  form.querySelector('.mock-progress').hidden = false;
  form.querySelector('.mock-local').hidden = false;
  draw();
  window.setInterval(draw, 30000);
})();
