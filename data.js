/* =========================================================================
   ЛИМИТ — каталог офферов.
   ЭТО ЕДИНСТВЕННЫЙ ФАЙЛ, КОТОРЫЙ НУЖНО ПРАВИТЬ ПОД СЕБЯ.

   Что здесь меняется:
     1. url у офферов  — партнёрские ссылки. Сейчас в каталоге ровно те
        15 офферов, что вы прислали: 9 займов МФО и 6 дебетовых карт, у всех
        боевая ссылка ppdu. Плашка «Реклама. erid: …» печатается из самой
        ссылки автоматически — вписывать её руками не нужно;
     2. WORK_SINCE     — год начала работы, из него считается стаж;
     3. цифры в офферах — сумма, срок, ставка.

   Новый оффер добавляется одной строкой по образцу ниже. Появится категория
   кредитных карт — верните её в CATEGORIES и SPEC_ORDER, разметка и фильтры
   подхватят сами.

   !!! ВАЖНО ПРО ЦИФРЫ !!!
   Суммы, сроки, ставки и грейс-периоды ниже заполнены ТИПОВЫМИ значениями,
   которые партнёры показывают в своей рекламе. Перед запуском сверьте каждую
   строку с личным кабинетом партнёрки: тарифы меняются, а цифра на витрине,
   не совпавшая с реальной, — это недостоверная реклама, и жаловаться придут
   не в банк, а к вам. Не уверены в цифре — поставьте пустую строку '',
   строка просто не отрисуется, карточка останется целой.
   ========================================================================= */

/* Телеграм для заявок. Сейчас на странице формы нет — у всех офферов боевая
   партнёрская ссылка, и посредник между человеком и банком не нужен. Захотите
   собирать заявки на подбор — впишите сюда свой телеграм и верните секцию
   с формой: скрипт формы (initForm) на месте и включится сам. */
const CONTACT_TELEGRAM = '';

/* Год начала работы — из него считается стаж в шапке и в подвале. */
const WORK_SINCE = 2025;

/* Категории. cta — текст кнопки на карточке: одинаковое «Перейти» на всех
   карточках делает список ссылок в скринридере нечитаемым. */
const CATEGORIES = [
  { id: 'all',    label: 'Все предложения', short: 'Все',              cta: 'Оформить' },
  { id: 'loans',  label: 'Займы МФО',       short: 'Займы',            cta: 'Получить деньги' },
  { id: 'debit',  label: 'Дебетовые карты', short: 'Дебетовые карты',  cta: 'Заказать карту' }
];

/* Подписи к строкам характеристик. Ключи совпадают с полями оффера. */
const SPEC_LABELS = {
  sum:   'Сумма',
  term:  'Срок',
  rate:  'Ставка',
  grace: 'Без процентов',
  cash:  'Кэшбэк',
  serv:  'Обслуживание',
  age:   'Возраст',
  time:  'Решение'
};

/* Какие строки и в каком порядке показывать у каждой категории. */
const SPEC_ORDER = {
  loans:  ['sum', 'term', 'rate', 'time'],
  debit:  ['cash', 'serv', 'time']
};

/* -------------------------------------------------------------------------
   ОФФЕРЫ

   url    — партнёрская ссылка. Пустая строка — карточка всё равно покажется,
            но кнопка уведёт в блок подбора вместо партнёра, так что оффер без
            ссылки лучше просто не добавлять.
   logo   — имя файла в папке logos/ без расширения. Нет файла — на его месте
            встанет плашка с инициалами в фирменном цвете, вёрстка не поедет.
   tone   — фирменный цвет, идёт в подложку логотипа и в плашку с инициалами.
   tag    — короткая плашка-хук на карточке. Не больше двух-трёх слов.
   sumMax / termMax — ЧИСЛА для калькулятора подбора (рубли и дни).
            Их видно не бывает, они только считают. У карт termMax не нужен.
   ------------------------------------------------------------------------- */
