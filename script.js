/* =========================================================
   AI-консультант по таргетированной рекламе
   Логика построена на базе экспертных правил (rule-based AI):
   ключевые слова ниши -> площадки, интересы, KPI, бюджет.
   ========================================================= */

// -------- База знаний по нишам --------
const NICHE_RULES = [
  {
    keys: ['маник', 'ногт', 'бров', 'ресниц', 'парикмахер', 'барбер', 'салон красоты', 'космет'],
    platforms: ['Instagram', 'TikTok'],
    interests: ['красота и уход', 'салоны красоты', 'мода', 'локальный бизнес рядом'],
    tips: [
      'Снимайте короткие видео "до/после" — это лучший формат для beauty-ниши.',
      'Используйте геотаргетинг радиусом 3–5 км от точки — клиенты ищут мастера рядом.'
    ]
  },
  {
    keys: ['еда', 'доставк', 'ресторан', 'кафе', 'суши', 'пицц', 'кухня'],
    platforms: ['Instagram', 'TikTok', 'Google (поиск и карты)'],
    interests: ['доставка еды', 'рестораны', 'фудблогеры', 'скидки и акции'],
    tips: [
      'Показывайте сам продукт крупным планом — еда "продаёт" визуалом.',
      'Настройте отдельную кампанию на время обеда и ужина (12:00–14:00, 18:00–21:00).'
    ]
  },
  {
    keys: ['курс', 'обучен', 'школа', 'репетитор', 'english', 'английск', 'язык'],
    platforms: ['Instagram', 'YouTube', 'Facebook'],
    interests: ['онлайн-образование', 'саморазвитие', 'иностранные языки', 'карьера и рост'],
    tips: [
      'Ведите на бесплатный вводный урок или мини-тест уровня — это снижает порог входа.',
      'Тестируйте отзывы учеников в формате видео — доверие критично в edu-нише.'
    ]
  },
  {
    keys: ['одежд', 'магазин', 'shop', 'бренд', 'обув', 'аксессуар'],
    platforms: ['Instagram', 'TikTok', 'Google Shopping'],
    interests: ['онлайн-шопинг', 'мода и стиль', 'аналоги брендов', 'акции и распродажи'],
    tips: [
      'Используйте карусели с несколькими товарами — рост CTR за счёт выбора.',
      'Настройте динамический ретаргетинг на тех, кто смотрел товар, но не купил.'
    ]
  },
  {
    keys: ['фитнес', 'спортзал', 'трен', 'йога', 'бассейн', 'зал'],
    platforms: ['Instagram', 'TikTok'],
    interests: ['фитнес и здоровье', 'ЗОЖ', 'похудение', 'спортивное питание'],
    tips: [
      'Формат "до/после" и короткие видео с тренировок работают лучше статики.',
      'Предложите пробное занятие как оффер первого касания.'
    ]
  },
  {
    keys: ['недвижим', 'квартир', 'риелтор', 'дом', 'аренда жилья'],
    platforms: ['Facebook', 'Instagram', 'Google (поиск)'],
    interests: ['покупка недвижимости', 'ипотека', 'ремонт и дизайн интерьера'],
    tips: [
      'Видео-обзор объекта конвертит в разы лучше фото-карусели.',
      'Сегментируйте аудиторию отдельно на "покупка" и "аренда" — офферы разные.'
    ]
  },
  {
    keys: ['app', 'приложен', 'мобильн'],
    platforms: ['TikTok', 'Instagram', 'Google Ads (UAC)'],
    interests: ['мобильные приложения', 'технологии', 'похожая категория приложений'],
    tips: [
      'Для установок приложений используйте видео с демонстрацией интерфейса первые 3 секунды.',
      'Google UAC часто даёт более дешёвые установки при автоматическом таргетинге.'
    ]
  }
];

