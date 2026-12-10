# Vercel'dagi asos loyiha

Sayt Vercel'da shunday yig'iladi: Vercel'da saqlangan **asos Next.js loyihasi** (64 ta fayl) olinadi,
`overlay.mjs` GitHub'dagi `v3-kabinetlar` branchidan `site/` fayllarini ustiga ko'chiradi va `site.config.mjs`
dagi tuzatishlarni qo'llaydi, keyin `next build` ishlaydi.

Bu papkada asos loyihaning **to'liq olinishi mumkin bo'lgan fayllari** turadi (oxirgi production
deploy: `dpl_4nrc3uTPHsckkrr43bus2bsPE6FF`, 7-dekabr 2026). Har bir fayl Vercel'dagi nusxa bilan
SHA-1 bo'yicha tekshirilgan.

Hozircha faqat Vercel'da qolgan fayllar: `app/__admin__/statistika/page.js`, `app/__admin__/statistika/stats.css`, `app/favicon.ico`, `app/globals.css`, `app/motion.css`, `app/v2.css`.
Ularni Vercel panelidan (Deployment → Source) yuklab olib, shu papkaga qo'shish kerak.

Admin sahifalari ochiq repoda `app/__admin__/` nomi bilan turadi; haqiqiy yashirin manzil `ADMIN_DIR`
o'zgaruvchisi orqali beriladi (`overlay.mjs`ga qarang).

| Fayl | SHA-1 | Holati |
|---|---|---|
| `app/api/lead/route.js` | `ef7af9b6beea` | ✅ papkada |
| `app/apple-icon.js` | `7b200d232f17` | ✅ shu papkada |
| `app/__admin__/arizalar/page.js` | `7373c0b31a00` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/__admin__/layout.js` | `123c90697f1f` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/__admin__/page.js` | `acd2fdaa2438` | ✅ papkada |
| `app/__admin__/sharhlar/page.js` | `0fd6681cbb12` | ✅ shu papkada |
| `app/__admin__/statistika/page.js` | `e358bef3d89b` | ❌ faqat Vercel'da |
| `app/__admin__/statistika/stats.css` | `131a71bb687c` | ❌ faqat Vercel'da |
| `app/__admin__/tavsiya/page.js` | `13e1ff6e6597` | ✅ shu papkada |
| `app/centers/[id]/page.js` | `c6342ba95d4d` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/extra.css` | `bb0286c304a6` | ✅ papkada |
| `app/favicon.ico` | `ade844e0ee7f` | ❌ faqat Vercel'da |
| `app/globals.css` | `323533378a49` | ❌ faqat Vercel'da |
| `app/icon.svg` | `f180299f0109` | ✅ papkada |
| `app/layout.js` | `680072e78005` | ✅ papkada |
| `app/manifest.js` | `cae5e32d8d6e` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/markazlar/[viloyat]/[yonalish]/page.js` | `efb3fe245372` | ✅ papkada |
| `app/markazlar/[viloyat]/page.js` | `eb010ee354d7` | ✅ papkada |
| `app/markazlar/page.js` | `e649c9b0a6d4` | ✅ papkada |
| `app/motion.css` | `72e2c8075477` | ❌ faqat Vercel'da |
| `app/opengraph-image.js` | `9f7415deb4b3` | ✅ papkada |
| `app/page.js` | `edda8ae4e216` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/robots.js` | `8aef101bee8f` | ✅ papkada |
| `app/saqlangan/page.js` | `322a01a1261f` | ✅ papkada |
| `app/search/page.js` | `3bb8662b8c44` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/sitemap.js` | `dc6c3dbecfff` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `app/v2.css` | `1415837f6ae8` | ❌ faqat Vercel'da |
| `app/xarita/page.js` | `45535c9eeb5d` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/AdminGate.js` | `820c62fdbf2a` | ✅ papkada (haqiqiy admin manzili `__ADMIN_SLUG__` bilan almashtirilgan) |
| `components/AdminNav.js` | `34c2692c38da` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/AdminPanel.js` | `e829b2451939` | ✅ papkada |
| `components/BottomNav.js` | `82c696b89404` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/CenterCard.js` | `e874bb3d4657` | ✅ papkada |
| `components/CenterManager.js` | `cf6491fc5a1a` | ✅ papkada |
| `components/CenterTile.js` | `4324d009153f` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/Glyphs.js` | `402e97b7b78b` | ✅ papkada |
| `components/Landing.js` | `46dc6b595822` | ✅ papkada |
| `components/LeadForm.js` | `49e1834539da` | ✅ papkada |
| `components/LogoMark.js` | `5b5de7a7cb9a` | ✅ papkada |
| `components/MapView.js` | `6050c5eac992` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/Motion.js` | `98a7e27f104a` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/Nav.js` | `e2f235b8f19a` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/Pager.js` | `4bb71249e3f4` | ✅ shu papkada |
| `components/ReviewForm.js` | `72f80c37457e` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/SaveButton.js` | `71f74ac43360` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/SavedCount.js` | `7680873ee92f` | ✅ papkada |
| `components/SavedList.js` | `1b817f88a220` | ✅ papkada |
| `components/SearchForm.js` | `ee5332631194` | ✅ papkada |
| `components/Tracker.js` | `ac279bbc307b` | ✅ papkada |
| `components/admin/FeatureAdmin.js` | `88e8953594be` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `components/admin/LeadsAdmin.js` | `aa6276a98403` | ✅ papkada |
| `components/admin/ReviewsAdmin.js` | `11768a2814a0` | ✅ papkada |
| `lib/brand.js` | `aec359608def` | ✅ papkada |
| `lib/cats.js` | `0d209c38e71f` | ✅ shu papkada |
| `lib/icons.js` | `11775d26e7e7` | ✅ papkada |
| `lib/levels.js` | `e575389c2557` | ✅ shu papkada |
| `lib/points.js` | `608cb76955fb` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `lib/regions.js` | `218dd0606774` | ✅ papkada |
| `lib/saved.js` | `1b9a21eb1e23` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `lib/seo.js` | `b5ae42aacf63` | ↪️ `site/` dagi yangi fayl bilan almashtiriladi |
| `lib/supabase.js` | `f770426f2739` | ✅ shu papkada |
| `lib/track.js` | `09890bf1218d` | ✅ papkada |
| `next.config.js` | `36de50367660` | ✅ shu papkada |
| `overlay.mjs` | `7f1005d2a28b` | ✅ shu papkada |
| `package.json` | `9aab457f8628` | ✅ shu papkada |