const OFFERS = [
  /* ---------------------------- ЗАЙМЫ / МФО ---------------------------- */

  { cat: 'loans', partner: 'Простой вопрос', title: 'Займ на карту', logo: 'prostoyvopros', tone: '#2F6FE4',
    tag: 'Долгий срок', url: 'https://trk.ppdu.ru/click/KoteJJLE?erid=2SDnjckDMpf',
    sum: 'до 100 000 ₽', term: 'до 364 дней', rate: 'до 0,8% в день', time: 'за 10 минут',
    sumMax: 100000, termMax: 364 },

  { cat: 'loans', partner: 'Деньги на дом', title: 'Займ на карту', logo: 'denginadom', tone: '#D64A2B',
    tag: 'Без визита в офис', url: 'https://trk.ppdu.ru/click/qKQNgkOT?erid=2SDnjcx6GXD',
    sum: 'до 30 000 ₽', term: 'до 24 недель', rate: 'до 0,8% в день', time: 'в день обращения',
    sumMax: 30000, termMax: 168 },

  { cat: 'loans', partner: 'Max Credit', title: 'Займ на карту', logo: 'maxcredit', tone: '#16A34A',
    tag: 'Быстрое решение', url: 'https://trk.ppdu.ru/click/XtUcqp4q?erid=2SDnjcT1SY3',
    sum: 'до 30 000 ₽', term: 'до 30 дней', rate: 'до 0,8% в день', time: 'за 15 минут',
    sumMax: 30000, termMax: 30 },

  { cat: 'loans', partner: 'Быстроденьги', title: 'Займ на карту', logo: 'bistrodengi', tone: '#F58220',
    tag: '', url: 'https://trk.ppdu.ru/click/4P1Krql8?erid=2SDnjcrSm9t',
    sum: 'до 100 000 ₽', term: 'до 168 дней', rate: 'от 0%', time: 'за 10 минут',
    sumMax: 100000, termMax: 168 },

  { cat: 'loans', partner: 'MoneyMan', title: 'Займ на карту', logo: 'moneyman', tone: '#00A05A',
    tag: 'Длинный срок', url: 'https://trk.ppdu.ru/click/TdGq1LH3?erid=2SDnjdTrs6M',
    sum: 'до 100 000 ₽', term: 'до 126 дней', rate: 'от 0%', time: 'за 5 минут',
    sumMax: 100000, termMax: 126 },

  { cat: 'loans', partner: 'СМС Финанс', title: 'Займ на карту', logo: 'smsfinance', tone: '#1B75BB',
    tag: '', url: 'https://trk.ppdu.ru/click/osUYz3c0?erid=2SDnjesdHkq',
    sum: 'до 30 000 ₽', term: 'до 30 дней', rate: 'до 0,8% в день', time: 'за 10 минут',
    sumMax: 30000, termMax: 30 },

  { cat: 'loans', partner: 'Небус', title: 'Займ на карту', logo: 'nebus', tone: '#5A4FCF',
    tag: 'Платежи по неделям', url: 'https://trk.ppdu.ru/click/YpPODbmm?erid=2SDnjdb34Cr',
    sum: 'до 100 000 ₽', term: 'до 25 недель', rate: 'до 0,8% в день', time: 'за 10 минут',
    sumMax: 100000, termMax: 175 },

  { cat: 'loans', partner: 'Финмолл', title: 'Займ на карту', logo: 'finmoll', tone: '#F07C22',
    tag: 'Крупная сумма', url: 'https://trk.ppdu.ru/click/FkN3NUAj?erid=2SDnjd4YnrC',
    sum: 'до 100 000 ₽', term: 'до 52 недель', rate: 'от 178% годовых', time: 'за 15 минут',
    sumMax: 100000, termMax: 364 },

  { cat: 'loans', partner: 'ЛигаМФО', title: 'Займ на карту и наличными', logo: 'ligamfo', tone: '#C8102E',
    tag: 'Наличными в офисе', url: 'https://trk.ppdu.ru/click/Jdjmamfz?erid=2SDnjcLiT52',
    sum: 'до 60 000 ₽', term: 'до 9 месяцев', rate: 'до 0,8% в день', time: 'за 15 минут',
    sumMax: 60000, termMax: 270 },

  /* -------------------------- ДЕБЕТОВЫЕ КАРТЫ -------------------------- */
  { cat: 'debit', partner: 'Т-Банк', title: 'Карта Black', logo: 'tbank', tone: '#FFDD2D',
    tag: 'Кэшбэк в категориях', url: 'https://trk.ppdu.ru/click/MVIeBsSA?erid=Kra23xCCG',
    cash: 'до 30%', serv: '0 ₽ при условии банка', time: 'доставка курьером',
    sumMax: 0, termMax: 0 },

  { cat: 'debit', partner: 'УБРиР', title: 'Карта «My Life»', logo: 'ubrr', tone: '#C4161C',
    tag: 'Кэшбэк онлайн', url: 'https://trk.ppdu.ru/click/TzoM0Y40?erid=2SDnjdsbvtS',
    cash: 'до 10% в категориях', serv: '0 ₽ при условии банка', time: 'доставка курьером',
    sumMax: 0, termMax: 0 },

  { cat: 'debit', partner: 'ОТП Банк', title: 'ОТП Карта', logo: 'otp', tone: '#52AE30',
    tag: '', url: 'https://trk.ppdu.ru/click/eMrcIZzh?erid=2SDnjeiRuUn',
    cash: 'до 15% в категориях', serv: '0 ₽', time: 'доставка курьером',
    sumMax: 0, termMax: 0 },

  { cat: 'debit', partner: 'АК Барс Банк', title: 'Дебетовая карта', logo: 'akbars', tone: '#00954F',
    tag: '', url: 'https://trk.ppdu.ru/click/vDKV89Cq?erid=2SDnjdG7KhL',
    cash: 'до 10% в категориях', serv: '0 ₽ при условии банка', time: 'доставка курьером',
    sumMax: 0, termMax: 0 },

  /* Логотипа нет: домен банка не отдаёт иконку. Плашка рисуется инициалами
     на фирменном зелёном, цвет подобран так, чтобы буква на нём читалась. */
  { cat: 'debit', partner: 'Россельхозбанк', title: 'Дебетовая карта', logo: '', tone: '#12833B',
    tag: '', url: 'https://trk.ppdu.ru/click/DtinAPn5?erid=2SDnjf3YxGr',
    cash: 'до 10% в категориях', serv: '0 ₽ при условии банка', time: 'доставка курьером',
    sumMax: 0, termMax: 0 },

  { cat: 'debit', partner: 'Фора-Банк', title: 'Карта «Всё включено»', logo: 'forabank', tone: '#8261A8',
    tag: '', url: 'https://trk.ppdu.ru/click/6pq4sZsn?erid=2SDnjeLQiFt',
    cash: 'до 10% в категориях', serv: '0 ₽ при условии банка', time: 'доставка курьером',
    sumMax: 0, termMax: 0 }
];

/* Цифры в шапке. Считаются от каталога и от WORK_SINCE — руками их править
   не нужно. label из трёх форм склоняется по числу. */
const STATS = [
  { value: Math.max(1, new Date().getFullYear() - WORK_SINCE), suffix: '',
    label: ['год на этом рынке', 'года на этом рынке', 'лет на этом рынке'] },
  { value: OFFERS.length, suffix: '',
    label: ['предложение в подборке', 'предложения в подборке', 'предложений в подборке'] },
  { value: new Set(OFFERS.map(function (o) { return o.partner; })).size, suffix: '',
    label: ['банк и МФО', 'банка и МФО', 'банков и МФО'] },
  { value: 0, suffix: ' ₽', label: 'комиссия для вас' }
];

/* Бегущая строка партнёров — без повторов, порядок как в каталоге. */
const TICKER = OFFERS.filter(function (o, i, a) {
  return a.findIndex(function (x) { return x.partner === o.partner; }) === i;
}).map(function (o) {
  return { partner: o.partner, logo: o.logo, tone: o.tone };
});
