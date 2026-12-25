// Date-only invitations and HTML local inputs describe the venue's wall clock.
export function parseDateSafe(input) {
  if (!input) return null;
  const value = String(input).trim();
  const legacy = value.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (legacy || iso) {
    const [, year, month, day] = iso || ['', legacy[3], legacy[2], legacy[1]];
    const date = new Date(+year, month - 1, +day);
    return date.getFullYear() === +year && date.getMonth() === month - 1 && date.getDate() === +day ? date : null;
  }
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date;
}

// Some embedded webviews only ship minimal ICU data and return "M05" for May.
const months = {
  uz: ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],
  ru: ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],
};

export function formatDate(input, lang = 'uz', withTime = false) {
  const date = parseDateSafe(input);
  if (!date) return input || '';
  const day = date.getDate(), year = date.getFullYear();
  const month = months[lang === 'ru' ? 'ru' : 'uz'][date.getMonth()];
  const label = lang === 'ru' ? day + ' ' + month + ' ' + year : day + '-' + month + ', ' + year;
  if (!withTime || !/\d\d:\d\d/.test(input)) return label;
  const clock = [date.getHours(),date.getMinutes()].map(part => String(part).padStart(2, '0')).join(':');
  return label + ' · ' + clock;
}

export function calendarLabels(date, lang) {
  const ru = lang === 'ru';
  const month = (ru ? ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'] : months.uz)[date.getMonth()];
  const days = ru ? ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота']
    : ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
  return { month: month[0].toUpperCase() + month.slice(1), day: days[date.getDay()] };
}

export function eventTime(category, data) {
  if (category === 'birthday') return data.birthdayDate;
  if (category === 'event') return data.time;
  if (category !== 'wedding' || !data.date) return '';
  return /^\d{4}-\d\d-\d\d$/.test(data.date) && /^\d\d:\d\d/.test(data.time)
    ? data.date + 'T' + data.time : data.date;
}
