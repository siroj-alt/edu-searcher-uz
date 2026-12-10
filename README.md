# EduSearcher (edusearcher.uz)

O'zbekistondagi o'quv markazlarini qidirish, solishtirish va ularga ariza yuborish sayti.
Next.js 14 (App Router) + Supabase. Bu repo — saytning **to'liq, mustaqil yig'iladigan** kodi.

## Ishga tushirish

```bash
npm install
npm run dev      # mahalliy
npm run build    # production build
npm start
```

## Muhit o'zgaruvchilari

| Nomi | Majburiy | Izoh |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ha | Supabase loyiha manzili |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ha | Supabase anon (ochiq) kalit |
| `ADMIN_SLUG` | admin uchun | Admin panelning yashirin manzili: `/boshqaruv-<ADMIN_SLUG>` (harf/raqam, 6-40 belgi) |
| `NEXT_PUBLIC_YANDEX_MAPS_KEY` | yo'q | Yandex xarita kaliti |
| `YANDEX_VERIFICATION`, `GOOGLE_SITE_VERIFICATION` | yo'q | Qidiruv tizimlari tasdiqlash kodlari |

## Admin panel manzili

Admin sahifalari `app/__admin__/` papkasida turadi (Next.js uchun yopiq papka, shuning uchun
`ADMIN_SLUG` berilmasa admin panel umuman ochilmaydi). `npm run build` paytida
`scripts/admin-slug.mjs` papkani `app/boshqaruv-<ADMIN_SLUG>` deb nomlaydi va fayllardagi
`__ADMIN_SLUG__` belgisini shu qiymatga almashtiradi. Repo ochiq bo'lgani uchun haqiqiy manzil
bu yerda saqlanmaydi, Vercel'da `ADMIN_SLUG` sifatida kiritiladi.

## Tuzilma

- `app/` — sahifalar va API (`app/api/`), uslublar (`globals.css`, `v2.css` … `v10.css`)
- `components/` — React komponentlar (`components/admin/`, `components/center/`)
- `lib/` — yordamchi kodlar (Supabase, tillar, viloyatlar va h.k.)
- `public/` — ikonlar, service worker (`sw.js`)
- `sql/` — Supabase migratsiyalari
- `middleware.js` — yopiq sahifalarni himoyalash

## Eslatma

`v3-kabinetlar` branch'i Vercel'dagi eski yig'ish tizimi (`overlay.mjs`) uchun saqlab qo'yilgan:
u shu branch'dagi `site/` papkasini Vercel'dagi asos loyiha ustiga ko'chiradi. Uni o'chirmang.
Bu `main` dagi kod esa o'sha yig'ish natijasining o'zi (asos + `site/` + tuzatishlar).
