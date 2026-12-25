const field = (key, uz, ru, type = 'textarea') => ({ key, uz, ru, type });

const wedding = [
  ['w6', 'Samarqand darvozasi', 'Ворота Самарканда', 'gate', '#17376b', '#fff4da', '#efd18e', 'mosaic', 'rings', 'arch', 'Darvozani ochish', 'Открыть ворота'],
  ['w7', 'Zar tikilgan atlas', 'Золотой атлас', 'atlas', '#641f3b', '#fff2dd', '#f6cb80', 'atlas', 'rings', 'ribbon'],
  ['w8', 'Bodom gullagan bog‘', 'Цветущий миндаль', 'garden', '#eee4d8', '#2f4537', '#42634e', 'blossom', 'flower', 'flower'],
  ['w9', 'Ikki uzuk, bir sana', 'Два кольца, одна дата', 'rings', '#faf4e6', '#402f25', '#82552c', 'rings', 'rings', 'rings'],
  ['w10', 'Qora baxmal', 'Чёрный бархат', 'velvet', '#211b20', '#fff0dc', '#e8ae84', 'box', 'rings', 'sparkles'],
  ['w11', 'Bog‘dagi piknik', 'Пикник в саду', 'picnic', '#fff0cf', '#4c4625', '#625422', 'picnic', 'flower', 'basket', 'Dasturni ochish', 'Развернуть программу'],
  ['w12', 'Tog‘lar orasida', 'Среди гор', 'mountain', '#233b33', '#fff5d9', '#ffdb9f', 'mountain', 'flower', 'mountain'],
  ['w13', 'To‘y gazetasi', 'Свадебная газета', 'paper', '#f8edd9', '#322620', '#63332e', '', '', 'newspaper'],
  ['w14', 'Ikki kishilik chipta', 'Билет на двоих', 'ticket', '#dcdce9', '#292747', '#554685', '', 'rings', 'ticket'],
  ['w15', 'Mum muhrli maktub', 'Письмо с печатью', 'seal', '#f3e1d7', '#562934', '#7c314a', 'seal', 'envelope', 'mail', 'Konvertni ochish', 'Открыть конверт'],
];

const love = [
  ['l4', 'Birinchi uchrashuv', 'Первая встреча', 'polaroid', '#eee6d9', '#473227', '#704336', 'picnic', 'flower', 'camera',
    [field('memoryPlace', 'Qayerda uchrashdik?', 'Где мы встретились?', 'text'), field('memoryMoment', 'Esda qolgan lahza', 'Что запомнилось?')],
    { memoryPlace: 'Yomg‘irdan keyingi kichik qahvaxona', memoryMoment: 'Qahva sovib qoldi, lekin suhbatimiz tugamadi.' }],
  ['l5', 'Sen bilan 365 kun', '365 дней с тобой', 'seasons', '#e8dfce', '#41382b', '#695437', 'blossom', 'flower', 'calendar',
    [field('anniversaryDate', 'Birga boshlagan kunimiz', 'День, когда всё началось', 'date'), field('seasonsText', 'To‘rt fasl xotiralari — har biri yangi qatorda', 'Четыре воспоминания — каждое с новой строки')],
    { seasonsText: 'Ikki piyola qahva\nSalqin yoz oqshomi\nSariq yaproqlar orasida\nQor yog‘gan kundagi sayr' }],
  ['l6', 'Oramizdagi masofa', 'Расстояние между нами', 'distance', '#e6ece0', '#293d38', '#345e54', 'mountain', 'envelope', 'route',
    [field('fromCity', 'Mening shahrim', 'Мой город', 'text'), field('toCity', 'Sening shahring', 'Твой город', 'text')],
    { fromCity: 'Toshkent', toCity: 'Qo‘qon' }],
  ['l7', 'Seni sevishimning 10 sababi', '10 причин, почему я люблю тебя', 'reasons', '#efdce3', '#4f253b', '#7a345b', '', 'envelope', 'heart',
    [field('reasonsText', '10 sabab — har birini yangi qatorda yozing', '10 причин — по одной на строку')],
    { reasonsText: 'Kulishing\nSamimiyliging\nMeni tinglashing\nOddiy kunlarga zavq qo‘shishing\nSabring\nOrzularing\nKichik e’tiboring\nQo‘limni tutishing\nBirga kulishimiz\nO‘zing bo‘lganing uchun' }],
  ['l8', 'Yarashamizmi?', 'Помиримся?', 'apology', '#f7ebd9', '#493631', '#7a4a3e', '', 'envelope', 'pen',
    [], {}],
  ['l9', 'Birga ketamizmi?', 'Пойдём вместе?', 'date', '#f5e7bb', '#463c24', '#625022', 'picnic', 'flower', 'compass',
    [field('dateHint', 'Joy haqida ishora', 'Подсказка о месте', 'text'), field('datePlace', 'Uchrashuv joyi', 'Место встречи', 'text'), field('dateTime', 'Uchrashuv vaqti', 'Время встречи', 'datetime-local')],
    { dateHint: 'Birinchi marta kulib, vaqtni unutgan joyimiz', datePlace: 'Shahar bog‘i, asosiy kirish' }],
  ['l10', 'Bizning filmimiz', 'Наш фильм', 'film', '#251d24', '#f9e6d3', '#efbba0', 'seal', '', 'clapper',
    [field('filmFrames', 'Xotira kadrlari — har biri yangi qatorda', 'Кадры-воспоминания — каждый с новой строки')],
    { filmFrames: 'Birinchi salom\nEng uzoq suhbat\nBirga qilgan sayohatimiz' }],
  ['l11', 'Yulduzlar orasida', 'Среди звёзд', 'stars', '#182039', '#f9e6c2', '#f0c982', '', 'moon', 'star',
    [field('starWishes', 'Yulduzlar uchun tilaklar — har biri yangi qatorda', 'Пожелания звёздам — по одному на строку')],
    { starWishes: 'Birga ko‘proq kulish\nKo‘proq tonglarni birga kutish\nOrzularimizni birga amalga oshirish' }],
  ['l12', 'Kelajakdagi bizga', 'Нам из будущего', 'future', '#e5e4d7', '#303f34', '#436755', 'blossom', 'moon', 'hourglass',
    [field('futureDate', 'Kelajakdagi sana', 'Дата в будущем', 'date'), field('futureDreams', 'Orzularimiz', 'Наши мечты'), field('futurePlaces', 'Bormoqchi bo‘lgan joylarimiz', 'Куда хотим поехать'), field('futurePromise', 'Bir-birimizga va’da', 'Наше обещание')],
    { futureDreams: 'Yorug‘, kitobga to‘la uy.', futurePlaces: 'Samarqanddagi tong, tog‘dagi kichik uy.', futurePromise: 'Bir-birimizga vaqt ajratamiz.' }],
  ['l13', 'Bitta savol', 'Один вопрос', 'proposal', '#331c29', '#fff1db', '#f0c88e', 'box', 'rings', 'gem',
    [field('proposalQuestion', 'Nikoh taklifi savoli', 'Вопрос о предложении', 'text')],
    { proposalQuestion: 'Menga turmushga chiqasanmi?' }],
];

