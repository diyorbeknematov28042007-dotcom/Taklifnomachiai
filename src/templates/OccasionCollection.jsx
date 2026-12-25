import { useState } from 'react';
import { Archive, CalendarDays, ChevronDown, Clapperboard, Gem, Heart, Hourglass, MapPin, Sparkles, Star } from 'lucide-react';
import { occasionById } from '../../shared/occasion-collection';
import { MapButtons, RsvpForm } from './TemplateShared';
import { artUrl, OccasionIcon } from './OccasionTileArt';

const lines = (text, limit) => typeof text === 'string'
  ? text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).slice(0, limit) : [];
const label = (lang, uz, ru) => lang === 'ru' ? ru : uz;

const monthNames = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

function dateLabel(date, lang, includeTime = false) {
  if (!date) return '';
  const value = new Date(date.length === 10 ? date + 'T12:00:00' : date);
  if (Number.isNaN(value.getTime())) return date;
  const month = monthNames[lang === 'ru' ? 'ru' : 'uz'][value.getMonth()];
  const day = value.getDate();
  const year = value.getFullYear();
  const formatted = lang === 'ru' ? day + ' ' + month + ' ' + year : day + '-' + month + ', ' + year;
  if (!includeTime) return formatted;
  const clock = [value.getHours(), value.getMinutes()].map(part => String(part).padStart(2, '0')).join(':');
  return formatted + ' · ' + clock;
}

function Art({ template }) {
  return <>
    {template.image && <img className="occ-art" src={artUrl(template.image)} alt="" decoding="async" />}
    <div className="occ-art-wash" aria-hidden="true" />
  </>;
}

function Stamp({ template, className = '' }) {
  return <span className={'occ-stamp ' + className} aria-hidden="true">
    {template.sticker ? <img src={artUrl('sticker-' + template.sticker)} alt="" />
      : <OccasionIcon name={template.icon} size={34} strokeWidth={1.4} />}
  </span>;
}

function RevealNote({ title, children }) {
  return <details className="occ-reveal">
    <summary>{title}<ChevronDown size={18} aria-hidden="true" /></summary>
    <div className="occ-reveal-body">{children}</div>
  </details>;
}

function Response({ template, lang, previewMode, sent, onRespond, responding, wedding }) {
  if (previewMode) return null;
  return <section className="occ-response">
    <h2>{wedding ? label(lang, 'Mehmon javobi', 'Ответ гостя') : label(lang, 'Xatga javob', 'Ответ на письмо')}</h2>
    <RsvpForm sent={sent} onRespond={onRespond} busy={responding} showRsvp={wedding} accentColor={template.accent} />
  </section>;
}

function WeddingCover({ template, data, lang, open, toggle }) {
  const heading = [data.groomName, data.brideName].filter(Boolean);
  const date = dateLabel(data.date, lang);
  return <header className="occ-cover occ-wedding-cover">
    <Art template={template} />
    <div className="occ-cover-frame" aria-hidden="true" />
    <div className="occ-cover-inner">
      <Stamp template={template} />
      {template.skin === 'paper' && <p className="occ-edition">{label(lang, 'Nikoh xabarnomasi', 'Свадебный вестник')}</p>}
      <h1>{heading.length ? heading.map((name, index) => <span key={index}>{index > 0 && <i> &amp; </i>}{name}</span>)
        : label(lang, 'To‘y taklifnomasi', 'Свадебное приглашение')}</h1>
      {date && <time dateTime={data.date}>{date}</time>}
      {template.skin === 'ticket' && <span className="occ-perforation" aria-hidden="true" />}
      {template.open && <button className="occ-button" type="button" onClick={toggle} aria-expanded={open} aria-controls="occ-wedding-content">
        <OccasionIcon name={template.icon} size={18} />{open ? label(lang, 'Yopish', 'Закрыть') : template.open[lang === 'ru' ? 1 : 0]}
      </button>}
    </div>
  </header>;
}

