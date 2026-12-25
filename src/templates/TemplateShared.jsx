import { createContext, useContext, useState, useEffect } from 'react';
import useOnScreen from './useOnScreen';

export const InvitationDisplay = createContext({ lang: 'uz', preview: false, busy: false });

// ==================== REVEAL WRAPPER ====================
export function Reveal({ children, className = '', style = {}, delay = 0 }) {
  const [ref, seen] = useOnScreen();
  return (
    <div ref={ref} className={className} style={{
      ...style,
      opacity: seen ? 1 : 0,
      transform: seen ? 'translateY(0)' : 'translateY(40px)',
      transition: `opacity .8s ease ${delay}s, transform .8s ease ${delay}s`,
    }}>{children}</div>
  );
}

// ==================== COUNTDOWN ====================
function getCD(ds) {
  const target = parseDateSafe(ds);
  if (!target) return { d: 0, h: 0, m: 0, s: 0 };
  const t = target - new Date();
  if (t <= 0) return { d: 0, h: 0, m: 0, s: 0 };
  return { d: Math.floor(t / 864e5), h: Math.floor(t % 864e5 / 36e5), m: Math.floor(t % 36e5 / 6e4), s: Math.floor(t % 6e4 / 1e3) };
}

// Sana parse helper (Countdown uchun, Calendar dan oldin e'lon qilinadi)
function parseDateSafe(input) {
  if (!input) return null;
  let dt = new Date(input);
  if (!isNaN(dt.getTime())) return dt;
  const m = String(input).match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
  if (m) { dt = new Date(+m[3], +m[2] - 1, +m[1]); if (!isNaN(dt.getTime())) return dt; }
  const m2 = String(input).match(/(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})/);
  if (m2) { dt = new Date(+m2[1], +m2[2] - 1, +m2[3]); if (!isNaN(dt.getTime())) return dt; }
  return null;
}

export function Countdown({ date, style = {}, itemStyle = {}, numStyle = {}, lblStyle = {} }) {
  const [cd, setCd] = useState(getCD(date));
  useEffect(() => { const iv = setInterval(() => setCd(getCD(date)), 1000); return () => clearInterval(iv); }, [date]);
  const items = [
    { v: cd.d, l: 'Kun' }, { v: cd.h, l: 'Soat' },
    { v: cd.m, l: 'Daqiqa' }, { v: cd.s, l: 'Soniya' },
  ];
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', ...style }}>
      {items.map((c, i) => (
        <div key={i} style={{
          width: 60, height: 60, borderRadius: '50%',
          background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.3)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          animation: `cdPop .6s ease ${i * 120}ms both`,
          ...itemStyle,
        }}>
          <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1, ...numStyle }}>{String(c.v).padStart(2, '0')}</div>
          <div style={{ fontSize: 9, opacity: .7, marginTop: 2, textTransform: 'uppercase', letterSpacing: .5, ...lblStyle }}>{c.l}</div>
        </div>
      ))}
    </div>
  );
}