const DEFAULT_RULE = {
  platforms: ['Instagram', 'Facebook'],
  interests: ['локальный бизнес', 'покупки онлайн', 'акции и скидки'],
  tips: [
    'Начните с 2–3 вариантов креатива и соберите статистику 3–5 дней перед выводами.',
    'Добавьте четкий призыв к действию (CTA) в первые секунды видео или в заголовок.'
  ]
};

const GOAL_LABELS = {
  leads: 'Заявки / лиды',
  sales: 'Продажи в интернет-магазине',
  subs: 'Подписчики / охват',
  calls: 'Звонки и визиты офлайн',
  app: 'Установки приложения'
};

const GOAL_KPIS = {
  leads: ['цена за лид (CPL)', 'конверсия из клика в заявку', 'CTR объявления'],
  sales: ['ROAS', 'цена за покупку (CPA)', 'средний чек'],
  subs: ['цена за подписчика', 'вовлечённость (ER)', 'охват'],
  calls: ['цена за звонок', 'конверсия в визит', 'частота показов'],
  app: ['цена за установку (CPI)', 'удержание (retention)', 'CTR']
};

const GOAL_BUDGET_SPLIT = {
  leads: [
    { label: 'Тестирование аудиторий', pct: 30 },
    { label: 'Масштабирование лучших связок', pct: 50 },
    { label: 'Ретаргетинг', pct: 20 }
  ],
  sales: [
    { label: 'Холодная аудитория', pct: 45 },
    { label: 'Ретаргетинг (брошенные корзины)', pct: 35 },
    { label: 'Look-alike на покупателей', pct: 20 }
  ],
  subs: [
    { label: 'Охват новой аудитории', pct: 60 },
    { label: 'Вовлечение (лайки/комменты)', pct: 25 },
    { label: 'Ретаргетинг на вовлечённых', pct: 15 }
  ],
  calls: [
    { label: 'Локальная аудитория рядом', pct: 55 },
    { label: 'Ретаргетинг посетителей сайта', pct: 25 },
    { label: 'Look-alike на клиентов', pct: 20 }
  ],
  app: [
    { label: 'Установки (широкий таргетинг)', pct: 60 },
    { label: 'Look-alike на активных пользователей', pct: 25 },
    { label: 'Ретаргетинг незавершивших регистрацию', pct: 15 }
  ]
};

function findNicheRule(nicheText) {
  const lower = nicheText.toLowerCase();
  for (const rule of NICHE_RULES) {
    if (rule.keys.some(k => lower.includes(k))) return rule;
  }
  return DEFAULT_RULE;
}

function presenceTip(presence) {
  switch (presence) {
    case 'none':
      return 'У вас пока нет сайта или соцсетей — начните с простой посадочной страницы или заполненной страницы в Instagram, иначе трафик будет "утекать в никуда".';
    case 'social':
      return 'Соцсети есть, сайта нет — используйте формат лидов внутри платформы (Lead Ads) или направляйте клиентов в Direct/WhatsApp.';
    case 'site':
      return 'Сайт есть, соцсети слабые — усильте визуал в соцсетях перед запуском рекламы, это повышает доверие при переходе с объявления.';
    case 'both':
      return 'У вас есть и сайт, и соцсети — можно тестировать оба направления трафика параллельно и сравнивать стоимость результата.';
    default:
      return '';
  }
}

function renderChips(container, items) {
  container.innerHTML = '';
  items.forEach(text => {
    const el = document.createElement('span');
    el.className = 'chip';
    el.textContent = text;
    container.appendChild(el);
  });
}

function renderBudgetSplit(container, splitRules, totalBudget) {
  container.innerHTML = '';
  splitRules.forEach(row => {
    const amount = Math.round((row.pct / 100) * totalBudget);
    const wrap = document.createElement('div');
    wrap.className = 'budget-row';
    wrap.innerHTML = `
      <div class="budget-row__label">
        <span>${row.label}</span>
        <strong>${row.pct}% · $${amount}</strong>
      </div>
      <div class="budget-bar"><div class="budget-bar__fill" style="width:${row.pct}%"></div></div>
    `;
    container.appendChild(wrap);
  });
}

