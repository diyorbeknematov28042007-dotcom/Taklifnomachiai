import { useContext, useEffect, useRef, useState } from 'react';
import { Check, Copy, Gift, Nfc, X } from 'lucide-react';
import { formatGiftNumber, giftDigits, validGiftNumber } from '../../shared/wedding-gift';
import { InvitationDisplay } from './TemplateShared';
import './wedding-gift.css';

function CardFace({ number, owner, sample, uz }) {
  const display = sample ? '••••  ••••  ••••  ••••' : formatGiftNumber(number);
  return <div className="gift-face" dir="ltr">
    <div className="gift-emblem" aria-hidden="true">
      <svg viewBox="0 0 48 36" width="46" height="34">
        <rect x="1" y="1" width="46" height="34" rx="6" fill="currentColor" stroke="#fff8d5" />
        <path fill="none" stroke="#7f5a2e" strokeWidth=".95"
          d="M1 11H15L20 6V1M1 24H15L20 29V35M28 1V6L33 11H47M47 24H33L28 29V35M1 18H15M33 18H47M15 11V24M33 11V24M20 6H28M20 29H28" />
      </svg>
      <Nfc size={22} strokeWidth={1.6} />
    </div>
    <span className="gift-mark">{sample ? (uz ? 'NAMUNA' : 'ОБРАЗЕЦ') : 'TO‘YONA'}</span>
    <b className="gift-pan">{display}</b>
    <span className="gift-owner">{owner || (sample ? (uz ? 'Karta egasi' : 'Владелец карты') : '')}</span>
    <svg className="gift-bands" viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="21" cy="20" r="17"/><circle cx="43" cy="20" r="17"/>
    </svg>
  </div>;
}

export function GiftFields({ data, busy, update, say, invalid }) {
  const value = data.cardNumber || '';
  const entered = Boolean(value || data.cardOwner);
  return <fieldset className="gift-fields">
    <legend>{say('To‘yona', 'Подарок на свадьбу')} <small>{say('ixtiyoriy', 'необязательно')}</small></legend>
    <div className="field-grid">
      <div className="editor-field">
        <label htmlFor="field-cardNumber">{say('Karta raqami', 'Номер карты')}</label>
        <input id="field-cardNumber" autoComplete="off" dir="ltr" type="text" inputMode="numeric" disabled={busy}
          placeholder="••••  ••••  ••••  ••••" value={value} aria-describedby="gift-hint" aria-invalid={invalid}
          onChange={event => update('cardNumber',event.target.value)}
          onBlur={() => { if (validGiftNumber(value) && value !== formatGiftNumber(value)) update('cardNumber',formatGiftNumber(value)); }} />
        {invalid && <small className="mini-error">{say('Karta raqamini tekshiring. 16 ta raqam bo‘lishi kerak.', 'Проверьте номер карты. Нужно 16 цифр.')}</small>}
        <small id="gift-hint">{say('Faqat 16 xonali raqamni kiriting. Taklifnoma havolasini olgan har bir kishi raqamni ko‘ra oladi.',
          'Введите только 16 цифр. Номер будет виден всем, у кого есть ссылка на приглашение.')}</small>
      </div>
      {entered && <>
        <div className="editor-field">
          <label htmlFor="field-cardOwner">{say('Karta egasi (ixtiyoriy)', 'Владелец карты (необязательно)')}</label>
          <input id="field-cardOwner" autoComplete="off" disabled={busy} maxLength={48} value={data.cardOwner || ''}
            onChange={event => update('cardOwner', event.target.value)} />
        </div>
        {validGiftNumber(value) && <CardFace number={value} owner={data.cardOwner} />}
        <small>{say('Karta telefon qoralamasida saqlanmaydi. Uni saqlash uchun qoralamani serverga saqlang yoki taklifnomani nashr qiling.',
          'Реквизиты сохраняются на сервере только при сохранении черновика или публикации.')}</small>
        <button type="button" className="gift-clear" disabled={busy} onClick={() => { update('cardNumber',''); update('cardOwner',''); }}>
          <X size={16}/>{say('Kartani olib tashlash', 'Убрать карту')}
        </button>
      </>}
    </div>
  </fieldset>;
}

export function WeddingGift({ data }) {
  const { lang, sample, category } = useContext(InvitationDisplay);
  const uz = lang === 'uz';
  const [state,setState] = useState('ready');
  const manual = useRef(null);
  const number = giftDigits(data.cardNumber);
  useEffect(() => {
    if (state === 'manual') {
      manual.current?.focus({ preventScroll: true });
      manual.current?.select();
    }
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('ready'), 2400);
    return () => clearTimeout(timer);
  }, [state]);
  if (category !== 'wedding' || (!sample && !validGiftNumber(number))) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      setState('copied');
    } catch {
      // Older WebViews may have only the native selection menu.
      manual.current.focus({preventScroll:true});
      manual.current.select();
      manual.current.setSelectionRange(0, number.length);
      try {
        if (document.execCommand('copy')) {
          manual.current.blur();
          setState('copied');
          return;
        }
      } catch { /* Leave the raw digits selected for long-press copy. */ }
      setState('manual');
    }
  }

  return <section className="wedding-gift">
    <Gift size={22} strokeWidth={1.4} aria-hidden="true"/>
    <h2>{uz ? 'To‘yona' : 'Подарок на свадьбу'}</h2>
    <CardFace number={number} owner={sample ? '' : data.cardOwner} sample={sample} uz={uz}/>
    {sample ? <small>{uz ? 'Taklifnoma yaratishda o‘z kartangizni qo‘shishingiz mumkin.' : 'Вы можете добавить свою карту при создании приглашения.'}</small> : <>
      <button type="button" className="gift-copy" onClick={copy}>
        {state === 'copied' ? <Check size={18}/> : <Copy size={18}/>}
        <span aria-live="polite">{state === 'copied' ? (uz ? 'Nusxalandi' : 'Скопировано')
          : (uz ? 'Karta raqamini nusxalash' : 'Скопировать номер карты')}</span>
      </button>
      <input className={'gift-manual' + (state === 'manual' ? ' visible' : '')} aria-label={uz ? 'Karta raqami' : 'Номер карты'}
        aria-hidden={state !== 'manual'} ref={manual} tabIndex={state === 'manual' ? 0 : -1} readOnly value={number} onFocus={e=>e.target.select()} />
      {state === 'manual' && <small role="status">{uz ? 'Raqamni bosib turing va “Nusxalash”ni tanlang.' : 'Удерживайте номер и выберите «Скопировать».'}</small>}
    </>}
  </section>;
}
