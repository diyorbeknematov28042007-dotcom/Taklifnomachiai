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

export function invitationData(category, input) {
  if (!Object.hasOwn(requiredFields, category) || !input || typeof input !== 'object' || Array.isArray(input)) return null;
  return Object.fromEntries(
    [...requiredFields[category], ...extraFields[category]]
      .filter(key => typeof input[key] === 'string')
      .map(key => [key, input[key].trim().slice(0, 1200)])
      .filter(([key, value]) => !key.endsWith('Url') || /^https?:\/\/\S+$/i.test(value)),
  );
}
