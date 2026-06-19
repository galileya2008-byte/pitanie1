function pickFromPool(pool, index) {
  return pool[index % pool.length];
}

function calculateBMR(gender, weight, height, age) {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === 'male' ? base + 5 : base - 161;
}

function calculateMetabolism({ gender, age, weight, height, activity }) {
  const bmr = calculateBMR(gender, weight, height, age);
  const multiplier = ACTIVITY_MULTIPLIER[activity] || 1.375;
  const tdee = Math.round(bmr * multiplier);
  return {
    bmr: Math.round(bmr),
    tdee,
    activityMultiplier: multiplier,
  };
}

function calculateTargetCalories(metabolism, goal, gender) {
  const { deficit, dessert } = GOAL_CALORIES[goal];
  const minKcal = MIN_DAILY_CALORIES[gender] || 1200;
  const base = Math.max(minKcal, metabolism.tdee - deficit);

  return {
    base,
    dessert,
    tdee: metabolism.tdee,
    bmr: metabolism.bmr,
    deficit,
    minKcal,
  };
}

function getDaysCount(duration) {
  const map = { week: 7, 'two-weeks': 14, month: 28, quarter: 84 };
  return map[duration] || 7;
}

function getDisplayDaysCount(duration) {
  const map = { week: 7, 'two-weeks': 7, month: 7, quarter: 7 };
  return map[duration] || 7;
}

function generateMenu(choices) {
  const { goal, duration, budget, diet, sweet, gender, age, weight, height, activity } = choices;
  const metabolism = calculateMetabolism({ gender, age, weight, height, activity });
  const cal = calculateTargetCalories(metabolism, goal, gender);
  const dietMeals = (slot) => MEALS[slot][diet][budget];

  const totalDays = getDaysCount(duration);
  const displayDays = getDisplayDaysCount(duration);
  const days = [];

  for (let d = 0; d < displayDays; d++) {
    const breakfast = pickFromPool(dietMeals('breakfast'), d);
    const lunch = pickFromPool(dietMeals('lunch'), d + 1);
    const snack = pickFromPool(dietMeals('snack'), d + 2);
    const dessert = DESSERTS[sweet][budget];

    const dinnerKcal = Math.max(
      350,
      cal.base - breakfast.kcal - lunch.kcal - snack.kcal - dessert.kcal
    );

    const dinner = buildDinner(diet, budget, d, dinnerKcal);

    const meals = [
      { time: 'Завтрак', ...breakfast },
      { time: 'Обед', ...lunch },
      { time: 'Перекус', ...snack },
      { time: 'Ужин', ...dinner },
      { time: 'Десерт', ...dessert },
    ];

    const dayKcal = meals.reduce((sum, m) => sum + m.kcal, 0);

    days.push({
      name: DAY_NAMES[d % 7],
      dayNumber: d + 1,
      meals,
      totalKcal: dayKcal,
    });
  }

  const shoppingList = buildShoppingList(days, diet, budget, sweet);
  const tips = TIPS[goal];
  const avgKcal = Math.round(days.reduce((s, d) => s + d.totalKcal, 0) / days.length);
  const budgetPerDay = { economy: '~600–800', medium: '~900–1 400', premium: '~1 500–2 200' };

  return {
    choices,
    labels: {
      goal: LABELS.goal[goal],
      duration: LABELS.duration[duration],
      budget: LABELS.budget[budget],
      diet: LABELS.diet[diet],
      sweet: LABELS.sweet[sweet],
      gender: LABELS.gender[gender],
      activity: LABELS.activity[activity],
    },
    metabolism: {
      bmr: cal.bmr,
      tdee: cal.tdee,
      targetKcal: cal.base,
      deficit: cal.deficit,
      age,
      weight,
      height,
    },
    summary: {
      avgKcal,
      totalDays,
      displayDays,
      budgetPerDay: budgetPerDay[budget],
      dessertPerWeek: goal === 'maintain' ? '4–5' : '5–7',
      bmr: cal.bmr,
      tdee: cal.tdee,
      targetKcal: cal.base,
    },
    days,
    shoppingList,
    tips,
  };
}

