# AtıkGözü – Android

Yapay zekâ + IoT destekli akıllı atık ayrıştırma uygulaması (Girişimcilik I final projesi, Balıkesir Üniversitesi Altınoluk MYO – Bilgisayar Programcılığı).

Ekip: Burak Çakır · Tolga Şirin · İbrahim Tuna Akbulut

## APK'yı indirme
Sağdaki **Releases** bölümünden en son sürümü aç ve `AtikGozu.apk` dosyasını telefona indir. İlk kurulumda "bilinmeyen kaynaklardan yükleme" iznini onayla.

## Nasıl derleniyor?
Her `main` güncellemesinde GitHub Actions (`.github/workflows/android.yml`) Capacitor ile Android projesini oluşturur, APK'yı derler ve Releases'a koyar.

- `www/index.html` – uygulamanın tüm ekranları ve mantığı
- `capacitor.config.json` – uygulama adı ve kimliği
- `assets/icon-only.png` – uygulama ikonu

Not: Yapay zekâ tanıma demo, akıllı kutu sensör verileri simülasyondur.
