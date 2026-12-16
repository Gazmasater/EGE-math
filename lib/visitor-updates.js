'use strict';

// Public editorial notes about completed work, independent of private feedback.
const updates = [
  {
    taskId: '5AF5EE', date: '2026-12-16', taskHeading: 'Ответ на вопрос посетителя', action: 'Посмотреть решение и рисунок',
    label: 'Почему сила Лоренца действует на протон вниз, а не вверх?',
    description: 'Расположите левую руку так, чтобы линии магнитного поля входили в ладонь, а четыре вытянутых пальца указывали по направлению движения положительного заряда. Тогда отогнутый на 90° большой палец покажет направление силы Лоренца. В этой задаче поле направлено влево: от полюса N справа к полюсу S слева. Точка в кружке ⊙ означает, что протон летит к вам. Направьте четыре пальца к себе и разверните ладонь к правому полюсу N: большой палец укажет вниз.'
  },
  {
    href: '/probniki', linkLabel: 'Пробники ОГЭ и ЕГЭ', date: '2026-12-12', action: 'Выбрать пробник',
    label: 'Добавьте пробники по математике, химии и физике для ОГЭ и ЕГЭ',
    description: 'Готово! Опубликовали 60 пробников — по 10 вариантов для каждого предмета на каждом экзамене. Для ЕГЭ по математике подготовили профильные варианты. Это тестовая публикация. Если заметите ошибку в задании, ответе или проверке, напишите нам со страницы пробника.'
  },
  {
    taskId: 'B5D2B2', date: '2026-12-10', action: 'Посмотреть доказательство',
    label: 'Исправили решения двух задач на подобие треугольников',
    description: 'Спасибо, что заметили ошибку в задании B5D2B2! Вы верно указали, что мы перепутали стороны треугольников. Стороне AM соответствует CK, а стороне MC — AE. Теперь в решении показано, почему AM:MC = 1:4. По вашему замечанию мы также исправили <a href="/tasks/F2A2EB#solution-F2A2EB">обратную задачу F2A2EB</a> — в ней площади относятся как 4:9.'
  },
  {
    taskId: 'A55E37', date: '2026-12-09', action: 'Разобрать показание манометра',
    label: 'Исправили показание манометра в задании по физике',
    description: 'Спасибо, что заметили ошибку в показании манометра и написали нам! Вы верно прочитали шкалу — 136 мм рт. ст. Стрелка стоит на второй риске перед 140, а цена деления равна 2 мм рт. ст. Мы исправили решение и проверку ответа. Верный результат — (136 ± 3) мм рт. ст. Благодаря вам мы перепроверили остальные задания с манометрами и барометрами и нашли ещё восемь ошибок в наших ответах.'
  },
  {
    taskId: 'E6CD64', date: '2026-12-08', taskHeading: 'Ответ на вопрос посетителя', action: 'Посмотреть ход лучей',
    label: 'Почему при повороте линзы изображение смещается вдоль AB?',
    description: 'Главная оптическая ось поворачивается вместе с линзой. На чертеже ФИПИ её исходное положение обозначено AB, а новое — A′B′. Источник S и оптический центр O остаются на месте. Луч SO проходит через центр без отклонения, поэтому изображение смещается на 10 см вдоль прежней прямой AB. Угол поворота линзы равен arccos(0,9) ≈ 25,8°. <a href="https://doc.fipi.ru/ege/dlya-predmetnyh-komissiy-subektov-rf/2026/fizika_mr_ege_2026.pdf#page=125">Чертёж и расчёт ФИПИ, с. 125</a>'
  },
  {
    taskId: '04294C', date: '2026-12-02',
    label: 'Исправили высоту пирамиды и длину сечения',
    description: 'Посетитель заметил ошибку в координатах вершины S. С высотой √14 длина отрезка сечения равна 3. Спасибо за внимательность!'
  },
  {
    taskId: 'D4F24A', date: '2026-11-30', anchor: 'checkformD4F24A', action: 'Ввести ответ', taskHeading: 'Проверка ответа обновлена',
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
  const heading = taskId ? (selected[0].taskHeading || 'Решение обновлено') : 'По просьбам посетителей';
  const link = update => update.href || `${taskId ? '' : `/tasks/${update.taskId}`}#${update.anchor || `solution-${update.taskId}`}`;
  return `<section class="visitor-updates${taskId ? ' visitor-updates-task' : ''}" aria-labelledby="visitor-updates-title">
    <div class="visitor-updates-heading">
      <div><p class="visitor-updates-eyebrow"><span aria-hidden="true">✓</span> Просьбы выполнены</p>
        <h2 id="visitor-updates-title">${heading}</h2>
      </div>
    </div>
    <ul class="visitor-updates-list">${selected.map(update => `<li>
      <div class="visitor-update-top"><a class="visitor-update-task" href="${link(update)}">${update.linkLabel || `Задание ${update.taskId}`}<span aria-hidden="true"> ↗</span></a><span class="visitor-update-status">Выполнено</span></div>
      <time datetime="${update.date}">${new Date(update.date).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})}</time>
      <h3>${update.label}</h3><p>${update.description}</p>
      <a class="visitor-update-link" href="${link(update)}">${update.action || (taskId ? 'К обновлённому решению' : 'Посмотреть решение')} ${taskId ? '↓' : '→'}</a>
    </li>`).join('')}</ul>
  </section>`;
}

module.exports = {renderVisitorUpdates};
