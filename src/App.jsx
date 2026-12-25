import { createContext, Suspense, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { T, catNames } from './lib/i18n';
import * as api from './lib/api';
import { canRequestMessages, openWebLink, shareInTelegram, telegram } from './lib/telegram';
import { getTemplateComponent } from './templates/templateRegistry';
import { invitationTitle, requiredFields } from '../shared/invitations';
import './styles/mini-app.css';

const Context = createContext();
const useApp = () => useContext(Context);
const isTelegram = Boolean(telegram?.initData);
const categories = [['wedding', '💍'], ['birthday', '🎂'], ['event', '✨'], ['love', '💌']];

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

function Shell() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const { user, say } = useApp();
  const tabs = pathname === '/' || pathname === '/mine' || pathname === '/profile';
  const back = () => key !== 'default' && window.history.state?.idx > 0
    ? navigate(-1) : navigate(pathname.startsWith('/mine/') ? '/mine' : '/');
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!telegram?.BackButton || tabs) return;
    telegram.BackButton.show();
    telegram.BackButton.onClick(back);
    return () => { telegram.BackButton.offClick(back); telegram.BackButton.hide(); };
  }, [key, pathname, tabs]);

  return <div className={'mini-shell' + (tabs ? ' with-tabs' : '')}>
    <header className="mini-header">
      {!tabs && <button className="mini-back" onClick={back} aria-label={say('Orqaga', 'Назад')}>←</button>}
      <Link to="/" className="mini-wordmark">Taklifnomachi</Link>
      {user.isOwner && <Link to="/admin" className="mini-admin-link">Admin</Link>}
    </header>
    <main>
      <Routes>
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
      </Routes>
    </main>
    {tabs && <nav className="mini-nav" aria-label={say('Asosiy navigatsiya', 'Основная навигация')}>
      <NavLink to="/" end>{say('Asosiy', 'Главная')}</NavLink>
      <NavLink to="/mine">{say('Taklifnomalarim', 'Приглашения')}</NavLink>
      <NavLink to="/profile">{say('Profil', 'Профиль')}</NavLink>
    </nav>}
  </div>;
}

