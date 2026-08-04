/* =========================================================================
   ЛИМИТ — логика страницы.
   Данные берёт из data.js: CATEGORIES, SPEC_LABELS, SPEC_ORDER, OFFERS,
   STATS, TICKER, CONTACT_TELEGRAM, WORK_SINCE.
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

  /* Пробелы между разрядами — неразрывные: иначе «30 000 ₽» рвётся по
     переносу строки прямо посередине числа. */
  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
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

  /* ------------------------------------------------- логотип партнёра */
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
    // 0.1791 — точка, где контраст к чёрному и к белому равны, поэтому
    // тёмная краска обязана быть именно чёрной. С прежним почти-чёрным
    // #12100A равновесие смещалось к 0.1908, и в зазоре между порогами
    // обе краски давали меньше 4.5:1 — при сбое загрузки логотипа плашки
    // Зенита и Займера попадали ровно туда.
    return l > 0.1791 ? '#000000' : '#FFFFFF';
  }

  /* Плашка целиком декоративная: название банка стоит рядом текстом.
     Нет файла логотипа или он не загрузился — на его месте инициалы,
     вёрстка при этом не меняет ни размер, ни отступы. */
  function buildLogo(offer, size) {
    var box = document.createElement('span');
    box.className = 'logo-tile logo-tile--' + (size || 'md');
    box.setAttribute('aria-hidden', 'true');

    function mono() {
      box.textContent = initials(offer.partner);
      box.classList.add('logo-tile--mono');
      box.style.background = offer.tone || '#2A2A2E';
      box.style.color = readableInk(offer.tone);
    }

    if (!offer.logo) { mono(); return box; }

    var img = document.createElement('img');
    img.className = 'logo-tile__img';
    img.src = 'logos/' + offer.logo + '.png';
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      box.textContent = '';
      mono();
    });
    box.appendChild(img);
    return box;
  }

  /* -------------------------------------------------- бегущая строка */
  (function renderTicker() {
    var track = document.getElementById('ticker');
    var box = document.getElementById('ticker-box');
    var toggle = document.getElementById('ticker-toggle');
    if (!track || typeof TICKER === 'undefined') return;

    function fill(target, hidden) {
      TICKER.forEach(function (item) {
        var el = document.createElement('span');
        el.className = 'ticker__item';
        if (hidden) el.setAttribute('aria-hidden', 'true');
        el.appendChild(buildLogo(item, 'sm'));
        el.appendChild(document.createTextNode(item.partner));
        target.appendChild(el);
      });
    }
    // первый проход — настоящий текст, второй — копия для бесшовной прокрутки
    fill(track, false);
    fill(track, true);

    if (!box || !toggle) return;

    /* Обработчик вешаем безусловно, ДО проверки reduceMotion: настройку
       «меньше движения» могут выключить на уже открытой странице, кнопку
       вернёт onMotionChange — и она обязана работать, это единственный
       механизм остановки анимации по SC 2.2.2.

       Состояние передаёт только текст кнопки. aria-pressed здесь был бы
       вреден: «Включить движение ленты, нажата» — смысл переворачивается. */
    toggle.addEventListener('click', function () {
      motionPaused = !motionPaused;
      box.classList.toggle('is-paused', motionPaused);
      document.documentElement.classList.toggle('is-paused', motionPaused);
      toggle.textContent = motionPaused
        ? 'Запустить движение ленты'
        : 'Остановить движение ленты';
    });

    // При системном «меньше движения» лента и так стоит — кнопку прячем
    toggle.hidden = reduceMotion;
  })();

  /* ------------------------------------------------ фильтры и офферы */
  var grid = document.getElementById('offers-grid');
  var countEl = document.getElementById('offers-count');
  var filtersRow = document.getElementById('filters');
  var searchEl = document.getElementById('search');
  var sortEl = document.getElementById('sort');
  var resetEl = document.getElementById('reset');
  var firstPaint = true;

  /* Одно состояние на весь каталог: категория, строка поиска, порядок и
     ограничения из калькулятора. Любой контрол меняет поле и зовёт render —
     так фильтры не начинают спорить друг с другом. */
  var state = { cat: 'all', q: '', sort: 'default', sumMin: 0, termMin: 0 };

  function catOf(id) {
    return CATEGORIES.filter(function (c) { return c.id === id; })[0];
  }

  function matches(offer) {
    if (state.cat !== 'all' && offer.cat !== state.cat) return false;

    if (state.q) {
      var hay = (offer.partner + ' ' + offer.title).toLowerCase();
      if (hay.indexOf(state.q) === -1) return false;
    }

    if (!fitsCalc(offer, state.sumMin, state.termMin)) return false;

    return true;
  }

  /* Одно правило подбора на два счётчика. Раньше калькулятор и каталог
     считали по-разному: у займа без sumMax калькулятор оффер выбрасывал
     (undefined >= 30000 → false), а каталог пропускал (offer.sumMax falsy →
     условие не срабатывало). Пока числа заполнены у всех, расхождения не
     видно; стоит забыть их у одного оффера — и два живых региона назовут
     разные количества для одного и того же запроса, а на слух не проверишь,
     который прав. Карты калькулятором не фильтруются вовсе: у дебетовой
     карты нет ни суммы займа, ни срока. */
  function fitsCalc(offer, sum, term) {
    if (offer.cat !== 'loans') return true;
    if (sum && !(offer.sumMax >= sum)) return false;
    if (term && !(offer.termMax >= term)) return false;
    return true;
  }

  function sortList(list) {
    if (state.sort === 'sum')  return list.slice().sort(function (a, b) { return (b.sumMax || 0) - (a.sumMax || 0); });
    if (state.sort === 'term') return list.slice().sort(function (a, b) { return (b.termMax || 0) - (a.termMax || 0); });
    if (state.sort === 'name') return list.slice().sort(function (a, b) { return a.partner.localeCompare(b.partner, 'ru'); });
    return list;
  }

  /* Токен маркировки рекламы берём из самой партнёрской ссылки, чтобы он
     не разъезжался с ней. Разбираем через URL, а не регуляркой по строке:
     ОРД выдаёт erid в URL-safe base64, то есть с дефисом и подчёркиванием,
     и старая проверка [A-Za-z0-9] молча выбрасывала такие токены — карточка
     оставалась без обязательной маркировки, а видно это было только в консоли.
     Пробелы по краям срезаем: лишний пробел в data.js не должен стоить
     маркировки. Токен не декодируем — decodeURIComponent на битой строке
     бросает исключение и обрушил бы отрисовку всей сетки. */
  function readErid(offer) {
    var raw = String(offer && offer.url || '').trim();
    if (!raw) return null;
    var erid = null;
    try {
      erid = new URL(raw, location.href).searchParams.get('erid');
    } catch (e) {
      erid = ((raw.match(/[?&]erid=([^&#]+)/) || [])[1]) || null;
    }
    if (!erid) return null;
    erid = erid.trim();
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(erid)) {
      console.warn('Пропущен erid неожиданного вида у оффера:', offer.partner, erid);
      return null;
    }
    return erid;
  }

  /* Самопроверка на старте: ссылка есть, а токена нет — это не косметика,
     а отсутствующая маркировка рекламы. Молчаливую потерю на одной карточке
     из тридцати семи иначе не заметить. */
  (function checkErid() {
    if (typeof OFFERS === 'undefined') return;
    var mute = OFFERS.filter(function (o) { return o.url && !readErid(o); });
    if (mute.length) {
      console.warn('Ссылка есть, а erid не распознан — карточка выйдет без ' +
        'маркировки «Реклама»:', mute.map(function (o) { return o.partner; }).join(', '));
    }
  })();

  function buildOffer(offer, id) {
    var li = document.createElement('li');
    li.className = 'offer reveal';
    li.dataset.id = String(id);

    var top = document.createElement('div');
    top.className = 'offer__top';
    top.appendChild(buildLogo(offer, 'md'));

    var names = document.createElement('div');
    names.className = 'offer__names';

    var partner = document.createElement('p');
    partner.className = 'offer__partner';
    partner.textContent = offer.partner;
    names.appendChild(partner);

    var cat = catOf(offer.cat);
    var catLine = document.createElement('p');
    catLine.className = 'offer__cat';
    catLine.textContent = cat ? cat.short : offer.cat;
    names.appendChild(catLine);
    top.appendChild(names);

    /* Плашка-хук. Не цветом единым: это всегда слово, а не значок. */
    if (offer.tag) {
      var tag = document.createElement('span');
      tag.className = 'offer__tag';
      tag.textContent = offer.tag;
      top.appendChild(tag);
    }

    li.appendChild(top);

    var title = document.createElement('h3');
    title.className = 'offer__title';
    title.textContent = offer.title;
    /* Заголовки карточек попадают в список заголовков скринридера. Имя банка
       лежит в соседнем абзаце выше и в заголовок не входит — без хвоста там
       одиннадцать одинаковых «Займ на карту» подряд. */
    var who = document.createElement('span');
    who.className = 'visually-hidden';
    who.textContent = ' — ' + offer.partner;
    title.appendChild(who);
    li.appendChild(title);

    /* Характеристики — список определений: подпись и значение связаны
       семантически, скринридер читает их парой, а не сплошной строкой.
       Пустое поле в data.js просто не рисуется, дырки в карточке нет. */
    var order = (typeof SPEC_ORDER !== 'undefined' && SPEC_ORDER[offer.cat]) || [];
    var dl = document.createElement('dl');
    dl.className = 'offer__specs';
    var printed = 0;

    order.forEach(function (key) {
      var value = offer[key];
      if (!value) return;
      var row = document.createElement('div');
      row.className = 'offer__spec';
      var dt = document.createElement('dt');
      dt.textContent = (typeof SPEC_LABELS !== 'undefined' && SPEC_LABELS[key]) || key;
      var dd = document.createElement('dd');
      dd.textContent = value;
      row.appendChild(dt);
      row.appendChild(dd);
      dl.appendChild(row);
      printed++;
    });
    if (printed) li.appendChild(dl);

    /* Маркировка рекламы: токен берём прямо из партнёрской ссылки, чтобы он
       не разъезжался с ней. Нет токена — нет и строки: половинчатая
       «Реклама.» без идентификатора хуже, чем её отсутствие.
       Токен не раскодируем: erid — это буквы и цифры, а decodeURIComponent
       на битой строке бросает исключение и обрушил бы отрисовку всей сетки. */
    var erid = readErid(offer);
    if (erid) {
      var ad = document.createElement('p');
      ad.className = 'offer__ad';
      ad.id = 'ad-' + id;
      /* Токен — латиница и цифры, а страница объявлена lang="ru": без
         переключения языка русский движок читает его как слово и переписать
         идентификатор на слух невозможно. Слово «Идентификатор» перед ним
         важнее самой транскрипции: оно сообщает, что дальше код, а не текст. */
      ad.appendChild(document.createTextNode('Реклама. Идентификатор erid: '));
      var token = document.createElement('span');
      token.lang = 'en';
      token.textContent = erid;
      ad.appendChild(token);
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

    /* Значок у кнопки: наружу — стрелка из рамки, внутрь страницы — обычная
       стрелка «дальше». Одинаковый глиф на 15 внешних и 22 внутренних кнопках
       читался бы как одинаковое поведение (3.2.4). Оба значка декоративные,
       смысл несёт текст ссылки. */
    var glyph;

    if (offer.url) {
      link.href = offer.url;
      link.target = '_blank';
      link.rel = 'noopener nofollow sponsored';
      link.appendChild(document.createTextNode((cat && cat.cta) || 'Оформить'));
      // Видимый текст называет тип продукта, скрытый хвост — банк и то, что
      // откроется новая вкладка. Одинаковое «Перейти» на всех карточках
      // сделало бы список ссылок в скринридере нечитаемым.
      sr.textContent = ' — ' + offer.title + ', ' + offer.partner + ', откроется в новой вкладке';
      /* Маркировку «Реклама» подвешиваем к самой ссылке: витрину обходят
         списком ссылок (Ins+F7, ротор), и абзац рядом в этот список не
         попадает. Прятать его от экрана нельзя — это обязательная
         информация, поэтому именно описание, а не скрытый текст. */
      if (erid) link.setAttribute('aria-describedby', 'ad-' + id);
      glyph =
        '<svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
        '<path d="M6 3h7v7M13 3 6.5 9.5" fill="none" stroke="currentColor" stroke-width="1.6" ' +
        'stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M11 11.5V13H3V5h1.5" fill="none" stroke="currentColor" stroke-width="1.6" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>';
    } else {
      /* Страховка на случай, если в data.js добавят оффер без ссылки: кнопка
         ведёт не в пустоту, а в блок подбора. Сейчас сюда попасть нельзя —
         партнёрская ссылка есть у всех пятнадцати офферов. */
      link.href = '#pick';
      link.appendChild(document.createTextNode('Подобрать похожее'));
      sr.textContent = ' — ' + offer.title + ', ' + offer.partner + ', перейти к подбору по сумме и сроку';
      glyph =
        '<svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
        '<path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    link.appendChild(sr);

    link.insertAdjacentHTML('beforeend', glyph);

    cta.appendChild(link);
    li.appendChild(cta);

    return li;
  }

  /* Текст живого региона. Категорию называем всегда, в том числе для «Все»:
     иначе возврат к полному списку с тем же числом не даст скринридеру ни
     звука — содержимое региона просто не изменится. */
  function countText(n) {
    var label = catOf(state.cat);
    var text;

    if (!n) {
      text = 'Ничего не нашлось';
    } else {
      text = n + ' ' + plural(n, 'предложение', 'предложения', 'предложений') +
        (state.cat === 'all' ? ', все категории' : ' в категории «' + (label ? label.label : state.cat) + '»');
    }

    if (state.q) text += ', поиск: «' + state.q + '»';
    if (state.sumMin || state.termMin) {
      text += ', подбор: от ' + money(state.sumMin) + ' на ' + state.termMin + ' ' +
        plural(state.termMin, 'день', 'дня', 'дней');
    }
    if (!n) text += '. Сбросьте условия или оставьте заявку на подбор.';
    return text;
  }

  function render() {
    if (!grid) return;

    /* Перед очисткой сетки запоминаем, где стоял фокус: без этого сортировка
       или поиск роняют фокус в body, и клавиатурный пользователь теряет
       место в списке. Возвращаем по data-id, а не по индексу — после
       сортировки индексы уже не те. */
    var keepId = null;
    if (grid.contains(document.activeElement)) {
      var host = document.activeElement.closest('.offer');
      keepId = host ? host.dataset.id : null;
    }

    var list = sortList(OFFERS.filter(matches));

    grid.textContent = '';

    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'offers__empty';
      empty.textContent = 'Под эти условия ничего не подошло. Смягчите подбор, ' +
        'загляните в другую категорию или оставьте заявку — подберу вручную.';
      grid.appendChild(empty);
    } else {
      list.forEach(function (offer) {
        grid.appendChild(buildOffer(offer, OFFERS.indexOf(offer)));
      });
    }

    if (keepId !== null) {
      var back = grid.querySelector('.offer[data-id="' + keepId + '"] .offer__link');
      // Карточка могла отфильтроваться — тогда возвращать фокус некуда,
      // и без этой ветки он остался бы в body после textContent = ''
      if (back) back.focus();
      else if (grid.parentNode) {
        var section = document.getElementById('offers');
        if (section) section.focus({ preventScroll: true });
      }
    }

    // не переписываем узел тем же текстом — иначе повторный клик по уже
    // выбранному фильтру объявляет счётчик заново
    var text = countText(list.length);
    if (countEl && countEl.textContent !== text) countEl.textContent = text;

    if (resetEl) resetEl.hidden = !(state.sumMin || state.termMin || state.q);

    observeReveals(grid);

    /* Регион живой с самого начала (role стоит в разметке), стартовое
       значение глушим через aria-busy — иначе скринридер зачитает счётчик
       при загрузке страницы. Снимаем по load, а не по таймеру: 60 мс — это
       гонка с очередью событий доступности, которой мы не управляем. */
    if (firstPaint && countEl) {
      firstPaint = false;
      var unmute = function () { countEl.setAttribute('aria-busy', 'false'); };
      if (document.readyState === 'complete') unmute();
      else window.addEventListener('load', unmute, { once: true });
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
        state.cat = cat.id;
        // Явный выбор категории — это новое намерение: ограничения, которые
        // поставил калькулятор, тут снимаются, иначе список молча пустеет
        state.sumMin = 0;
        state.termMin = 0;
        Array.prototype.forEach.call(filtersRow.querySelectorAll('.filter'), function (b) {
          b.setAttribute('aria-pressed', b.dataset.cat === state.cat ? 'true' : 'false');
        });
        render();
      });

      filtersRow.appendChild(btn);
    });
  })();

  /* Поиск с задержкой: без неё живой регион зачитывал бы счётчик на каждую
     букву. Задержка на trailing edge — объявление приходит, когда человек
     закончил печатать. */
  if (searchEl) {
    var searchTimer = null;
    searchEl.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.q = searchEl.value.trim().toLowerCase();
        render();
      }, 350);
    });
    // Escape и крестик в поле поиска — привычное поведение type="search".
    // Отложенный таймер гасим, иначе сетка перерисуется второй раз уже
    // под пользователем.
    searchEl.addEventListener('search', function () {
      clearTimeout(searchTimer);
      state.q = searchEl.value.trim().toLowerCase();
      render();
    });
  }

  if (sortEl) {
    sortEl.addEventListener('change', function () {
      state.sort = sortEl.value;
      render();
    });
  }

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      state.q = '';
      state.sumMin = 0;
      state.termMin = 0;
      if (searchEl) searchEl.value = '';
      /* Фокус уводим ДО перерисовки: кнопка сброса сейчас исчезнет, а событие
         фокуса вдобавок сбрасывает очередь речи — объявление счётчика,
         поставленное раньше фокуса, просто не прозвучало бы. */
      var first = filtersRow && filtersRow.querySelector('.filter');
      if (first) first.focus();
      render();
    });
  }

  if (grid) render();

  /* ------------------------------------------------------- калькулятор */
  (function initCalc() {
    var sumEl = document.getElementById('calc-sum');
    var termEl = document.getElementById('calc-term');
    var sumOut = document.getElementById('calc-sum-out');
    var termOut = document.getElementById('calc-term-out');
    var resultEl = document.getElementById('calc-result');
    var hintEl = document.getElementById('calc-hint');
    var applyEl = document.getElementById('calc-apply');
    if (!sumEl || !termEl || !resultEl) return;

    var MAX_DAY_RATE = 0.008;   // предельная ставка по 353-ФЗ, 0,8% в день
    var announceTimer = null;
    var calcFirstPaint = true;
    var lastAuto = '';          // последний текст, который мы сами вписали в комментарий

    function fitting(sum, term) {
      return OFFERS.filter(function (o) {
        return o.cat === 'loans' && fitsCalc(o, sum, term);
      }).length;
    }

    function paint() {
      var sum = parseInt(sumEl.value, 10);
      var term = parseInt(termEl.value, 10);
      var n = fitting(sum, term);

      // Видимые значения обновляются сразу, на каждый шаг ползунка
      if (sumOut) sumOut.textContent = money(sum);
      if (termOut) termOut.textContent = term + ' ' + plural(term, 'день', 'дня', 'дней');

      /* aria-valuetext не добавляет реплику, а заменяет число, которое
         скринридер и так произносит на каждое нажатие стрелки. Без него на
         странице про деньги ползунки диктуют «30» и «30 000» без единиц. */
      sumEl.setAttribute('aria-valuetext', money(sum));
      termEl.setAttribute('aria-valuetext', term + ' ' + plural(term, 'день', 'дня', 'дней'));

      if (hintEl) {
        hintEl.textContent =
          'Предельная ставка по закону — 0,8% в день. Худший случай для ' +
          money(sum) + ' на ' + term + ' ' + plural(term, 'день', 'дня', 'дней') +
          ' — переплата около ' + money(Math.round(sum * MAX_DAY_RATE * term)) +
          '. У первого займа у многих МФО ставка 0%: точную цифру кредитор ' +
          'покажет до подписания.';
      }

      /* Кнопку не блокируем: disabled под фокусом роняет фокус в body, а
         пустой результат каталог и так объясняет словами. */

      /* Живой регион — с задержкой и только целой фразой: иначе перетаскивание
         ползунка превращается в непрерывную речь. */
      var text = n
        ? 'Подходит ' + n + ' ' + plural(n, 'предложение', 'предложения', 'предложений') +
          ' на ' + money(sum) + ' сроком ' + term + ' ' + plural(term, 'день', 'дня', 'дней')
        : 'На ' + money(sum) + ' сроком ' + term + ' ' + plural(term, 'день', 'дня', 'дней') +
          ' в подборке ничего нет. Уменьшите сумму или срок.';

      /* Первую отрисовку пишем синхронно, ещё до load: там регион никто не
         слушает. Через таймер она ушла бы уже после загрузки, и скринридер
         зачитал бы калькулятор, которого никто не трогал. */
      if (calcFirstPaint) {
        calcFirstPaint = false;
        resultEl.textContent = text;
        return;
      }

      clearTimeout(announceTimer);
      announceTimer = setTimeout(function () {
        if (resultEl.textContent !== text) resultEl.textContent = text;
      }, 500);
    }

    sumEl.addEventListener('input', paint);
    termEl.addEventListener('input', paint);
    paint();

    if (!applyEl) return;
    applyEl.addEventListener('click', function () {
      state.cat = 'loans';
      state.sumMin = parseInt(sumEl.value, 10);
      state.termMin = parseInt(termEl.value, 10);
      /* Поиск сбрасываем вместе с категорией: калькулятор про строку поиска
         не знает и обещает число по всему каталогу. С активным запросом
         каталог показал бы меньше, чем только что назвал калькулятор. */
      state.q = '';
      if (searchEl) searchEl.value = '';
      state.sort = 'default';
      if (sortEl) sortEl.value = 'default';
      if (filtersRow) {
        Array.prototype.forEach.call(filtersRow.querySelectorAll('.filter'), function (b) {
          b.setAttribute('aria-pressed', b.dataset.cat === 'loans' ? 'true' : 'false');
        });
      }
      render();

      /* SC 3.3.7: параметры, которые человек уже задал ползунками, не должны
         вводиться второй раз в форме заявки — подставляем их сами, но только
         в пустые поля, чтобы не затереть написанное руками. */
      var topic = document.getElementById('topic');
      var comment = document.getElementById('comment');

      if (topic && !topic.value) {
        topic.value = 'loans';
        // Присвоение из скрипта не порождает change — снимаем ошибку поля
        // событием, иначе на нём остаётся aria-invalid и красная рамка
        topic.dispatchEvent(new Event('change', { bubbles: true }));
      }

      var auto = 'Нужно ' + money(state.sumMin).replace(/\u00A0/g, ' ') +
        ' на ' + state.termMin + ' ' + plural(state.termMin, 'день', 'дня', 'дней') + '.';
      /* Перезаписываем только свой прежний текст: написанное руками не трогаем,
         но и старые числа за собой не оставляем — иначе в телеграм уйдёт сумма,
         которую человек уже передумал брать. */
      if (comment && (!comment.value.trim() || comment.value.trim() === lastAuto)) {
        comment.value = auto;
        lastAuto = auto;
      }

      // Фокус уводим в каталог: без этого человек остаётся у ползунков и не
      // понимает, что список ниже уже пересобрался
      var target = document.getElementById('offers');
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  })();

  /* --------------------------------------------------------- аккордеон */
  Array.prototype.forEach.call(document.querySelectorAll('.faq__q'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.hidden = open;
    });

    /* Escape закрывает ответ и возвращает фокус на вопрос. Слушаем на всём
       блоке вопрос-ответ, а не на панели: кнопка панели — сестра, событие
       с неё в панель не всплывает, и обработчик не срабатывал бы никогда. */
    (btn.closest('.faq__item') || panel).addEventListener('keydown', function (e) {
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
      /* message — текст под полем, summary — строка в сводке над формой.
         Раньше сводка склеивалась из label и message и давала два тире в
         одной фразе: «Как к вам обращаться — введите имя — минимум две буквы». */
      {
        id: 'name',
        label: 'Как к вам обращаться',
        test: function (v) { return v.trim().length >= 2; },
        message: 'Введите имя — минимум две буквы',
        summary: 'Имя: минимум две буквы'
      },
      {
        id: 'contact',
        // \w в JS не покрывает кириллицу, поэтому «Иван_Петров» не пройдёт.
        // Сообщение объясняет, что делать, а не повторяет вопрос.
        label: 'Телеграм или телефон',
        test: function (v) { return /^@?[\w.+\-() ]{4,}$/.test(v.trim()); },
        message: 'Оставьте только ник (@nickname) или номер (+7 900 000-00-00), без пояснений',
        summary: 'Контакт: только ник или номер, без пояснений'
      },
      {
        id: 'topic',
        label: 'Что интересует',
        test: function (v) { return v !== ''; },
        message: 'Выберите категорию из списка',
        summary: 'Что интересует: выберите категорию'
      },
      {
        id: 'consent',
        label: 'Согласие на обработку данных',
        test: function (v, el) { return el.checked; },
        message: 'Без согласия я не смогу ответить на заявку',
        summary: 'Согласие на обработку данных: нужна галочка'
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
        if (field.getAttribute('aria-invalid') !== 'true') return;
        if (!rule.test(field.value, field)) return;
        setError(rule, false);
        /* Сводку тоже чистим: иначе красный блок продолжает висеть и
           ссылаться на поля, которые человек уже исправил. Фокус в этот
           момент всегда в поле, а не в сводке, — потерять его нельзя. */
        var li = summaryList.querySelector('li[data-for="' + rule.id + '"]');
        if (li) li.parentNode.removeChild(li);
        if (!summaryList.children.length) summary.hidden = true;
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
          li.dataset.for = rule.id;   // по нему пункт исчезает, когда поле исправили
          var a = document.createElement('a');
          a.href = '#' + rule.id;
          a.textContent = rule.summary || rule.label;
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

      /* Сообщение готовим и показываем ДО window.open. Новая вкладка уходит
         на передний план, и всё, что выполнилось бы после неё, происходило бы
         в уже фоновой вкладке: скринридер следит только за окном в фокусе и
         не объявил бы ни строчки.
         «Открываю», а не «открыл»: window.open с 'noopener' по спецификации
         всегда возвращает null, узнать, сработало ли, невозможно. */
      success.textContent = '';
      success.appendChild(document.createTextNode(
        'Открываю телеграм с готовым сообщением — осталось нажать «Отправить». ' +
        'Если вкладка не открылась, '));

      var manual = document.createElement('a');
      manual.href = chat;
      manual.target = '_blank';
      manual.rel = 'noopener';
      manual.appendChild(document.createTextNode('откройте чат вручную'));
      var manualSr = document.createElement('span');
      manualSr.className = 'visually-hidden';
      manualSr.textContent = ' — откроется в новой вкладке';
      manual.appendChild(manualSr);
      success.appendChild(manual);
      success.appendChild(document.createTextNode('.'));

      // Поля не чистим: сообщение ещё не отправлено, они могут понадобиться
      success.hidden = false;
      success.focus();

      // Тот же такт пользовательского жеста — блокировщик попапов не сработает
      window.open(chat, '_blank', 'noopener');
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
  // якорю завёл внутрь ещё не раскрытой карточки — раскрываем её и всех
  // её нераскрытых предков, а не только ближайшего
  document.addEventListener('focusin', function (e) {
    var node = e.target;
    while (node && node.closest) {
      var block = node.closest('.reveal:not(.is-visible)');
      if (!block) break;
      block.classList.add('is-visible');
      node = block.parentNode;
    }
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
