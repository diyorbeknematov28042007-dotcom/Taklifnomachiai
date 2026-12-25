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

export const sampleCatalog = [...occasionCollection, ...classics].map(withTemplatePricing);

export const sampleById = new Map(sampleCatalog.map(template => [template.id, template]));

export function templatePalette(template) {
  const builtIn = sampleById.get(template.id);
  return builtIn
    ? { '--swatch': builtIn.paper, '--swatch-ink': builtIn.ink }
    : { '--swatch': template.bg_style || '#eee5db', '--swatch-ink': template.text_color || '#352820' };
}

export function sampleInvitation(template, say) {
  const data = template.sample_data || {};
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
    groomName: data.name1 || 'Aziz', brideName: data.name2 || 'Madina',
    date: localDate, time: template.category === 'event' ? localDate + 'T18:00' : '18:00',
    venueName: 'Visol', address: data.loc || 'Toshkent',
    mainText: say('Sizni to‘yimizga taklif qilamiz!', 'Приглашаем вас на нашу свадьбу!'),
    birthdayPerson: data.person || 'Aziza', birthdayDate: localDate + 'T18:00', birthdayAddress: 'Toshkent',
    birthdayText: say('Birga nishonlaymiz!', 'Отпразднуем вместе!'), eventName: data.name || 'IT Conference',
    eventDesc: data.sub || say('Birga uchrashamiz, suhbatlashamiz va yangi g‘oyalar bilan tanishamiz.', 'Встретимся, пообщаемся и познакомимся с новыми идеями.'),
    loveFrom: data.from || 'Jasur', loveTo: data.to || 'Madina',
    loveText: data.text || say('Sen bilan eng oddiy kunlar ham esda qolarli. Hayotimda borligingdan xursandman.', 'С тобой даже самые обычные дни становятся особенными. Я рад, что ты есть в моей жизни.'),
  };
}
