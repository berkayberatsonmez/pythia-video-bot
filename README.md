# Remotion video

<p align="center">
  <a href="https://github.com/remotion-dev/logo">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-dark.apng">
      <img alt="Animated Remotion Logo" src="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-light.gif">
    </picture>
  </a>
</p>

Welcome to your Remotion project!

## Commands

**Install Dependencies**

```console
npm i
```

**Start Preview**

```console
npm run dev
```

**Render video**

```console
npx remotion render
```

**Upgrade Remotion**

```console
npx remotion upgrade
```

## Docs

Get started with Remotion by reading the [fundamentals page](https://www.remotion.dev/docs/the-fundamentals).

## Help

We provide help on our [Discord server](https://discord.gg/6VzzNDwUwV).

## Issues

Found an issue with Remotion? [File an issue here](https://github.com/remotion-dev/remotion/issues/new).

## License

Note that for some entities a company license is needed. [Read the terms here](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).

---

# Yeni biçimler (uyum · ilişki davranışı · merak odaklı rüya)

Branş: `video/yeni-formatlar`. **Canlı rotasyonda KAPALI**: `scripts/rotation.ts` / planlayıcı değişmedi, sabit 14 günlük pilot (15–28 Aralık 2026) aynen duruyor. Yeni biçim yalnız (1) bu dal main'e birleşince ve (2) tarih ≥ 29 Aralık 2026 olunca kullanılabilir (`scripts/new-formats.ts` → `newFormatsAllowed`); `render-new-format.ts` canlı kullanımı bu tarihten önce reddeder (`--preview` yalnız yerel önizleme). Planlayıcıya bağlamak ayrı, bilinçli bir adımdır.

| Parça | Dosya |
|---|---|
| İçerik havuzları (12 uyum, 12 ilişki, 12 rüya) | `src/new-formats/content.ts` |
| Kesinlik / yasak konu denetimi | `src/new-formats/lint.ts` |
| Kompozisyon `NewFormatVideo` | `src/new-formats/NewFormatVideo.tsx`, `timeline.ts`, `cta.ts` |
| Konu + açılış seçimi, tarih koruması | `scripts/new-formats.ts` |
| 14 günlük A/B planı + değerlendirme | `scripts/ab-plan.ts` |
| Kazanan ilanı (≥10 olgun video, winsorize) | `scripts/format-winner.ts` |
| Ses: satırlar, istek, banka | `scripts/new-format-voice.ts`, `audio/bank/` |
| Sessiz yayın engeli | `scripts/voice-guard.ts` |
| Yerel render + −14 LUFS | `scripts/render-new-format.ts` |
| Günlük yayın denetimi | `scripts/publish-audit.ts` |

**Dil:** hepsi "yorum / eğlence" çerçevesinde ("astrolojide … diye yorumlanır", "rüya yorumlarında …"); ekranda sürekli "Eğlence amaçlı yorum". `kesin*, mutlaka, garanti*, asla, %100, demektir` ve sağlık / ölüm / hamilelik / para / aldatma sözcükleri lint ile reddedilir.

**Açılış (ilk 1–2 sn hareketli olay):** A kolu `warp` (yıldız çizgileri + sarsıntı), `collide` (iki ışık küresi çarpışır), `tear` (perde yarılır). B kolu soru kartı: `card`, `bubble`. Seçim tarihe göre deterministik; aynı konu 30 gün içinde tekrar etmez (aday kalmazsa `null`, sessiz tekrar yok); ardışık iki yayında aynı açılış türü olmaz.

**A/B planı (29 Aralık 2026 – 11 Ocak 2027):** tek değişken = açılış. 7 çift = 14 ardışık gün; çiftte biri A, biri B, aynı yuva ve aynı biçim türü; çiftler arasında sıra değişir, yuva sabah/akşam dönüşümlü. B'nin iki düzeni (`card`/`bubble`) çift sınırındaki ardışık B'lerde "aynı açılış art arda yok" kuralını korur. Instagram ve TikTok ayrı değerlendirilir; eksik metrik `null` (0 sayılmaz); yalnız ≥72 saat olgunlaşmış yayınlar; 7 çiftin ≥6'sı B'yi tutmuyorsa ya da çift farklarının medyanı ≥ %20 değilse sonuç `belirsiz`.

**Kazanan ilanı:** bir platformda karşılaştırılan HER biçimde ≥10 olgun video yoksa kazanan ilan edilmez (`yetersiz-veri`); değerler winsorize edilir (uçtan %10). `scripts/adaptive.ts` satırında isteğe bağlı `counts` varsa 10'un altındaki biçimin skoru yok sayılır.

**Kapanış kartı:** uygulama adı + tek fayda + "App Store ve Google Play'de". **QR kodu yok** (`finish.py` QR kaplaması ve `python3-qrcode` kurulumu kaldırıldı). "Profildeki bağlantı" ifadesi yalnız `PROFILE_LINK_VERIFIED=true` iken eklenir (varsayılan `false`; `scripts/config.ts`).

**Ses:** metinler `scripts/new-format-voice.ts --request <yol>` ile istek dosyasına çevrilir; üretim özel depodaki ücretsiz ses akışında yapılır; çıkan mp3'ler `audio/bank/<sha256[:20]>.mp3` olarak depoya konur (`--import <klasör>`). Render yalnız bankadan okur, ağ yok. Bankada satır yoksa `MissingVoiceError` ile durur; `render-rotation.ts` de konuşmalı biçim seslendirmesizse (`ALLOW_SILENT_RENDER=1` yoksa) açık hatayla durur. Konuşma metni TTS için "Paytia" yazar, ekranda "Pythia" görünür.

**Önizleme:** `npm run new-format:render -- --entry iliski-scorpio-guven --opening collide --out out/x.mp4 --preview --browser /usr/bin/google-chrome`

**Testler:** `npm run verify:new-formats`, `npm run verify:publish-audit` (+ mevcut `verify:*`).

**Günlük yayın denetimi:** `video-analytics.yml`'in SON adımı (`if: always()`, yeni cron yok). Dünün TR günü için beklenen yayınları (Instagram sabah+akşam, YouTube günde 1, TikTok ayın tek günleri) yayın günlüğü ve okunabiliyorsa Instagram listesiyle karşılaştırır; `var / eksik / mükerrer / doğrulanamadı` tablosunu `GITHUB_STEP_SUMMARY`'ye yazar. Okunamayan kaynak "eksik" sayılmaz. Eksik ya da mükerrer varsa adım kırmızı biter; otomatik yeniden paylaşım yapılmaz.

### Sahneler (yeni biçimler)
Rüya kaydı `scene` ile 12 SVG sahneden birine bağlanır (uçmak, düşmek, dalga, yağmur, kapı, koridor, ev, kovalanmak, saat, merdiven, ayna, hayvan); sahnesi olmayan rüya kaydı hata verir. İlişki kayıtları sohbet / iki siluet / yörünge döngüsü, uyum kayıtları iki simgenin yaklaşıp tepki verdiği koreografi kullanır. Olay 0. karede başlar; açılışta beyaz/parlak kare yoktur. Altyazı en az 56 px, "Eğlence amaçlı yorum" en az 34 px.

### Canlı seçime bağlama (NEW_FORMATS)
`scripts/new-format-rotation.ts` yeni biçimi `getVideosForDay`a (Instagram, TikTok) bağlar. **Yalnız** `NEW_FORMATS=1` (workflow'larda `vars.NEW_FORMATS`) **ve** gün >= 29 Aralık 2026 **ve** gün A/B planında (29 Ara–11 Oca) iken seçim değişir; aksi hâlde taban seçim (`baseVideosForDay`) birebir döner. Plan slotunda Gök Gündemi varsa diğer slot kullanılır; YouTube seçimi değişmez; TikTok'ta plan gününde günlük gönderi yeni biçim olur. Kategori adı `newformat` (yayın kaydı `format=newformat`, açılış türü/varyant `props`ta). Ses yalnız `audio/bank`tan; eksikse render açık hatayla durur. Açmak/kapatmak: depo değişkeni `NEW_FORMATS` = `1` / boş. Test: `npm run verify:new-format-rotation`.
Profil bağlantısı: "profildeki bağlantı/link bio'da" ifadeleri (caption, YouTube açıklaması, yorum yanıtı sistem talimatı, `render-daily`) yalnız `PROFILE_LINK_VERIFIED=true` iken yazılır; aksi hâlde "App Store ve Google Play'de".
