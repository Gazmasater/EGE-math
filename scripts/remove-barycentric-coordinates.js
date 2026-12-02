const { DatabaseSync } = require('node:sqlite');
const stereometry = require('./data/stereometry-corrections');
const path = require('node:path');

const db = new DatabaseSync(path.join(__dirname, '..', 'storage', 'solutions.sqlite'));
const replacements = [
  ['1F7CE6',
    `а) Используем барицентрические координаты относительно вершин A, B, C, D. Тогда
P=(1/2,0,0,1/2), Q=(0,0,1/2,1/2),
M=(2/3,1/3,0,0), N=(0,1/3,2/3,0).
При этом
N=−4/3·P+4/3·Q+M,
а коэффициенты в правой части дают сумму 1. Значит, N лежит в плоскости PQM.

б) Для вычисления отношения объёмов возьмём A(0,0,0), B(1,0,0), C(0,1,0), D(0,0,1). Точки имеют координаты
P(0,0,1/2), Q(0,1/2,1/2), M(1/3,0,0), N(1/3,2/3,0).

Выведем уравнение плоскости сечения. Пусть её нормаль равна (a,b,c). Она перпендикулярна векторам
PQ=(0,1/2,0), PM=(1/3,0,−1/2),
поэтому b=0 и a/3−c/2=0. Берём a=3, c=2; нормаль равна (3,0,2). Подставляя точку P, получаем
3(x−0)+2(z−1/2)=0,
то есть 3x+2z=1.`,
    `а) Из условий AM:MB=1:2 и CN:NB=1:2 получаем
→AM=(1/3)→AB,
→AN=→AB+(2/3)→BC=(1/3)→AB+(2/3)→AC.
Так как P и Q — середины DA и DC, то
→AP=(1/2)→AD,
→AQ=(1/2)(→AD+→AC),
→PQ=(1/2)→AC.
Следовательно,
→MN=→AN−→AM=(2/3)→AC=(4/3)→PQ.
Значит, MN∥PQ. Точка M не лежит в грани ACD, поэтому это различные прямые; две параллельные прямые определяют плоскость. Следовательно, P, Q, M и N лежат в одной плоскости.

б) Для вычисления отношения объёмов возьмём A(0,0,0), B(1,0,0), C(0,1,0), D(0,0,1). Точки имеют координаты
P(0,0,1/2), Q(0,1/2,1/2), M(1/3,0,0), N(1/3,2/3,0).

Выведем уравнение плоскости сечения. Пусть её нормаль равна (a,b,c). Она перпендикулярна векторам
PQ=(0,1/2,0), PM=(1/3,0,−1/2), поэтому
(a,b,c)·PQ=b/2=0,
(a,b,c)·PM=a/3−c/2=0.
Таким образом,
b=0,
2a−3c=0.
Нормаль можно умножать на любое ненулевое число; положим c=2. Тогда a=3, и нормаль равна (3,0,2). Подставляя точку P, получаем
3(x−0)+2(z−1/2)=0,
то есть 3x+2z=1.`],
  ['7EE2FA',
    `Пусть L∈BC, M∈AB, N∈AD. По условию
BL:LC=AM:MB=AN:ND=1:2.

а) Используем барицентрические коэффициенты по вершинам тетраэдра. Тогда
L=(2B+C)/3, M=(2A+B)/3, N=(2A+D)/3.
Точка P=L−2M+2N лежит в плоскости LMN. После подстановки получаем
P=(C+2D)/3.
Значит, P лежит на CD и CP:PD=2:1.`,
    `Пусть L∈BC, M∈AB, N∈AD. По условию
BL:LC=AM:MB=AN:ND=1:2.

а) На ребре CD отметим точку P так, что CP:PD=2:1. Покажем, что она лежит в плоскости LMN. Возьмём точку A за начало отсчёта. Тогда
→AM=(1/3)→AB,
→AL=(2/3)→AB+(1/3)→AC,
→AN=(1/3)→AD,
→AP=(1/3)→AC+(2/3)→AD.
Поэтому
→ML=→AL−→AM=(1/3)(→AB+→AC),
→MN=→AN−→AM=(1/3)(→AD−→AB),
→MP=→AP−→AM=(1/3)(→AC+2→AD−→AB).
Но →MP=→ML+2→MN. Значит, точка P получается из M сдвигом вдоль направлений ML и MN, то есть P лежит в плоскости LMN.`]
];

const select = db.prepare('SELECT solution FROM solutions WHERE task_id = ? AND published = 1');
const update = db.prepare('UPDATE solutions SET solution = ?, updated_at = ? WHERE task_id = ?');
db.exec('BEGIN');
try {
  for (const [taskId, before, after] of replacements) {
    const row = select.get(taskId);
    if (row && stereometry[taskId]?.solution === row.solution) continue;
    if (!row || !row.solution.includes(before)) throw new Error(`Не найден исходный фрагмент решения ${taskId}`);
    update.run(row.solution.replace(before, after), new Date().toISOString(), taskId);
  }
  db.exec('COMMIT');
  console.log(`Удалены барицентрические координаты: ${replacements.length}`);
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}
