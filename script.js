/* =========================================================================
   ЛИМИТ — логика страницы.
   Данные берёт из data.js: CATEGORIES, DEFAULTS, OFFERS, STATS, TICKER,
   CONTACT_TELEGRAM, WORK_SINCE.
   ========================================================================= */
(function () {
  'use strict';

  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduceMotion = motionQuery.matches;

  /* Настройку можно включить на уже открытой странице. Без подписки на
     change осталась бы висеть нерабочая кнопка паузы, а невидимые
     reveal-блоки так и не раскрылись бы. */
  function onMotionChange() {
    reduceMotion = motionQuery.matches;
    var toggle = document.getElementById('ticker-toggle');
    if (toggle) toggle.hidden = reduceMotion;
    if (reduceMotion) {
      Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (n) {
        n.classList.add('is-visible');
      });
    }
  }
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
  else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);

  /* Одна кнопка останавливает всё движение на странице — и ленту партнёров,
     и парение карт. Системная настройка «меньше движения» механизмом
     остановки по SC 2.2.2 не считается, кнопка нужна отдельно. */
  var motionPaused = false;

  // Прятать блоки до появления можно только когда скрипт точно работает
  document.documentElement.classList.add('js-reveal');

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
                'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  /* ------------------------------------------------------------ даты */
  (function initDates() {
    var now = new Date();
    var pill = document.getElementById('pill-text');
    if (pill) {
      pill.textContent = 'Подборка обновлена ' + now.getDate() + ' ' +
        MONTHS[now.getMonth()] + ' ' + now.getFullYear();
    }
    ['year', 'meta-year'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = String(now.getFullYear());
    });
  })();

  /* ------------------------------------------------------------ цифры */
  (function renderStats() {
    var box = document.getElementById('stats');
    if (!box || typeof STATS === 'undefined') return;

    STATS.forEach(function (s) {
      var li = document.createElement('li');
      var text = Array.isArray(s.label)
        ? plural(s.value, s.label[0], s.label[1], s.label[2])
        : s.label;

      /* Бегущая цифра скрыта от скринридера — иначе он читает промежуточные
         значения. Итог отдаём один раз обычным текстом ниже. */
      var value = document.createElement('p');
      value.className = 'stats__value';
      value.setAttribute('aria-hidden', 'true');
      value.dataset.target = String(s.value);
      value.dataset.suffix = s.suffix || '';
      // Итоговое число стоит сразу: не запустится анимация (фоновая вкладка,
      // старый браузер) — на экране будет правильная цифра, а не ноль
      value.textContent = s.value + (s.suffix || '');

      var label = document.createElement('p');
      label.className = 'stats__label';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = text;

      var sr = document.createElement('p');
      sr.className = 'visually-hidden';
      sr.textContent = s.value + (s.suffix || '') + ' — ' + text;

      li.appendChild(value);
      li.appendChild(label);
      li.appendChild(sr);
      box.appendChild(li);
    });
  })();

  /* -------------------------------------------------- бегущая строка */
  (function renderTicker() {
    var track = document.getElementById('ticker');
    var box = document.getElementById('ticker-box');
    var toggle = document.getElementById('ticker-toggle');
    if (!track || typeof TICKER === 'undefined') return;

    function fill(target, hidden) {
      TICKER.forEach(function (name) {
        var el = document.createElement('span');
        el.className = 'ticker__item';
        el.textContent = name;
        if (hidden) el.setAttribute('aria-hidden', 'true');
        target.appendChild(el);
      });
    }
    // первый проход — настоящий текст, второй — копия для бесшовной прокрутки
    fill(track, false);
    fill(track, true);

    if (!box || !toggle) return;

    // При системном «меньше движения» лента и так стоит — кнопка не нужна
    if (reduceMotion) { toggle.hidden = true; return; }

    /* Состояние передаёт только текст кнопки. aria-pressed здесь был бы
       вреден: «Включить движение ленты, нажата» — смысл переворачивается. */
    toggle.addEventListener('click', function () {
      motionPaused = !motionPaused;
      box.classList.toggle('is-paused', motionPaused);
      document.documentElement.classList.toggle('is-paused', motionPaused);
      toggle.textContent = motionPaused
        ? 'Запустить движение ленты'
        : 'Остановить движение ленты';
    });
  })();

  /* ------------------------------------------------ фильтры и офферы */
  var grid = document.getElementById('offers-grid');
  var countEl = document.getElementById('offers-count');
  var filtersRow = document.getElementById('filters');
  var currentCat = 'all';
  var firstPaint = true;

  /* Инициалы для плашки: два слова — две буквы, одно слово — одна. */
  function initials(name) {
    var words = String(name).split(/[\s.\-—]+/).filter(Boolean);
    if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
    return words.length ? words[0][0].toUpperCase() : '?';
  }

  /* Буква на плашке: тёмная на светлом бренд-цвете и наоборот.
     Плашка декоративная, но читаться она обязана в обе стороны. */
  function readableInk(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return '#F2F0EC';
    var n = parseInt(m[1], 16);
    var ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (c) {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    var l = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return l > 0.3 ? '#12100A' : '#FFFFFF';
  }

  function catOf(id) {
    return CATEGORIES.filter(function (c) { return c.id === id; })[0];
  }

  function buildOffer(offer) {
    var li = document.createElement('li');
    li.className = 'offer reveal';

    var top = document.createElement('div');
    top.className = 'offer__top';

    var logo = document.createElement('span');
    logo.className = 'offer__logo';
    logo.setAttribute('aria-hidden', 'true');   // дублирует название рядом
    logo.textContent = initials(offer.partner);
    logo.style.background = offer.tone || '#2A2A2E';
    logo.style.color = readableInk(offer.tone);
    top.appendChild(logo);

    var names = document.createElement('span');
    var partner = document.createElement('p');
    partner.className = 'offer__partner';
    partner.textContent = offer.partner;
    names.appendChild(partner);

    var cat = catOf(offer.cat);
    var catLine = document.createElement('p');
    catLine.className = 'offer__cat';
    catLine.textContent = cat ? cat.label : offer.cat;
    names.appendChild(catLine);
    top.appendChild(names);

    li.appendChild(top);

    var title = document.createElement('h3');
    title.className = 'offer__title';
    title.textContent = offer.title;
    li.appendChild(title);

    /* Акцентная строка появляется только когда в data.js есть реальное
       условие. Иначе она просто дублировала бы заголовок карточки. */
    if (offer.note) {
      var bonus = document.createElement('p');
      bonus.className = 'offer__bonus';
      bonus.textContent = offer.note;
      li.appendChild(bonus);
    }

    var preset = (typeof DEFAULTS !== 'undefined' && DEFAULTS[offer.cat]) || { bullets: [] };
    var list = document.createElement('ul');
    list.className = 'offer__list';
    list.setAttribute('role', 'list');   // list-style:none снимает семантику в WebKit
    (offer.bullets || preset.bullets).forEach(function (text) {
      var item = document.createElement('li');
      item.textContent = text;
      list.appendChild(item);
    });
    li.appendChild(list);

    /* Маркировка рекламы: токен берём прямо из партнёрской ссылки, чтобы он
       не разъезжался с ней. Нет токена — нет и строки: половинчатая
       «Реклама.» без идентификатора хуже, чем её отсутствие.
       Токен не раскодируем: erid — это буквы и цифры, а decodeURIComponent
       на битой строке бросает исключение и обрушил бы отрисовку всей сетки. */
    var erid = ((offer.url || '').match(/[?&]erid=([^&#]+)/) || [])[1];
    if (erid && !/^[A-Za-z0-9]+$/.test(erid)) {
      console.warn('Пропущен erid неожиданного вида у оффера:', offer.partner, erid);
      erid = null;
    }
    if (erid) {
      var ad = document.createElement('p');
      ad.className = 'offer__ad';
      ad.textContent = 'Реклама. erid: ' + erid;
      li.appendChild(ad);
    }

    var cta = document.createElement('p');
    cta.className = 'offer__cta';

    var link = document.createElement('a');
    link.className = 'offer__link';

    /* Ссылки ещё нет — кнопка ведёт не в пустоту, а на форму подбора.
       Так карточка работает и до того, как вставлены партнёрские ссылки. */
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';

    if (offer.url) {
      link.href = offer.url;
      link.target = '_blank';
      link.rel = 'noopener nofollow sponsored';
      link.appendChild(document.createTextNode((cat && cat.cta) || 'Оформить'));
      // Видимый текст называет тип продукта, скрытый хвост — банк и то, что
      // откроется новая вкладка. Одинаковое «Перейти» на всех карточках
      // сделало бы список ссылок в скринридере нечитаемым.
      sr.textContent = ' — ' + offer.title + ', ' + offer.partner + ', откроется в новой вкладке';
    } else {
      link.href = '#lead';
      link.appendChild(document.createTextNode('Оставить заявку'));
      sr.textContent = ' — ' + offer.title + ', ' + offer.partner + ', перейти к форме подбора';
    }
    link.appendChild(sr);

    link.insertAdjacentHTML('beforeend',
      '<svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
      '<path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>');

    cta.appendChild(link);
    li.appendChild(cta);

    return li;
  }

  function render(cat) {
    if (!grid) return;
    var list = cat === 'all' ? OFFERS : OFFERS.filter(function (o) { return o.cat === cat; });

    grid.textContent = '';

    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'offers__empty';
      empty.textContent = 'В этой категории пока пусто. Загляните в другие или оставьте заявку на подбор.';
      grid.appendChild(empty);
    } else {
      list.forEach(function (offer) { grid.appendChild(buildOffer(offer)); });
    }

    /* Категорию называем всегда, в том числе для «Все»: иначе возврат к
       полному списку с тем же числом не даст скринридеру ни звука —
       текст живого региона не изменится. */
    var label = catOf(cat);
    var text = list.length + ' ' +
      plural(list.length, 'предложение', 'предложения', 'предложений') +
      (cat === 'all' ? ', все категории' : ' в категории «' + (label ? label.label : cat) + '»');
    // не переписываем узел тем же текстом — иначе повторный клик по уже
    // выбранному фильтру объявляет счётчик заново
    if (countEl && countEl.textContent !== text) countEl.textContent = text;

    observeReveals(grid);

    /* Регион живой с самого начала (role стоит в разметке), стартовое
       значение глушим через aria-busy — иначе скринридер зачитает счётчик
       при загрузке страницы. setTimeout, а не rAF: в фоновой вкладке rAF
       заморожен и aria-busy остался бы включённым навсегда. */
    if (firstPaint && countEl) {
      firstPaint = false;
      setTimeout(function () { countEl.setAttribute('aria-busy', 'false'); }, 60);
    }
  }

  (function renderFilters() {
    if (!filtersRow || typeof CATEGORIES === 'undefined') return;

    CATEGORIES.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter';
      btn.textContent = cat.label;
      btn.dataset.cat = cat.id;
      btn.setAttribute('aria-pressed', cat.id === 'all' ? 'true' : 'false');

      btn.addEventListener('click', function () {
        currentCat = cat.id;
        Array.prototype.forEach.call(filtersRow.querySelectorAll('.filter'), function (b) {
          b.setAttribute('aria-pressed', b.dataset.cat === currentCat ? 'true' : 'false');
        });
        render(currentCat);
      });

      filtersRow.appendChild(btn);
    });
  })();

  if (grid) render('all');

  /* --------------------------------------------------------- аккордеон */
  Array.prototype.forEach.call(document.querySelectorAll('.faq__q'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.hidden = open;
    });

    // Escape внутри раскрытого ответа закрывает его и возвращает фокус на вопрос
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      btn.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      btn.focus();
    });
  });

  /* -------------------------------------------------------------- форма */
  (function initForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;

    var summary = document.getElementById('form-summary');
    var summaryList = document.getElementById('form-summary-list');
    var success = document.getElementById('form-success');

    var rules = [
      {
        id: 'name',
        label: 'Как к вам обращаться',
        test: function (v) { return v.trim().length >= 2; },
        message: 'Введите имя — минимум две буквы'
      },
      {
        id: 'contact',
        label: 'Телеграм или телефон',
        test: function (v) { return /^@?[\w.+\-() ]{4,}$/.test(v.trim()); },
        message: 'Укажите телеграм (@name) или номер телефона'
      },
      {
        id: 'topic',
        label: 'Что интересует',
        test: function (v) { return v !== ''; },
        message: 'Выберите категорию из списка'
      },
      {
        id: 'consent',
        label: 'Согласие на обработку данных',
        test: function (v, el) { return el.checked; },
        message: 'Без согласия я не смогу ответить на заявку'
      }
    ];

    function setError(rule, show) {
      var field = document.getElementById(rule.id);
      var errorBox = document.getElementById(rule.id + '-error');

      if (show) {
        field.setAttribute('aria-invalid', 'true');
        errorBox.textContent = rule.message;
        errorBox.hidden = false;
      } else {
        field.removeAttribute('aria-invalid');
        errorBox.textContent = '';
        errorBox.hidden = true;
      }
    }

    // Ошибку убираем сразу, как только поле исправили
    rules.forEach(function (rule) {
      var field = document.getElementById(rule.id);
      function recheck() {
        if (field.getAttribute('aria-invalid') === 'true' && rule.test(field.value, field)) {
          setError(rule, false);
        }
      }
      field.addEventListener('input', recheck);
      field.addEventListener('change', recheck);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var failed = rules.filter(function (rule) {
        var field = document.getElementById(rule.id);
        var ok = rule.test(field.value, field);
        setError(rule, !ok);
        return !ok;
      });

      if (failed.length) {
        summaryList.textContent = '';
        failed.forEach(function (rule) {
          var li = document.createElement('li');
          var a = document.createElement('a');
          a.href = '#' + rule.id;
          a.textContent = rule.label + ' — ' + rule.message.toLowerCase();
          a.addEventListener('click', function (e) {
            e.preventDefault();
            document.getElementById(rule.id).focus();
          });
          li.appendChild(a);
          summaryList.appendChild(li);
        });

        summary.hidden = false;
        success.hidden = true;
        summary.focus();
        return;
      }

      summary.hidden = true;

      /* Никакого «заявка отправлена» без отправки: собираем готовое
         сообщение и открываем телеграм. Пользователь видит ровно то,
         что произошло на самом деле. */
      var topicSelect = document.getElementById('topic');
      var comment = document.getElementById('comment').value.trim();
      var text =
        'Заявка с сайта ЛИМИТ\n' +
        'Имя: ' + document.getElementById('name').value.trim() + '\n' +
        'Контакт: ' + document.getElementById('contact').value.trim() + '\n' +
        'Интересует: ' + topicSelect.options[topicSelect.selectedIndex].text +
        (comment ? '\nКомментарий: ' + comment : '');

      var chat = CONTACT_TELEGRAM + '?text=' + encodeURIComponent(text);
      window.open(chat, '_blank', 'noopener');

      success.textContent = '';
      success.appendChild(document.createTextNode(
        'Открыл телеграм с готовым сообщением — осталось нажать «Отправить». ' +
        'Если вкладка не открылась, '));

      var manual = document.createElement('a');
      manual.href = chat;
      manual.target = '_blank';
      manual.rel = 'noopener';
      manual.textContent = 'откройте чат вручную';
      success.appendChild(manual);
      success.appendChild(document.createTextNode('.'));

      // Поля не чистим: сообщение ещё не отправлено, они могут понадобиться
      success.hidden = false;
      success.focus();
    });
  })();

  /* ------------------------------------------- появление при скролле */
  var revealObserver = null;

  function observeReveals(scope) {
    var nodes = (scope || document).querySelectorAll('.reveal:not(.is-visible)');

    if (reduceMotion || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.add('is-visible'); });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry, i) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          el.style.transitionDelay = Math.min(i * 60, 240) + 'ms';
          el.classList.add('is-visible');
          revealObserver.unobserve(el);
        });
      }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    }

    Array.prototype.forEach.call(nodes, function (n) { revealObserver.observe(n); });
  }

  observeReveals(document);

  // Страховка от «фокус внутри невидимого блока»: если Tab или переход по
  // якорю завёл внутрь ещё не раскрытой карточки — раскрываем немедленно
  document.addEventListener('focusin', function (e) {
    var block = e.target.closest ? e.target.closest('.reveal:not(.is-visible)') : null;
    if (block) block.classList.add('is-visible');
  });

  /* ------------------------------------------------- счётчики в цифрах */
  (function initCounters() {
    var values = document.querySelectorAll('.stats__value');
    if (!values.length) return;

    // Итоговые значения уже стоят в разметке — здесь только анимация
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);

        var target = parseInt(el.dataset.target, 10);
        var suffix = el.dataset.suffix || '';
        var duration = 1100;

        // Вкладка в фоне — rAF заморожен, анимировать нечего: цифра уже верная
        if (document.hidden) return;

        var start = performance.now();
        (function step(now) {
          var p = Math.min((now - start) / duration, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(start);

        // Страховка: если анимацию заморозили на середине (свернули вкладку),
        // цифра всё равно придёт к итогу, а не застрянет на нуле
        setTimeout(function () { el.textContent = target + suffix; }, duration + 400);
      });
    }, { threshold: .5 });

    Array.prototype.forEach.call(values, function (el) { io.observe(el); });
  })();

})();
