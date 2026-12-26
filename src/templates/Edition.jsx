import { WeddingGift } from './WeddingGift';
import CoverScene from './CoverScene';
import { useState } from 'react';
import { CalendarPlus, ChevronDown, Disc3, MailOpen, Sparkles } from 'lucide-react';
import { editionById } from '../../shared/editions';
import { FramedTitle } from './EdgeArt';
import { eventTime, formatDate } from '../../shared/dates';
import { invitationTitle } from '../../shared/invitations';
import { Countdown, MapButtons, RsvpForm } from './TemplateShared';
import './edition.css';

function Program({ text, title }) {
  const rows = text?.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!rows?.length) return null;
  return <section className="folio-schedule">
    <h2>{title}</h2>
    <ol>{rows.map((line, index) => {
      const match = line.match(/^(\d{1,2}[:.]\d\d)\s*[-–—]?\s*(.*)$/);
      return <li key={index}><b>{match ? match[1] : String(index + 1).padStart(2, '0')}</b>
        <span>{match ? match[2] : line}</span></li>;
    })}</ol>
  </section>;
}

function CalendarLink({ title, start, place, children }) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(start)) return null;
  const when = new Date(start.slice(0, 16) + ':00+05:00');
  if (Number.isNaN(when.valueOf())) return null;
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: title, location: place || '',
    dates: stamp(when) + '/' + stamp(new Date(when.getTime() + 3600000)),
  });
  return <a className="folio-calendar" target="_blank" rel="noreferrer"
    href={'https://calendar.google.com/calendar/render?' + params}>
    <CalendarPlus size={17} aria-hidden="true" />{children}
  </a>;
}

export default function Edition({ templateId, lang, data: d, onRespond, sent, previewMode }) {
  const { category, layout, ink, paper, highlight } = editionById.get(templateId);
  const say = (uz, ru) => lang === 'ru' ? ru : uz;
  const love = category === 'love';
  const title = love ? d.loveTo : invitationTitle(category, d);
  const caption = {
    wedding: say('Nikoh to‘yi', 'Свадьба'), event: say('Taklifnoma', 'Приглашение'),
    love: say('Senga maktub', 'Письмо для тебя'), birthday: say('Tug‘ilgan kun', 'День рождения'),
  }[category];
  const start = eventTime(category, d);
  const date = love ? d.togetherSince : start;
  const place = category === 'birthday' ? d.birthdayAddress : d.address;
  const venue = category === 'wedding' ? d.venueName : '';
  const message = { wedding: d.mainText, love: d.loveText, birthday: d.birthdayText, event: d.eventDesc }[category];
  const [opened, setOpened] = useState(false);
  const interactive = ['vow', 'portal', 'vinyl'].includes(layout);
  const folded = interactive && !opened && !previewMode;
  const Icon = layout === 'vinyl' ? Disc3 : MailOpen;
  const dark = parseInt(paper.slice(1, 3), 16) < 130;
  return <article className={'folio folio-' + layout + (opened ? ' is-open' : '')}
    style={{ '--paper-tone': paper, '--pen': ink, '--strong': dark ? paper : ink, '--light': dark ? ink : paper }}>
    <header className="decorated-cover">
      <CoverScene />
      <div className="folio-heading">
        <div className="folio-caption">{caption}</div>
        <h1>{category === 'wedding' ? <FramedTitle first={d.groomName} second={d.brideName}/> : title}</h1>
        {date && <time dateTime={date}>{formatDate(date, lang, date.includes('T'))}</time>}
        {folded && <button type="button" className="folio-open" onClick={() => setOpened(true)}>
          <Icon size={19} aria-hidden="true" />
          {love ? say('Maktubni ochish', 'Открыть письмо') : say('Taklifnomani ochish', 'Открыть приглашение')}
          <ChevronDown size={16} aria-hidden="true" />
        </button>}
      </div>
    </header>
    {!folded && <div className="folio-body">
      {message && <div className="folio-letter">
        <Sparkles size={19} strokeWidth={1.4} aria-hidden="true" />
        <p>{message}</p>{love && <em>{d.loveFrom}</em>}
      </div>}
      {d.highlight && <aside>
        <h2>{say(highlight.uz, highlight.ru)}</h2>
        <p>{d.highlight}</p>
      </aside>}
      {!love && <>
        <Countdown date={start} itemStyle={{ background: 'transparent', borderColor: 'currentColor' }} />
        <Program text={d.program} title={say('Dastur', 'Программа')} />
        {(d.eventExtra || d.birthdayExtra) && <p>{d.eventExtra || d.birthdayExtra}</p>}
        <div className="folio-place">
          <MapButtons address={place} venueName={venue} googleMapsUrl={d.googleMapsUrl} yandexMapsUrl={d.yandexMapsUrl} />
          {!previewMode && <CalendarLink title={title} start={start} place={[venue, place].filter(Boolean).join(', ')}>
            {say('Taqvimga qo‘shish', 'Добавить в календарь')}
          </CalendarLink>}
        </div>
      </>}
      <section className="folio-rsvp">
        <h2>{love ? say('Javob xati', 'Ответное письмо') : say('Bizga xabar bering', 'Сообщите нам')}</h2>
        <RsvpForm onRespond={onRespond} sent={sent} showRsvp={!love} accentColor={dark ? paper : ink} />
      </section>
      {category === 'wedding' && <WeddingGift data={d} />}
    </div>}
  </article>;
}
