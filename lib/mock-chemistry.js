'use strict';

// Авторские учебные задания. Темы и порядок частей сверены с обобщённым
// планом ФИПИ по химии (демоверсия и спецификация 2027). Параметры фиксированы.
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const decimal = (x) => String(Number(x.toFixed(5))).replace('.', ',');
const elements = [
  ['Li', 3, 2, 1],
  ['Be', 4, 2, 2],
  ['B', 5, 2, 3],
  ['C', 6, 2, 4],
  ['N', 7, 2, 5],
  ['O', 8, 2, 6],
  ['F', 9, 2, 7],
  ['Na', 11, 3, 1],
  ['Mg', 12, 3, 2],
  ['Al', 13, 3, 3],
  ['Si', 14, 3, 4],
  ['P', 15, 3, 5],
  ['S', 16, 3, 6],
  ['Cl', 17, 3, 7],
  ['K', 19, 4, 1],
  ['Ca', 20, 4, 2],
  ['Br', 35, 4, 7]
];
const bySymbol = new Map(elements.map((e) => [e[0], e]));
const compounds = [
  'Li₂O',
  'BeO',
  'B₂O₃',
  'CO₂',
  'NH₃',
  'MgO',
  'NaF',
  'Na₂O',
  'MgO',
  'Al₂O₃',
  'SiO₂',
  'Ca₃P₂',
  'Na₂S',
  'NaCl',
  'K₂O',
  'CaO',
  'KBr'
];
const oxidation = [0, 1, 2, 3, 4, -3, -2, -1];
const rows = [
  'Na Mg Al Li O',
  'C N O Si Ca',
  'Li B F K S',
  'Al Si P C Ca',
  'B C N Al Br',
  'Si P S C Ca',
  'Be C O Mg Cl',
  'Mg Si Cl Be F',
  'N O F P K',
  'Na Al S Li Br',
  'Li Be O Mg Cl',
  'Na Mg Si C F',
  'B N F P Ca',
  'Mg Al Cl Be O',
  'Li C N Na Br',
  'Na P S O Ca',
  'Be B F Al K',
  'Al S Cl F K',
  'C O F S K',
  'Mg Si S Ca N'
];
const materials = [
  ['NaCl', 'ионная', 'средняя соль'],
  ['CaO', 'ионная', 'оснóвный оксид'],
  ['KOH', 'ионная', 'щёлочь'],
  ['MgCl₂', 'ионная', 'средняя соль'],
  ['SiO₂', 'ковалентная полярная', 'кислотный оксид'],
  ['CO₂', 'ковалентная полярная', 'кислотный оксид'],
  ['HCl (газ)', 'ковалентная полярная', 'газообразный галогеноводород'],
  ['O₂', 'ковалентная неполярная', 'простое вещество'],
  ['Cu', 'металлическая', 'простое вещество'],
  ['H₂', 'ковалентная неполярная', 'простое вещество'],
  ['CaCO₃', 'ионная между катионом и анионом', 'средняя соль'],
  ['Al₂O₃', 'преимущественно ионная', 'амфотерный оксид']
];
const molecules = [
  ['этан', 'C₂H₆', 'алкан'],
  ['этен', 'C₂H₄', 'алкен'],
  ['этин', 'C₂H₂', 'алкин'],
  ['этанол', 'C₂H₅OH', 'одноатомный спирт'],
  ['этаналь', 'CH₃CHO', 'альдегид'],
  ['этановая кислота', 'CH₃COOH', 'карбоновая кислота'],
  ['пропанон', 'CH₃COCH₃', 'кетон'],
  ['этилацетат', 'CH₃COOC₂H₅', 'сложный эфир'],
  ['пропан', 'C₃H₈', 'алкан'],
  ['пропен', 'CH₃CH=CH₂', 'алкен']
];
const salts = [
  ['CaCl₂', 'Na₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl'],
  ['MgCl₂', 'NaOH', 'Mg(OH)₂', 'Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', 'MgCl₂ + 2NaOH → Mg(OH)₂↓ + 2NaCl'],
  ['CuSO₄', 'KOH', 'Cu(OH)₂', 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓', 'CuSO₄ + 2KOH → Cu(OH)₂↓ + K₂SO₄'],
  ['FeCl₃', 'NaOH', 'Fe(OH)₃', 'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', 'FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl'],
  ['Ca(NO₃)₂', 'K₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'Ca(NO₃)₂ + K₂CO₃ → CaCO₃↓ + 2KNO₃'],
  ['AlCl₃', 'KOH', 'Al(OH)₃', 'Al³⁺ + 3OH⁻ → Al(OH)₃↓', 'AlCl₃ + 3KOH → Al(OH)₃↓ + 3KCl'],
  ['MgSO₄', 'KOH', 'Mg(OH)₂', 'Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', 'MgSO₄ + 2KOH → Mg(OH)₂↓ + K₂SO₄'],
  ['CuCl₂', 'NaOH', 'Cu(OH)₂', 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓', 'CuCl₂ + 2NaOH → Cu(OH)₂↓ + 2NaCl'],
  ['Fe₂(SO₄)₃', 'NaOH', 'Fe(OH)₃', 'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', 'Fe₂(SO₄)₃ + 6NaOH → 2Fe(OH)₃↓ + 3Na₂SO₄'],
  ['CaBr₂', 'Na₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'CaBr₂ + Na₂CO₃ → CaCO₃↓ + 2NaBr']
];
const redox = [
  ['Zn', 'CuSO₄', 'ZnSO₄', 'Cu', 'Zn²⁺', 'Cu²⁺'],
  ['Fe', 'CuCl₂', 'FeCl₂', 'Cu', 'Fe²⁺', 'Cu²⁺'],
  ['Mg', 'ZnSO₄', 'MgSO₄', 'Zn', 'Mg²⁺', 'Zn²⁺'],
  ['Zn', 'FeSO₄', 'ZnSO₄', 'Fe', 'Zn²⁺', 'Fe²⁺'],
  ['Mg', 'FeCl₂', 'MgCl₂', 'Fe', 'Mg²⁺', 'Fe²⁺'],
  ['Cu', 'AgNO₃', 'Cu(NO₃)₂', 'Ag', 'Cu²⁺', 'Ag⁺'],
  ['Mg', 'CuCl₂', 'MgCl₂', 'Cu', 'Mg²⁺', 'Cu²⁺'],
  ['Fe', 'CuSO₄', 'FeSO₄', 'Cu', 'Fe²⁺', 'Cu²⁺'],
  ['Zn', 'CuCl₂', 'ZnCl₂', 'Cu', 'Zn²⁺', 'Cu²⁺'],
  ['Zn', 'AgNO₃', 'Zn(NO₃)₂', 'Ag', 'Zn²⁺', 'Ag⁺'],
  ['Fe', 'Cu(NO₃)₂', 'Fe(NO₃)₂', 'Cu', 'Fe²⁺', 'Cu²⁺'],
  ['Zn', 'NiSO₄', 'ZnSO₄', 'Ni', 'Zn²⁺', 'Ni²⁺'],
  ['Mg', 'CuSO₄', 'MgSO₄', 'Cu', 'Mg²⁺', 'Cu²⁺'],
  ['Zn', 'FeCl₂', 'ZnCl₂', 'Fe', 'Zn²⁺', 'Fe²⁺'],
  ['Ni', 'CuSO₄', 'NiSO₄', 'Cu', 'Ni²⁺', 'Cu²⁺'],
  ['Zn', 'Cu(NO₃)₂', 'Zn(NO₃)₂', 'Cu', 'Zn²⁺', 'Cu²⁺'],
  ['Mg', 'ZnCl₂', 'MgCl₂', 'Zn', 'Mg²⁺', 'Zn²⁺'],
  ['Fe', 'NiCl₂', 'FeCl₂', 'Ni', 'Fe²⁺', 'Ni²⁺'],
  ['Mg', 'FeSO₄', 'MgSO₄', 'Fe', 'Mg²⁺', 'Fe²⁺'],
  ['Mg', 'NiCl₂', 'MgCl₂', 'Ni', 'Mg²⁺', 'Ni²⁺']
];
const chains = [
  [
    'CaCO₃ → CaO → Ca(OH)₂ → CaCO₃',
    'CaCO₃ → CaO + CO₂ (нагревание) | CaO + H₂O → Ca(OH)₂ | Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O'
  ],
  [
    'CuO → CuCl₂ → Cu(OH)₂ → CuO',
    'CuO + 2HCl → CuCl₂ + H₂O | CuCl₂ + 2NaOH → Cu(OH)₂↓ + 2NaCl | Cu(OH)₂ → CuO + H₂O (нагревание)'
  ],
  [
    'MgO → MgCl₂ → Mg(OH)₂ → MgO',
    'MgO + 2HCl → MgCl₂ + H₂O | MgCl₂ + 2NaOH → Mg(OH)₂↓ + 2NaCl | Mg(OH)₂ → MgO + H₂O (нагревание)'
  ],
  [
    'Ca(OH)₂ → CaCO₃ → CaCl₂ → CaCO₃',
    'Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O | CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑ | CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl'
  ],
  [
    'Fe₂O₃ → FeCl₃ → Fe(OH)₃ → Fe₂O₃',
    'Fe₂O₃ + 6HCl → 2FeCl₃ + 3H₂O | FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl | 2Fe(OH)₃ → Fe₂O₃ + 3H₂O (нагревание)'
  ]
];
const organicChains = [
  [
    'этен → этанол → этаналь → этановая кислота',
    'CH₂=CH₂ + H₂O → C₂H₅OH (кислотный катализ) | C₂H₅OH + CuO → CH₃CHO + Cu + H₂O (нагревание) | 2CH₃CHO + O₂ → 2CH₃COOH'
  ],
  [
    'этен → этанол → этилэтаноат → этаноат натрия',
    'CH₂=CH₂ + H₂O → C₂H₅OH (кислотный катализ) | C₂H₅OH + CH₃COOH ⇄ CH₃COOC₂H₅ + H₂O (кислотный катализ) | CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH'
  ],
  [
    'пропен → пропан-2-ол → пропанон → пропан-2-ол',
    'CH₃CH=CH₂ + H₂O → CH₃CH(OH)CH₃ (кислотный катализ) | CH₃CH(OH)CH₃ + CuO → CH₃COCH₃ + Cu + H₂O (нагревание) | CH₃COCH₃ + H₂ → CH₃CH(OH)CH₃ (Ni)'
  ],
  [
    'этаналь → этанол → этен → полиэтилен',
    'CH₃CHO + H₂ → C₂H₅OH (Ni) | C₂H₅OH → CH₂=CH₂ + H₂O (нагревание, Al₂O₃) | nCH₂=CH₂ → (–CH₂–CH₂–)ₙ (катализатор)'
  ],
  [
    'этанол → этаналь → этановая кислота → этаноат калия',
    'C₂H₅OH + CuO → CH₃CHO + Cu + H₂O (нагревание) | 2CH₃CHO + O₂ → 2CH₃COOH | CH₃COOH + KOH → CH₃COOK + H₂O'
  ]
];
const chloroethaneChain = [
  'этанол → этен → этан → хлорэтан',
  'C₂H₅OH → CH₂=CH₂ + H₂O (Al₂O₃, нагревание) | CH₂=CH₂ + H₂ → CH₃CH₃ (Ni) | CH₃CH₃ + Cl₂ → CH₃CH₂Cl + HCl (освещение, избыток этана)'
];
const indicators = [
  ['Na₂CO₃', 'щелочная', 'карбонат-ион связывает ионы водорода воды, образуются OH⁻'],
  ['NH₄Cl', 'кислая', 'ион аммония отдаёт протон молекуле воды'],
  ['KNO₃', 'нейтральная', 'ионы сильной кислоты и сильного основания практически не гидролизуются'],
  ['CH₃COONa', 'щелочная', 'ацетат-ион гидролизуется с образованием OH⁻'],
  ['NaCl', 'нейтральная', 'ионы соли сильной кислоты и сильного основания практически не гидролизуются'],
  ['K₂CO₃', 'щелочная', 'карбонат-ион гидролизуется по аниону'],
  ['NH₄NO₃', 'кислая', 'катион аммония гидролизуется с образованием H₃O⁺'],
  ['KCl', 'нейтральная', 'K⁺ и Cl⁻ практически не гидролизуются'],
  ['CH₃COOK', 'щелочная', 'ацетат-ион связывает протон воды'],
  ['NaNO₃', 'нейтральная', 'оба иона практически не гидролизуются'],
  ['NaBr', 'нейтральная', 'ионы сильной кислоты и сильного основания практически не гидролизуются'],
  ['NH₄Br', 'кислая', 'ион аммония передаёт протон воде с образованием H₃O⁺'],
  ['HCOONa', 'щелочная', 'формиат-ион связывает протон воды с образованием OH⁻'],
  ['KBr', 'нейтральная', 'ионы калия и бромид-ионы практически не гидролизуются'],
  ['AlCl₃', 'кислая', 'гидролиз по катиону алюминия повышает концентрацию H₃O⁺'],
  ['Na₃PO₄', 'щелочная', 'фосфат-ион принимает протон от воды, образуются ионы OH⁻'],
  ['KI', 'нейтральная', 'ионы калия и иодид-ионы практически не гидролизуются'],
  ['Cu(NO₃)₂', 'кислая', 'гидролиз по катиону меди повышает концентрацию H₃O⁺'],
  ['K₃PO₄', 'щелочная', 'фосфат-ион гидролизуется с образованием OH⁻'],
  ['FeCl₃', 'кислая', 'гидролиз по катиону железа(III) повышает концентрацию H₃O⁺']
];
const equations = [
  ['2H₂ + O₂ → 2H₂O', 'соединение'],
  ['CaCO₃ → CaO + CO₂', 'разложение'],
  ['Zn + CuSO₄ → ZnSO₄ + Cu', 'замещение'],
  ['NaOH + HCl → NaCl + H₂O', 'обмен'],
  ['2Mg + O₂ → 2MgO', 'соединение'],
  ['Cu(OH)₂ → CuO + H₂O', 'разложение'],
  ['Fe + CuCl₂ → FeCl₂ + Cu', 'замещение'],
  ['CaCl₂ + Na₂CO₃ → CaCO₃ + 2NaCl', 'обмен'],
  ['CaO + H₂O → Ca(OH)₂', 'соединение'],
  ['Mg(OH)₂ → MgO + H₂O', 'разложение'],
  ['Zn + FeCl₂ → ZnCl₂ + Fe', 'замещение'],
  ['KOH + HCl → KCl + H₂O', 'обмен'],
  ['2Cu + O₂ → 2CuO', 'соединение'],
  ['2Al(OH)₃ → Al₂O₃ + 3H₂O', 'разложение'],
  ['Mg + CuSO₄ → MgSO₄ + Cu', 'замещение'],
  ['CuCl₂ + 2KOH → Cu(OH)₂ + 2KCl', 'обмен'],
  ['2Ca + O₂ → 2CaO', 'соединение'],
  ['2Fe(OH)₃ → Fe₂O₃ + 3H₂O', 'разложение'],
  ['Fe + CuSO₄ → FeSO₄ + Cu', 'замещение'],
  ['MgCl₂ + 2NaOH → Mg(OH)₂ + 2NaCl', 'обмен']
];
const equilibrium = [
  ['N₂(г) + 3H₂(г) ⇄ 2NH₃(г)', 4, 2],
  ['2CO(г) + O₂(г) ⇄ 2CO₂(г)', 3, 2],
  ['H₂(г) + I₂(г) ⇄ 2HI(г)', 2, 2],
  ['2SO₂(г) + O₂(г) ⇄ 2SO₃(г)', 3, 2],
  ['CaCO₃(тв) ⇄ CaO(тв) + CO₂(г)', 0, 1],
  ['CO(г) + 2H₂(г) ⇄ CH₃OH(г)', 3, 1],
  ['N₂O₄(г) ⇄ 2NO₂(г)', 1, 2],
  ['CO(г) + H₂O(г) ⇄ CO₂(г) + H₂(г)', 2, 2],
  ['C(тв) + CO₂(г) ⇄ 2CO(г)', 1, 2],
  ['C₂H₄(г) + H₂(г) ⇄ C₂H₆(г)', 2, 1]
];
const uses = [
  ['полиэтилен', 'плёнка для упаковки'],
  ['гидрокарбонат натрия', 'разрыхлитель теста в присутствии пищевой кислоты'],
  ['карбонат кальция', 'основной компонент мела'],
  ['уксусная кислота', 'кислотный компонент столового уксуса'],
  ['хлорид натрия', 'основной компонент поваренной соли'],
  ['крахмал', 'получение синего окрашивания с йодом'],
  ['глицерин', 'влагоудерживающая добавка'],
  ['диоксид кремния', 'основной компонент кварцевого песка'],
  ['глюкоза', 'моносахарид в составе виноградного сока'],
  ['целлюлоза', 'основной полисахарид волокон хлопка']
];
// Отдельные списки сохраняют состав и порядок ответов опубликованных вариантов 1–10.
const nextMaterials = [
  ['KBr', 'ионная', 'средняя соль'],
  ['N₂', 'ковалентная неполярная', 'простое вещество'],
  ['MgO', 'ионная', 'оснóвный оксид'],
  ['SO₂', 'ковалентная полярная', 'кислотный оксид'],
  ['Al', 'металлическая', 'простое вещество'],
  ['LiCl', 'ионная', 'средняя соль'],
  ['Cl₂', 'ковалентная неполярная', 'простое вещество'],
  ['Na₂O', 'ионная', 'оснóвный оксид'],
  ['HBr (газ)', 'ковалентная полярная', 'газообразный галогеноводород'],
  ['Fe', 'металлическая', 'простое вещество']
];
const nextSalts = [
  ['Mg(NO₃)₂', 'NaOH', 'Mg(OH)₂', 'Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', 'Mg(NO₃)₂ + 2NaOH → Mg(OH)₂↓ + 2NaNO₃'],
  ['CaCl₂', 'K₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'CaCl₂ + K₂CO₃ → CaCO₃↓ + 2KCl'],
  ['FeCl₃', 'KOH', 'Fe(OH)₃', 'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', 'FeCl₃ + 3KOH → Fe(OH)₃↓ + 3KCl'],
  ['CuSO₄', 'NaOH', 'Cu(OH)₂', 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓', 'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄'],
  ['MgCl₂', 'KOH', 'Mg(OH)₂', 'Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', 'MgCl₂ + 2KOH → Mg(OH)₂↓ + 2KCl'],
  ['Ca(NO₃)₂', 'Na₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'Ca(NO₃)₂ + Na₂CO₃ → CaCO₃↓ + 2NaNO₃'],
  ['CuCl₂', 'KOH', 'Cu(OH)₂', 'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓', 'CuCl₂ + 2KOH → Cu(OH)₂↓ + 2KCl'],
  ['Fe(NO₃)₃', 'NaOH', 'Fe(OH)₃', 'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓', 'Fe(NO₃)₃ + 3NaOH → Fe(OH)₃↓ + 3NaNO₃'],
  ['CaBr₂', 'K₂CO₃', 'CaCO₃', 'Ca²⁺ + CO₃²⁻ → CaCO₃↓', 'CaBr₂ + K₂CO₃ → CaCO₃↓ + 2KBr'],
  ['MgSO₄', 'NaOH', 'Mg(OH)₂', 'Mg²⁺ + 2OH⁻ → Mg(OH)₂↓', 'MgSO₄ + 2NaOH → Mg(OH)₂↓ + Na₂SO₄']
];
function rotate(values, n) {
  const offset = n % values.length;
  return values.slice(offset).concat(values.slice(0, offset));
}
function chemistryVariant(number) {
  const i = number - 1,
    tasks = [];
  function add(prompt, answer, explanation, mode = 'text', options = []) {
    tasks.push({ prompt, answer: String(answer), explanation, mode, options });
  }
  function quantity(unit, prompt, answer, explanation) {
    tasks.push({ prompt, answer: String(answer), explanation, mode: 'text', options: [], unit });
  }
  function choice(prompt, correct, other, why) {
    const options = rotate([correct, ...other.filter((x) => x !== correct)], i + tasks.length);
    add(prompt, options.indexOf(correct) + 1, why, 'code', options);
  }
  function match(prompt, pairs, offset = 0) {
    const orderedPairs = rotate(pairs, i + offset);
    const selected = i < 10 ? orderedPairs.slice(0, 3) : [orderedPairs[0], orderedPairs[2], orderedPairs[i < 15 ? 4 : 5]];
    const options = rotate(
      [...new Set(selected.map((p) => p[1]).concat(pairs.map((p) => p[1])))].slice(0, 5),
      i + tasks.length
    );
    const cues = selected.map(([a], j) => 'АБВ'[j] + ') ' + a).join(' · ');
    add(
      prompt + ' ' + cues + '. Запишите три цифры в порядке А, Б, В.',
      selected.map((p) => options.indexOf(p[1]) + 1).join(''),
      selected.map(([a, b]) => a + ' — ' + b).join('. ') + '.',
      'code',
      options
    );
  }
  const ordered = rows[i].split(' ').map((s) => bySymbol.get(s));
  const row = rotate(i % 2 ? [...ordered].reverse() : ordered, i);
  const list = row.map((e, j) => j + 1 + ') ' + e[0]).join(' · ');
  const indices = (items) => items.map((e) => row.indexOf(e) + 1).join('');

  const period = ordered.slice(0, 3);
  const el = row[(i + 2) % 5];
  const superscript = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const outer =
    el[2] +
    's' +
    superscript(Math.min(2, el[3])) +
    (el[3] > 2 ? ' ' + el[2] + 'p' + superscript(el[3] - 2) : '');
  add(
    'Внешний электронный слой одного из атомов в основном состоянии описывается конфигурацией ' +
      outer +
      '. Найдите номер этого элемента в ряду ' +
      list +
      '.',
    row.indexOf(el) + 1,
    'Главное квантовое число внешнего слоя равно ' +
      el[2] +
      ', на слое ' +
      el[3] +
      ' электронов. Среди предложенных элементов этим признакам соответствует ' +
      el[0] +
      ' (Z = ' +
      el[1] +
      ').',
    'code'
  );
  add(
    'Из ряда ' +
      list +
      ' выберите три элемента ' +
      period[0][2] +
      '-го периода. Расположите их по возрастанию электроотрицательности и запишите номера подряд.',
    indices(period),
    'Для выбранных элементов электроотрицательность растёт слева направо по периоду: ' +
      period.map((e) => e[0]).join(' < ') +
      '.',
    'code'
  );
  const same = row.filter((e) => row.some((other) => other !== e && other[3] === e[3]));
  const pair = row.filter((e) => e[3] === same[0][3]);
  const val = oxidation[pair[0][3]],
    signed = val > 0 ? '+' + val : String(val).replace('-', '−');
  const formula = (e) => compounds[elements.indexOf(e)];
  add(
    'В двух из перечисленных соединений указанный в скобках элемент имеет степень окисления ' +
      signed +
      '. Укажите номера этих соединений: ' +
      row.map((e, j) => j + 1 + ') ' + formula(e) + ' (' + e[0] + ')').join(' · ') +
      '.',
    indices(pair),
    'Сумма степеней окисления атомов в нейтральном веществе равна нулю. Получаем по порядку: ' +
      row.map((e) => e[0] + ' в ' + formula(e) + ' — ' + oxidation[e[3]]).join(', ') +
      '.',
    'set'
  );
  const materialList = i < 10 ? materials : nextMaterials,
    saltList = i < 10 ? salts : nextSalts,
    mat = materialList[i % 10],
    salt = saltList[i % 10],
    metal = redox[i];
  choice(
    'Какая связь объединяет атомы или ионы в веществе ' + mat[0] + '?',
    mat[1],
    ['ковалентная полярная', 'ковалентная неполярная', 'ионная', 'металлическая'],
    mat[0] + ': ' + mat[1] + ' связь.'
  );
  match(
    'Сопоставьте формулу и класс вещества.',
    materialList.map(([form, , category]) => [form, category])
  );
  choice(
    i < 10
      ? 'Какой из перечисленных металлов в ряду активности стоит левее металла соли и может вытеснить его из раствора ' + metal[1] + ' при обычных условиях?'
      : 'Пластинку из какого металла можно использовать для получения ' + metal[2] + ' из раствора ' + metal[1] + ' реакцией замещения?',
    metal[0],
    ['Ag', 'Au', 'Pt'],
    metal[0] + ' расположен в ряду активности левее ' + metal[3] + ', поэтому отдаёт электроны его ионам.'
  );
  match(
    'Какой осадок получается при смешивании указанных растворов в стехиометрическом соотношении?',
    saltList.map(([a, b, c]) => [a + ' и ' + b, c]),
    2
  );
  choice(
    'Какой ион связывается в осадок при добавлении раствора ' +
      salt[1] +
      ' к ' +
      salt[0] +
      ' в стехиометрическом соотношении?',
    salt[3].split(' + ')[0],
    ['Na⁺', 'K⁺', 'NO₃⁻'],
    salt[3] + (i < 10 ? '. Ионы Na⁺, K⁺ и NO₃⁻ остаются растворёнными.' : '. Указанный катион входит в состав осадка.')
  );
  const chain = chains[i % chains.length],
    links = chain[0].split(' → '),
    missing = i < 10 ? 1 : i < 15 ? 2 : 0;
  add(
    'В цепочке ' + links.map((x, j) => j === missing ? 'X' : x).join(' → ') +
      ' выберите X из списка. Запишите номер.',
    1 + (i % 4),
    i < 10 ? 'Первое превращение: ' + chain[1].split(' | ')[0] + '.' : chain[1].replaceAll(' | ', '. ') + '.',
    'code',
    (() => {
      const a = ['NaCl', 'KNO₃', 'K₂SO₄'];
      a.splice(i % 4, 0, links[missing]);
      return a;
    })()
  );
  match(
    'Сопоставьте название органического вещества и класс.',
    molecules.map(([a, , c]) => [a, c])
  );
  const carbon = 4 + i;
  const alkane = 'C' + sub(carbon) + 'H' + sub(2 * carbon + 2);
  choice(
    'Выберите формулу ближайшего следующего гомолога алкана ' + alkane + '.',
    'C' + sub(carbon + 1) + 'H' + sub(2 * carbon + 4),
    [
      'C' + sub(carbon) + 'H' + sub(2 * carbon),
      'C' + sub(carbon + 1) + 'H' + sub(2 * carbon + 2),
      'C' + sub(carbon - 1) + 'H' + sub(2 * carbon)
    ],
    'Соседние члены ряда алканов различаются на CH₂. Число атомов C увеличится до ' + (carbon + 1) + '.'
  );
  const alk = 2 + i,
    hyd = 'C' + sub(alk) + 'H' + sub(2 * alk);
  choice(
    'Какая формула у продукта полного гидрирования ациклического алкена ' + hyd + '?',
    'C' + sub(alk) + 'H' + sub(2 * alk + 2),
    ['C' + sub(alk) + 'H' + sub(2 * alk - 2), hyd, 'C' + sub(alk + 1) + 'H' + sub(2 * alk + 2)],
    'При присоединении одной молекулы H₂ по двойной связи число атомов углерода сохраняется.'
  );
  const esterCount = i + 1;
  quantity(
    'моль',
    'При полном омылении ' +
      decimal(esterCount / 10) +
      ' моль триглицерида раствором NaOH образуются глицерин и натриевые соли кислот. Сколько моль NaOH расходуется?',
    decimal((3 * esterCount) / 10),
    'В одной молекуле триглицерида три сложноэфирные группы. Количество щёлочи в три раза больше количества триглицерида.'
  );
  match('Сопоставьте превращение и основной органический продукт.', [
    ['гидратация этена', 'этанол'],
    ['гидрирование этена', 'этан'],
    ['гидратация пропена в кислой среде', 'пропан-2-ол'],
    ['гидрирование пропена', 'пропан'],
    ['гидрирование этина избытком H₂', 'этан'],
    ['полимеризация этена', 'полиэтилен'],
    ['полимеризация пропена', 'полипропилен']
  ]);
  match('Сопоставьте реагенты и органический продукт.', [
    ['этаналь и H₂ (Ni)', 'этанол'],
    ['этанол и CuO при нагревании', 'этаналь'],
    ['этановая кислота и NaOH', 'этаноат натрия'],
    ['этанол и этановая кислота, кислотный катализ', 'этилацетат'],
    ['пропанон и H₂ (Ni)', 'пропан-2-ол'],
    ['пропан-2-ол и CuO при нагревании', 'пропанон']
  ]);
  const oc = i === 13 || i === 18 ? chloroethaneChain : organicChains[i % organicChains.length],
    route = oc[0].split(' → '),
    unknown = i < 10 ? 2 : i < 15 ? 1 : 3;
  choice(
    'Определите X в последовательности ' + route.map((x, j) => j === unknown ? 'X' : x).join(' → ') + '.',
    route[unknown],
    i < 10 ? ['метан', 'бензол', 'глицин'] : ['глицин', 'фенол', 'анилин'],
    oc[1].split(' | ').slice(i < 10 ? 1 : 0).join('. ') + '.'
  );
  const [eq, kind] = equations[i];
  choice(
    'К какому типу по числу и составу реагентов и продуктов относится реакция ' + eq + '?',
    kind,
    ['соединение', 'разложение', 'обмен', 'замещение'],
    'Сравним состав левой и правой частей уравнения. Это реакция типа «' + kind + '».'
  );
  const gamma = [2, 3, 2, 4, 3, 2, 4, 2, 3, 2, 3, 4, 2, 3, 4, 2, 3, 4, 2, 3][i],
    steps = i < 10 ? 1 + (i % 3) : 4 + Math.floor((i - 10) / 3);
  quantity(
    'раз',
    'Температурный коэффициент скорости реакции равен ' +
      gamma +
      '. Во сколько раз возрастёт скорость при повышении температуры на ' +
      10 * steps +
      ' °C? Считайте коэффициент постоянным.',
    gamma ** steps,
    'Каждое повышение на 10 °C умножает скорость на ' +
      gamma +
      '. Таких интервалов ' +
      steps +
      ', поэтому множитель равен ' +
      gamma +
      ' в степени ' +
      steps +
      '.'
  );
  choice(
    (i < 10 ? 'Укажите окислитель в процессе ' : 'Укажите восстановитель в процессе ') +
      metal[0] +
      ' + ' +
      metal[5] +
      ' → ' +
      metal[4] +
      ' + ' +
      metal[3] +
      ' (запись без коэффициентов).',
    i < 10 ? metal[5] : metal[0],
    [i < 10 ? metal[0] : metal[5], metal[4], metal[3]],
    i < 10 ? 'Ион ' + metal[5] + ' принимает электроны и восстанавливается до ' + metal[3] + '.'
      : 'Атом ' + metal[0] + ' отдаёт два электрона и превращается в ион ' + metal[4] + '.'
  );
  const melts = ['NaCl', 'KCl', 'MgCl₂', 'CaCl₂', 'NaBr', 'KBr', 'MgBr₂', 'CaBr₂', 'NaI', 'KI',
    'LiCl', 'LiBr', 'LiI', 'NaF', 'KF', 'CaF₂', 'MgF₂', 'LiF', 'CaI₂', 'MgI₂'],
    cation = melts[i].match(/^[A-Z][a-z]?/)[0];
  choice(
    'Какой продукт образуется на катоде при электролизе расплава ' + melts[i] + ' с инертными электродами?',
    cation,
    ['H₂', 'O₂', 'H₂O'],
    'В расплаве нет воды. На катоде катион металла принимает электроны и образует ' + cation + '.'
  );
  const ind = indicators[i];
  choice(
    'Какой будет среда водного раствора ' + ind[0] + ' при 25 °C?',
    ind[1],
    ['кислая', 'нейтральная', 'щелочная'],
    ind[2] + '.'
  );
  const [reaction, left, right] = equilibrium[i % 5 + (i < 10 ? 0 : 5)],
    compression = i % 10 < 5;
  const direction =
    left === right ? 'не сместится' : left > right === compression ? 'к продуктам' : 'к реагентам';
  choice(
    'Для равновесия ' +
      reaction +
      ' при постоянной температуре объём сосуда ' +
      (compression ? 'уменьшили' : 'увеличили') +
      '. Куда сместится равновесие?',
    direction,
    ['к продуктам', 'к реагентам', 'не сместится'],
    'Слева ' +
      left +
      ', справа ' +
      right +
      ' моль газа по коэффициентам. Сжатие благоприятствует стороне с меньшим числом молей газа, расширение — с большим; при равенстве сдвига нет.'
  );
  const start = 4 + i,
    remaining = 2 + i * 0.5;
  quantity(
    'моль/л',
    'В сосуде постоянного объёма протекает реакция N₂ + 3H₂ ⇄ 2NH₃. Изначально аммиака нет, концентрация N₂ равна ' +
      start +
      ' моль/л. При равновесии осталось ' +
      decimal(remaining) +
      ' моль/л N₂. Найдите равновесную концентрацию NH₃ в моль/л.',
    decimal(2 * (start - remaining)),
    'Расход N₂ равен ' +
      decimal(start - remaining) +
      ' моль/л. По коэффициентам на каждый моль N₂ образуются два моля NH₃.'
  );
  choice(
    'Какая формула соответствует осадку в качественной реакции между ' +
      salt[0] +
      ' и ' +
      salt[1] +
      ' без избытка реагентов?',
    salt[2],
    ['KNO₃', 'NaCl', 'KCl'],
    salt[3] + '. Образовавшееся соединение малорастворимо.'
  );
  match('Сопоставьте вещество и его применение или характерный признак.', uses);
  const total = 120 + 20 * i,
    percent = 5 + i,
    water = total;
  quantity(
    '%',
    'К ' +
      total +
      ' г раствора с массовой долей соли ' +
      percent +
      ' % добавили ' +
      water +
      ' г воды. Определите новую массовую долю соли в процентах.',
    decimal(percent / 2),
    'Масса соли сохраняется. После разбавления масса раствора увеличилась вдвое, поэтому массовая доля уменьшилась вдвое.'
  );
  const heat = 178,
    amount = 10 + 2 * i;
  quantity(
    'кДж',
    'На разложение 1 моль CaCO₃ по уравнению CaCO₃ → CaO + CO₂ требуется ' +
      heat +
      ' кДж. Какое количество теплоты (кДж) потребуется для разложения ' +
      amount +
      ' г чистого CaCO₃? M(CaCO₃) = 100 г/моль.',
    decimal((heat * amount) / 100),
    'Количество вещества равно ' + decimal(amount / 100) + ' моль. Умножаем его на молярный тепловой эффект.'
  );
  const m = 50 + 10 * i,
    y = i < 10 ? 70 + 2 * i : 61 + 3 * (i - 10);
  quantity(
    'г',
    'Из ' +
      m +
      ' г чистого карбоната кальция получили оксид кальция с выходом ' +
      y +
      ' %. Найдите массу CaO в граммах. Используйте M(CaCO₃) = 100, M(CaO) = 56 г/моль.',
    decimal((m * 0.56 * y) / 100),
    'CaCO₃ → CaO + CO₂. Из одного моля карбоната получается один моль оксида. Теоретическая масса ' +
      decimal(m * 0.56) +
      ' г, фактическая составляет ' +
      y +
      ' % от неё.'
  );
  const silver = metal[3] === 'Ag',
    co = silver ? '2' : '';
  const reagents = rotate([...new Set([metal[0], metal[1], salt[0], salt[1], 'KNO₃'])], i);
  add(
    'Из перечня ' +
      reagents.join(', ') +
      ' выберите вещества, при взаимодействии которых на поверхности металла выделится ' +
      metal[3] +
      ', а в раствор перейдут ионы ' +
      metal[4] +
      '. Запишите молекулярное уравнение и электронный баланс, назовите окислитель и восстановитель.',
    metal[0] + ' + ' + co + metal[1] + ' → ' + metal[2] + ' + ' + co + metal[3],
    metal[0] +
      ' − 2e⁻ → ' +
      metal[4] +
      '. ' +
      (silver ? '2Ag⁺ + 2e⁻ → 2Ag' : metal[5] + ' + 2e⁻ → ' + metal[3]) +
      '. Числа отданных и принятых электронов равны. Восстановитель — ' +
      metal[0] +
      ', окислитель — ' +
      metal[5] +
      '.',
    'review'
  );
  add(
    'Из растворов ' +
      salt[0] +
      ', ' +
      salt[1] +
      ' и KNO₃ выберите два, при смешивании которых в стехиометрическом соотношении образуется ' +
      salt[2] +
      '. Запишите молекулярное и сокращённое ионное уравнения. Объясните, почему реакция идёт до конца.',
    salt[4],
    salt[3] + '. Ионы, сохранившиеся в растворе, сокращаются. Продукт ' + salt[2] + ' выпадает в осадок.',
    'review'
  );
  const inorganicEnd = [
    ['Ca(HCO₃)₂', 'CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂'],
    ['CuSO₄', 'CuO + H₂SO₄ → CuSO₄ + H₂O'],
    ['MgSO₄', 'MgO + H₂SO₄ → MgSO₄ + H₂O'],
    ['CaO', 'CaCO₃ → CaO + CO₂ (нагревание)'],
    ['Fe₂(SO₄)₃', 'Fe₂O₃ + 3H₂SO₄ → Fe₂(SO₄)₃ + 3H₂O'],
    ['CaCl₂', 'CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O'],
    ['Cu', 'CuO + H₂ → Cu + H₂O (нагревание)'],
    ['Mg(NO₃)₂', 'MgO + 2HNO₃ → Mg(NO₃)₂ + H₂O'],
    ['Ca(NO₃)₂', 'CaCO₃ + 2HNO₃ → Ca(NO₃)₂ + CO₂ + H₂O'],
    ['Fe', 'Fe₂O₃ + 3H₂ → 2Fe + 3H₂O (нагревание)'],
    ['Ca(NO₃)₂', 'CaCO₃ + 2HNO₃ → Ca(NO₃)₂ + CO₂ + H₂O'],
    ['Cu(NO₃)₂', 'CuO + 2HNO₃ → Cu(NO₃)₂ + H₂O'],
    ['MgCl₂', 'MgO + 2HCl → MgCl₂ + H₂O'],
    ['Ca(HCO₃)₂', 'CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂'],
    ['FeCl₃', 'Fe₂O₃ + 6HCl → 2FeCl₃ + 3H₂O'],
    ['CaO', 'CaCO₃ → CaO + CO₂ (нагревание)'],
    ['CuCl₂', 'CuO + 2HCl → CuCl₂ + H₂O'],
    ['MgBr₂', 'MgO + 2HBr → MgBr₂ + H₂O'],
    ['CaCl₂', 'CaCO₃ + 2HCl → CaCl₂ + CO₂ + H₂O'],
    ['Fe(NO₃)₃', 'Fe₂O₃ + 6HNO₃ → 2Fe(NO₃)₃ + 3H₂O']
  ][i];
  const organicEnd = [
    ['этаноат натрия', 'CH₃COOH + NaOH → CH₃COONa + H₂O'],
    ['этановая кислота', 'CH₃COONa + HCl → CH₃COOH + NaCl'],
    ['пропен', 'CH₃CH(OH)CH₃ → CH₃CH=CH₂ + H₂O (нагревание, Al₂O₃)'],
    null,
    ['этановая кислота', 'CH₃COOK + HCl → CH₃COOH + KCl'],
    ['метилэтаноат', 'CH₃COOH + CH₃OH ⇄ CH₃COOCH₃ + H₂O (кислотный катализ)'],
    ['метан', 'CH₃COONa + NaOH → CH₄ + Na₂CO₃ (нагревание с натронной известью)'],
    ['пропанон', 'CH₃CH(OH)CH₃ + CuO → CH₃COCH₃ + Cu + H₂O (нагревание)'],
    null,
    ['метан', 'CH₃COOK + KOH → CH₄ + K₂CO₃ (термическое декарбоксилирование)'],
    ['этаноат калия', 'CH₃COOH + KOH → CH₃COOK + H₂O'],
    ['метилэтаноат', 'CH₃COONa + CH₃Br → CH₃COOCH₃ + NaBr (нагревание)'],
    ['2-бромпропан', 'CH₃CH(OH)CH₃ + HBr → CH₃CHBrCH₃ + H₂O'],
    ['этанол', 'CH₃CH₂Cl + NaOH → CH₃CH₂OH + NaCl (водный раствор, нагревание)'],
    ['метилэтаноат', 'CH₃COOK + CH₃Br → CH₃COOCH₃ + KBr (нагревание)'],
    ['этилэтаноат', 'CH₃COOH + C₂H₅OH ⇄ CH₃COOC₂H₅ + H₂O (кислотный катализ)'],
    ['этилэтаноат', 'CH₃COONa + C₂H₅Br → CH₃COOC₂H₅ + NaBr (нагревание)'],
    ['2-хлорпропан', 'CH₃CH(OH)CH₃ + HCl → CH₃CHClCH₃ + H₂O (ZnCl₂)'],
    ['этен', 'CH₃CH₂Cl + KOH → CH₂=CH₂ + KCl + H₂O (спиртовой раствор, нагревание)'],
    ['этилэтаноат', 'CH₃COOK + C₂H₅Br → CH₃COOC₂H₅ + KBr (нагревание)']
  ][i];
  const inorganicScheme = chain[0] + ' → ' + inorganicEnd[0];
  const organicStart =
    i === 3
      ? ['этин', 'HC≡CH + H₂O → CH₃CHO (каталитическая гидратация)']
      : ['этанол', 'CH₃CH₂OH + CuO → CH₃CHO + Cu + H₂O (нагревание)'];
  const organicScheme = organicEnd ? oc[0] + ' → ' + organicEnd[0] : organicStart[0] + ' → ' + oc[0];
  const organicSteps = organicEnd ? oc[1] + ' | ' + organicEnd[1] : organicStart[1] + ' | ' + oc[1];
  add(
    'Напишите уравнения четырёх последовательных превращений. Для каждого перехода укажите реагент или условие. ' +
      inorganicScheme +
      '.',
    inorganicScheme,
    (chain[1] + ' | ' + inorganicEnd[1]).replaceAll(' | ', '.\n') + '.',
    'review'
  );
  add(
    'Для схемы ' +
      organicScheme +
      ' запишите уравнения четырёх реакций, используя структурные или сокращённые структурные формулы органических веществ. Укажите необходимые условия.',
    organicScheme,
    organicSteps.replaceAll(' | ', '.\n') + '.',
    'review'
  );
  const c = 2 + i,
    h = 2 * c + 2,
    gas = (44 * c) / 10,
    h2o = (18 * (c + 1)) / 10,
    molar = 14 * c + 2;
  add(
    'Известно, что вещество — ациклический предельный углеводород неразветвлённого строения. При полном сгорании образца получили ' +
      decimal(gas) +
      ' г CO₂ и ' +
      decimal(h2o) +
      ' г воды. Молярная масса вещества ' +
      molar +
      ' г/моль. Определите молекулярную формулу, приведите структурную формулу и обоснуйте ответ расчётом.',
    'C' + sub(c) + 'H' + sub(h),
    'Количество атомов углерода равно количеству CO₂: ' +
      decimal(gas / 44) +
      ' моль. Количество атомов водорода вдвое больше количества воды: ' +
      decimal((2 * h2o) / 18) +
      ' моль. Масса углеводорода по этим количествам равна ' +
      decimal(molar / 10) +
      ' г, значит, сгорело 0,1 моль. На молекулу приходятся ' +
      c +
      ' атомов C и ' +
      h +
      ' атомов H. Неразветвлённая цепь: ' +
      (c === 2 ? 'CH₃–CH₃' : 'CH₃–(CH₂)' + sub(c - 2) + '–CH₃') +
      '.',
    'review'
  );
  const solid = 20 + 2 * i,
    purity = i < 10 ? 70 + i * 2 : 71 + (i - 10) * 2,
    sol = 150 + 10 * i,
    pct = 12 + i,
    carbonate = (solid * purity) / 100,
    n = carbonate / 100,
    acid = (sol * pct) / 100;
  const released = n * 44,
    finalMass = sol + carbonate - released,
    product = n * 111;
  add(
    'Образец CaCO₃ с инертной нерастворимой примесью массой ' +
      solid +
      ' г (массовая доля CaCO₃ ' +
      purity +
      ' %) внесли в ' +
      sol +
      ' г раствора HCl с массовой долей ' +
      pct +
      ' %. После окончания реакции отфильтровали твёрдый остаток. CO₂ полностью удалился. Найдите массовую долю CaCl₂ в фильтрате в процентах, округлите до сотых. Молярные массы CaCO₃, HCl, CO₂, CaCl₂ равны соответственно 100, 36,5, 44 и 111 г/моль.',
    decimal(Number(((100 * product) / finalMass).toFixed(2))) + ' %',
    'CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O. Карбоната ' +
      decimal(carbonate) +
      ' г, или ' +
      decimal(n) +
      ' моль. Для его растворения требуется ' +
      decimal(73 * n) +
      ' г HCl, в растворе имеется ' +
      decimal(acid) +
      ' г, поэтому кислота в избытке. Соли образуется ' +
      decimal(product) +
      ' г, уходит ' +
      decimal(released) +
      ' г CO₂. В фильтрате ' +
      decimal(finalMass) +
      ' г, инертная примесь в него не входит. Массу соли делим на массу фильтрата и умножаем на 100 %.',
    'review'
  );
  return tasks;
}
module.exports = { chemistryVariant, chemistryCount: rows.length };
