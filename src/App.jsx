import { Component, createContext, Suspense, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import TelegramLogin from './TelegramLogin';
import { Heart, Search, Sparkles, ArrowRight, CircleUserRound, Copy, ExternalLink, House, Layers, Mail, Plus, QrCode, Send, Share2, Star } from 'lucide-react';
import { occasionById, occasionFieldError, occasionErrors } from '../shared/occasion-collection';
import { coverFor } from '../shared/cover';
import { editionById, editionFields } from '../shared/editions';
import { T, catNames } from './lib/i18n';
import * as api from './lib/api';
import { canRequestMessages, openWebLink, shareInTelegram, telegram } from './lib/telegram';
import { useMiniViewport } from './lib/useMiniViewport';
import { sampleById, sampleCatalog, sampleInvitation, sampleProgram, suggestedText, templatePalette } from './templates/sampleCatalog';
import { giftDetails, validGiftNumber, withoutGift } from '../shared/wedding-gift';
import { GiftFields } from './templates/WeddingGift';
import { InvitationDisplay } from './templates/TemplateShared';
import { getTemplateComponent } from './templates/templateRegistry';
import { invitationTitle, requiredFields } from '../shared/invitations';
import './styles/mini-app.css';
import './templates/occasion-collection.css';
import { surfaceStyle } from './templates/artDirection';
import { InvitationArt } from './templates/CoverScene';
import './templates/glass.css';
import './templates/stationery.css';
import { EdgeArt } from './templates/EdgeArt';

const Context = createContext();
const useApp = () => useContext(Context);
const isTelegram = Boolean(telegram?.initData);
const categories = [
  ['wedding', '❦'], ['birthday', '✷'], ['event', '◇'], ['love', '♡'],
];

function useResource(read) {
  const [value, setValue] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setValue(null);
    setError('');
    read().then(result => { if (active) setValue(result); })
      .catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [attempt]);
  return { value, error, retry: () => setAttempt(count => count + 1), setValue };
}

function Status({ error, retry }) {
  const { say } = useApp();
  return <div className="mini-status" role={error ? 'alert' : 'status'}>
    {error || say('Yuklanmoqda…', 'Загрузка…')}
    {error && retry && <button className="mini-button light" onClick={retry}>{say('Qayta urinish', 'Повторить')}</button>}
  </div>;
}

const amount = new Intl.NumberFormat('en-US');

function TemplatePrice({ template }) {
  const { say } = useApp();
  return <span className="studio-price">
    <span>{amount.format(template.price).replaceAll(',', ' ')} {say('so‘m', 'сум')}</span>
    <span className="studio-stars" role="img" aria-label={template.stars + ' Telegram Stars'}>
      <Star size={13} aria-hidden="true" />
      <span aria-hidden="true">{template.stars}</span>
    </span>
  </span>;
}

function Wordmark() {
  return <Link to="/" className="mini-wordmark"><Mail aria-hidden="true" />Taklifnomachi</Link>;
}

function StudioNav({ publicGallery = false, loginEnabled = false }) {
  const { say } = useApp();
  const { pathname } = useLocation();
  const onCatalog = /^(?:\/templates\/|\/showcase(?:\/|$))/.test(pathname);
  const mine = <><CircleUserRound aria-hidden="true" />{say('Mening', 'Мои')}</>;
  return <nav className="mini-nav" aria-label={say('Asosiy navigatsiya', 'Основная навигация')}>
    <NavLink to="/" end><House aria-hidden="true" />{say('Asosiy', 'Главная')}</NavLink>
    <Link to={publicGallery ? '/showcase' : '/templates/all'}
      className={onCatalog ? 'active' : undefined} aria-current={onCatalog ? 'page' : undefined}>
      <Layers aria-hidden="true" />{say('Shablonlar', 'Шаблоны')}
    </Link>
    {publicGallery ? <a href={loginEnabled ? '/api/auth/telegram/start?next=/mine' : '#telegram-entry'}>{mine}</a>
      : <NavLink to="/mine" end>{mine}</NavLink>}
  </nav>;
}

