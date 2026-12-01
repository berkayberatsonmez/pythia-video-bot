# public/sfx — ses efektleri

Bu klasördeki WAV dosyalarının hepsi bu depoda **sentezlendi** (sinüs
osilatörleri, sabit tohumlu gürültü, zarflar). Hiçbir kayıt, örnek paketi ya da
üçüncü taraf ses kullanılmadı; telif ve atıf yükümlülüğü yoktur. İki üreteç de
bayt bayt aynı dosyaları yazar.

## Numeroloji — `npx tsx scripts/sfx-build.ts`

| dosya | kullanım |
|---|---|
| tick.wav | harf → sayı |
| whoosh.wav | sayılar toplama satırına uçar |
| ding.wav | sonuç sayısı, kapanış |

## Animasyonlu hikâye — `npx tsx scripts/sfx.ts`

| dosya | kullanım |
|---|---|
| story-boing.wav | uyanışta yataktan fırlama |
| story-gasp.wav | uyanış nefesi |
| story-pop.wav | konuşma balonu |
| story-tink.wav | diş / para / yıldız düşmesi |
| story-whoosh.wav | sahne geçişi, anlam kartı |
| story-ding.wav | kapanış (CTA) |
