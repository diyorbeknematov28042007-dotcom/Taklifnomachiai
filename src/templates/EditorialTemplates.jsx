import { MapButtons, RsvpForm } from './TemplateShared';
import './editorial-templates.css';

function localDateTime(value, locale) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

export function OpenAir({ data, lang = 'uz', onRespond, sent, responding, previewMode }) {
  const d = data || {};
  const uz = lang === 'uz';
  return <article className="ed-invite ed-open-air">
    <header className="ed-air-hero">
      <div className="ed-air-shape" aria-hidden="true" />
      <div className="ed-air-title">
        <span>{uz ? 'Taklifnoma' : 'Приглашение'}</span>
        <h1>{d.eventName || (uz ? 'Ochiq osmon' : 'Под открытым небом')}</h1>
        {d.eventDesc && <p>{d.eventDesc}</p>}
      </div>
    </header>
    <div className="ed-invite-body">
      <dl className="ed-details">
        {d.time && <div><dt>{uz ? 'Sana va vaqt' : 'Дата и время'}</dt><dd>{localDateTime(d.time, uz ? 'uz-UZ' : 'ru-RU')}</dd></div>}
        {d.address && <div><dt>{uz ? 'Manzil' : 'Место'}</dt><dd>{d.address}</dd></div>}
      </dl>
      {d.eventExtra && <p className="ed-extra">{d.eventExtra}</p>}
      {d.address && !previewMode && <MapButtons address={d.address} lang={lang} />}
      <section className="ed-response">
        <h2>{uz ? 'Qatnashasizmi?' : 'Вы придёте?'}</h2>
        <RsvpForm onRespond={onRespond} sent={sent} busy={responding} lang={lang} accentColor="#365742" />
      </section>
    </div>
  </article>;
}

export function MoonlightLetter({ data, lang = 'uz', onRespond, sent, responding }) {
  const d = data || {};
  const uz = lang === 'uz';
  return <article className="ed-invite ed-moonlight">
    <div className="ed-stars" aria-hidden="true"><div className="ed-moon" /></div>
    <div className="ed-letter">
      <p className="ed-letter-greeting">{uz ? 'Azizim' : 'Для тебя'}</p>
      <h1>{d.loveTo || (uz ? 'Senga' : 'Тебе')}</h1>
      {d.loveText && <p className="ed-letter-text">{d.loveText}</p>}
      {d.loveFrom && <p className="ed-signature">{d.loveFrom}</p>}
    </div>
    <section className="ed-response">
      <h2>{uz ? 'Xatga javob' : 'Ответ на письмо'}</h2>
      <RsvpForm onRespond={onRespond} sent={sent} busy={responding} lang={lang} showRsvp={false} accentColor="#e1c28a" />
    </section>
  </article>;
}