function Shell({ publicGallery = false, viewport }) {
  const location = useLocation();
  const { pathname, key, search } = location;
  const navigate = useNavigate();
  const { user, say } = useApp();
  const home = pathname === '/';
  const catalog = /^\/(?:templates\/|showcase(?:\/category\/|$))/.test(pathname);
  const tabs = catalog || (!publicGallery && (home || ['/mine', '/profile'].includes(pathname)));
  const telegramNavigation = isTelegram && !publicGallery ? telegram.BackButton : null;
  const back = () => {
    if (new URLSearchParams(search).get('review') === '1') {
      if (location.state?.editorReview && window.history.state?.idx > 0) navigate(-1);
      else navigate(pathname, { replace: true });
    } else if (location.state?.saved) {
      navigate('/mine', { replace: true });
    } else if (key !== 'default' && window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate(publicGallery && pathname !== '/showcase' ? '/showcase'
        : pathname.startsWith('/mine/') ? '/mine' : '/', { replace: true });
    }
  };

  useEffect(() => {
    if (!catalog || !positions.has(key)) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!telegramNavigation || tabs) return;
    telegramNavigation.show?.();
    telegramNavigation.onClick?.(back);
    return () => { telegramNavigation.offClick?.(back); telegramNavigation.hide?.(); };
  }, [key, pathname, search, tabs, telegramNavigation]);

  return <div className={'mini-shell' + (tabs ? ' with-tabs' : '') + (home || catalog ? ' studio-shell' : '') + (viewport.editing ? ' is-editing' : '')} style={viewport.style}>
    <header className="mini-header">
      {(!tabs || catalog) && <button className="mini-back" onClick={back} aria-label={say('Orqaga', 'Назад')}>←</button>}
      <Wordmark />
      {user?.isOwner && !publicGallery && <Link to="/admin" className="mini-admin-link">Admin</Link>}
      {home && <Link to="/profile" className="studio-profile-link" aria-label={say('Profil', 'Профиль')}>
        <CircleUserRound aria-hidden="true" />
      </Link>}
    </header>
    <main className="mini-main">
      {publicGallery ? <Routes>
        <Route path="/showcase" element={<Catalog category="all" publicGallery />} />
        <Route path="/showcase/category/:category" element={<Keyed component={PublicCatalog} field="category" />} />
        <Route path="/showcase/preview/:id" element={<Keyed component={PublicPreview} field="id" />} />
        <Route path="*" element={<Navigate to="/showcase" replace />} />
      </Routes> : <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/templates/:category" element={<Keyed component={Catalog} field="category" />} />
        <Route path="/preview/:id" element={<Keyed component={TemplatePreview} field="id" />} />
        <Route path="/create/:category/:templateId" element={<Keyed component={Editor} field="templateId" />} />
        <Route path="/mine" element={<Mine />} />
        <Route path="/mine/:uid" element={<Keyed component={Detail} field="uid" />} />
        <Route path="/mine/:uid/edit" element={<Keyed component={Edit} field="uid" />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/inv/:uid" element={<LegacyDetail />} />
        <Route path="/share/:uid" element={<LegacyDetail />} />
        <Route path="/admin" element={user.isOwner ? <Admin /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
    </main>
    {tabs && !viewport.editing && <StudioNav publicGallery={publicGallery} loginEnabled={publicGallery} />}
  </div>;
}

export default function App() {
  const { pathname } = useLocation();
  const [lang, setLang] = useState(() => api.storage.get('tkn_lang') === 'ru' ? 'ru' : 'uz');
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const guest = pathname.startsWith('/v/');
  const publicGallery = pathname === '/showcase' || pathname.startsWith('/showcase/');
  const needsSession = isTelegram && !guest && !publicGallery;
  const needsWebSession = !isTelegram && !guest && !publicGallery;
  const [checkingWebSession, setCheckingWebSession] = useState(needsWebSession);
  const viewport = useMiniViewport(isTelegram && !guest);
  const say = (uz, ru) => lang === 'ru' ? ru : uz;

  useEffect(() => {
    api.storage.set('tkn_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!needsSession || user) return;
    let active = true;
    setError('');
    api.signIn(telegram.initData).then(data => {
      if (active) setUser(data);
    }).catch(error => {
      if (active) setError(error.message);
    });
    return () => { active = false; };
  }, [needsSession, user, attempt]);

  useEffect(() => {
    if (!needsWebSession || user) return;
    let active = true;
    setCheckingWebSession(true);
    setError('');
    api.request('/auth/me').then(data => {
      if (active) setUser(data.user);
    }).catch(error => {
      if (active && error.status !== 401) setError(error.message);
    }).finally(() => {
      if (active) setCheckingWebSession(false);
    });
    return () => { active = false; };
  }, [needsWebSession, user, attempt]);

  const context = { say, lang, setLang, user, setUser };
  return <Context.Provider value={context}>
    {guest ? (
      <Routes><Route path="/v/:slug" element={<Keyed component={GuestInvitation} field="slug" />} />
        <Route path="*" element={<Status error={say('Taklifnoma topilmadi.', 'Приглашение не найдено.')} />} />
      </Routes>
    ) : publicGallery ? <Shell publicGallery viewport={viewport} />
      : user ? <Shell viewport={viewport} />
      : !isTelegram && !error ? <Landing checkingSession={checkingWebSession} />
      : <div className="mini-shell" style={viewport.style}>
        <Status error={error} retry={() => setAttempt(count => count + 1)} />
        {error && <div className="mini-session-alternative"><Link className="mini-button light" to="/showcase">
          {say('Shablonlarni ko‘rish', 'Посмотреть шаблоны')}
        </Link></div>}
      </div>}
  </Context.Provider>;
}

function Keyed({ component: Component, field }) {
  const params = useParams();
  return <Component key={params[field]} {...params} />;
}

function Landing({ checkingSession }) {
  const { pathname } = useLocation();
  const { say, lang } = useApp();
  const config = useResource(() => api.request('/config'));
  const loginEnabled = !checkingSession && config.value?.telegramLoginEnabled;
  const username = config.value?.botUsername;
  const chosen = pathname.startsWith('/create/') && sampleById.get(pathname.split('/')[3]);
  if (chosen || pathname.startsWith('/mine')) return <div className="mini-shell studio-shell">
    <header className="mini-header"><Wordmark /></header>
    <main className="mini-section login-return">
      {chosen && <img width="160" height="160" src={coverFor(chosen.id)} alt="" />}
      <h1>{chosen ? say(chosen.name_uz, chosen.name_ru) : say('Taklifnomalarim', 'Мои приглашения')}</h1>
      <p>{say('Davom etish uchun Telegram orqali kiring.', 'Чтобы продолжить, войдите через Telegram.')}</p>
      {loginEnabled ? <TelegramLogin lang={lang} next={pathname} /> :
        <Status error={config.error || (!checkingSession && config.value && say('Kirish hozircha mavjud emas.', 'Вход пока недоступен.'))} retry={config.retry} />}
      <Link className="mini-button light" to={chosen ? '/showcase/preview/' + chosen.id : '/showcase'}>{say('Ortga qaytish', 'Вернуться')}</Link>
    </main>
  </div>;
  return <div className="mini-shell with-tabs studio-shell">
    <header className="mini-header">
      <Wordmark />
      {loginEnabled && <a className="studio-profile-link" href="/api/auth/telegram/start"
        aria-label={say('Telegram orqali kirish', 'Войти через Telegram')}
        title={say('Telegram orqali kirish', 'Войти через Telegram')}><CircleUserRound aria-hidden="true" /></a>}
    </header>
    <main>
      <Home publicGallery />
      <section id="telegram-entry" className="studio-access">
        {config.error && <Status {...config} />}
        {loginEnabled && <TelegramLogin lang={lang} />}
        {username && <a className="mini-telegram-entry" href={'https://t.me/' + username}>
          {say('Telegramda ochish', 'Открыть в Telegram')} <ArrowRight size={15} aria-hidden="true" />
        </a>}
      </section>
    </main>
    <StudioNav publicGallery loginEnabled={loginEnabled} />
  </div>;
}

function Home({ publicGallery = false }) {
  const { say } = useApp();
  const catalogUrl = publicGallery ? '/showcase' : '/templates/all';
  const previewUrl = publicGallery ? '/showcase/preview/' : '/preview/';
  return <section className="mini-section mini-home">
    <div className="mini-hero studio-hero">
      <div className="mini-hero-content">
        <h1>{say('Taklifnomangizni yarating', 'Создайте приглашение')}</h1>
        <Link className="mini-button studio-create" to={catalogUrl}>
          <Plus size={22} aria-hidden="true" />{say('Yaratish', 'Создать')}
        </Link>
      </div>
    </div>
    <div className="studio-heading">
      <h2>{say('Shablonlar', 'Шаблоны')}</h2>
      <Link to={catalogUrl}>{say('Barchasi', 'Все')}<ArrowRight size={19} aria-hidden="true" /></Link>
    </div>
    <div className="studio-featured">
      {[
        { id: 'w9', image: 'wedding', label: say('To‘y', 'Свадьба') },
        { id: 'l1', image: 'love', label: say('Sevgi', 'Любовь') },
      ].map(({ id, image, label }) => <Link key={id} className="studio-card" to={previewUrl + id}>
        <div className="studio-card-image">
          <img src={'/media/studio/' + image + '.webp'} width={512} height={512} alt="" />
          <TemplatePrice template={sampleById.get(id)} />
        </div>
        <strong>{label}</strong>
      </Link>)}
    </div>
  </section>;
}

function PublicCatalog({ category }) {
  return <Catalog category={category} publicGallery />;
}

const positions = new Map();
const normalized = text => text.toLowerCase().replace(/['‘’`ʻʼ]/g, '').trim();

function Catalog({ category, publicGallery = false }) {
  const valid = category === 'all' || Object.hasOwn(requiredFields, category);
  const result = useResource(() => {
    if (!valid) return Promise.resolve({ templates: [] });
    if (publicGallery) return Promise.resolve({ templates: sampleCatalog.filter(item => category === 'all' || item.category === category) });
    return api.getTemplates(category === 'all' ? undefined : category);
  });
  const { lang, say } = useApp();
  const names = catNames(T[lang]);
  const { key } = useLocation();
  const last = positions.get(key);
  const [query, setQuery] = useState(last?.query || '');
  const [sort, setSort] = useState(last?.sort || '');
  const [favorites, setFavorites] = useState(() => {
    try {
      const value = JSON.parse(api.storage.get('favorite-templates'));
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  });
  useEffect(() => {
    if (result.value && last?.scroll) window.scrollTo({ top: last.scroll, behavior: 'instant' });
  }, [result.value, key]);
  if (!valid) return <Navigate to={publicGallery ? '/showcase' : '/templates/all'} replace />;
  const routeFor = (type) => publicGallery
    ? type === 'all' ? '/showcase' : '/showcase/category/' + type
    : '/templates/' + type;
  const templates = (result.value?.templates || []).filter(item =>
    (sort !== 'starred' || favorites.includes(item.id)) &&
    normalized([item.name_uz, item.name_ru, names[item.category]].join(' ')).includes(normalized(query)));
  if (sort === 'low' || sort === 'high') templates.sort((a, b) => (a.price - b.price) * (sort === 'low' ? 1 : -1));
  const remember = () => {
    if (positions.size > 30) positions.delete(positions.keys().next().value);
    positions.set(key, { query, sort, scroll: window.scrollY });
  };
  const toggle = id => {
    const next = favorites.includes(id) ? favorites.filter(v => v !== id) : [...favorites, id];
    api.storage.set('favorite-templates', JSON.stringify(next));
    setFavorites(next);
  };
  return <section className="mini-section mini-gallery">
    <div className="catalog-title"><h1>{say('Shablonlar', 'Шаблоны')}</h1>
      <span aria-live="polite">{result.value && templates.length}</span>
    </div>
    <div className="catalog-tools">
      <label><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={e => setQuery(e.target.value)}
        aria-label={say('Shablon qidirish', 'Поиск шаблона')} placeholder={say('Qidirish', 'Поиск')} /></label>
      <select aria-label={say('Saralash', 'Сортировка')} value={sort} onChange={e => setSort(e.target.value)}>
        <option value="">{say('Saralash', 'Сортировка')}</option>
        <option value="starred">{say('Sevimlilar', 'Избранное')}</option>
        <option value="low">{say('Arzonidan', 'Дешевле')}</option>
        <option value="high">{say('Qimmatidan', 'Дороже')}</option>
      </select>
    </div>
    <nav className="mini-filters" aria-label={say('Shablon turlari', 'Категории шаблонов')}>
      {['all', ...categories.map(([type]) => type)].map(type => <NavLink end key={type} to={routeFor(type)} onClick={remember}>
        {type === 'all' ? say('Barchasi', 'Все') : names[type]}
      </NavLink>)}
    </nav>
    {!result.value && <Status {...result} />}
    {result.error && !publicGallery && <Link className="mini-button light" to={category === 'all' ? '/showcase' : '/showcase/category/' + category}>
      {say('Namunalarni ko‘rish', 'Посмотреть образцы')}
    </Link>}
    {result.value && !templates.length && <div className="mini-empty">
      <p>{sort === 'starred' ? say('Sevimlilarga qo‘shish uchun yurakchani bosing.', 'Нажмите на сердечко, чтобы добавить шаблон в избранное.')
        : say('Shablon topilmadi.', 'Шаблоны не найдены.')}</p>
      <button className="mini-button light" onClick={() => { setQuery(''); setSort(''); }}>{say('Filtrni tozalash', 'Сбросить фильтр')}</button>
    </div>}
    <div className="catalog-grid">
      {templates.map(item => <TemplateTile key={item.id} template={item} publicGallery={publicGallery}
        remember={remember} starred={favorites.includes(item.id)} toggle={toggle} />)}
    </div>
  </section>;
}

function TemplateTile({ template, publicGallery, remember, starred, toggle }) {
  const { lang, say } = useApp();
  const title = lang === 'ru' ? template.name_ru || template.name_uz : template.name_uz;
  const sample = template.sample_data || {};
  const lettering = {
    wedding: (sample.name1 || 'Aziz') + ' & ' + (sample.name2 || 'Madina'),
    birthday: sample.person || (template.id === 'b3' ? 'Asal' : 'Aziza'),
    event: say('Taklifnoma', 'Приглашение'),
    love: sample.to || 'Madina',
  }[template.category];
  return <article className="catalog-card" style={surfaceStyle(sampleById.get(template.id), true)}>
    <Link className="mini-template" onClick={remember} to={(publicGallery ? '/showcase/preview/' : '/preview/') + template.id}>
      <div className="mini-template-art" style={templatePalette(template)}>
        <EdgeArt id={template.id} miniature />
        <span className="mini-lettering" aria-hidden="true">{lettering}</span>
        <TemplatePrice template={template} />
      </div>
      <div className="mini-template-info"><strong>{title}</strong></div>
    </Link>
    <button type="button" className="favorite-toggle" aria-pressed={starred} onClick={() => toggle(template.id)}
      aria-label={title + ' · ' + say('Sevimlilar', 'Избранное')}><Heart size={18} fill={starred ? 'currentColor' : 'none'} /></button>
  </article>;
}

class InvitationBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <Status error={this.props.message} retry={() => window.location.reload()} /> : this.props.children;
  }
}

function RenderInvitation({ category, templateId, data, previewMode = false, sample = false, ...props }) {
  const { lang, say } = useApp();
  const Template = getTemplateComponent(templateId, category);
  if (!Template) return <Status error={say('Shablon topilmadi.', 'Шаблон не найден.')} />;
  const preset = sampleById.get(templateId) || sampleById.get('w1');
  const style = { ...surfaceStyle(preset), '--cover-photo': 'url("' + coverFor(templateId) + '")' };
  return <div className={'art-invite ' + (previewMode ? 'mini-invitation-sample' : 'mini-invitation-live')}
    style={style} data-design={templateId}
    onClickCapture={previewMode ? event => { if (event.target.closest('a')) event.preventDefault(); } : undefined}>
    <InvitationDisplay.Provider value={{ lang, category, sample, preview: previewMode, busy: Boolean(props.responding) }}>
      <InvitationBoundary key={templateId} message={say('Shablon yuklanmadi. Sahifani yangilang.', 'Шаблон не загрузился. Обновите страницу.')}>
      <Suspense fallback={<Status />}>
        <InvitationArt.Provider value={templateId}>
          <Template templateId={templateId} data={data || {}} lang={lang} previewMode={previewMode} {...props} />
        </InvitationArt.Provider>
      </Suspense>
      </InvitationBoundary>
    </InvitationDisplay.Provider>
  </div>;
}

function PublicPreview({ id }) {
  return <TemplatePreview id={id} publicGallery />;
}

function TemplatePreview({ id, publicGallery = false }) {
  const { say, lang } = useApp();
  const result = useResource(() => publicGallery ? Promise.resolve({ template: sampleById.get(id) }) : api.getTemplate(id));
  if (!result.value) return <Status {...result} />;
  const tpl = result.value.template;
  if (!tpl) return <Status error={say('Shablon topilmadi.', 'Шаблон не найден.')} />;
  const name = lang === 'ru' ? tpl.name_ru || tpl.name_uz : tpl.name_uz;
  return <>
    <div className="mini-preview-bar">
      <h1>{name}</h1>
      <TemplatePrice template={tpl} />
      <Link className="mini-button" to={'/create/' + tpl.category + '/' + tpl.id}>
        {say('Tanlash', 'Выбрать')}
      </Link>
    </div>
    <RenderInvitation category={tpl.category} templateId={id} data={sampleInvitation(tpl, say)} previewMode sample />
  </>;
}

const fields = {
  wedding: [['groomName', 'Ism (kuyov)', 'Имя жениха'], ['brideName', 'Ism (kelin)', 'Имя невесты'],
    ['date', 'Sana', 'Дата', 'date'], ['time', 'Vaqt', 'Время', 'time'], ['venueName', 'To‘yxona', 'Зал'],
    ['address', 'Manzil', 'Адрес'], ['mainText', 'Taklif matni', 'Текст приглашения', 'textarea'],
    ['googleMapsUrl', 'Google Maps havolasi', 'Ссылка Google Maps', 'url'], ['yandexMapsUrl', 'Yandex Maps havolasi', 'Ссылка Яндекс Карт', 'url']],
  birthday: [['birthdayPerson', 'Ism', 'Имя'], ['birthdayDate', 'Sana va vaqt', 'Дата и время', 'datetime-local'],
    ['birthdayAddress', 'Manzil', 'Адрес'], ['birthdayText', 'Taklif matni', 'Текст приглашения', 'textarea'],
    ['birthdayExtra', 'Qo‘shimcha ma’lumot', 'Дополнительная информация', 'textarea']],
  event: [['eventName', 'Tadbir nomi', 'Название события'], ['time', 'Sana va vaqt', 'Дата и время', 'datetime-local'],
    ['address', 'Manzil', 'Адрес'], ['eventDesc', 'Tadbir haqida', 'Описание', 'textarea'],
    ['eventExtra', 'Qo‘shimcha ma’lumot', 'Дополнительная информация', 'textarea']],
  love: [['loveFrom', 'Kimdan', 'От кого'], ['loveTo', 'Kimga', 'Кому'], ['loveText', 'Xat matni', 'Текст письма', 'textarea']],
};

function Edit({ uid }) {
  const result = useResource(() => api.getInvitation(uid));
  if (!result.value) return <Status {...result} />;
  const invitation = result.value.invitation;
  return <Editor initial={invitation} category={invitation.category} templateId={invitation.template_id} />;
}

const editorGroups = [
  ['Asosiy ma’lumotlar', 'Основное', ['groomName','brideName','birthdayPerson','eventName','loveFrom','loveTo']],
  ['Vaqt va manzil', 'Время и место', ['date','time','birthdayDate','venueName','address','birthdayAddress','googleMapsUrl','yandexMapsUrl']],
  ['Matn', 'Текст', ['mainText','birthdayText','eventDesc','loveText','birthdayExtra','eventExtra']],
];
const customRequired = ['fromCity','toCity','datePlace','dateTime','reasonsText'];

function Editor({ category, templateId, initial }) {
  const { user, say, lang } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const cacheKey = 'draft:' + user.id + ':' + (initial?.uid || templateId);
  const [cached] = useState(() => {
    try {
      const saved = JSON.parse(api.storage.get(cacheKey));
      return saved?.data && (!saved.source || saved.source === JSON.stringify(withoutGift(initial?.data))) ? saved : null;
    } catch { return null; }
  });
  const [uid] = useState(() => initial?.uid || cached?.uid ||
    [...crypto.getRandomValues(new Uint8Array(5))].map(n => n.toString(16).padStart(2, '0')).join(''));
  const [data, setData] = useState(() => ({
    ...withoutGift(cached?.data || initial?.data || {}),
    ...(category === 'wedding' ? giftDetails(initial?.data) : {}),
  }));
  const [slug, setSlug] = useState(cached?.slug ?? initial?.data?.draftSlug ?? '');
  const preview = new URLSearchParams(location.search).get('review') === '1';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stored, setStored] = useState(null);
  const tpl = sampleById.get(templateId);
  const valid = Object.hasOwn(fields, category) && (!tpl || tpl.category === category);
  useEffect(() => {
    if (!valid || (!slug && !Object.keys(data).length)) return;
    setStored(api.storage.set(cacheKey, JSON.stringify({ uid, data: withoutGift(data), slug, source: JSON.stringify(withoutGift(initial?.data)) })));
  }, [cacheKey, uid, data, slug, valid, initial]);
  if (!valid) return <Navigate to="/" replace />;

  const name = tpl ? say(tpl.name_uz, tpl.name_ru) : catNames(T[lang])[category];
  const example = tpl ? sampleInvitation(tpl, say) : {};
  const extra = occasionById.get(templateId)?.fields || editionFields(editionById.get(templateId));
  const sections = editorGroups.map(([uz,ru,keys]) =>
    [say(uz,ru), fields[category].filter(([key]) => keys.includes(key))]);
  if (extra.length) sections.push([name, extra.map(f => [f.key, f.uz, f.ru, f.type])]);
  const published = initial?.state === 'published';
  const update = (key, value) => { setError(''); setData(current => ({ ...current, [key]: value })); };
  const invalidGift = category === 'wedding' && Boolean(data.cardNumber || data.cardOwner?.trim()) && !validGiftNumber(data.cardNumber);
  const validate = (full) => {
    if (invalidGift) {
      setError(say('To‘yona uchun 16 xonali karta raqamini kiriting yoki kartani olib tashlang.', 'Введите 16 цифр номера карты или уберите карту.'));
      document.getElementById('field-cardNumber')?.focus();
      return false;
    }
    if (slug && !/^(?=.{3,60}$)[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setError(say('Havola nomi uchun 3–60 ta lotin harfi, raqam yoki chiziqcha ishlating.', 'В ссылке допустимы 3–60 латинских букв, цифр или дефисов.'));
      return false;
    }
    if (['googleMapsUrl','yandexMapsUrl'].some(key => data[key]?.trim() && !/^https?:\/\/\S+$/i.test(data[key].trim()))) {
      setError(say('Xarita havolasini https:// bilan kiriting.', 'Укажите ссылку на карту с https://'));
      return false;
    }
    if (!full) return true;
    if (requiredFields[category].some(key => !data[key]?.trim())) {
      setError(say('Yulduzchali maydonlarni to‘ldiring.', 'Заполните поля со звёздочкой.'));
      return false;
    }
    const issue = occasionFieldError(templateId, data);
    if (issue) setError(say(...occasionErrors[issue]));
    return !issue;
  };
  const save = async (publish) => {
    if (busy || !validate(publish || Boolean(initial?.slug))) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.saveInvitation(uid, { category, templateId, data, customSlug: slug, publish });
      api.storage.remove(cacheKey);
      navigate('/mine/' + result.invitation.uid, { replace: true, state: { saved: true } });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  const goToPreview = event => {
    event.preventDefault();
    if (!validate(true)) return;
    setError('');
    navigate({ pathname: location.pathname, search: '?review=1' }, { state: { editorReview: true } });
  };
  const returnToEditor = () => {
    if (location.state?.editorReview && window.history.state?.idx > 0) navigate(-1);
    else navigate(location.pathname, { replace: true });
  };
  if (preview) return <>
    <section className="mini-section editor-preview-bar">
      <div className="mini-actions">
        <button className="mini-button light" disabled={busy} onClick={returnToEditor}>{say('Tahrirlash', 'Редактировать')}</button>
        <button className="mini-button" disabled={busy} onClick={() => save(true)}>
          {busy ? say('Saqlanmoqda…', 'Сохранение…') : published ? say('Yangilash', 'Обновить') : say('Nashr qilish', 'Опубликовать')}
        </button>
      </div>
      {error && <p role="alert" className="mini-error">{error}</p>}
    </section>
    <RenderInvitation category={category} templateId={templateId} data={data} previewMode />
  </>;
  const field = ([key, uz, ru, type]) => {
    const required = requiredFields[category].includes(key) || customRequired.includes(key);
    const props = {
      name: key, id: 'field-' + key, value: data[key] || '', onChange: event => update(key, event.target.value),
      required, maxLength: 1200, disabled: busy,
      placeholder: type === 'url' ? 'https://' : example[key] || '',
    };
    const fillText = ['loveText','mainText','birthdayText','eventDesc'].includes(key) ? suggestedText(category, say)
      : ['program','weddingProgram'].includes(key) ? sampleProgram({ id: templateId, category }, say) : '';
    const pair = category === 'wedding' && ['date','time'].includes(key);
    return <div key={key} className={'editor-field' + (pair ? ' paired' : '')}>
      <label htmlFor={props.id}>{say(uz, ru)} {required && <span aria-hidden="true">*</span>}</label>
      {type === 'textarea' ? <textarea rows={key === 'reasonsText' ? 10 : 4} {...props} /> : <input type={type || 'text'} {...props} />}
      {!props.value && fillText && <button type="button" disabled={busy} className="fill-example" onClick={() => update(key, fillText)}>
        <Sparkles size={15} />{say('Namunani qo‘yish', 'Вставить пример')}
      </button>}
    </div>;
  };
  return <section className="mini-section mini-editor" style={surfaceStyle(tpl, true)}>
    <header className="chosen-template">
      <img src={coverFor(templateId)} alt="" />
      <div><h1>{name}</h1>{tpl && <TemplatePrice template={tpl} />}</div>
    </header>
    <form className="mini-form editor-form" onSubmit={goToPreview}>
      {sections.filter(([,rows]) => rows.length).map(([title,rows], index) => <fieldset key={index}>
        <legend>{title}</legend>
        <div className="field-grid">{rows.map(field)}</div>
      </fieldset>)}
      {category === 'wedding' && <GiftFields data={data} busy={busy} say={say} update={update} invalid={invalidGift && !!error}/>}
      {!initial?.slug && <fieldset>
        <legend>{say('Havola', 'Ссылка')}</legend>
        <label htmlFor="invitation-slug">{say('Havola nomi (ixtiyoriy)', 'Имя ссылки (необязательно)')}</label>
        <input id="invitation-slug" autoCapitalize="none" autoCorrect="off" value={slug} disabled={busy}
          onChange={event => { setError(''); setSlug(event.target.value.toLowerCase().trim()); }} maxLength={60}
          placeholder={category === 'wedding' ? 'aziz-madina' : 'bayram-2027'} />
        <small className="link-hint">taklifnomachi.online/v/{slug || category + '-' + uid}</small>
      </fieldset>}
      {stored !== null && <small className="draft-status">{stored
        ? say('Qoralama shu qurilmada saqlandi', 'Черновик сохранён на устройстве')
        : say('Qoralamani yo‘qotmaslik uchun saqlash tugmasini bosing.', 'Сохраните черновик перед выходом.')}</small>}
      {error && <p role="alert" className="mini-error">{error}</p>}
      <button className="mini-button" disabled={busy}>{say('Oldindan ko‘rish', 'Предпросмотр')} <ArrowRight size={18} /></button>
      <button className="mini-button light" disabled={busy} type="button" onClick={() => save(published)}>
        {initial?.slug ? say('O‘zgarishlarni saqlash', 'Сохранить изменения') : say('Qoralamani saqlash', 'Сохранить черновик')}
      </button>
    </form>
  </section>;
}

const states = {
  published: ['Faol', 'Активные'],
  draft: ['Qoralama', 'Черновики'],
  archived: ['Arxiv', 'Архив'],
};

function Mine() {
  const { say } = useApp();
  const [state, setState] = useState('published');
  const result = useResource(api.getInvitations);
  if (!result.value) return <Status {...result} />;
  const entries = result.value.invitations.filter(invitation => invitation.state === state);
  return <section className="mini-section">
    <h1>{say('Taklifnomalarim', 'Мои приглашения')}</h1>
    <div className="mini-actions">
      {Object.entries(states).map(([key, labels]) => <button key={key} className={'mini-button ' + (state === key ? '' : 'light')}
        aria-pressed={state === key} onClick={() => setState(key)}>{say(...labels)}</button>)}
    </div>
    <div className="mini-list">
      {entries.map(inv => <Link key={inv.uid} to={'/mine/' + inv.uid}>
        <strong>{invitationTitle(inv.category, inv.data) || say('Nomsiz taklifnoma', 'Без названия')}</strong>
        {inv.state !== 'draft' && <small>{inv.response_count} {say('javob', 'ответов')}</small>}
      </Link>)}
    </div>
    {!entries.length && <p>{say('Bu bo‘limda taklifnomalar yo‘q.', 'В этом разделе пока пусто.')}</p>}
  </section>;
}

function LegacyDetail() {
  const { uid } = useParams();
  return <Navigate to={'/mine/' + uid} replace />;
}

function Sharing({ link }) {
  const { say } = useApp();
  const [qr, setQr] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    setQr('');
    QRCode.toDataURL(link, { width: 240, margin: 2 }).then(value => {
      if (active) setQr(value);
    }).catch(() => {});
    return () => { active = false; };
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNotice(say('Sayt havolasi nusxalandi.', 'Ссылка на сайт скопирована.'));
    } catch {
      setNotice(say('Quyidagi havolani bosib ushlab nusxalang.', 'Нажмите и удерживайте ссылку, чтобы скопировать её.'));
    }
  };
  const share = async () => {
    if (typeof navigator.share !== 'function') return copy();
    try { await navigator.share({ url: link }); }
    catch (error) { if (error.name !== 'AbortError') await copy(); }
  };
  return <section className="mini-share">
    <h2>{say('Sayt havolasi', 'Ссылка на сайт')}</h2>
    <a className="mini-url" href={link} onClick={event => { event.preventDefault(); openWebLink(link); }}>{link}</a>
    <div className="mini-actions">
      <button className="mini-button" onClick={copy}><Copy size={17} aria-hidden="true" />{say('Nusxalash', 'Копировать')}</button>
      <button className="mini-button light" onClick={share}><Share2 size={17} aria-hidden="true" />{say('Ulashish', 'Поделиться')}</button>
      <button className="mini-button light" onClick={() => shareInTelegram(link)}><Send size={17} aria-hidden="true" />Telegram</button>
      <button className="mini-button light" onClick={() => openWebLink(link)}><ExternalLink size={17} aria-hidden="true" />{say('Ochish', 'Открыть')}</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {qr && <details><summary><QrCode size={18} aria-hidden="true" /> QR-kod</summary><img className="mini-qr" src={qr} alt="QR-kod" width="240" height="240" /></details>}
  </section>;
}

function Detail({ uid }) {
  const { say } = useApp();
  const navigate = useNavigate();
  const result = useResource(async () => {
    const { invitation } = await api.getInvitation(uid);
    return { invitation };
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!result.value) return <Status {...result} />;
  const { invitation: inv } = result.value;
  const update = async state => {
    if (state === 'deleted' && !window.confirm(say('Taklifnomani o‘chirishni tasdiqlaysizmi?', 'Удалить приглашение?'))) return;
    setBusy(true);
    setError('');
    try {
      const { invitation } = await api.changeState(uid, state);
      if (state === 'deleted') navigate('/mine', { replace: true });
      else result.setValue({ invitation });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return <section className="mini-section">
    <h1>{invitationTitle(inv.category, inv.data) || say('Nomsiz taklifnoma', 'Без названия')}</h1>
    <p>{say(...states[inv.state])}{inv.slug && ' · ' + inv.views + ' ' + say('marta ko‘rilgan', 'просмотров')}</p>
    {inv.state === 'published' && inv.link && <Sharing link={inv.link} />}
    <div className="mini-actions">
      <Link className="mini-button light" to={'/mine/' + uid + '/edit'}>{say('Tahrirlash', 'Редактировать')}</Link>
      {inv.state === 'published' && <button className="mini-button light" disabled={busy} onClick={() => update('archived')}>{say('Arxivlash', 'Архивировать')}</button>}
      {inv.state === 'archived' && <button className="mini-button" disabled={busy} onClick={() => update('published')}>{say('Qayta faollashtirish', 'Восстановить')}</button>}
      <button className="mini-button light danger" disabled={busy} onClick={() => update('deleted')}>{say('O‘chirish', 'Удалить')}</button>
    </div>
    {error && <p role="alert" className="mini-error">{error}</p>}
    {inv.state !== 'draft' && <Responses inv={inv} />}
  </section>;
}

function Responses({ inv }) {
  const { say, lang } = useApp();
  const result = useResource(() => api.getResponses(inv.id));
  if (!result.value) return <Status {...result} />;
  const { responses } = result.value;
  return <>
      <h2>{say('Mehmonlar javoblari', 'Ответы гостей')}</h2>
      {inv.category !== 'love' && <p>{['attending', 'notAttending', 'maybe'].map(key =>
        T[lang][key] + ' · ' + responses.filter(response => response.rsvp === key).length).join(' / ')}</p>}
      {responses.length ? <ul className="mini-responses">{responses.map(response => <li key={response.id}>
        <strong>{response.sender_name || say('Mehmon', 'Гость')}</strong>
        {response.rsvp && <span>{T[lang][response.rsvp]} · {response.guest_count}</span>}
        {response.message && <p>{response.message}</p>}
      </li>)}</ul> : <p>{say('Hozircha javoblar yo‘q.', 'Ответов пока нет.')}</p>}
    </>;
}

function GuestInvitation({ slug }) {
  const result = useResource(() => api.viewInvitation(slug));
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!result.value) return <Status {...result} />;
  const inv = result.value.invitation;
  const respond = async values => {
    if (busy || sent) return;
    setBusy(true);
    setError('');
    try { await api.sendResponse({ ...values, invitationId: inv.id }); setSent(true); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  return <main className="guest-invitation" aria-busy={busy}>
    <RenderInvitation category={inv.category} templateId={inv.template_id} data={inv.data} invitation={inv} onRespond={respond} sent={sent} responding={busy} />
    {error && <p className="mini-guest-error" role="alert">{error}</p>}
  </main>;
}

function Profile() {
  const { user, setUser, lang, setLang, say } = useApp();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const signOut = async () => {
    setBusy(true);
    setNotice('');
    try {
      await api.request('/auth/web-logout', 'POST', {});
      navigate('/', { replace: true });
      setUser(null);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };

  const updateNotifications = async enabled => {
    setBusy(true);
    setNotice('');
    try {
      if (enabled && canRequestMessages()) {
        const allowed = await new Promise(resolve => telegram.requestWriteAccess(resolve));
        if (!allowed) return setNotice(say('Telegramda botga xabar yuborishga ruxsat bering.', 'Разрешите боту отправлять сообщения.'));
      }
      const result = await api.request('/auth/preferences', 'PATCH', { notifications: enabled });
      setUser(result.user);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };
  const linkAccount = async event => {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    const data = new FormData(event.currentTarget);
    try {
      await api.request('/auth/link-legacy', 'POST', { login: data.get('login'), password: data.get('password') });
      setNotice(say('Eski taklifnomalaringiz bog‘landi.', 'Старые приглашения привязаны.'));
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  };
  return <section className="mini-section">
    <h1>{say('Profil', 'Профиль')}</h1>
    <div className="mini-profile">
      {user.photo && <img src={user.photo} alt="" width="52" height="52" referrerPolicy="no-referrer" />}
      <div><strong>{user.name}</strong>{user.username && <p>@{user.username}</p>}</div>
    </div>
    <label className="mini-setting">{say('Til', 'Язык')} <select value={lang} onChange={e => setLang(e.target.value)}>
      <option value="uz">O‘zbekcha</option><option value="ru">Русский</option>
    </select></label>
    <label className="mini-setting">{say('Mehmon javoblari bildirishnomasi', 'Уведомления об ответах')}
      <input type="checkbox" checked={user.notifications} disabled={busy} onChange={e => updateNotifications(e.target.checked)} />
    </label>
    <details><summary>{say('Eski akkauntni bog‘lash', 'Привязать старый аккаунт')}</summary>
      <form className="mini-form" onSubmit={linkAccount}>
        <label>{say('Eski login', 'Старый логин')}<input name="login" autoComplete="username" required /></label>
        <label>{say('Eski parol', 'Старый пароль')}<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="mini-button" disabled={busy}>{say('Bog‘lash', 'Привязать')}</button>
      </form>
    </details>
    <details><summary>{say('Yordam va maxfiylik', 'Помощь и конфиденциальность')}</summary>
      <p>{say('Taklifnoma havolasini olgan odam undagi ma’lumotlarni ko‘ra oladi. Mehmon javoblarini faqat taklifnoma egasi ko‘radi.',
        'Данные приглашения доступны по ссылке. Ответы гостей доступны только владельцу приглашения.')}</p>
      <a href="https://t.me/ndd_admin">{say('Yordamga yozish', 'Написать в поддержку')}</a>
    </details>
    {!isTelegram && <button type="button" className="mini-button light" onClick={signOut} disabled={busy}>
      {say('Chiqish', 'Выйти')}
    </button>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

function Admin() {
  const [edit, setEdit] = useState(null);
  const [tab, setTab] = useState('templates');
  const [botStatus, setBotStatus] = useState('');
  const [configuringBot, setConfiguringBot] = useState(false);
  const configureBot = async () => {
    setConfiguringBot(true);
    setBotStatus('');
    try {
      await api.request('/admin/telegram/configure', 'POST');
      setBotStatus('Bot menyusi va webhook ulandi.');
    } catch (error) { setBotStatus(error.message); }
    finally { setConfiguringBot(false); }
  };
  const result = useResource(async () => {
    const [templates, stats, users, invitations] = await Promise.all(
      ['templates', 'stats', 'users', 'invitations'].map(resource => api.request('/admin/' + resource)),
    );
    return { ...templates, ...stats, userList: users.users, invitationList: invitations.invitations };
  });
  if (!result.value) return <Status {...result} />;
  const items = result.value;
  return <section className="mini-section">
    <h1>Admin</h1>
    <button className="mini-button light" disabled={configuringBot} onClick={configureBot}>Bot menyusi va webhookni ulash</button>
    {botStatus && <p role="status">{botStatus}</p>}
    <div className="mini-actions">
      {[['templates', 'Shablonlar'], ['users', 'Foydalanuvchilar'], ['invitations', 'Taklifnomalar']].map(([key, label]) =>
        <button key={key} className={'mini-button ' + (tab === key ? '' : 'light')} onClick={() => { setTab(key); setEdit(null); }}>{label}</button>)}
    </div>
    {tab === 'templates' && <>
      <button className="mini-button light" onClick={() => setEdit({ new: true })}>Yangi shablon</button>
      {edit && <TplForm key={edit.id || 'new'} tpl={edit.new ? null : edit} onCancel={() => setEdit(null)}
        onDone={() => { setEdit(null); result.retry(); }} />}
      <div className="mini-list">{items.templates.map(template => <button key={template.id} onClick={() => setEdit(template)}>
        <strong>{template.name_uz}</strong><span>{template.is_active ? 'Faol' : 'Yashirilgan'}</span>
      </button>)}</div>
    </>}
    {tab === 'users' && <ul className="mini-responses">{items.userList.map(user => <li key={user.id}>{user.telegram_name || user.login}</li>)}</ul>}
    {tab === 'invitations' && <ul className="mini-responses">{items.invitationList.map(inv => <li key={inv.id}>
      <strong>{invitationTitle(inv.category, inv.data) || inv.uid}</strong><span>{inv.state} · {inv.response_count} javob</span>
    </li>)}</ul>}
  </section>;
}

function TplForm({ tpl, onDone, onCancel }) {
  const defaults = { id:"", category:"wedding", name_uz:"", name_ru:"", tag_uz:"", tag_ru:"", is_free:true, price:0, bg_style:"linear-gradient(135deg, #f5f0e8, #fff9f0)", accent_color:"#d4a574", text_color:"#5c4a3a", decoration:"rings", sample_data:'{"name1":"Ali","name2":"Zarina","date":"2026-06-15"}', sort_order:0, is_active:true };
  const init = tpl ? { ...tpl, sample_data: typeof tpl.sample_data==="object"?JSON.stringify(tpl.sample_data,null,2):(tpl.sample_data||'{}') } : defaults;
  const [f, sF] = useState(init);
  const set = (k,v) => sF(p=>({...p,[k]:v}));
  const isEdit = !!tpl;

  const submit = async () => {
    try {
      let sd;
      try { sd = JSON.parse(f.sample_data); } catch { alert("Sample data JSON xato!"); return; }
      const url = isEdit ? `/admin/templates/${f.id}` : "/admin/templates";
      const method = isEdit ? "PUT" : "POST";
      const body = { ...f, sample_data: sd, price: Number(f.price), sort_order: Number(f.sort_order) };
      await api.request(url, method, body);
      onDone();
    } catch(e) { alert("Xatolik: "+e.message); }
  };

  const fieldStyle = { display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 };

  return (
    <div style={{ background:"var(--white)", borderRadius:16, padding:20, marginBottom:16, boxShadow:"0 4px 20px rgba(0,0,0,0.08)" }}>
      <h3 style={{ fontSize:16, marginBottom:12 }}>{isEdit?"✏️ Tahrirlash":"➕ Yangi shablon"}</h3>
      <div style={fieldStyle}>
        {!isEdit&&<div className="fg"><label>ID (masalan: w1, b2)</label><input className="fi" value={f.id} onChange={e=>set("id",e.target.value)} placeholder="w4"/></div>}
        <div className="fg"><label>Kategoriya</label><select className="fi" value={f.category} onChange={e=>set("category",e.target.value)}><option value="wedding">To'y</option><option value="birthday">Tug'ilgan kun</option><option value="event">Tadbir</option><option value="love">Dil izhori</option></select></div>
        <div className="fg"><label>Nom (UZ)</label><input className="fi" value={f.name_uz} onChange={e=>set("name_uz",e.target.value)} placeholder="Oq gul"/></div>
        <div className="fg"><label>Nom (RU)</label><input className="fi" value={f.name_ru} onChange={e=>set("name_ru",e.target.value)} placeholder="Белый цветок"/></div>
        <div className="fg"><label>Tag UZ</label><input className="fi" value={f.tag_uz} onChange={e=>set("tag_uz",e.target.value)} placeholder="Klassik"/></div>
        <div className="fg"><label>Tag RU</label><input className="fi" value={f.tag_ru} onChange={e=>set("tag_ru",e.target.value)} placeholder="Классический"/></div>
        <div className="fg" style={{gridColumn:"1/-1"}}><label>Background CSS</label><input className="fi" value={f.bg_style} onChange={e=>set("bg_style",e.target.value)} placeholder="linear-gradient(135deg, #f5f0e8, #fff9f0)"/></div>
        <div className="fg"><label>Text color</label><input className="fi" value={f.text_color} onChange={e=>set("text_color",e.target.value)} placeholder="#5c4a3a"/></div>
        <div className="fg"><label>Accent color</label><input className="fi" value={f.accent_color} onChange={e=>set("accent_color",e.target.value)} placeholder="#d4a574"/></div>
        <div className="fg"><label>Decoration</label><input className="fi" value={f.decoration} onChange={e=>set("decoration",e.target.value)} placeholder="rings, hearts, stars, flowers"/></div>
        <div className="fg"><label>Sort order</label><input className="fi" type="number" value={f.sort_order} onChange={e=>set("sort_order",e.target.value)}/></div>
        <div className="fg"><label>Faol?</label><select className="fi" value={String(f.is_active)} onChange={e=>set("is_active",e.target.value==="true")}><option value="true">Ha</option><option value="false">Yo'q</option></select></div>
        <div className="fg" style={{gridColumn:"1/-1"}}><label>Sample data (JSON)</label><textarea className="fi" value={f.sample_data} onChange={e=>set("sample_data",e.target.value)} style={{minHeight:80,fontFamily:"monospace",fontSize:11}}/></div>
      </div>
      <div style={{ display:"flex", gap:8, marginTop:14 }}>
        <button className="main-btn" style={{flex:1}} onClick={submit}>{isEdit?"💾 Saqlash":"✅ Yaratish"}</button>
        <button onClick={onCancel} style={{ flex:1, padding:14, borderRadius:12, border:"1px solid var(--border)", background:"var(--bg)", fontFamily:"Inter", fontSize:14, cursor:"pointer" }}>❌ Bekor</button>
      </div>
    </div>
  );
}
