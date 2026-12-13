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

## Instagram token ömrü

`IG_ACCESS_TOKEN`, Instagram Login API'nin long-lived token'ıdır (`IGAA…`): **60 günde
ölür** ve kullanımla tazelenmez. Ölmeden `refresh_access_token` çağrılmazsa IG hattı
sessizce durur — 9 Ara 2026'da tam bu oldu ve 9–12 Ara arası 7 IG paylaşımı düştü.

| Komut | Ne yapar |
| --- | --- |
| `npm run ig:check` | Token canlı mı, doğru hesapta mı, kaç gün kaldı (değişiklik yok) |
| `npm run ig:refresh` | Token'ı yeniler (+60 gün), secret ve variable'ı günceller |
| `npm run ig:token` | Panelden alınan YENİ token'ı kurar — token öldüyse tek yol |
| `npm run ig:reauth` | OAuth koduyla izin kapsamını yeniden yetkilendirir (eski betik) |

`instagram-token-refresh.yml` yenilemeyi ayın 1, 11 ve 21'inde otomatik dener (iki deneme
arası en fazla 11 gün; tek başarısız koşu 60 günlük ömrü tüketmez). Yenileme
**`SECRETS_ADMIN_TOKEN`** ister: bu depoda Secrets + Variables (read+write) yetkili
fine-grained PAT; workflow'un `GITHUB_TOKEN`'ı secret yazamaz. Her yenileme son kullanma
anını `IG_TOKEN_EXPIRES_AT` variable'ına yazar; yayın koşusu render'dan önce bunu okur ve
son 14 günde uyarır (akışı durdurmaz).

Günlük yayın, analitik ve `ig-check`, koşu başında `scripts/ig-token-resolve.ts` ile token'ı
çözer (`IG_TOKEN_RESOLVED || secrets.IG_ACCESS_TOKEN`). **Bu depo PUBLIC** olduğundan
Conveyor'daki şifreli release deposu (`ig-token-store`) burada KAPALIDIR — public release'e
token (şifreli de olsa) konmaz; çözümleme hep secret'a düşer. PAT'te Secrets:write yoksa
yenileme açıkça kırılır. Depo private yapılırsa kod değişmeden devreye girer.
`reply-comments` farklı bir token kullanır (`IG_PAGE_TOKEN`, süresiz Sayfa token'ı) ve bu
akışın dışındadır. Testler: `npm run verify:guards`, `npm run verify:tokenstore`.

Token öldükten sonra yenileme kurtarmaz: Meta App Dashboard → Instagram → API setup with
Instagram login → Generate token, sonra `npm run ig:token`.

## Docs

Get started with Remotion by reading the [fundamentals page](https://www.remotion.dev/docs/the-fundamentals).

## Help

We provide help on our [Discord server](https://discord.gg/6VzzNDwUwV).

## Issues

Found an issue with Remotion? [File an issue here](https://github.com/remotion-dev/remotion/issues/new).

## License

Note that for some entities a company license is needed. [Read the terms here](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
