# Hammerline — Mobil Uygulama

Global edisyonun Expo / React Native istemcisi. Web sitesiyle **aynı API'yi ve aynı canlı pey akışını** kullanır; bir lota web'den verilen pey uygulamada, uygulamadan verilen pey web'de anında görünür.

- Expo SDK 58 · React Native 0.88 · TypeScript · expo-router
- Diller: **İngilizce, Fransızca, Almanca, İspanyolca**
- Çok müzayede evli platform: partner evlerin müzayedeleri aynı akışta; her kartta "Presented by" atfı.
- Dil, cihaz diliyle otomatik seçilir; profil ekranından değiştirilebilir ve cihazda saklanır.
- Tema: krem `#f5efe3`, mürekkep `#17130f`, altın `#aa7c24`
- Paket yöneticisi: npm (depo `node_modules` sembolik bağlantıyla yerel geliştirme makinesinden gelebilir; temiz kurulum için `npm install`).

## Yayın adresi

Mobil uygulamanın bağlandığı API:

```text
https://hammerline.bid
```

Uygulama doğrudan canlı Hammerline BFF'ine bağlanır. Farklı bir ortam için yalnızca `EXPO_PUBLIC_API_URL` değiştirilir.

```bash
cp .env.example .env
# EXPO_PUBLIC_API_URL=https://hammerline.bid
```

## Ekranlar

| Ekran | Dosya | İçerik |
| --- | --- | --- |
| Ana Sayfa | `src/app/(tabs)/index.tsx` | Editoryal hero, devam eden müzayedeler ve lot akışı, Past bölümü, 3 adımlı rehber |
| Müzayedeler | `src/app/(tabs)/auctions.tsx` | Devam eden ve Past müzayedeler; Upcoming yok |
| Hammerline Select | `src/app/(tabs)/select.tsx` | Yayınlanmış özel satış eserleri; satın alma talebi |
| Lotlar | `src/app/(tabs)/lots.tsx` | Arama, iki sütun grid, canlı fiyatlar |
| Lot Detayı | `src/app/lot/[id].tsx` | Görsel, canlı fiyat, geri sayım, pey, otomatik teklif, pey geçmişi, primler |
| Müzayede Detayı | `src/app/auction/[id].tsx` | Kapak, künye, katalog |
| Select Detayı | `src/app/select/[id].tsx` | Eser bilgisi, fiyat ve satın alma talebi |
| Giriş | `src/app/login.tsx` | E-posta/şifre |
| Kayıt | `src/app/register.tsx` | Ad, e-posta, şifre, telefon, ülke, onay — TC kimlik zorunlu değil |
| Profil | `src/app/(tabs)/profile.tsx` | Üyelik bilgileri, peyler, dil, çıkış |
| Nasıl pey verilir | `src/app/about.tsx` | Adımlar, satış koşulları, teslimat |

## Çalıştırma

```bash
npm install
cp .env.example .env
npx expo start            # QR → Expo Go
npx expo start --ios
npx expo start --android
npx expo start --web
npm run typecheck         # tsc --noEmit
npm run export:web        # statik web çıktısı (dist/)
```

## Canlı pey mimarisi

- `src/lib/live.tsx`: uygulama genelinde **tek SSE bağlantısı**; `lot-update`, `bid-placed`, `lot-closed`, `lots-update` olaylarını dinler.
- Kopmada üstel geri çekilme (1→15 sn + jitter), 45 sn sessizlikte yeniden bağlanma.
- Uygulama arka plana geçince bağlantı kapanır, öne gelince yeniden açılır (`AppState`).
- `useLiveLot` ve `mergeLotsWithLive` ile lot detayı/listeler aynı önbellekten beslenir.
- Pey tutarını **sunucu** hesaplar; istemci tutar göndermez. Bu, aynı anda gelen peylerde yarış koşulunu engeller.
- Web ve mobil aynı `/api/stream` akışını dinlediği için çift taraflı senkron doğrulanmıştır.

## Çok dillilik

- `src/lib/i18n.tsx`: 4 dil sözlüğü, cihaz dili algılama, `AsyncStorage` ile kalıcı seçim.
- Müzayede evi bilgisi API'den `sellerName` olarak gelir; uygulama ayrı bir katalog kopyası tutmaz.
- Lot ve müzayede başlıkları/açıklamaları `/api/global/translations` üzerinden gelir; eksik alanlarda özgün (Türkçe) kayıt gösterilir.
- Tarih/para/sayaç biçimleri seçilen dile göre `Intl` ile üretilir. Fiyatlar BFF FX kuruyla **USD** gösterilir; TL gösterilmez.

## Derleme / mağaza

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure     # ilk çalıştırmada projectId eklenir

npx eas-cli@latest build --platform android --profile preview    # APK
npx eas-cli@latest build --platform ios --profile production
```

Kimlikler:

- iOS: `com.hammerline.app`
- Android: `com.hammerline.app`
- URL scheme: `hammerline`

> Bu ortamda Android SDK / Xcode / EAS oturumu bulunmadığı için imzalı APK/IPA üretilmedi. Kaynak, tip kontrolü ve web export'u hazırdır; mağaza derlemesi EAS üzerinden yapılır.

## Doğrulama (bu teslimde)

- `npm run typecheck` → hatasız.
- `npx expo export --platform web` → başarılı (`dist/`).
- Web export'u 390×844 görünümde canlı API'ye bağlanarak test edildi:
  - ana sayfa, lotlar, lot detayı
  - yeni kullanıcı kaydı (TC kimlik olmadan)
  - pey verme → fiyat `95.000 → 97.500 TRY`
  - ikinci bir tarayıcı sekmesinde SSE ile anlık fiyat güncellemesi
  - dil değiştirme (EN → FR)
- SSE bağlantısı ve CORS, BFF üzerinden doğrulandı.
- Canlı müzayede ve lot akışı mobilde aynı API'den gösterildi; Past bölümü müzayede evi arşiv ayarına bağlı.

## Bilinen sınırlar

- Push bildirimleri `expo-notifications` ile yapılandırıldı; native push için EAS dev build ve `extra.eas.projectId` gerekir (Expo Go kısıtı).
- Ödeme akışı bu sürümde yok; kazanan lot için müzayede evi ile iletişim kurulur.
- Mağaza ikonları ve splash görselleri global edisyon için yeniden üretildi.
