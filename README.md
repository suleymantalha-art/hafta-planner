# Hafta

**Kendine zaman ayır.** Türkçe, açık kaynak bir haftalık planlayıcı. Hesap veya kurulum gerektirmeden planlarını tarayıcında saklar.

**English:** Hafta is a dependency-free weekly planner with a Turkish interface, local storage, in-app reminders, snooze, and a customizable clock. MIT licensed. Reminders require an open browser tab; this is not an operating-system alarm service.

## Başlat

En hızlı yol: `index.html` dosyasını güncel bir tarayıcıda aç.

Tutarlı bir yerel adres kullanmak için Node.js 18 veya üzeriyle:

```sh
npm start
```

Ardından http://localhost:4173 adresini aç. Harici paket kurulumu gerekmez. Sunucu yalnızca kendi cihazından erişilebilir. Port doluysa `PORT` ortam değişkenini değiştir.

## Özellikler

- Pazartesi–pazar haftalık görünüm, hafta gezintisi ve bugüne dönüş.
- Tarih, saat, süre, kategori ve not içeren planlar.
- Plan düzenleme, silme, tamamlama ve durum filtreleri.
- Uygulama içi görsel alarm, isteğe bağlı kısa uyarı sesi, 5 dakika erteleme.
- Birden fazla eşzamanlı alarmın sırayla gösterilmesi.
- İsim, saat dilimi ve saniye gösterimi ayarlanabilen dijital/analog saat.
- Haftalık tamamlanma özeti, sıradaki alarm, JSON yedekleme ve geri yükleme.
- Küçük ekranlarda yatay kaydırılan hafta görünümü; klavye erişimi ve etiketli kontroller.

## Alarm kullanımı

Bir plan eklerken hatırlatma kutusunu açık bırak. Ses istersen **Alarm sesini aç** düğmesine bas; tarayıcılar ses için kullanıcı etkileşimi ister. Ses tercihini her yeni sayfa açılışında etkinleştirmen gerekir.

Alarmlar **uygulama açıkken** çalışır. Sekme kapalıyken veya cihaz kapalıyken çalışan bir sistem alarmı değildir. Uyku ve arka plan sekmesi kısıtlamaları uyarıyı geciktirebilir. Uygulamaya geri dönüldüğünde son 24 saatin çalmamış alarmları gösterilir; daha eski alarmlar gösterilmez. Alarmı kapatmak planı tamamlanmış saymaz; tamamlama düğmesi ayrıdır. Erteleme ve gösterilmiş alarm durumu kaydedilir.

Planların saati **cihazın yerel saat dilimine** bağlıdır. Saat kartının dilimini değiştirmek alarm zamanını değiştirmez. Cihazın saat dilimini değiştirirsen plan aynı yerel saatte kalır. Saatler tekrarlı değil, seçtiğin tarihe özeldir. Tek sekmede kullanılması önerilir; çoklu sekme eşitlemesi yoktur.

## Verilerin

Veriler `localStorage` içinde tutulur; sunucuya gönderilmez. Analitik, dış font, takip kodu veya üçüncü taraf bağımlılığı yoktur. Tarayıcı verilerini temizlemek planlarını silebilir. Düzenli olarak **Yedek indir** kullan. Yedek yüklemek mevcut planların tamamını değiştirir ve öncesinde onay ister. Yedek dosyası kişisel notlarını içerir.

`file://` ve `http://localhost:4173` farklı depolama alanlarıdır. Adresi veya tarayıcıyı değiştirirken yedek indirip yeni adreste yükle. Gizli gezinme veya depolama kısıtları kalıcı kaydı engelleyebilir; uygulama kayıt hatalarını bildirir.

## Geliştirme ve test

Vanilla HTML, CSS ve JavaScript. Derleme adımı yok.

```sh
npm test
```

Testler hafta/yıl geçişini, yerel alarm zamanını, tekrar tetiklememe, erteleme, gecikmiş alarm ve yedek doğrulamasını kontrol eder.

Dosyalar: `index.html` arayüz, `style.css` tasarım, `app.js` etkileşimler, `core.js` tarih/alarm yardımcıları, `server.js` isteğe bağlı yerel sunucu.

## Katkı ve yayınlama

[Katkı rehberini](CONTRIBUTING.md) oku. Hata bildirimleri ve özellik önerileri için deponun Issues bölümünü kullan. GitHub Pages veya benzeri statik barındırmada yalnızca `index.html`, `style.css`, `core.js` ve `app.js` yeterlidir.

## Proje durumu ve yol haritası

İlk sürüm, bireysel kullanım için yerelde çalışan bir planlayıcıdır. Henüz doğrulanmış kullanıcı sayısı, indirme istatistiği veya dış katkıcı geçmişi bulunmuyor.

Gelecekte değerlendirilecek geliştirmeler:

- Haftalık tekrarlayan planlar ve tekrar düzenleme seçenekleri.
- Birden fazla sekme arasında kayıt eşitleme.
- İngilizce arayüz ve dil seçimi.
- Daha kapsamlı klavye ve ekran okuyucu testleri.

Bunlar mevcut özellikler değil, katkıya açık geliştirme fikirleridir. Bir işe başlamadan önce bir issue açarak kapsamını paylaş.

## Lisans

[MIT](LICENSE).