// ==================== CALENDAR ====================
const MONTHS = ['', 'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WDAYS = ['Du', 'Se', 'Chor', 'Pay', 'Ju', 'Sha', 'Ya'];
const DAYNAMES = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

// Sana parse — turli formatlarni qo'llab-quvvatlaydi (Invalid Date crash oldini oladi)
// parseDateSafe yuqorida e'lon qilingan

export function Calendar({ date, time, accentColor = '#d4a574', textColor = '#3a3a3a' }) {
  const dt = parseDateSafe(date);
  // Sana noto'g'ri bo'lsa — kalendar ko'rsatmaslik (crash o'rniga)
  if (!dt) {
    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: '26px 18px', maxWidth: 340, margin: '0 auto', boxShadow: '0 4px 30px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: 16, color: textColor, opacity: 0.7 }}>{date || ''}</div>
        </div>
      </div>
    );
  }
  const y = dt.getFullYear(), mo = dt.getMonth(), dy = dt.getDate();
  const firstDay = (new Date(y, mo, 1).getDay() + 6) % 7;
  const dim = new Date(y, mo + 1, 0).getDate();
  const weeks = [];
  let w = Array(Math.max(0, firstDay)).fill(null);
  for (let i = 1; i <= dim; i++) { w.push(i); if (w.length === 7) { weeks.push(w); w = []; } }
  if (w.length) { while (w.length < 7) w.push(null); weeks.push(w); }
  const dow = DAYNAMES[dt.getDay()];

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '26px 18px', maxWidth: 340, margin: '0 auto', boxShadow: '0 4px 30px rgba(0,0,0,0.05)' }}>
        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 22 }}>{MONTHS[mo + 1]} {y}</div>
        <div style={{ width: 36, height: 3, background: accentColor, borderRadius: 2, margin: '8px auto 14px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
          {WDAYS.map(d => <div key={d} style={{ fontSize: 12, fontWeight: 600, color: '#aaa', padding: '6px 0' }}>{d}</div>)}
          {weeks.flat().map((d, i) => (
            <div key={i} style={{
              fontSize: 14, padding: '8px 0', borderRadius: '50%', position: 'relative',
              background: d === dy ? accentColor : 'transparent',
              color: d === dy ? '#fff' : textColor,
              fontWeight: d === dy ? 700 : 400,
              visibility: d == null ? 'hidden' : 'visible',
            }}>
              {d}
              {d === dy && <span style={{ position: 'absolute', top: -5, right: -1, fontSize: 9 }}>❤</span>}
            </div>
          ))}
        </div>
      </div>
      {time && <div style={{ fontSize: 19, marginTop: 22, color: textColor }}>
        {dow} kuni, <b style={{ color: accentColor, fontWeight: 600 }}>{time}</b> da
      </div>}
    </div>
  );
}

// ==================== MAP BUTTONS ====================
export function MapButtons({ address, venueName, googleMapsUrl, yandexMapsUrl }) {
  const { preview, lang } = useContext(InvitationDisplay);
  if (!address) return null;
  const isWebUrl = value => typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value);
  const google = isWebUrl(googleMapsUrl) ? googleMapsUrl : 'https://www.google.com/maps/search/' + encodeURIComponent(address);
  const uz = lang === 'uz';
  return <div className="invite-map-card">
    {venueName && <strong>{venueName}</strong>}
    <p>{address}</p>
    {!preview && <div className="invite-map-actions">
      <a href={google} target="_blank" rel="noopener noreferrer">{uz ? 'Google Maps’da ochish' : 'Открыть Google Maps'}</a>
      {isWebUrl(yandexMapsUrl) && <a href={yandexMapsUrl} target="_blank" rel="noopener noreferrer">{uz ? 'Yandex Maps’da ochish' : 'Открыть Яндекс Карты'}</a>}
    </div>}
  </div>;
}

// ==================== BANK CARD ====================
export function BankCard({ cardNumber, ownerName, cardType = 'HUMO', accentFrom = '#d4a574', accentTo = '#b8863a' }) {
  const [copied, setCopied] = useState(false);
  if (!cardNumber) return null;
  const fmt = cardNumber.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
  const copy = () => { navigator.clipboard?.writeText(cardNumber.replace(/\s/g, '')).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        background: `linear-gradient(135deg, ${accentFrom}, ${accentTo})`,
        borderRadius: 16, padding: 22, maxWidth: 320, margin: '0 auto', color: '#fff',
        boxShadow: `0 8px 32px ${accentFrom}55`, position: 'relative', overflow: 'hidden', textAlign: 'left',
      }}>
        <div style={{ width: 34, height: 26, background: '#e6b84d', borderRadius: 5, marginBottom: 14 }} />
        <div style={{ position: 'absolute', top: 20, right: 20, fontSize: 13, fontWeight: 600, opacity: .8, letterSpacing: 1 }}>{cardType}</div>
        <div style={{ fontFamily: "'Courier New',monospace", fontSize: 19, letterSpacing: 2.5, marginBottom: 14 }}>{fmt}</div>
        <div style={{ fontSize: 9, opacity: .5, textTransform: 'uppercase', letterSpacing: 1 }}>Karta egasi</div>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1, marginTop: 2 }}>{(ownerName || '').toUpperCase()}</div>
        <div style={{ position: 'absolute', bottom: 18, right: 18, width: 32, height: 32, border: '2px solid rgba(255,255,255,0.3)', borderRadius: '50%' }} />
      </div>
      <button onClick={copy} style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        width: '100%', maxWidth: 320, margin: '14px auto 0', padding: 14,
        background: '#fff', border: '1.5px solid #e0d5c7', borderRadius: 12,
        fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 600, cursor: 'pointer', color: '#3a3a3a',
      }}>{copied ? '✅ Nusxalandi!' : '📋 Karta raqamini nusxalash'}</button>
    </div>
  );
}

