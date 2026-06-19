(function () {
  const TOTAL_STEPS = 5;
  const RESULT_STEP = 6;
  let currentStep = 1;
  let generatedPlan = null;

  const progressWrap = document.getElementById('progressWrap');
  const progressLabel = document.getElementById('progressLabel');
  const progressPercent = document.getElementById('progressPercent');
  const progressBar = document.getElementById('progressBar');
  const progressFill = document.getElementById('progressFill');
  const resultContent = document.getElementById('resultContent');
  const downloadBtn = document.getElementById('downloadBtn');
  const metabolismPreview = document.getElementById('metabolismPreview');
  const previewBmr = document.getElementById('previewBmr');
  const previewTdee = document.getElementById('previewTdee');

  function getProfileValues() {
    const gender = document.querySelector('input[name="gender"]:checked')?.value;
    const age = parseInt(document.getElementById('inputAge')?.value, 10);
    const weight = parseFloat(document.getElementById('inputWeight')?.value);
    const height = parseInt(document.getElementById('inputHeight')?.value, 10);
    const activity = document.querySelector('input[name="activity"]:checked')?.value || 'sedentary';
    return { gender, age, weight, height, activity };
  }

  function isProfileValid() {
    const { gender, age, weight, height } = getProfileValues();
    return (
      !!gender
      && age >= 16 && age <= 80
      && weight >= 40 && weight <= 200
      && height >= 130 && height <= 220
    );
  }

  function getChoices() {
    const profile = getProfileValues();
    return {
      ...profile,
      goal: document.querySelector('input[name="goal"]:checked')?.value,
      duration: document.querySelector('input[name="duration"]:checked')?.value,
      budget: document.querySelector('input[name="budget"]:checked')?.value,
      diet: document.querySelector('input[name="diet"]:checked')?.value || 'omnivore',
      sweet: document.querySelector('input[name="sweet"]:checked')?.value || 'chocolate',
    };
  }

  function updateMetabolismPreview() {
    if (!isProfileValid()) {
      metabolismPreview.hidden = true;
      return;
    }

    const profile = getProfileValues();
    const { bmr, tdee } = calculateMetabolism(profile);
    previewBmr.textContent = `${bmr} ккал`;
    previewTdee.textContent = `${tdee} ккал`;
    metabolismPreview.hidden = false;
  }

  function updateProgress() {
    if (currentStep === RESULT_STEP) {
      progressWrap.hidden = true;
      return;
    }

    progressWrap.hidden = false;
    const percent = Math.round((currentStep / TOTAL_STEPS) * 100);
    progressLabel.textContent = `Шаг ${currentStep} из ${TOTAL_STEPS}`;
    progressPercent.textContent = `${percent}%`;
    progressFill.style.width = `${percent}%`;
    progressBar.setAttribute('aria-valuenow', percent);
  }

  function showStep(step) {
    document.querySelectorAll('.step').forEach((el) => {
      el.classList.toggle('step--active', Number(el.dataset.step) === step);
    });
    currentStep = step;
    updateProgress();
    if (step === 1) updateMetabolismPreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validateStep(step) {
    if (step === 1) return isProfileValid();
    if (step === 2) return !!document.querySelector('input[name="goal"]:checked');
    if (step === 3) return !!document.querySelector('input[name="duration"]:checked');
    if (step === 4) return !!document.querySelector('input[name="budget"]:checked');
    return true;
  }

  function updateNextButton(stepEl) {
    const step = Number(stepEl.dataset.step);
    const nextBtn = stepEl.querySelector('[data-action="next"]');
    if (nextBtn) {
      nextBtn.disabled = !validateStep(step);
    }
  }

  function renderResult(plan) {
    const durationNote = plan.summary.totalDays > plan.summary.displayDays
      ? `<p class="result-header__subtitle">Показан пример на 7 дней. Полный цикл — ${plan.summary.totalDays} дней (блюда повторяются с вариациями).</p>`
      : `<p class="result-header__subtitle">Персональный план на ${plan.summary.displayDays} дней</p>`;

    const deficitNote = plan.metabolism.deficit > 0
      ? `−${plan.metabolism.deficit} ккал от нормы`
      : 'без дефицита';

    const daysHtml = plan.days.map((day) => `
      <article class="day-menu">
        <header class="day-menu__header">
          <span class="day-menu__title">${day.name} · день ${day.dayNumber}</span>
          <span class="day-menu__kcal">${day.totalKcal} ккал</span>
        </header>
        <div class="day-menu__meals">
          ${day.meals.map((m) => `
            <div class="meal-row">
              <span class="meal-row__time">${m.time}</span>
              <div>
                <div class="meal-row__name">${m.name}</div>
                <div class="meal-row__desc">${m.desc}</div>
              </div>
              <span class="meal-row__kcal">${m.kcal} ккал</span>
            </div>
          `).join('')}
        </div>
      </article>
    `).join('');

    const tipsHtml = plan.tips.map((t) => `<li>${t}</li>`).join('');
    const shoppingHtml = plan.shoppingList.map((i) => `<span class="shopping-list__item">${i}</span>`).join('');

    resultContent.innerHTML = `
      <div class="result-header">
        <div class="result-header__badge">✓ Меню готово</div>
        <h2 class="result-header__title">Ваш план питания</h2>
        ${durationNote}
      </div>

      <div class="metabolism-block">
        <h3 class="metabolism-block__title">Ваш обмен веществ</h3>
        <p class="metabolism-block__desc">
          ${plan.labels.gender}, ${plan.metabolism.age} лет · ${plan.metabolism.weight} кг · ${plan.metabolism.height} см · ${plan.labels.activity}
        </p>
        <div class="result-summary result-summary--metabolism">
          <div class="summary-card">
            <div class="summary-card__value">${plan.summary.bmr}</div>
            <div class="summary-card__label">БМР, ккал/день</div>
          </div>
          <div class="summary-card">
            <div class="summary-card__value">${plan.summary.tdee}</div>
            <div class="summary-card__label">суточная норма</div>
          </div>
          <div class="summary-card summary-card--accent">
            <div class="summary-card__value">${plan.summary.targetKcal}</div>
            <div class="summary-card__label">целевая норма (${deficitNote})</div>
          </div>
          <div class="summary-card">
            <div class="summary-card__value">~${plan.summary.avgKcal}</div>
            <div class="summary-card__label">в меню (средн.)</div>
          </div>
        </div>
        <p class="metabolism-block__note">Расчёт по формуле Миффлина — Сан Жеора с учётом пола, возраста, веса, роста и активности.</p>
      </div>

      <div class="result-summary">
        <div class="summary-card">
          <div class="summary-card__value">${plan.summary.totalDays}</div>
          <div class="summary-card__label">дней плана</div>
        </div>
        <div class="summary-card">
          <div class="summary-card__value">${plan.summary.budgetPerDay} ₽</div>
          <div class="summary-card__label">бюджет / день</div>
        </div>
        <div class="summary-card">
          <div class="summary-card__value">${plan.summary.dessertPerWeek}</div>
          <div class="summary-card__label">десертов в неделю</div>
        </div>
      </div>

      <div class="result-tips">
        <h3>Советы для вашей цели «${plan.labels.goal}»</h3>
        <ul>${tipsHtml}</ul>
      </div>

      ${daysHtml}

      <div class="shopping-list">
        <h3>Список покупок на неделю</h3>
        <div class="shopping-list__grid">${shoppingHtml}</div>
      </div>
    `;
  }

  function downloadMenu() {
    if (!generatedPlan) return;
    const text = menuToText(generatedPlan);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `menu-sladkoezhki-${date}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function restart() {
    document.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.checked = input.defaultChecked;
    });
    document.querySelectorAll('.form-input').forEach((input) => {
      input.value = '';
    });
    metabolismPreview.hidden = true;
    document.querySelectorAll('.step').forEach(updateNextButton);
    generatedPlan = null;
    showStep(1);
  }

  document.getElementById('app').addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!action) return;

    if (action === 'next') {
      if (!validateStep(currentStep)) return;
      showStep(currentStep + 1);
    } else if (action === 'back') {
      showStep(currentStep - 1);
    } else if (action === 'finish') {
      const choices = getChoices();
      generatedPlan = generateMenu(choices);
      renderResult(generatedPlan);
      showStep(RESULT_STEP);
    } else if (action === 'restart') {
      restart();
    }
  });

  document.querySelectorAll('.step').forEach((stepEl) => {
    stepEl.addEventListener('change', () => {
      updateNextButton(stepEl);
      if (Number(stepEl.dataset.step) === 1) updateMetabolismPreview();
    });
    stepEl.addEventListener('input', () => {
      updateNextButton(stepEl);
      if (Number(stepEl.dataset.step) === 1) updateMetabolismPreview();
    });
  });

  downloadBtn.addEventListener('click', downloadMenu);

  updateProgress();
})();
