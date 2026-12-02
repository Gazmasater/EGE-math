'use strict';

// Public editorial notes about completed work, independent of private feedback.
const updates = [
  {
    taskId: '04294C', date: '2026-12-02',
    label: 'Исправили высоту пирамиды и длину сечения',
    description: 'Посетитель заметил ошибку в координатах вершины S. С высотой √14 длина отрезка сечения равна 3. Спасибо за внимательность!'
  },
  {
    taskId: 'D4F24A', date: '2026-11-30', anchor: 'checkformD4F24A', action: 'Ввести ответ',
    label: 'Исправлена проверка ответа',
    description: 'Введите число и нажмите «Ответить» или Enter. Статус покажет результат проверки.'
  },
  {
    taskId: 'FDA042', date: '2026-11-30',
    label: 'Пояснили отбор корней',
    description: 'В решении показано, почему отрицательный синус исключает вторую серию корней.'
  },
  {
    taskId: 'EGEINFAD945C', date: '2026-11-30',
    label: 'Добавлена программа на Python',
    description: 'После доказательства приведён код, который находит наибольшее допустимое значение A.'
  },
  {
    taskId: 'C0261C', date: '2026-11-01',
    label: 'Исправлена ошибка',
    description: 'Исправили подсчёт точек и пояснили, почему x₆ не входит в ответ. Спасибо посетителю за внимательность!'
  },
  {
    taskId: 'C84642', date: '2026-11-01',
    label: 'Добавлен второй способ',
    description: 'По просьбе посетителя добавили геометрическое решение пункта б — через площадь треугольника.'
  }
];

function renderVisitorUpdates(taskId = '') {
  const selected = taskId ? updates.filter(update => update.taskId === taskId) : updates;
  if (!selected.length) return '';
  const heading = taskId ? (selected[0].action ? 'Проверка ответа обновлена' : 'Решение обновлено') : 'По просьбам посетителей';
  const link = update => `${taskId ? '' : `/tasks/${update.taskId}`}#${update.anchor || `solution-${update.taskId}`}`;
  return `<section class="visitor-updates${taskId ? ' visitor-updates-task' : ''}" aria-labelledby="visitor-updates-title">
    <div class="visitor-updates-heading">
      <div><p class="visitor-updates-eyebrow"><span aria-hidden="true">✓</span> Просьбы выполнены</p>
        <h2 id="visitor-updates-title">${heading}</h2>
      </div>
    </div>
    <ul class="visitor-updates-list">${selected.map(update => `<li>
      <div class="visitor-update-top"><a class="visitor-update-task" href="${link(update)}">Задание ${update.taskId}<span aria-hidden="true"> ↗</span></a><span class="visitor-update-status">Выполнено</span></div>
      <time datetime="${update.date}">${new Date(update.date).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})}</time>
      <h3>${update.label}</h3><p>${update.description}</p>
      <a class="visitor-update-link" href="${link(update)}">${update.action || (taskId ? 'К обновлённому решению' : 'Посмотреть решение')} ${taskId ? '↓' : '→'}</a>
    </li>`).join('')}</ul>
  </section>`;
}

module.exports = {renderVisitorUpdates};