export default function App() {
  const { pathname } = useLocation();
  const [lang, setLang] = useState(() => api.storage.get('tkn_lang') === 'ru' ? 'ru' : 'uz');
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const say = (uz, ru) => lang === 'ru' ? ru : uz;
  useEffect(() => {
    api.storage.set('tkn_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!isTelegram || pathname.startsWith('/v/')) return;
    telegram.ready();
    telegram.expand();
  }, [pathname.startsWith('/v/')]);
  useEffect(() => {
    if (!isTelegram) return;
    let active = true;
    setError('');
    api.signIn(telegram.initData).then(data => {
      if (active) setUser(data);
    }).catch(error => {
      if (active) setError(error.message);
    });
    return () => { active = false; };
  }, [attempt]);
  const context = { say, lang, setLang, user, setUser };

  return <Context.Provider value={context}>
    {pathname.startsWith('/v/') ? (
      <Routes><Route path="/v/:slug" element={<Keyed component={GuestInvitation} field="slug" />} />
        <Route path="*" element={<Status error={say('Taklifnoma topilmadi.', 'Приглашение не найдено.')} />} />
      </Routes>
    ) : !isTelegram ? <Landing /> : user ? <Shell /> : <Status error={error} retry={() => setAttempt(count => count + 1)} />}
  </Context.Provider>;
}

function Keyed({ component: Component, field }) {
  const params = useParams();
  return <Component key={params[field]} {...params} />;
}

function Landing() {
  const { say } = useApp();
  const config = useResource(() => api.request('/config'));
  const username = config.value?.botUsername;
  return <main className="mini-landing">
    <img src="/favicon.svg" alt="" width="60" height="60" />
    <h1>Taklifnomachi</h1>
    <p>{say('Raqamli taklifnomani Telegram orqali yarating va havolasini mehmonlarga yuboring.', 'Создайте приглашение в Telegram и отправьте ссылку гостям.')}</p>
    {username && <a className="mini-button" href={'https://t.me/' + username}>{say('Telegramda ochish', 'Открыть в Telegram')}</a>}
    {!username && <p role="status">{config.error || (config.value ? say('Telegram bot sozlanmoqda.', 'Бот Telegram настраивается.') : say('Yuklanmoqda…', 'Загрузка…'))}</p>}
  </main>;
}

function Home() {
  const { lang, say } = useApp();
  return <section className="mini-section">
    <h1>{say('Taklifnoma yaratish', 'Создать приглашение')}</h1>
    <div className="category-grid">
      {categories.map(([key, icon]) => <Link to={'/templates/' + key} key={key} className={'category-card ' + key}>
        <span aria-hidden="true">{icon}</span>
        <strong>{catNames(T[lang])[key]}</strong>
      </Link>)}
    </div>
  </section>;
}

function Catalog({ category }) {
  const { lang, say } = useApp();
  const result = useResource(() => api.getTemplates(category));
  if (!Object.hasOwn(requiredFields, category)) return <Navigate to="/" replace />;
  if (!result.value) return <Status {...result} />;
  const { templates } = result.value;
  return <section className="mini-section">
    <h1>{catNames(T[lang])[category]}</h1>
    {templates.length === 0 && <p>{say('Bu turda shablonlar hozircha yo‘q.', 'В этой категории пока нет шаблонов.')}</p>}
    <div className="catalog-grid">
      {templates.map(item => <Link className="mini-template" key={item.id} to={'/preview/' + item.id}>
        <div className="mini-template-art" style={{ background: item.bg_style, color: item.text_color }}>
          {item.sample_data?.name1 && item.sample_data?.name2
            ? item.sample_data.name1 + ' & ' + item.sample_data.name2
            : item.sample_data?.name || item.sample_data?.person || item.sample_data?.text || item.name_uz}
        </div>
        <strong>{lang === 'ru' ? item.name_ru || item.name_uz : item.name_uz}</strong>
      </Link>)}
    </div>
  </section>;
}

function RenderInvitation({ category, templateId, data, ...props }) {
  const { lang, say } = useApp();
  const Template = getTemplateComponent(templateId, category);
  if (!Template) return <Status error={say('Shablon topilmadi.', 'Шаблон не найден.')} />;
  return <Suspense fallback={<Status />}>
    <Template data={data || {}} lang={lang} {...props} />
  </Suspense>;
}

function TemplatePreview({ id }) {
  const { say, lang } = useApp();
  const result = useResource(() => api.getTemplate(id));
  if (!result.value) return <Status {...result} />;
  const tpl = result.value.template;
  const s = tpl.sample_data || {};
  const data = {
    groomName: s.name1 || 'Ali', brideName: s.name2 || 'Zarina',
    date: '2027-06-15', time: tpl.category === 'event' ? '2027-06-15T18:00' : '18:00',
    venueName: 'Visol', address: s.loc || 'Toshkent', mainText: say('Sizni to‘yimizga taklif qilamiz!', 'Приглашаем вас на нашу свадьбу!'),
    birthdayPerson: s.person || 'Aziza', birthdayDate: '2027-06-15T18:00', birthdayAddress: 'Toshkent',
    birthdayText: say('Birga nishonlaymiz!', 'Отпразднуем вместе!'), eventName: s.name || 'IT Conference',
    eventDesc: s.sub || 'IT Park', loveFrom: s.from || 'Jasur', loveTo: s.to || 'Madina',
    loveText: s.text || say('Seni sevaman!', 'Я люблю тебя!'),
  };
  return <>
    <div className="mini-section mini-row">
      <h1>{lang === 'ru' ? tpl.name_ru || tpl.name_uz : tpl.name_uz}</h1>
      <Link className="mini-button" to={'/create/' + tpl.category + '/' + tpl.id}>{say('Tanlash', 'Выбрать')}</Link>
    </div>
    <div inert="inert"><RenderInvitation category={tpl.category} templateId={id} data={data} /></div>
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

function Editor({ category, templateId, initial }) {
  const { user, say } = useApp();
  const navigate = useNavigate();
  const cacheKey = 'draft:' + user.id + ':' + (initial?.uid || templateId);
  const [cached] = useState(() => {
    try { return JSON.parse(api.storage.get(cacheKey) || 'null'); } catch { return null; }
  });
  const [uid] = useState(() => initial?.uid || cached?.uid || crypto.randomUUID().replace(/-/g, '').slice(0, 10));
  const [data, setData] = useState(cached?.data || initial?.data || {});
  const [slug, setSlug] = useState(cached?.slug || '');
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { api.storage.set(cacheKey, JSON.stringify({ uid, data, slug })); }, [cacheKey, uid, data, slug]);
  if (!fields[category]) return <Navigate to="/" replace />;

  const save = async (publish) => {
    setBusy(true);
    setError('');
    try {
      const result = await api.saveInvitation(uid, { category, templateId, data, customSlug: slug, publish });
      api.storage.remove(cacheKey);
      navigate('/mine/' + result.invitation.uid, { replace: true });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  };
  const goToPreview = (event) => {
    event.preventDefault();
    setPreview(true);
    setError('');
    window.scrollTo(0, 0);
  };
  const alreadyPublished = initial?.state === 'published';
  return <>
    <section className="mini-section">
      <h1>{preview ? say('Oldindan ko‘rish', 'Предпросмотр') : say('Taklifnoma ma’lumotlari', 'Данные приглашения')}</h1>
      {!preview ? <form className="mini-form" onSubmit={goToPreview}>
        {fields[category].map(([key, uz, ru, type]) => {
          const props = {
            value: data[key] || '', onChange: event => setData({ ...data, [key]: event.target.value }),
            required: requiredFields[category].includes(key), maxLength: 1200,
          };
          return <label key={key}>{say(uz, ru)} {props.required && <span aria-hidden="true">*</span>}
            {type === 'textarea' ? <textarea rows="4" {...props} /> : <input type={type || 'text'} {...props} />}
          </label>;
        })}
        {!initial?.slug && <label>{say('Havola nomi (ixtiyoriy)', 'Имя ссылки (необязательно)')}
          <input value={slug} onChange={event => setSlug(event.target.value)} maxLength={60} pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*" placeholder="aziz-madina" />
        </label>}
        <button className="mini-button" disabled={busy}>{say('Oldindan ko‘rish', 'Предпросмотр')}</button>
        <button className="mini-button light" disabled={busy} type="button" onClick={() => save(false)}>
          {alreadyPublished ? say('O‘zgarishlarni saqlash', 'Сохранить изменения') : say('Qoralamani saqlash', 'Сохранить черновик')}
        </button>
      </form> : <div className="mini-actions">
        <button className="mini-button light" onClick={() => setPreview(false)}>{say('Tahrirlash', 'Редактировать')}</button>
        <button className="mini-button" disabled={busy} onClick={() => save(true)}>{say('Nashr qilish', 'Опубликовать')}</button>
      </div>}
      {error && <p role="alert" className="mini-error">{error}</p>}
    </section>
    {preview && <div inert="inert"><RenderInvitation category={category} templateId={templateId} data={data} /></div>}
  </>;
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
  useEffect(() => { QRCode.toDataURL(link, { width: 200, margin: 2 }).then(setQr).catch(() => {}); }, [link]);
  return <>
    <div className="mini-actions">
      <button className="mini-button" onClick={() => shareInTelegram(link)}>{say('Telegramda ulashish', 'Отправить в Telegram')}</button>
      <button className="mini-button light" onClick={async () => {
        try { await navigator.clipboard.writeText(link); setNotice(say('Havola nusxalandi.', 'Ссылка скопирована.')); }
        catch { setNotice(say('Quyidagi havolani bosib ushlab nusxalang.', 'Нажмите и удерживайте ссылку, чтобы скопировать её.')); }
      }}>{say('Nusxalash', 'Копировать')}</button>
      <button className="mini-button light" onClick={() => openWebLink(link)}>{say('Ochish', 'Открыть')}</button>
    </div>
    <a className="mini-url" href={link} onClick={event => { event.preventDefault(); openWebLink(link); }}>{link}</a>
    {notice && <p role="status">{notice}</p>}
    {qr && <details><summary>QR-kod</summary><img className="mini-qr" src={qr} alt="QR-kod" width="200" height="200" /></details>}
  </>;
}

function Detail({ uid }) {
  const { say, lang } = useApp();
  const navigate = useNavigate();
  const result = useResource(async () => {
    const { invitation } = await api.getInvitation(uid);
    const { responses } = await api.getResponses(invitation.id);
    return { invitation, responses };
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!result.value) return <Status {...result} />;
  const { invitation: inv, responses } = result.value;
  const update = async state => {
    if (state === 'deleted' && !window.confirm(say('Taklifnomani o‘chirishni tasdiqlaysizmi?', 'Удалить приглашение?'))) return;
    setBusy(true);
    setError('');
    try {
      const { invitation } = await api.changeState(uid, state);
      if (state === 'deleted') navigate('/mine', { replace: true });
      else result.setValue({ invitation, responses });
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
    {inv.state !== 'draft' && <>
      <h2>{say('Mehmonlar javoblari', 'Ответы гостей')}</h2>
      {inv.category !== 'love' && <p>{['attending', 'notAttending', 'maybe'].map(key =>
        T[lang][key] + ' · ' + responses.filter(response => response.rsvp === key).length).join(' / ')}</p>}
      {responses.length ? <ul className="mini-responses">{responses.map(response => <li key={response.id}>
        <strong>{response.sender_name || say('Mehmon', 'Гость')}</strong>
        {response.rsvp && <span>{T[lang][response.rsvp]} · {response.guest_count}</span>}
        {response.message && <p>{response.message}</p>}
      </li>)}</ul> : <p>{say('Hozircha javoblar yo‘q.', 'Ответов пока нет.')}</p>}
    </>}
  </section>;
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
    <RenderInvitation category={inv.category} templateId={inv.template_id} data={inv.data} invitation={inv} onRespond={respond} sent={sent} />
    {error && <p className="mini-guest-error" role="alert">{error}</p>}
  </main>;
}

function Profile() {
  const { user, setUser, lang, setLang, say } = useApp();
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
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