function Wedding({ template, data, lang, ...props }) {
  const [open, setOpen] = useState(!template.open);
  const program = lines(data.weddingProgram, 10);
  const details = <>
    {(data.date || data.time) && <div><CalendarDays size={20} aria-hidden="true" /><div><strong>{label(lang, 'Sana va vaqt', 'Дата и время')}</strong>
      <p>{[dateLabel(data.date, lang), data.time].filter(Boolean).join(' · ')}</p></div></div>}
    {(data.venueName || data.address) && <div><MapPin size={20} aria-hidden="true" /><div><strong>{data.venueName || label(lang, 'Manzil', 'Место')}</strong>
      {data.address && <p>{data.address}</p>}</div></div>}
  </>;
  return <>
    <WeddingCover template={template} data={data} lang={lang} open={open} toggle={() => setOpen(value => !value)} />
    <div className="occ-body" id="occ-wedding-content" hidden={!open}>
      {(data.mainText || data.weddingStory) && <div className="occ-note">
        {data.weddingStory && <p>{data.weddingStory}</p>}
        {data.mainText && <p>{data.mainText}</p>}
      </div>}
      <div className="occ-facts">{details}</div>
      {program.length > 0 && <section className="occ-program">
        <h2>{label(lang, 'To‘y dasturi', 'Программа свадьбы')}</h2>
        <ol>{program.map((item, index) => <li key={index}><span aria-hidden="true"></span>{item}</li>)}</ol>
      </section>}
      {data.address && !props.previewMode && <MapButtons address={data.address} googleMapsUrl={data.googleMapsUrl}
        yandexMapsUrl={data.yandexMapsUrl} />}
      <Response template={template} lang={lang} wedding {...props} />
    </div>
  </>;
}

function LoveCover({ template, data, lang }) {
  const recipient = data.loveTo;
  const title = ['reasons', 'film', 'seasons', 'apology', 'date', 'future', 'proposal'].includes(template.skin)
    ? template[lang === 'ru' ? 'name_ru' : 'name_uz'] : recipient || template[lang === 'ru' ? 'name_ru' : 'name_uz'];
  return <header className="occ-cover occ-love-cover">
    <Art template={template} />
    <div className="occ-cover-frame" aria-hidden="true" />
    <div className="occ-cover-inner">
      <Stamp template={template} />
      <h1>{title}</h1>
      {recipient && title !== recipient && <p>{label(lang, 'Kimga', 'Для')} · {recipient}</p>}
    </div>
  </header>;
}

function Letter({ data, lang }) {
  if (!data.loveText) return null;
  return <div className="occ-note occ-letter">
    <p>{data.loveText}</p>
    {data.loveFrom && <footer>{label(lang, 'Mehr bilan,', 'С любовью,')} <strong>{data.loveFrom}</strong></footer>}
  </div>;
}