const weddingFields = [
  field('weddingProgram', 'To‘y dasturi — har bandni yangi qatorda yozing', 'Программа свадьбы — каждый пункт с новой строки'),
];
const proposalOrLetter = (id, name_uz, name_ru, skin, paper, ink, accent, image, sticker, icon) => ({
  id, name_uz, name_ru, skin, paper, ink, accent, image, sticker, icon, motif: skin,
});

export const occasionCollection = [
  ...wedding.map(([id, uz, ru, skin, paper, ink, accent, image, sticker, icon, openUz, openRu]) => ({
    ...proposalOrLetter(id, uz, ru, skin, paper, ink, accent, image, sticker, icon),
    category: 'wedding',
    open: openUz ? [openUz, openRu] : null,
    fields: skin === 'paper' ? [...weddingFields, field('weddingStory', 'Qisqa tanishuv hikoyasi', 'Короткая история знакомства')] : weddingFields,
    sample_data: { name1: 'Aziz', name2: 'Madina' },
    sampleFields: { weddingProgram: '17:30 — Mehmonlarni kutib olish\n18:00 — Marosim\n19:00 — Bazm', weddingStory: 'Bir qarashdan boshlangan hikoya bugun yangi sahifasini ochmoqda.' },
  })),
  ...love.map(([id, uz, ru, skin, paper, ink, accent, image, sticker, icon, fields, sampleFields]) => ({
    ...proposalOrLetter(id, uz, ru, skin, paper, ink, accent, image, sticker, icon),
    category: 'love',
    fields,
    sampleFields,
    sample_data: { from: 'Aziz', to: 'Madina' },
  })),
];

export const occasionById = new Map(occasionCollection.map(template => [template.id, template]));

export function occasionFieldError(templateId, data) {
  const missing = key => !data[key]?.trim();
  if (templateId === 'l6' && (missing('fromCity') || missing('toCity'))) return 'cities';
  if (templateId === 'l7' && (missing('reasonsText') || data.reasonsText.split(/\r?\n/).filter(line => line.trim()).length !== 10)) {
    return 'reasons';
  }
  if (templateId === 'l9' && (missing('datePlace') || missing('dateTime'))) return 'date';
  return '';
}

export const occasionErrors = {
  cities: ['Ikkala shahar nomini kiriting.', 'Укажите оба города.'],
  reasons: ['10 ta sabab yozing, har biri yangi qatorda.', 'Напишите 10 причин, каждую с новой строки.'],
  date: ['Uchrashuv joyi va vaqtini kiriting.', 'Укажите место и время встречи.'],
};
