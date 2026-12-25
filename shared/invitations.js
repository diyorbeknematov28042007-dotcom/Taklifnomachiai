import { editionById, editionFields } from './editions.js';
import { occasionById } from './occasion-collection.js';

export const requiredFields = {
  wedding: ['groomName', 'brideName', 'date', 'time', 'venueName', 'address'],
  birthday: ['birthdayPerson', 'birthdayDate', 'birthdayAddress'],
  event: ['eventName', 'time', 'address'],
  love: ['loveFrom', 'loveTo', 'loveText'],
};

const extraFields = {
  wedding: ['mainText', 'googleMapsUrl', 'yandexMapsUrl'],
  birthday: ['birthdayText', 'birthdayExtra'],
  event: ['eventDesc', 'eventExtra'],
  love: [],
};

export function invitationTitle(category, data) {
  switch (category) {
    case 'wedding': return [data.groomName, data.brideName].filter(Boolean).join(' & ');
    case 'birthday': return data.birthdayPerson;
    case 'event': return data.eventName;
    case 'love': return [data.loveFrom, data.loveTo].filter(Boolean).join(' → ');
    default: return '';
  }
}

export function invitationData(category, input, templateId) {
  if (!Object.hasOwn(requiredFields, category) || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  const template = occasionById.get(templateId);
  if (template && template.category !== category) return null;
  const edition = editionById.get(templateId);
  if (edition && edition.category !== category) return null;
  const custom = (template?.fields || editionFields(edition)).map(field => field.key);
  return Object.fromEntries(
    [...requiredFields[category], ...extraFields[category], ...custom]
      .filter(key => typeof input[key] === 'string')
      .map(key => [key, input[key].trim().slice(0, 1200)])
      .filter(([key, value]) => !key.endsWith('Url') || /^https?:\/\/\S+$/i.test(value)),
  );
}
