import { editionById, editions } from '../../shared/editions.js';
import { withTemplatePricing } from '../../shared/template-pricing.js';
import { occasionCollection, occasionById } from '../../shared/occasion-collection.js';

const presets = [
  ['w1', 'wedding', 'Oq oltin uslub', 'Белое золото', '#f8ebd8', '#614628', 'classic', { name1: 'Aziz', name2: 'Madina' }],
  ['w2', 'wedding', 'Gullar uslubi', 'Цветочный стиль', '#e7ead4', '#364b3e', 'garden', { name1: 'Jamshid', name2: 'Laylo' }],
  ['w3', 'wedding', 'Qorong‘u elegans', 'Тёмная элегантность', '#17202f', '#fce9c6', 'dark', { name1: 'Bobur', name2: 'Sevinch' }],
  ['w4', 'wedding', 'Gulzor', 'Цветущий сад', '#f4dfdf', '#733943', 'garden', { name1: 'Yusuf', name2: 'Zebo' }],
  ['w5', 'wedding', 'Parijdagi tun', 'Парижская ночь', '#392d39', '#ffebdb', 'dark', { name1: 'Dilshod', name2: 'Nigora' }],
  ['b1', 'birthday', 'Zamonaviy tug‘ilgan kun', 'Современный день рождения', '#ded7f5', '#492d6d', 'party', { person: 'Sardor' }],
  ['b2', 'birthday', 'Bolalar bayrami', 'Детский праздник', '#fae5b0', '#633e21', 'party', { person: 'Asal' }],
  ['e1', 'event', 'Tadbir va konferensiya', 'Конференция', '#dbe5f5', '#263f68', 'event', { name: 'IT Conference' }],
  ['e2', 'event', 'Ochiq tadbir', 'Открытое мероприятие', '#dfe4ef', '#2a3960', 'event', { name: 'Meetup' }],
  ['e3', 'event', 'Ochiq osmon', 'Под открытым небом', '#e5ead5', '#2d4733', 'garden', { name: 'Bahor uchrashuvi' }],
  ['l1', 'love', 'Sevgi izhori', 'Признание в любви', '#ecd3da', '#6c233e', 'letter', { from: 'Jasur', to: 'Madina' }],
  ['l2', 'love', 'Yulduzli tun', 'Звёздная ночь', '#e5d8ef', '#492d61', 'letter', { from: 'Yusuf', to: 'Zebo', text: 'Yuragimdasiz' }],
  ['l3', 'love', 'Oy shu’lasi', 'Лунный свет', '#1c253b', '#f6ddac', 'lunar', { from: 'Aziz', to: 'Madina' }],
];

const classics = presets.map(([id, category, name_uz, name_ru, paper, ink, motif, sample_data]) => ({
  id, category, name_uz, name_ru, paper, ink, motif, sample_data,
}));

export const sampleCatalog = [...editions, ...occasionCollection, ...classics].map(withTemplatePricing);

export const sampleById = new Map(sampleCatalog.map(template => [template.id, template]));

export function templatePalette(template) {
  const builtIn = sampleById.get(template.id);
  return builtIn
    ? { '--swatch': builtIn.paper, '--swatch-ink': builtIn.ink }
    : { '--swatch': template.bg_style || '#eee5db', '--swatch-ink': template.text_color || '#352820' };
}

export function sampleInvitation(template, say) {
  const edition = editionById.get(template.id);
  const data = template.sample_data || {};
  const isEvent = template.category === 'event';
  const isBirthday = template.category === 'birthday';
  const occasionName = edition && say(edition.name_uz, edition.name_ru);
  const collection = occasionById.get(template.id);
  const date = new Date();
  date.setDate(date.getDate() + 42);
  const localDate = [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
  ].join('-');
  const dateSample = {
    l5: { anniversaryDate: '2025-05-18' },
    l9: { dateTime: localDate + 'T18:30' },
    l12: { futureDate: localDate },
  };
  return {
    ...collection?.sampleFields, ...dateSample[template.id],
    ...(edition && {
      highlight: say(edition.highlight.example, edition.highlight.exampleRu),
      ...(edition.category === 'love'
        ? { togetherSince: '2024-05-17' }
        : { program: sampleProgram(template, say) }),
    }),
    groomName: data.name1 || 'Aziz', brideName: data.name2 || 'Madina',
    date: localDate, time: isEvent ? localDate + (template.id === 'e10' ? 'T06:00' : 'T18:00') : '18:00',
    venueName: 'Visol', address: data.loc || 'Toshkent',
    mainText: suggestedText('wedding', say),
    birthdayPerson: data.person || (isBirthday && template.id === 'b3' ? 'Asal' : 'Aziza'), birthdayDate: localDate + 'T18:00', birthdayAddress: 'Toshkent',
    birthdayText: suggestedText('birthday', say), eventName: data.name || occasionName || 'IT Conference',
    eventDesc: data.sub || suggestedText('event', say),
    loveFrom: data.from || 'Jasur', loveTo: data.to || 'Madina',
    loveText: data.text || suggestedText('love', say),
  };
}

export function suggestedText(category, say) {
  const messages = {
    wedding: ['Azizlarimiz, yangi hayotga ilk qadamimizni siz bilan birga qo‘yishni istaymiz. Nikoh to‘yimizga marhamat!', 'Дорогие гости, приглашаем вас разделить с нами радость нашей свадьбы!'],
    birthday: ['Tug‘ilgan kunimda eng yaqinlarimni bir dasturxon atrofida ko‘rishni istayman. Sizni kutaman!', 'В день рождения хочется собрать за столом самых близких. Жду вас!'],
    event: ['Uchrashuvimizga marhamat! Siz bilan ko‘rishishdan mamnun bo‘lamiz.', 'Приглашаем вас на встречу! Будем рады видеть вас.'],
    love: ['Kunim qanday o‘tmasin, seni ko‘rsam ko‘nglim joyiga tushadi. Borliging uchun rahmat.', 'Как бы ни прошёл день, рядом с тобой мне спокойно. Спасибо, что ты есть.'],
  };
  return say(...messages[category]);
}

export function sampleProgram(template, say) {
  if (template.id === 'e10') return say('06:00 — Nahorgi osh\n07:30 — Duo', '06:00 — Утренний плов\n07:30 — Благословение');
  const program = {
    wedding: ['18:00 — Mehmonlarni kutib olish\n18:30 — Nikoh marosimi\n19:00 — Bazm', '18:00 — Сбор гостей\n18:30 — Церемония\n19:00 — Ужин'],
    event: ['18:00 — Uchrashuv\n18:30 — Asosiy dastur', '18:00 — Сбор гостей\n18:30 — Основная программа'],
    birthday: ['18:00 — Mehmonlar kelishi\n19:00 — Bayram torti', '18:00 — Встреча гостей\n19:00 — Праздничный торт'],
  };
  return say(...program[template.category]);
}
