# Taklifnomachi

Telegram Mini App orqali to‘y, tug‘ilgan kun, tadbir va dil izhori uchun taklifnoma yaratish. Mehmonlar `/v/<slug>` sahifasidan ro‘yxatdan o‘tmasdan taklifni ko‘radi va javob yuboradi.

## Lokal ishga tushirish

1. `npm ci` va `npm run build`.
2. `.env.example` faylidan `.env` yarating. PostgreSQL bazasiga `schema.sql` ni qo‘llang.
3. `npm start` API serverini ishga tushiradi, `npm run dev` esa Vite interfeysini ochadi.
4. `/api/health` orqali baza ulanishini tekshiring.

## Shablonlar galereyasi

`/showcase` yo‘li PostgreSQL yoki Telegram sessiyasisiz namunalarni ko‘rsatadi. Taklifnoma yaratish Mini App katalogi orqali amalga oshiriladi. Gulzor, Parijdagi tun, Ochiq osmon va Oy shu’lasi shablonlarini Mini App katalogiga qo‘shish uchun `schema.sql` dan keyin `sql/enable-editorial-templates.sql` ni qo‘llang. Fayl mavjud shablonlarga kiritilgan tahrirlarni saqlaydi.

Yangi 20 ta To‘y va Dil izhori shablonlari `/showcase` galereyasida ko‘rinadi. Ularni yaratish katalogida faollashtirish uchun yangi kod joylashtirilgan muhitning bazasida `sql/enable-occasion-collection.sql` faylini ishlating. Fayl qayta ishlatilganda mavjud yozuvlarni qayta yaratmaydi. Ommaviy havolalar `/v/<slug>` ko‘rinishida. Jonli domen boshqacha bo‘lsa, Vercel’da `INVITATION_BASE_URL` ni belgilang.

## Saytga Telegram Login Widget orqali kirish

BotFather Mini App ichida Taklifnomachi botini tanlang, **Login Widget** bo‘limiga o‘ting va **Allowed URLs** ro‘yxatiga `https://taklifnomachi.online` hamda kerak bo‘lsa `https://www.taklifnomachi.online` ni qo‘shing. U yerdagi **Client ID** qiymatini Vercel Production’da `TELEGRAM_LOGIN_CLIENT_ID` sifatida saqlang va qayta deploy qiling. Ushbu JavaScript widget oqimida Client Secret ishlatilmaydi. Server Telegram imzolagan ID tokenni tekshiradi va brauzerga HttpOnly sessiya cookie beradi. Telegram Mini App esa avvalgidek `initData` orqali avtomatik kiradi.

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