function buildAudience(city, ageMin, ageMax, presence) {
  const items = [
    `<strong>Гео:</strong> ${city} и ближайшие районы (радиус подбирается по нише)`,
    `<strong>Возраст:</strong> ${ageMin}–${ageMax} лет`,
    `<strong>Статус:</strong> ${presenceTip(presence)}`
  ];
  return items;
}

function generateStrategy(data) {
  const rule = findNicheRule(data.niche);
  const budgetSplitRules = GOAL_BUDGET_SPLIT[data.goal] || GOAL_BUDGET_SPLIT.leads;
  const kpis = GOAL_KPIS[data.goal] || GOAL_KPIS.leads;

  document.getElementById('resultTitle').textContent = `Стратегия для «${data.niche}»`;
  document.getElementById('resultGoalTag').textContent = GOAL_LABELS[data.goal];

  renderChips(document.getElementById('platforms'), rule.platforms);
  renderChips(document.getElementById('interests'), rule.interests);
  renderChips(document.getElementById('kpis'), kpis);

  const audienceList = document.getElementById('audience');
  audienceList.innerHTML = '';
  buildAudience(data.city, data.ageMin, data.ageMax, data.presence).forEach(html => {
    const li = document.createElement('li');
    li.innerHTML = html;
    audienceList.appendChild(li);
  });

  renderBudgetSplit(document.getElementById('budgetSplit'), budgetSplitRules, data.budget);

  const tipsList = document.getElementById('creativeTips');
  tipsList.innerHTML = '';
  [...rule.tips, `Бюджет $${data.budget}/мес — ${budgetHint(data.budget)}`].forEach(tip => {
    const li = document.createElement('li');
    li.textContent = tip;
    tipsList.appendChild(li);
  });

  document.getElementById('placeholder').hidden = true;
  document.getElementById('resultContent').hidden = false;
}

function budgetHint(budget) {
  if (budget < 50) return 'этого достаточно только для узкого локального теста, расширять аудиторию пока рано.';
  if (budget < 150) return 'хватит для теста 2–3 аудиторий и первичной оптимизации.';
  if (budget < 500) return 'можно уверенно тестировать несколько сегментов и подключать ретаргетинг.';
  return 'бюджет позволяет масштабировать лучшие связки и запускать несколько кампаний параллельно.';
}

// -------- Форма --------
document.getElementById('consultForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const data = {
    niche: document.getElementById('niche').value.trim() || 'ваш бизнес',
    city: document.getElementById('city').value.trim() || 'ваш город',
    budget: Math.max(10, parseInt(document.getElementById('budget').value, 10) || 100),
    goal: document.getElementById('goal').value,
    ageMin: document.getElementById('ageMin').value || 18,
    ageMax: document.getElementById('ageMax').value || 45,
    presence: document.getElementById('presence').value
  };

  generateStrategy(data);
  document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* =========================================================
   Чат-консультант (rule-based ответы по ключевым словам)
   ========================================================= */