function buildDinner(diet, budget, dayIndex, targetKcal) {
  const dinners = {
    omnivore: {
      economy: [
        { name: 'Куриный суп с овощами', desc: '300 мл, курица, морковь, сельдерей' },
        { name: 'Тефтели из индейки', desc: '3 шт., томатный соус, салат' },
        { name: 'Рыбные котлеты', desc: '2 шт., картофель запечённый' },
        { name: 'Говядина тушёная', desc: '120 г, кабачок, лук' },
        { name: 'Омлет с овощами', desc: '2 яйца, перец, помидор' },
        { name: 'Курица с овощами на сковороде', desc: '130 г, цукини, баклажан' },
        { name: 'Салат с тунцом и яйцом', desc: 'Тунец, яйцо, овощи, масло' },
      ],
      medium: [
        { name: 'Лосось запечённый', desc: '150 г, спаржа, лимон' },
        { name: 'Курица терияки', desc: '150 г, брокколи, рис 100 г' },
        { name: 'Том ям с креветками', desc: 'Лёгкий суп, креветки, грибы' },
        { name: 'Стейк из индейки', desc: '160 г, салат, запечённые овощи' },
        { name: 'Паста с морепродуктами', desc: '70 г сухой, мидии, кальмар' },
        { name: 'Боул Поке', desc: 'Рис, лосось, овощи, соус' },
        { name: 'Утка с яблоком', desc: '140 г, яблоко, зелень' },
      ],
      premium: [
        { name: 'Филе лосося су-вид', desc: '180 г, спаржа, соус' },
        { name: 'Томагавк мини-стейк', desc: '150 г, трюфельное масло' },
        { name: 'Устрицы и морепродукты', desc: 'Ассорти, лимон, зелень' },
        { name: 'Утиная грудка', desc: '160 г, вишнёвый соус' },
        { name: 'Тартар из говядины', desc: '150 г, каперсы, яйцо' },
        { name: 'Лобстер', desc: '150 г, сливочное масло, спаржа' },
        { name: 'Вагю на гриле', desc: '120 г, овощи гриль' },
      ],
    },
    vegetarian: {
      economy: [
        { name: 'Овощное рагу', desc: 'Кабачок, баклажан, томаты' },
        { name: 'Суп из чечевицы', desc: '300 мл, специи' },
        { name: 'Гречка с грибами', desc: '150 г гречки, шампиньоны' },
        { name: 'Котлеты из нута', desc: '2 шт., салат' },
        { name: 'Перец фаршированный', desc: 'Рис, овощи, сыр' },
        { name: 'Тушёная капуста', desc: 'С морковью и томатом' },
        { name: 'Омлет с зеленью', desc: '2 яйца, укроп, петрушка' },
      ],
      medium: [
        { name: 'Ризотто с грибами', desc: 'Арборио, пармезан, шампиньоны' },
        { name: 'Паста с песто', desc: '80 г сухой, базилик, кедровые орехи' },
        { name: 'Боул с тофу', desc: 'Тофу, киноа, овощи, соус' },
        { name: 'Лазанья овощная', desc: 'Цукини, баклажан, сыр' },
        { name: 'Карри с нутом', desc: 'Нут, кокосовое молоко, рис' },
        { name: 'Фалафель с хумусом', desc: '4 шт., овощи, лаваш' },
        { name: 'Шакшука', desc: 'Яйца в томатном соусе' },
      ],
      premium: [
        { name: 'Трюфельное ризотто', desc: 'Арборио, трюфельное масло' },
        { name: 'Паста с трюфелем', desc: 'Феттучине, грибы, пармезан' },
        { name: 'Боул с авокадо', desc: 'Киноа, авокадо, эдамаме' },
        { name: 'Энчилада с фасолью', desc: 'Тортилья, фасоль, сыр, соус' },
        { name: 'Гаспачо + брускетта', desc: 'Холодный суп, томаты, базилик' },
        { name: 'Пицца на цельнозерновом', desc: 'Тонкое тесто, овощи, моцарелла' },
        { name: 'Равиоли с рикоттой', desc: 'Домашние, шпинат, сливочный соус' },
      ],
    },
    pescatarian: {
      economy: [
        { name: 'Рыба запечённая', desc: '150 г минтая, лимон, зелень' },
        { name: 'Уха лёгкая', desc: '300 мл, рыба, картофель' },
        { name: 'Салат с тунцом', desc: 'Тунец, фасоль, овощи' },
        { name: 'Креветки с овощами', desc: '120 г, перец, лук' },
        { name: 'Рыбные тефтели', desc: '3 шт., томатный соус' },
        { name: 'Судак на пару', desc: '150 г, брокколи' },
        { name: 'Паэлья с морепродуктами', desc: 'Рис, мидии, кальмар' },
      ],
      medium: [
        { name: 'Лосось на гриле', desc: '160 г, овощи, соус' },
        { name: 'Паста с креветками', desc: '80 г сухой, чеснок, петрушка' },
        { name: 'Том ям', desc: 'Креветки, грибы, кокосовое молоко' },
        { name: 'Тартар из тунца', desc: '150 г, авокадо, соевый соус' },
        { name: 'Морской окунь', desc: '170 г, каперсы, лимон' },
        { name: 'Севиче', desc: 'Белая рыба, лайм, кинза' },
        { name: 'Ризотто с креветками', desc: 'Арборио, креветки, пармезан' },
      ],
      premium: [
        { name: 'Лобстер на гриле', desc: '200 г, сливочное масло' },
        { name: 'Устрицы', desc: '6 шт., лимон, соус' },
        { name: 'Тунец татаки', desc: '160 г, кунжут, васаби' },
        { name: 'Морской гребешок', desc: '150 г, пюре из цветной капусты' },
        { name: 'Дорадо целиком', desc: '300 г, розмарин, оливковое масло' },
        { name: 'Карпаччо из лосося', desc: '150 г, каперсы, руккола' },
        { name: 'Паэлья с дары моря', desc: 'Рис, лобстер, мидии, кальмар' },
      ],
    },
  };

  const item = pickFromPool(dinners[diet][budget], dayIndex);
  return { ...item, kcal: targetKcal };
}

