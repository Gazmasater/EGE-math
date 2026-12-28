'use strict';

const {DatabaseSync} = require('node:sqlite');
const path = require('node:path');

const taskId = '12AE34';
const answer = 'а) да; б) нет; в) 403';
const solution = `За один ход пара (a;b) переходит в (a+b;a−b). Так как a>b>0, оба новых числа натуральные, а первое число больше второго и строго увеличивается с каждым ходом.

а) Сделаем четыре хода.

(100;1) → (101;99) → (200;2) → (202;198) → (400;4).

Получили пару, в которой большее число равно 400. Значит, ответ положительный.

б) Продолжим ту же последовательность ещё на три хода.

(400;4) → (404;396) → (800;8) → (808;792).

Число 806 лежит между 800 и 808. Первое число пары за один ход выросло с 800 до 808 и дальше будет только расти. Поэтому получить пару (806;788) из (100;1) нельзя.

в) Восстановим все возможные начальные пары. Если из (a;b) получилась пара (u;v), то a+b=u и a−b=v. Сложив уравнения, получим 2a=u+v, а вычтя второе из первого, получим 2b=u−v. Значит, предыдущая пара определяется однозначно.

a=⟦u+v¦2⟧, b=⟦u−v¦2⟧.

За один ход до (806;788) числа равнялись
⟦806+788¦2⟧=797 и ⟦806−788¦2⟧=9.

Ещё на один ход раньше числа равнялись
⟦797+9¦2⟧=403 и ⟦797−9¦2⟧=394.

У пары (403;394) нет предшественника в натуральных числах, так как сумма 403+394=797 нечётна и при делении на 2 получится дробное число.

Проверим два прямых хода.

(403;394) → (797;9) → (806;788).

Из двух возможных начальных значений 797 и 403 меньшее равно 403.`;

module.exports = [answer, solution];

if (require.main === module) {
  const db = new DatabaseSync(process.env.EGE_SOLUTIONS_DB || path.join(__dirname, '..', 'storage', 'solutions.sqlite'));
  try {
    const row = db.prepare('SELECT answer, solution FROM solutions WHERE task_id = ? AND published = 1').get(taskId);
    const full = solution + '\n\nОтвет: ' + answer + '.';
    if (row?.answer === answer && row.solution === full) return;
    if (row?.answer !== 'а) да; б) нет; в) 153' || !row.solution.includes('(306;288)')) {
      throw new Error('12AE34 — исходное решение изменилось, требуется сверка.');
    }
    const result = db.prepare(`UPDATE solutions SET answer = ?, solution = ?, updated_at = ?
      WHERE task_id = ? AND published = 1 AND answer = ? AND solution = ?`)
      .run(answer, full, new Date().toISOString(), taskId, row.answer, row.solution);
    if (result.changes !== 1) throw new Error('12AE34 — не удалось обновить решение.');
  } finally {
    db.close();
  }
}