const CHAT_RULES = [
  { keys: ['бюджет', 'сколько денег', 'сколько стоит'], answer: 'Минимальный тестовый бюджет — от $5–10 в день на аудиторию. Для полноценного теста 2–3 аудиторий закладывайте от $150–200 в месяц. Чем выше чек продукта, тем больше бюджет нужен на сбор статистики.' },
  { keys: ['instagram', 'инстаграм'], answer: 'Instagram хорошо подходит для визуальных ниш: красота, мода, еда, интерьер. Лучше всего работают Reels и карусели с реальными фото/видео, а не стоковыми изображениями.' },
  { keys: ['tiktok', 'тикток'], answer: 'TikTok даёт дешёвый охват и хорошо заходит молодой аудитории (16–30 лет). Формат — нативное короткое видео без агрессивной рекламной подачи, лучше "как будто снял друг".' },
  { keys: ['facebook', 'фейсбук'], answer: 'Facebook эффективен для аудитории 30+ и B2B/услуг. Хорошо работает лидогенерация через встроенную форму (Lead Ads) — не нужен даже сайт.' },
  { keys: ['интерес', 'аудитор', 'кого таргет'], answer: 'Начинайте с 3–5 узких интересов, связанных с вашей нишей напрямую, плюс один широкий сегмент без интересов (Advantage/broad targeting) — алгоритм часто находит аудиторию лучше вас.' },
  { keys: ['цена клика', 'снизить цену', 'дорого', 'дорогой клик', 'cpc'], answer: 'Чтобы снизить цену клика: 1) сузьте или расширьте аудиторию (если слишком узко — конкуренция растёт); 2) обновите креатив — усталость аудитории повышает цену; 3) проверьте частоту показов, если выше 3-4 — пора менять объявление.' },
  { keys: ['креатив', 'объявлен', 'текст рекламы', 'баннер'], answer: 'Лучшие креативы 2024–2026: короткое видео 6–15 сек, реальные люди/продукт, субтитры (звук часто выключен), понятный оффер и CTA в первые 3 секунды.' },
  { keys: ['ретаргет', 'догонять', 'повторный показ'], answer: 'Ретаргетинг — показ рекламы тем, кто уже взаимодействовал с вами (посетил сайт, посмотрел видео, написал в Direct). Обычно даёт CPA в 2–3 раза ниже, чем холодная аудитория, и должен быть в кампании всегда.' },
  { keys: ['лид', 'заявк'], answer: 'Для лидогенерации используйте форму внутри платформы (Lead Ads) — она короче обычного сайта и даёт больше заявок по меньшей цене, особенно на мобильных.' },
  { keys: ['продаж', 'магазин', 'e-commerce', 'интернет-магазин'], answer: 'Для продаж в интернет-магазине ключевое — динамический ретаргетинг (показ именно того товара, который смотрел человек) и look-alike аудитория на основе уже купивших клиентов.' },
  { keys: ['возраст', 'сколько лет'], answer: 'Возрастной диапазон подбирается под продукт: чем шире диапазон — тем больше охват, но ниже релевантность. На старте лучше взять диапазон в 15-20 лет и сузить по статистике после первых показов.' },
  { keys: ['гео', 'город', 'радиус'], answer: 'Для локального бизнеса используйте радиус-таргетинг 3–10 км от точки. Для доставки — ограничивайте зону реальной доставки, чтобы не тратить бюджет впустую.' },
  { keys: ['kpi', 'метрик', 'показател'], answer: 'Ключевые метрики зависят от цели: для лидов — CPL и конверсия в заявку; для продаж — ROAS и CPA; для охвата — цена за 1000 показов (CPM) и вовлечённость.' },
  { keys: ['привет', 'здравствуй', 'добрый день', 'здарова'], answer: 'Привет! Заполните форму слева, чтобы получить полную стратегию, или спросите что-то конкретное о таргете здесь.' },
  { keys: ['спасибо', 'благодар'], answer: 'Пожалуйста! Если понадобится — пересчитайте стратегию с новыми вводными в любой момент.' }
];

function findChatAnswer(text) {
  const lower = text.toLowerCase();
  for (const rule of CHAT_RULES) {
    if (rule.keys.some(k => lower.includes(k))) return rule.answer;
  }
  return 'Хороший вопрос! В общем случае: начните с узкой аудитории и небольшого бюджета, соберите статистику за 3–5 дней, затем масштабируйте то, что даёт лучшую цену результата. Уточните вопрос про бюджет, площадку, аудиторию или креативы — отвечу конкретнее.';
}

function addChatMessage(text, sender) {
  const messages = document.getElementById('chatMessages');
  const el = document.createElement('div');
  el.className = 'msg ' + (sender === 'user' ? 'msg--user' : 'msg--bot');
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

document.getElementById('chatForm').addEventListener('submit', function (e) {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  addChatMessage(text, 'user');
  input.value = '';

  setTimeout(() => {
    addChatMessage(findChatAnswer(text), 'bot');
  }, 350);
});