// ==================== RSVP FORM ====================
export function RsvpForm({ onRespond, sent, busy = false, showRsvp = true, accentColor = '#74452f' }) {
  const { lang, preview, busy: invitationBusy } = useContext(InvitationDisplay);
  const uz = lang === 'uz';
  const [rsvp, setRsvp] = useState('');
  const [guests, setGuests] = useState('1');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const disabled = preview || busy || invitationBusy || !onRespond;

  function submit(event) {
    event.preventDefault();
    if (disabled || (!rsvp && !message.trim())) return;
    onRespond({
      rsvp: rsvp || null, guestCount: rsvp === 'attending' ? Number(guests) || 1 : 1,
      message: message.trim(), senderName: name.trim(),
    });
  }

  if (sent) return <p className="invite-response-success" role="status">
    {uz ? 'Javobingiz qabul qilindi. Rahmat!' : 'Ваш ответ принят. Спасибо!'}
  </p>;

  return <form className="invite-response" onSubmit={submit} style={{ '--rsvp-accent': accentColor }}>
    <fieldset disabled={disabled}>
      <label>{uz ? 'Ismingiz' : 'Ваше имя'}
        <input type="text" autoComplete={preview ? 'off' : 'given-name'} maxLength={100} value={name} onChange={event => setName(event.target.value)} />
      </label>
      {showRsvp && <>
        <div className="invite-response-choices" role="group" aria-label={uz ? 'Ishtirok holati' : 'Участие'}>
          {[
            ['attending', uz ? 'Kelaman' : 'Приду'],
            ['notAttending', uz ? 'Kela olmayman' : 'Не приду'],
            ['maybe', uz ? 'Bilmayman' : 'Пока не знаю'],
          ].map(([key, label]) => <button type="button" key={key} aria-pressed={rsvp === key} onClick={() => setRsvp(key)}>{label}</button>)}
        </div>
        {rsvp === 'attending' && <label>{uz ? 'Mehmonlar soni' : 'Число гостей'}
          <input type="number" inputMode="numeric" min="1" max="50" required value={guests} onChange={event => setGuests(event.target.value)} />
        </label>}
      </>}
      <label>{showRsvp ? (uz ? 'Izoh (ixtiyoriy)' : 'Комментарий (необязательно)') : (uz ? 'Javobingiz' : 'Ваш ответ')}
        <textarea rows="3" maxLength={500} required={!showRsvp} value={message} onChange={event => setMessage(event.target.value)} />
      </label>
      <button type="submit" className="invite-response-send" disabled={!rsvp && !message.trim()}>
        {busy || invitationBusy ? (uz ? 'Yuborilmoqda…' : 'Отправка…') : (uz ? 'Javob yuborish' : 'Отправить ответ')}
      </button>
    </fieldset>
  </form>;
}

// ==================== SHARED CSS (keyframes) ====================
export const sharedKeyframes = `
@keyframes cdPop { from { opacity:0; transform:scale(.5) } to { opacity:1; transform:scale(1) } }
@keyframes bounce { 0%,100% { transform:translateY(0) } 50% { transform:translateY(10px) } }
@keyframes pulse { 0%,100% { transform:scale(1) } 50% { transform:scale(1.15) } }
@keyframes fadeSlideUp { from { opacity:0; transform:translateY(30px) } to { opacity:1; transform:translateY(0) } }
`;