function buildShoppingList(days, diet, budget, sweet) {
  const base = [
    'Овсянка / гречка / киноа',
    'Яйца (10–15 шт.)',
    'Овощи сезонные (3–4 кг)',
    'Зелень свежая',
    'Оливковое масло',
    'Специи и травы',
  ];

  const dietItems = {
    omnivore: ['Куриная грудка / индейка (1–1,5 кг)', 'Рыба (500–800 г)', budget === 'premium' ? 'Лосось / говядина премиум' : 'Консервированный тунец'],
    vegetarian: ['Творог / йогурт (1 кг)', 'Нут / фасоль консервированная', 'Сыр твёрдый (200 г)', 'Тофу (300 г)'],
    pescatarian: ['Рыба свежая (800 г–1 кг)', 'Креветки / морепродукты', 'Консервированный тунец'],
  };

  const sweetItems = {
    chocolate: ['Горький шоколад 85% (100 г)', 'Какао без сахара'],
    fruits: ['Ягоды свежие / замороженные', 'Яблоки, бананы, цитрусовые'],
    baking: ['Цельнозерновая мука', 'Бананы спелые', 'Разрыхлитель'],
    dairy: ['Творог 5% (500 г)', 'Греческий йогурт', 'Мёд натуральный'],
  };

  const budgetExtras = {
    economy: ['Замороженные овощи', 'Крупы в большой упаковке'],
    medium: ['Авокадо (2–3 шт.)', 'Орехи смешанные (200 г)', 'Протеиновые батончики'],
    premium: ['Авокадо (4–5 шт.)', 'Лосось / морепродукты премиум', 'Органические ягоды', 'Кокосовое молоко'],
  };

  return [...base, ...dietItems[diet], ...sweetItems[sweet], ...budgetExtras[budget]];
}

function menuToText(plan) {
  const lines = [];
  const now = new Date().toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  lines.push('═══════════════════════════════════════════════════════');
  lines.push('  МЕНЮ ДЛЯ СЛАДКОЕЖЕК — ПЛАН ПИТАНИЯ');
  lines.push('═══════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`Дата составления: ${now}`);
  lines.push('');
  lines.push('── Ваши параметры ──');
  lines.push(`  Пол:           ${plan.labels.gender}`);
  lines.push(`  Возраст:       ${plan.metabolism.age} лет`);
  lines.push(`  Вес:           ${plan.metabolism.weight} кг`);
  lines.push(`  Рост:          ${plan.metabolism.height} см`);
  lines.push(`  Активность:    ${plan.labels.activity}`);
  lines.push(`  Цель:          ${plan.labels.goal}`);
  lines.push(`  Срок:          ${plan.labels.duration} (план на ${plan.summary.totalDays} дн.)`);
  lines.push(`  Бюджет:        ${plan.labels.budget} (${plan.summary.budgetPerDay} ₽/день)`);
  lines.push(`  Питание:       ${plan.labels.diet}`);
  lines.push(`  Сладкое:       ${plan.labels.sweet}`);
  lines.push('');
  lines.push('── Расчёт обмена веществ (Миффлин — Сан Жеор) ──');
  lines.push(`  БМР:           ${plan.summary.bmr} ккал/день`);
  lines.push(`  Суточная норма: ${plan.summary.tdee} ккал/день`);
  lines.push(`  Целевая норма:  ${plan.summary.targetKcal} ккал/день`);
  lines.push(`  В меню (средн.): ~${plan.summary.avgKcal} ккал/день`);
  lines.push('');
  lines.push('── Рекомендации ──');
  plan.tips.forEach((t) => lines.push(`  • ${t}`));
  lines.push('');
  lines.push('── Пример меню на неделю ──');
  lines.push('');

  plan.days.forEach((day) => {
    lines.push(`▸ ${day.name} (день ${day.dayNumber}) — ${day.totalKcal} ккал`);
    day.meals.forEach((m) => {
      lines.push(`  ${m.time.padEnd(10)} ${m.name} — ${m.kcal} ккал`);
      lines.push(`             ${m.desc}`);
    });
    lines.push('');
  });

  if (plan.summary.totalDays > plan.summary.displayDays) {
    lines.push(`  * Полный план на ${plan.summary.totalDays} дн. — ротируйте блюда недели циклически.`);
    lines.push('');
  }

  lines.push('── Список покупок на неделю ──');
  plan.shoppingList.forEach((item) => lines.push(`  □ ${item}`));
  lines.push('');
  lines.push('───────────────────────────────────────────────────────');
  lines.push('Не является медицинской рекомендацией.');
  lines.push('При заболеваниях проконсультируйтесь с врачом или диетологом.');
  lines.push('═══════════════════════════════════════════════════════');

  return lines.join('\n');
}
