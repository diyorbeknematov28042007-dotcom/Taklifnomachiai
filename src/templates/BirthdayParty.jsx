import CoverScene from './CoverScene';
import { formatDate } from '../../shared/dates';
import { useState, useEffect } from 'react';
import useOnScreen from './useOnScreen';
import { Reveal, Countdown, MapButtons, RsvpForm, sharedKeyframes } from './TemplateShared';

export default function BirthdayParty({ data, lang, templateId, onRespond, sent }) {
  const d = data || {};
  const [heroOn, setHero] = useState(false);
  const [locRef, locSeen] = useOnScreen();
  const person = d.birthdayPerson || 'Ism';
  const bdDate = d.birthdayDate;
  const F = "'Playfair Display',serif";
  const B = "'Cormorant Garamond',serif";
  const accent = '#ff6b35';

  useEffect(() => { setHero(true); }, []);

  return (
    <div className="classic-invite" style={{ fontFamily: B, color: '#2d2d2d', overflowX: 'hidden' }}>
      <style>{`

        ${sharedKeyframes}

        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
        @keyframes pop{0%{transform:scale(0) rotate(-15deg);opacity:0}70%{transform:scale(1.1) rotate(3deg)}100%{transform:scale(1) rotate(0);opacity:1}}
      `}</style>

      {/* HERO */}
      <div className="classic-hero" style={{
        position: 'relative', minHeight: 'min(100svh, 700px)', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '40px 24px',
        background: 'linear-gradient(#461c4455, #351531c9), url(/media/edition/b1.webp) center/cover',
        color: '#fff', overflow: 'hidden',
      }}>
        <CoverScene />
        <div className="classic-glass" style={{ opacity: heroOn ? 1 : 0, transform: heroOn ? 'translateY(0)' : 'translateY(30px)', transition: 'all 1s ease', position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: 56, marginBottom: 8, animation: 'float 3s ease-in-out infinite' }}>🎂</div>
          <div style={{ fontSize: 12, letterSpacing: 5, textTransform: 'uppercase', opacity: .8, marginBottom: 12 }}>Tug'ilgan kun</div>
          <div style={{ fontFamily: F, fontSize: 38, fontWeight: 700, textShadow: '0 2px 20px rgba(0,0,0,0.2)', lineHeight: 1.15 }}>
            {person.toUpperCase()}
          </div>
          <div style={{ fontSize: 17, fontStyle: 'italic', marginTop: 14, opacity: .85 }}>bayramiga taklif etamiz!</div>
          <Countdown date={bdDate} style={{ marginTop: 28 }}
            itemStyle={{ background: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)' }} />
        </div>
        <div style={{ position: 'absolute', bottom: 40, zIndex: 2, animation: 'bounce 2s infinite' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /></svg>
        </div>
      </div>

      {/* MESSAGE */}
      <Reveal className="classic-panel" style={{ padding: '56px 24px', textAlign: 'center', background: '#fff8f0' }}>
        <div style={{ fontSize: 32, marginBottom: 14, display: 'inline-block', animation: 'pulse 2s ease-in-out infinite' }}>🎉</div>
        <h2 style={{ fontFamily: F, fontSize: 26, fontWeight: 600, marginBottom: 16 }}>Bayramga marhamat!</h2>
        <p style={{ fontSize: 16, fontStyle: 'italic', lineHeight: 1.75, color: '#666', maxWidth: 340, margin: '0 auto' }}>
          {d.birthdayText || `"Hayotning yana bir go'zal yili boshlanyapti! Shu quvonchli kunni birga nishonlashni istaymiz. Kelishingiz — eng katta sovg'a!"`}
        </p>
      </Reveal>

      {/* DATE & TIME */}
      <Reveal className="classic-panel" style={{ padding: '40px 24px', textAlign: 'center', background: '#fff8f0' }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: 28, maxWidth: 340, margin: '0 auto', boxShadow: '0 4px 30px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>📅</div>
          <div style={{ fontFamily: F, fontSize: 22, fontWeight: 600, marginBottom: 8 }}>Qachon?</div>
          <div style={{ fontSize: 18, color: accent, fontWeight: 600 }}>{formatDate(bdDate, lang, true)}</div>
        </div>
      </Reveal>

      {/* LOCATION */}
      {d.birthdayExtra && <Reveal style={{ padding: '12px 26px 26px', textAlign: 'center', whiteSpace: 'pre-wrap', color: '#604452' }}>
        {d.birthdayExtra}
      </Reveal>}
      {d.birthdayAddress && (
        <div className="classic-panel" ref={locRef} style={{ padding: '40px 20px', textAlign: 'center', background: '#fff8f0' }}>
          <div style={{ fontSize: 36, marginBottom: 10, opacity: locSeen ? 1 : 0, transform: locSeen ? 'scale(1)' : 'scale(0.5)', transition: 'all .6s cubic-bezier(.175,.885,.32,1.275)' }}>📍</div>
          <h2 style={{ fontFamily: F, fontSize: 24, fontWeight: 600, marginBottom: 16, opacity: locSeen ? 1 : 0, transform: locSeen ? 'translateY(0)' : 'translateY(20px)', transition: 'all .6s ease .15s' }}>Qayerda?</h2>
          <div style={{ opacity: locSeen ? 1 : 0, transform: locSeen ? 'translateY(0)' : 'translateY(30px)', transition: 'all .8s ease .25s' }}>
            <MapButtons address={d.birthdayAddress} />
          </div>
        </div>
      )}

      {/* RSVP */}
      <Reveal className="classic-panel" style={{ padding: '50px 24px 40px', textAlign: 'center', background: 'linear-gradient(180deg, #fff8f0, #ffe8d6)' }}>
        <h2 style={{ fontFamily: F, fontSize: 26, fontWeight: 600, marginBottom: 20 }}>Kelasizmi? 🤗</h2>
        <RsvpForm onRespond={onRespond} sent={sent} accentColor={accent} textColor="#2d2d2d" />
      </Reveal>

      <div style={{ padding: '28px 20px', textAlign: 'center', background: '#ffe8d6', fontSize: 13, color: '#c4956a' }}>
        © {new Date().getFullYear()} {person} tug'ilgan kuni 🎂
      </div>
    </div>
  );
}