function LoveStory({ template, data, lang }) {
  const translate = (uz, ru) => label(lang, uz, ru);
  const letter = <Letter data={data} lang={lang} />;
  switch (template.skin) {
    case 'polaroid': {
      const memories = [
        [translate('Qayerda uchrashdik?', 'Где мы встретились?'), data.memoryPlace, 'picnic'],
        [translate('Esda qolgan lahza', 'Что запомнилось?'), data.memoryMoment, 'blossom'],
        [translate('Senga aytmoqchiman', 'Хочу сказать тебе'), data.loveText, 'seal'],
      ].filter(([, value]) => value);
      return <div className="occ-polaroids">{memories.map(([title, value, photo]) => <figure className="occ-polaroid" key={title}>
        <img src={artUrl(photo)} alt="" loading="lazy" /><figcaption><strong>{title}</strong><p>{value}</p></figcaption>
      </figure>)}{data.loveFrom && <p className="occ-signature">{data.loveFrom}</p>}</div>;
    }
    case 'seasons': {
      const titles = lang === 'ru' ? ['Весна', 'Лето', 'Осень', 'Зима'] : ['Bahor', 'Yoz', 'Kuz', 'Qish'];
      return <>
        {data.anniversaryDate && <p className="occ-date-caption"><CalendarDays size={18} aria-hidden="true" />{dateLabel(data.anniversaryDate, lang)}</p>}
        <div className="occ-seasons">{lines(data.seasonsText, 4).map((value, index) => <section key={index}><h2>{titles[index]}</h2><p>{value}</p></section>)}</div>
        {letter}
      </>;
    }
    case 'distance':
      return <><div className="occ-journey">
        <span><MapPin size={20} aria-hidden="true" />{data.fromCity}</span><i aria-hidden="true"><Heart size={18} /></i>
        <span><MapPin size={20} aria-hidden="true" />{data.toCity}</span>
      </div>{letter}</>;
    case 'reasons':
      return <><div className="occ-reasons-grid">{lines(data.reasonsText, 10).map((reason, index) =>
        <RevealNote key={index} title={translate('Sabab ', 'Причина ') + (index + 1)}><p>{reason}</p></RevealNote>)}</div>{letter}</>;
    case 'date':
      return <>{data.dateHint && <p className="occ-hint">{data.dateHint}</p>}
        <RevealNote title={translate('Joy va vaqtni ochish', 'Узнать место и время')}>
          <p>{data.datePlace}</p>{data.dateTime && <p>{dateLabel(data.dateTime, lang, true)}</p>}
        </RevealNote>{letter}</>;
    case 'film':
      return <><ol className="occ-filmstrip">{lines(data.filmFrames, 8).map((frame, index) => <li key={index}>
        <span><Clapperboard size={19} aria-hidden="true" />{translate('Kadr ', 'Кадр ') + (index + 1)}</span><p>{frame}</p>
      </li>)}</ol>{letter}</>;
    case 'stars':
      return <div className="occ-star-notes">
        {lines(data.starWishes, 8).map((wish, index) => <RevealNote key={index} title={<><Star size={18} aria-hidden="true" />{translate('Yulduz ', 'Звезда ') + (index + 1)}</>}><p>{wish}</p></RevealNote>)}
        <RevealNote title={<><Sparkles size={18} aria-hidden="true" />{translate('Oxirgi yulduz', 'Последняя звезда')}</>}>{letter}</RevealNote>
      </div>;
    case 'future':
      return <div className="occ-time-capsule">
        {data.futureDate && <p className="occ-date-caption"><Hourglass size={18} aria-hidden="true" />{dateLabel(data.futureDate, lang)}</p>}
        <RevealNote title={<><Archive size={18} aria-hidden="true" />{translate('Maktubni ochish', 'Открыть письмо')}</>}>
          {letter}
          {[
            [data.futureDreams, translate('Orzularimiz', 'Наши мечты')],
            [data.futurePlaces, translate('Bormoqchi bo‘lgan joylar', 'Места, куда поедем')],
            [data.futurePromise, translate('Va’damiz', 'Наше обещание')],
          ].filter(([value]) => value).map(([value, title]) => <section key={title}><h3>{title}</h3><p>{value}</p></section>)}
        </RevealNote>
      </div>;
    case 'proposal':
      return <RevealNote title={<><Gem size={18} aria-hidden="true" />{translate('Uzuk qutisini ochish', 'Открыть коробочку')}</>}>
        <img className="occ-proposal-ring" src={artUrl('sticker-rings')} alt="" />
        <p className="occ-proposal-question">{data.proposalQuestion || translate('Menga turmushga chiqasanmi?', 'Ты выйдешь за меня?')}</p>{letter}
      </RevealNote>;
    default:
      return letter;
  }
}

function Love({ template, data, lang, ...props }) {
  return <>
    <LoveCover template={template} data={data} lang={lang} />
    <div className="occ-body">
      <LoveStory template={template} data={data} lang={lang} />
      <Response template={template} lang={lang} {...props} />
    </div>
  </>;
}

export default function OccasionCollection({ templateId, data = {}, lang = 'uz', ...props }) {
  const template = occasionById.get(templateId);
  if (!template) return null;
  const View = template.category === 'wedding' ? Wedding : Love;
  return <article className={'occ-invitation occ-' + template.skin} style={{
    '--occ-paper': template.paper, '--occ-ink': template.ink, '--occ-accent': template.accent,
  }}>
    <View template={template} data={data} lang={lang} {...props} />
  </article>;
}
