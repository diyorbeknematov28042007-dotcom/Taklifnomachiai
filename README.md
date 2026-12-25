# Taklifnomachi

Telegram Mini App orqali to‘y, tug‘ilgan kun, tadbir va dil izhori uchun taklifnoma yaratish. Mehmonlar `/v/<slug>` sahifasidan ro‘yxatdan o‘tmasdan taklifni ko‘radi va javob yuboradi.

## Lokal ishga tushirish

1. `npm ci` va `npm run build`.
2. `.env.example` faylidan `.env` yarating. PostgreSQL bazasiga `schema.sql` ni qo‘llang.
3. `npm start` API serverini ishga tushiradi, `npm run dev` esa Vite interfeysini ochadi.
4. `/api/health` orqali baza ulanishini tekshiring.

## Shablonlar galereyasi

`/showcase` sahifasi bazaga ulanmasdan ochiladi. 83 ta shablonning 30 tasi to‘y, 28 tasi dil izhori, 12 tasi tug‘ilgan kun va 13 tasi boshqa tadbirlar uchun. Foydalanuvchi tanlagan shablon saytga Telegram orqali kirgach ochiladi. Ilova ichida Telegram Mini App sessiyasi ishlatiladi.

Yangi bazada `schema.sql` dan keyin quyidagi fayllarni tartib bilan qo‘llang.

1. `sql/enable-editorial-templates.sql`
2. `sql/enable-occasion-collection.sql`
3. `sql/enable-studio-editions.sql`

Mavjud bazaga yangi 50 ta dizayn uchun oxirgi fayl yetarli. Skript avvalgi yozuvlarni saqlaydi. Shablon ma’lumotlari `shared/editions.js` da, narxlar va Telegram Stars hisobi `shared/template-pricing.js` da. To‘lov undirilmaydi.

Tanlangan sevimlilar va avtomatik qoralamalar qurilmada saqlanadi. Qoralamani tugma orqali saqlash uni akkauntga ham yozadi. Nashrdan so‘ng mehmonlar `/v/<slug>` manzili orqali taklifnomani ochadi. Domen uchun `INVITATION_BASE_URL` ni belgilang. Yangi shablonlarda hisoblagich va Google Calendar vaqti O‘zbekiston vaqti bilan beriladi.

## Saytga Telegram Redirect URI orqali kirish

BotFather → Taklifnomachi → Login Widget → Redirect URIs bo‘limiga `https://taklifnomachi.online/api/auth/telegram/callback` manzilini qo‘shing. Vercel Production sozlamalarida `TELEGRAM_LOGIN_CLIENT_ID` va `TELEGRAM_LOGIN_CLIENT_SECRET` ni saqlang. Mahalliy sinovda callback originini `TELEGRAM_LOGIN_ORIGIN` orqali sozlash mumkin. Sayt OpenID Connect Authorization Code va PKCE usulida kiradi. Telegram Mini App ichidagi avtomatik kirish `initData` orqali ishlaydi.

## Vercel va Supabase

- Alohida Supabase loyihasida `schema.sql` ni qo‘llang. SQL faylini qayta qo‘llash boshlang‘ich yozuvlarni takrorlamaydi.
- Vercel’da `DATABASE_URL` ga Supabase **Transaction pooler** ulanish satrini kiriting. Server PostgreSQL’ga nomlanmagan, parametrli so‘rovlar yuboradi.
- `JWT_SECRET` va `TELEGRAM_WEBHOOK_SECRET` uchun ikkita mustaqil tasodifiy qiymat yarating. Webhook siri harf, raqam, tire yoki pastki chiziqdan iborat bo‘lsin.
- BotFather’dan `TELEGRAM_BOT_TOKEN` oling. `TELEGRAM_BOT_USERNAME` ga bot username’ini, `TELEGRAM_OWNER_IDS` ga egalar Telegram ID’larini vergul bilan kiriting.
- `SITE_URL` odamlar ochishi kerak bo‘lgan HTTPS domen. O‘rnatilmasa Vercel production domeni yoki deployment URL ishlatiladi.
- BotFather’da Main Mini App URL sifatida shu manzilni tanlang. Bot egasi Mini App’dagi **Admin → Bot menyusi va webhookni ulash** tugmasini ishlatishi mumkin.
- RSVP bildirishnomalari foydalanuvchi Profil sahifasidan ruxsat bergach yuboriladi.

## Ma’lumotlar ko‘chirish

Domenni almashtirishdan avval Neon bazasini zaxiralang. Ma’lumotlarni ID, slug, bog‘lanish va sequence qiymatlarini saqlagan holda Supabase’ga import qiling, keyin Mini App sxemasini qo‘llang. Mavjud ommaviy havolalar va RSVP’larni tekshiring. Eski login hisoblarini Profil → Eski akkauntni bog‘lash orqali bir martalik bog‘lash mumkin. Kartalar va to‘lov yozuvlari tarix uchun bazada qoladi. Yangi taklifnomalarda to‘lov bosqichi o‘chiq.
