# Sultanın Ajandası

> **Sürüm 1.7.0** · GitHub: [github.com/muratkooseoglu-hue/sultanin-ajandasi](https://github.com/muratkooseoglu-hue/sultanin-ajandasi)

## İndirme ve kurulum (Windows)
1. GitHub sayfasında yeşil **Code → Download ZIP** düğmesine bas. İnen zip dosyasına sağ tık → **Özellikler** → **Engellemeyi kaldır** kutusunu işaretle → **Tamam**; sonra zip dosyasını bir klasöre çıkar. (Bu adım Windows'un "internetten indirildi" uyarısını kaldırır; şirket bilgisayarlarında önerilir.)
2. Bilgisayarda **Node.js** kurulu olsun (v24 ile denendi; [nodejs.org](https://nodejs.org/tr/download)).
3. Çıkardığın klasördeki **Kur.cmd** dosyasına çift tıkla. Uygulama `%LOCALAPPDATA%\SultaninAjandasi` klasörüne kurulur; masaüstüne ve başlat menüsüne **Sultanin Ajandasi** kısayolu eklenir ve uygulama açılır.
4. Panel ekranın sol kenarında ince altın bir çizgi olarak bekler. Fareyi ekranın o kenarına götürüp yarım saniye bekleyince açılır.
5. Yeni sürümde aynı **Kur.cmd** tekrar çalıştırılabilir; görevler, ayarlar, API anahtarı ve öğrenilenler korunur.

### Güncelleme (elle)
- Kurulu uygulama açılışta ve 30 dakikada bir GitHub'daki son sürüme sadece **bakar** (küçük bir sürüm denetimi). Yeni sürüm çıkınca panelin üstünde **Yeni sürüm var · İndir** çubuğu görünür; aynı bilgi Ayarlar → **Güncellemeler** bölümündedir.
- **İndir**'e bas: yeni sürümün zip dosyası tarayıcıda indirilir. Zip dosyasına sağ tık → **Özellikler** → **Engellemeyi kaldır** → **Tamam**, zip'i bir klasöre çıkar ve **Kur.cmd** dosyasına çift tıkla. Kurulum `veri/` klasörüne dokunmaz; görevler, ayarlar ve öğrenilenler korunur.
- Uygulama kendi kendine dosya indirmez, kendi dosyalarını değiştirmez ve arka planda PowerShell çalıştırmaz. Bu yüzden antivirüslerin şüpheli davranış listesine girmez.
- **Kaldırma:** Kurulum klasöründeki **Kaldir.cmd** uygulamayı kapatır, kısayolları siler ve istersen klasörü (veriler dahil) kaldırır.
- Uygulama yalnızca `veri/` klasöründe veri tutar; başka bir bilgisayara taşımak için klasörü kopyalamak ya da Ayarlar → **Yedeği indir** yeterlidir.

## Güncelleme yayınlama (geliştirici için)
1. Kod değişikliklerini yap.
2. `package.json` içindeki `version` ve `logic.js` içindeki `SURUM` değerini artır (ör. `1.7.0` → `1.7.1`). İkisi aynı olmalı.
3. `node tests/logic.test.mjs` testlerini çalıştır; hepsi geçmeli.
4. Değişiklikleri `main` dalına gönder: `git add -A`, `git commit -m "Sürüm 1.7.1: ..."`, `git push`.
5. Kurulu bütün kullanıcılar açılışta ya da en geç 30 dakikada "Yeni sürüm var" çubuğunu görür. **İndir**'e basıp zip'i açıp **Kur.cmd** ile kurarlar. Ayrı kurulum paketi ya da Release hazırlamaya gerek yoktur.

Telefon görüşmesini hoparlöre al, tek düğmeye bas: konuşulanlardan görev kartları çıkar. Kartlar aciliyet, önem ve bekleme süresine göre kendiliğinden sıralanır. Saati gelen ya da 2 saatten uzun bekleyen acil görev en üste çıkar, kırmızı parlar. En üste çıkan her görev, kimse bir şey yapmadan 3 saniyeliğine tek başına büyük görünür.

Uygulamanın yapay zekâ asistanı **Pati**, panelin içinde yaşayan küçük, beyaz, biri altın biri mavi gözlü bir yavru kedi maskotudur. Pati'yi panelin herhangi bir yerinde görebilirsin: kendi kendine gezinir, düğmelerin yanına gidip onlara sürtünür (el sallar), oturur, inceler, karpuz yer, balık tutar, uyur; arada bir fareyi kovalar. Durumlara göre tepki verir: hazırken çevresinde altın parıltılar saçılır; **dinlerken** etrafına kırmızı/altın dalga halkaları yayılır, Pati sakin sakin bekler; **düşünürken** yanında kesikli altın halka döner, üç nokta zıplar, Pati başını yana eğip düşünür; görev eklenince ya da görev tamamlanınca **sevinçle güler ve zıplar**, etrafına kalpler, yıldızlar ve yeşil noktalar saçılır, konuşma balonu “Görev eklendi!” der. Asistan kartında Pati'nin adı, **Yapay Zekâ Asistanı** rozeti, o anki durum cümlesi ve “çevrimiçi · bu bilgisayarda çalışır” göstergesi bulunur.

Pati yumuşak çizimli, sevimli bir yavru kedidir: `wangyu-geek/gpt-pet-mimi` deposundaki **Mimi** kareleri (MIT lisansı) 192×208 boyutunda WebP olarak `pati/` klasörüne konmuştur: 9 hareket, 54 kare (oturma/bekleme `idle`, koşma adımları `walk`, el sallama `pet`, kahkaha `joy`, düşünme `review`, karpuz yeme `eat`, balık tutma `fish`, ciddi çalışma pozu `work`, uyuma `sleep`). Kaynak, lisans ve değişiklik notu `pati/LISANS.txt` dosyasındadır; depo README'sine göre özgün görseller yapay zekâ görsel üretimiyle oluşturulup şeffaf karelere dönüştürülmüştür. Kedi 104×104 piksellik kutuda 68×74 piksel (görünürde yaklaşık 70 piksel boyunda) küçük bir yavrudur; görüşü engellemez ve panelin **tamamında** dolaşır: kartların, listenin, boş alanın ve düğmelerin yanında yaşar; liste uzayıp panel kaydırılsa bile aynı katmanda kalır. Pati fareyi **her zaman takip etmez**: çoğunlukla kendi kendine gezinir; sık sık görünür bir düğmenin hemen üstüne, altına ya da yanına gider ve 2–4 saniye ona sürtünür (kalpler uçar, el sallar), hiçbir düğmeyi kapatmaz. Aralarda sırayla dinlenir: inceler, oturur, karpuz yer, balık tutar, çalışma pozu verir; dördüncü dinlenmede uyur (“Z z z” harfleri uçar) ve uyanır. Fare paneldeyken yalnızca **nadir olarak** (yaklaşık 20–40 saniyede bir, %5 şansla) kısa süreliğine (en fazla 2,8 saniye) fareye doğru koşar; yakalayamazsa vazgeçip kendi hâline döner. Fareyi kedinin gövdesine getirirsen hemen **sana sürtünür**: gövdesini imlecin olduğu yana yaslayıp gidip gelir, el sallar, kalpler uçar ve durum yazısı "Mır mır… Başını eline sürtüyor, sevildiğini anladı." olur. Kediyi **tıklarsan** güler, zıplar, "Miyav!" balonu ve kalpler çıkar; paneldeki başka bir düğmeye tıkladığında da küçük bir zıplamayla tepki verir. Pati yürürken/koşarken tıklamaları engellemez; dinlenirken yalnızca kendi gövdesi tıklanabilir, uyurken tıklama alanı küçülür.

Arayüz tasarımı açık kaynak [widget-js/widgets](https://github.com/widget-js/widgets) projesinin koyu tema dilinden esinlenir: nötr koyu yüzeyler, ince saydam kenarlıklar, 10–16 piksel köşeler, altın marka çizgisi ve altın birincil düğmeler, başlıkta serif marka yazısı. Panel pencere alfası 242/255 ile hafif saydamdır; açılır pencereler yarı saydam zemin ve arka plan bulanıklığı kullanır, böylece arkadaki yazılar okumayı bozmaz.

Uygulama bu bilgisayarda çalışır: Node.js yerel sunucu + Edge uygulama penceresi. Pencere çerçevesizdir; Windows'a bağlı bir kenar çekmecesi gibi ekranın sol ya da sağ kenarında durur, her zaman üstte kalır. Fareyi ekranın o kenarına götürüp yarım saniye bekleyince panel yumuşak bir kaymayla kenardan çıkar, fare panelden ayrılınca geri çekilir; gizliyken ekran kenarında yalnızca ince altın bir çizgi görünür. Panel açıkken opaktır; arkadaki yazılar panelin içinden görünmez. Görev çubuğunda ve Alt+Tab'da pencere olarak görünmez. Hesap, bulut, reklam yok. Görevler tarayıcının yerel deposunda, yapay zekâ anahtarı ve öğrenilenler `veri/` klasöründe tutulur.

## Başlatma (kurulumdan sonra)

- Kurulumdan sonra masaüstündeki **Sultanin Ajandasi** kısayoluna çift tıkla. Sunucu açılır, uygulama Edge'nin uygulama penceresinde açılır ve sol kenara yerleşir.
- Kurulum yapmadan doğrudan klasörden çalıştırmak için `Baslat.cmd` kullanılabilir (veriler o klasördeki `veri/` içinde tutulur).
- Kapatmak için pencereyi kapat (ya da `Alt+F4`) veya Ayarlar → **Uygulamayı kapat**; sunucuyu durdurmak için `Durdur.cmd`.
- Geliştirme için: `node server.mjs` → `http://127.0.0.1:5280`. Port için `SULTAN_PORT=5290 node server.mjs`.

## Pencere: ekran kenarına yapışık çekmece

- Pencere çerçevesizdir: başlık çubuğu, simge düğmeleri ve pencere kenarlığı görünmez; görev çubuğunda ve Alt+Tab listesinde yer almaz. Ekranın sol ya da sağ kenarına tam yapışık durur, diğer pencerelerin üstünde kalır.
- Gizliyken ekran kenarında yalnızca 4 piksel genişliğinde koyu zemin ve ince altın bir çizgi kalır. Fareyi ekranın o kenarına götürüp yaklaşık yarım saniye orada tutunca panel yumuşak bir kaymayla (yaklaşık 0,2 saniye) kenardan çıkar; içerik de hafifçe süzülür. Hızlı geçişte, tıklayıp sürüklerken ya da panel yeni kapandıktan sonraki 1,5 saniye içinde kendiliğinden açılmaz; böylece yanlışlıkla açılma azalır.
- Panel açıkken hafif saydamdır (pencere alfası 242/255): masaüstü çok az hissedilir, yazılar okunaklı kalır. Açılır pencerelerin (Görev Ekle, Ayarlar, Düzenle) zemini yarı saydamdır ve arkasını bulanıklaştırır; öne çıkan görev kartı da aynı şekilde hafif saydam ve bulanıktır.
- Fare panelin dışına çıkınca panel yaklaşık yarım saniye sonra kendiliğinden geri çekilir. Açık bir pencere (Görev Ekle, Ayarlar, Düzenle), kayıt ya da yazı kutusu varken geri çekilmez.
- Üstteki **Sağa Al / Sola Al** düğmesi kenarı değiştirir ve seçim hatırlanır. **Gizle** düğmesi paneli hemen geri çeker.
- Gizliyken en üste yeni bir görev çıkarsa panel 3 saniyeliğine kenardan çıkar, yalnız o görevi gösterir ve sonra tekrar geri çekilir. Karta tıklarsan panel açık kalır; `Esc` kapatır.
- Uygulamayı kapatmak için **Ayarlar → Uygulamayı kapat** düğmesini kullan ya da panele tıklayıp `Alt+F4` bas. Sunucuyu durdurmak için `Durdur.cmd`.

## Panelde yaşayan Pati

- Pati panelin tamamını kaplayan saydam bir katmanda yaşar; 104×104 piksellik kutusuyla panelin her yerine gidebilir (içerik alanı ve pencerenin boş alt kısmı); görsel 68×74 piksel çizilir. Görsel, `pati/` klasöründeki 54 WebP karedir: `pati-<eylem>-<0..N>.webp` (Mimi; `wangyu-geek/gpt-pet-mimi`, MIT). Kaynak, lisans ve değişiklik notu `pati/LISANS.txt` dosyasındadır. Kareler tek bir `<img id="kedi-resim">` üzerinde JS kare oynatıcıyla gösterilir; yumuşak çizimlidir (`image-rendering: auto`).
- Hareketler ve kare sayıları: oturma/bekleme (`idle`, 6 kare), koşma adımları (`walk`, 8 kare), el sallama (`pet`, 4 kare), kahkaha (`joy`, 6 kare), düşünme/inceleme (`review`, 6 kare), karpuz yeme (`eat`, 6 kare), balık tutma (`fish`, 6 kare), ciddi çalışma pozu (`work`, 6 kare), uyuma (`sleep`, 6 kare). Kare süreleri kaynaktaki GIF süreleriyle aynıdır. Hızlı koşma (`kos`) `walk` karelerini hızlı oynatır; uyanma (`wake`) `sleep` karelerini ters oynatır; ek kare dosyası yoktur. Yalnızca yürürken/koşarken yön aynalanır; otururken iki renkli gözler yer değiştirmez.
- Kendi kendine gezinme: Pati çoğunlukla otonomdur. Hedefinin yaklaşık %58'inde görünür bir `#uygulama button` düğmesini seçer; düğmenin üstüne, altına ya da yanına (tıklama alanı hiçbir düğmeyle çakışmayacak şekilde) gidip 2,3–3,7 saniye sürtünür; el sallama karesi (`pet`) oynar, kalpler çıkar. Kalan hedeflerde serbest noktaya gidip sırayla dinlenir: inceleme (`bakim` → `review`), oturma (`otur` → `idle`), karpuz yeme (`loaf` → `eat`), balık tutma (`curled` → `fish`), çalışma pozu (`facedown` → `work`). Dördüncü dinlenmede uyur (`yat` → `uyu`, `sleep` kareleri, "Z z z") ve uyanır (`uyan`, `sleep` kareleri ters).
- Nadir fare kovalama: fare paneldeyken Pati onu sürekli izlemez. Yaklaşık 1,2 saniyede bir %5 şansla ve en az 22–42 saniyelik bekleme süresi geçtikten sonra kısa bir kovalamaya başlar (`gel`, `walk` kareleri hızlı, en fazla 2,8 saniye); yakalayamazsa hedef seçip yoluna devam eder. Fare kedinin gövdesine gelince kovalama beklemeden hemen **sürtünmeye** döner: gövdesini imlecin olduğu yana yaslayıp gidip gelir, el sallar, kalpler uçar, "Mır mır… Başını eline sürtüyor, sevildiğini anladı." yazısı çıkar. Fare kediden ayrılınca kısa bir bekleme sonrası kendi hâline döner.
- Tıklama: kediye tıklayınca sevinir (`sevinc`, kahkaha kareleri, "Miyav!" balonu, kalpler, zıplama); panelde herhangi bir düğmeye tıklayınca küçük zıplama tepkisi verir. Yürürken/koşarken kedi tıklama alanı tıklamaları geçirir; dinlenirken yalnızca gövdesi tıklanabilir; uyurken/yatarken tıklama alanı küçülür. Kedi açık pencerelerin (Görev Ekle, Ayarlar, Düzenle) arkasında kalır.
- Panel durumları: kayıt başlayınca dinler (`idle` karesi), analizde düşünür (`review` karesi), görev eklenince ya da tamamlanınca sevinir (`joy` karesi). Bu durumlarda gezinmeyi bırakır, iş bitince devam eder.
- Hareketler `prefers-reduced-motion` açık olsa da çalışır.

Bu denetimi `pencere.exe` (kaynak `pencere.cs`) arka planda çalışan bir izleyici olarak yapar: sunucu (`/api/pencere`) isteği `veri/pencere.json` dosyasına yazar, izleyici pencereyi Windows API ile konumlandırır, kaydırır ve görünmeyen Edge çerçevesini kırpar. `Baslat.cmd` Edge'yi ekran dışı arka plan kısıtlaması kapalı başlatır; böylece pencere kenarda gizliyken de arayüz fareyi ve ölçüleri anında işler. Tarayıcı sekmesinde açıldığında pencere denetimi çalışmaz; uygulamayı her zaman `Baslat.cmd` ile aç.

## Yapay zekâ anahtarı (ses analizi için)

1. `https://aistudio.google.com/apikey` adresinden ücretsiz bir Gemini API anahtarı al.
2. Uygulamada **Ayarlar → Gemini API anahtarı** kutusuna yapıştır, **Ayarları Kaydet**'e bas.
3. Model kutusunda varsayılan `gemini-3.5-flash-lite` gelir; gerekirse değiştir. Eski `gemini-2.5-flash` ayarı kayıtlıysa uygulama açılışta onu yeni varsayılana çevirir (Google eski modeli yeni kullanıcılara kapattı).

Anahtar yalnızca bu bilgisayarda `veri/ayarlar.json` dosyasında durur, tarayıcıya geri gönderilmez. İstersen `GEMINI_API_KEY` ortam değişkeni de kullanılabilir.

**Anahtar yoksa da uygulama çalışır:** Görev Ekle penceresi, sıralama, sayaçlar, toplu işlemler ve gün devri aynen çalışır. Akış nettir: anahtar yoksa kayıtta webm ses dosyası analiz edilemez; yalnızca tarayıcının canlı yazıya dökme özelliği (Edge) varsa metinden kural tabanlı **yerel analiz** yapılır. Canlı yazı da yoksa görev çıkmaz; bu durumda **Yazarak ya da yapıştırarak analiz et** kutusuna duyduğunu yazıp **Analiz Et**'e bas. Yapay zekâ anahtarı varsa ses kaydı doğrudan modele gönderilir; model parazitli sesi dinleyip bağlamdan görev çıkarır, anlamadığı yeri uydurmaz, "belirsiz" diye işaretler. Tek analizde en fazla 12 görev çıkar.

## Kullanım

### Görev Ekle penceresi (tek ekran, kısa form)

Ana ekranda form yoktur. **+ Görev Ekle** düğmesine basınca alttan kısa bir pencere açılır; bütün alanlar tek ekrandadır ve imleç firma kutusundadır. Adım yoktur, ileri/geri yoktur.

- **İş tipi** açılır liste değil, 3 sütunlu tıklanan düğmelerdir (Teklif, Müşteri Dönüşü, Rapor Düzeltme, Rapor İletme, Revize, Plan Değişikliği, Evrak / İmza, Ödeme / Fatura, Diğer). Birine tıklayınca seçilir; aciliyet ve önem o tipe göre varsayılana döner.
- **Kim istedi?** kişiler tıklanan düğmelerdir ve gruplu gelir: **Mekanik** (Murat, Erşah, Berkcan, Mehmet), **Elektrik** (Mertkan, Fahrettin, Tansel), **Patronlar** (Yasin Bey, Serhan Bey); diğer kişiler **Diğer** başlığı altındadır. Seçili kişiye tekrar tıklamak seçimi kaldırır. Kim istedi isteğe bağlıdır. Altındaki **Yeni kişi** kutusuna ad yazıp **Kişi Ekle**'ye bas (ya da `Enter`): kişi seçilir ve öğrenmeye eklenir; kutuda kayıtlı kişiler öneri olarak çıkar.
- **Firma** kutusuna ad yazılır ya da listeden seçilir. Kayıtlı firmalar, görevlerdeki firmalar ve öğrenilen firmalar öneri olarak çıkar. Sağdaki **Son firma** düğmesi son kullanılan firmayı doldurur. Firma zorunlu tiplerde boş bırakılırsa kutu kırmızı yanar ve uyarı verilir.
- **Aciliyet**: Çok acil · Acil · Bugün · Normal. İş tipine göre varsayılan seçili gelir; önem de bu seçime göre ayarlanır.
- **Ek bilgi**: iş tipine göre değişen kısa seçenekler (ör. Teklif → Kaldırma, Basınçlı, Yangın; Rapor İletme → Mail, KEP, Portal; Revize → İmza, Ekipman, Standart). Tıklanan seçenek seçilir, tekrar tıklamak kaldırır; iş tipi değişince sıfırlanır.
- **Zaman**: tıklanan düğmeler — Süresiz · 10 dakika sonra · 30 dakika sonra · 1 saat sonra · 2 saat sonra · Bugün 17:00 · Yarın 09:00 · Saat seç… (Saat seç… tıklanınca saat kutusu açılır). Zamanlı görev, saati gelince en üste çıkar, geri sayım başlar.
- **Not**: isteğe bağlı iki satırlık kutu; yazdığın not görev kartında görünür.
- **Görevi Ekle** düğmesine bas (ya da firma kutusunda `Enter`'a bas): pencere kapanır, görev listeye girer.

| İş tipi | Varsayılan | Otomatik başlık | Ek seçenekler | Sonraki aşama |
|---|---|---|---|---|
| Revize | Acil (4/4) | Rapor Revizesi — Firma | İmza, Ekipman, Standart | Rapor İletme |
| Plan Değişikliği | Acil (4/4) | Saha Plan Revizesi — Firma | Yeni tarih, Mühendis | — |
| Rapor İletme | Acil (4/4) | Rapor Gönderimi — Firma | Mail, KEP, Portal | — |
| Rapor Düzeltme | Orta (3/4) | Rapor Düzeltme — Firma | Sayfa, Madde, Tablo | Rapor İletme |
| Teklif | Orta (3/3) | Teklif Hazırla/Gönder — Firma | Kaldırma, Basınçlı, Yangın | — |
| Müşteri Dönüşü | Orta (3/3) | Geri Dönüş — Firma/Kişi | Fiyat, Teklif, Şikayet, Bilgi | — |
| Evrak / İmza | Orta (3/3) | Evrak/İmza — Firma | Sözleşme, Form, Tutanak | — |
| Ödeme / Fatura | Orta (3/4) | Ödeme/Fatura — Firma | Fatura, Tahsilat, Dekont | — |

### Sesle görev (telefon hoparlörde)
- Telefonu hoparlöre al, **Kayıt Başlat**'a bas, konuş. Sürerken **Kaydı Bitir**'e bas → kayıt biter ve analiz başlar (en fazla 10 dakika; 9. dakikada uyarı verir). Kaydı yarıda bırakmak için **Vazgeç** düğmesine bas; kayıt silinir, hiçbir şey eklenmez.
- Kayıt başlamadan önce uygulama durumu söyler: sunucu yoksa ya da API anahtarı yoksa uyarı verir. Anahtar yoksa yalnız canlı yazıdan yerel analiz yapılabilir.
- Konuşurken duyulan metin canlı görünür. Analiz bitince görevler doğrudan listeye eklenmez; **Görev Taslakları** penceresi açılır. Her taslakta başlık, firma, isteyen, iş tipi, aciliyet, önem, yapılacak saat, güven yüzdesi ve varsa belirsizlik notu bulunur; istediğini düzelt, seçimini kaldır ya da hepsini seç. **Seçilenleri Ekle**'ye basınca yalnız seçtiğin taslaklar listeye girer; **Vazgeç** hiçbir şey eklemez. Firma zorunlu bir taslakta firma boşsa kırmızı uyarı çıkar ve o taslak eklenmez.
- Anlaşılmayan şey uydurulmaz: kartta **Kontrol et** ve "Not: ..." yazısı çıkar. Karta tıklayıp düzelt.
- **Yazarak ya da yapıştırarak analiz et** bölümü: duyduğun cümleyi yaz, **Analiz Et**'e bas. Anahtar varsa yapay zekâ, yoksa yerel analiz kullanılır. Sonuç yine önce **Görev Taslakları** penceresinde onayına gelir. Kayıt sürerken bu bölümden analiz başlatılamaz; önce kaydı bitir ya da **Vazgeç**.
- Taslak penceresinde varsa analiz özeti de yazar. Taslağın iş tipini değiştirince başlıktaki tip adı ve firma zorunluluğu işareti hemen güncellenir; **Tümünü Seç** düğmesi seçili duruma göre **Seçimi Kaldır** olur. Taslakta ek bilgi kutusu da düzenlenebilir.

### Arama, filtre, sıralama ve toplu işlem
Liste üstündeki **arama** kutusuna başlık, firma, kişi, not ya da iş tipi yaz; Türkçe büyük/küçük harf farkı gözetilmez. Yanındaki **sıralama** kutusu **Önerilen**, **En yeni** ya da **Firma A-Z** sıralamasını seçer (sabitlenen görevler her zaman üstte kalır). Altındaki **filtre çipleri** açık görevleri süzer ve her çipte kaç görev olduğunu yazar: **Tümü**, **Acil** (aciliyet 4-5, saati gelen ya da panik olanlar), **Zamanlı** (saati olanlar), **Sabit** (sabitlenenler), **Saati gelen** (yapılacak saati gelmiş/geçmiş olanlar), **Kontrol et** (yapay zekâ güveni düşük ya da belirsiz notu olanlar). Eşleşen görev yoksa liste bunu söyler ve **Aramayı ve filtreyi temizle** düğmesi çıkar. Arama ya da filtre açıkken 3 saniyelik öne çıkan görev kartı gösterilmez.
- **Toplu seç**: **Toplu seç** düğmesine bas (ya da `B` tuşuna bas). Kartlara tıklayarak görev seç; üstteki çubukta **Tümünü Seç**, **Tamamla**, **1 saat ertele**, **Sil** ve **Bitir** düğmeleri çıkar. Silme geri alınabilir.
- **Kaçırılan uyarılar**: Saati gelmiş ama henüz görmediğin açık görev varsa liste üstünde kırmızı bir çubuk çıkar: "⏰ Saati gelen N görev: ...". **Listele** o görevleri süzer, **Gördüm** uyarıyı kapatır ve görüldü olarak kaydeder. (Sesli uyarı ya da Windows bildirimi yoktur.)

### Kartlar, sıralama ve 3 saniyelik öne çıkma
Görev listesindeki her görev tek satırdır: sol renkli çizgi önceliği, başlık kısaltılarak, sağda varsa geri sayım görünür. Farenin imleci kartın üstüne gelince (ya da klavyeyle odaklanınca) kart açılır; iş tipi, firma, önem rozeti, bekleme süresi, isteyen, ek bilgi, not ve düğmeler görünür. İmleç ayrılınca kart yeniden tek satıra kapanır. Her saniye yeniden hesaplanır; liste sadece sıra/seviye değişince çizilir, geri sayım yerinde güncellenir.

- **Skor** = aciliyet×20 + önem×14 + bekleme (saat × 4 acilde, × 1,5 diğerlerinde; en fazla 96 saat).
- **Saati geldi/geçti** (`planlanan ≤ şimdi`): +1000 → en üstte, geri sayım, kart büyür, kırmızı parlar.
- **Panik** (aciliyet 4-5 ve 2 saatten fazla bekliyor): +500 → en üstte, kırmızı parlar.
- **Yaklaşıyor** (planlanan saate 1 saatten az kaldı): yükselir, geri sayım görünür.
- **Acil** (aciliyet 4-5), **Bugün** (aciliyet 3), **Normal** (1-2) sol kenarlık rengi.
- Acil olmayan ama uzun süredir bekleyen görev de yavaş yavaş üst sıralara çıkar.
- **Önemli** rozeti: önem 4-5. **Kontrol et**: yapay zekâ güveni düşük. **İsteyen:** kişi adı.
- **Öne çıkan görev:** listenin en üstündeki görev değiştiğinde (yeni görev, tamamlama, saatin gelmesi, bekleme sırası) ekranda 3 saniye boyunca yalnız o görev büyük kart olarak görünür, altta 3 saniyelik ilerleme çizgisi vardır. Pencere gizliyse bu süre boyunca kenardan çıkar. Karta tıklarsan pencere açık kalır; `Esc` kapatır.

### Hatırlatmalar (görevlerden ayrı)
- Ana sayfada iki ekleme düğmesi vardır: **+ Görev Ekle** ve **+ Hatırlatma Ekle**. Tekrarlı işler görev değil hatırlatmadır.
- **+ Hatırlatma Ekle** formu: ne hatırlatılsın, tarih, saat, tekrar (Yok / Günlük / Haftalık / Aylık), not. Tekrarlı hatırlatma görev listesine girmez.
- Hatırlatmalar ana sayfada ayrı **Hatırlatmalar** bölmesinde saatiyle listelenir. Saati gelince kırmızı olur ve alttaki bildirimde yazar.
- **✓** → tekrarlıda bir sonraki tarihe geçer; tek seferlikte listeden kalkar (bildirimden **Geri al**). **✎** düzenle, **✕** sil (Geri al).
- Hatırlatmalar `veri/hatirlatmalar.json` dosyasında da saklanır; günlük otomatik yedekte bulunur. Görev formunda tekrar seçeneği artık yoktur; eski tekrarlı görevler çalışmaya devam eder.

### Kart işlemleri
- **✓** → tamamlandı (Tamamlananlar'dan geri alınabilir). Eski tip tekrarlı görevde bir sonraki tekrar kendiliğinden açılır.
- **→** → aşama ilerlet (Rapor Düzeltme → Rapor İletme, Revize → Rapor İletme).
- **☆ / ★** → görevi sabitle / sabitlemeyi kaldır. Sabitlenen görev hangi sıralama seçili olursa olsun listenin en üstünde kalır.
- **✕** → görevi hemen siler (onay sormaz); ekranın altındaki bildirimde **Geri al** düğmesi birkaç saniye görünür. Tüm görevleri silme, tamamlananları temizleme ve toplu silme de **Geri al** ile kurtarılabilir.
- Karta tıkla / **kalem** → düzenleme: başlık, firma, isteyen, iş tipi, aciliyet, önem (1-5), yapılacak saat, ek bilgi, not, sil (tekrar seçeneği yalnız eski tip tekrarlı görevlerde görünür). Yapay zekânın duyduğu ham metin ve belirsizlik notu burada görünür. Not değiştirilince eski notlar **Eski notlar** bölümünde tarihiyle saklanır (en fazla 10 eski not).
- Karta gelince açılan bölümde **+10 dk**, **+1 saat**, **Yarın 09:00** düğmeleri görevi hızlıca erteler.
- Karttaki **firma adına tıkla** → liste o firmaya göre süzülür; arama kutusunu boşaltınca süzgeç kalkar.
- **Not** kartta artık kısaltılmadan, tamamı görünür.
- Aynı firma ve iş tipinde açık bir görev varken yeni görev eklemeye çalışırsan (Görev Ekle ya da taslaklar) **mükerrer uyarısı** çıkar; istersen yine de ekleyebilirsin.

### Öğrenme (yapay zekâ kullanıcıdan öğrenir)
- Uygulama kendi kendine gelişir: sen görev ekledikçe firma, kişi ve iş terimleri; kartları düzelttikçe doğru alanlar (iş tipi, firma, isteyen) kaydedilir. Manuel görev düzenlemeleri de düzeltme örneği olarak öğrenilir (ses metni olmasa bile eski → yeni değer tutulur). Hepsi bu bilgisayarda `veri/ogrenme.json` dosyasında tutulur.
- Sonraki ses ve yazı analizlerinde öğrenilen firmalar ve kişiler yapay zekâ sözlüğüne eklenir; düzeltme örnekleri (duyulan cümle → doğru alan) isteme kural olarak verilir. Böylece yapay zekâ benzer konuşmalarda daha az hata yapar.
- Anahtarsız yerel analiz de öğrenilen firma ve kişi adlarını kullanır ve öğrenilen düzeltmeleri uygular: düzeltmenin duyulan cümlesi yeni metinde geçiyorsa firma/kişi/iş tipi öğrenilen doğru değerle değişir; ses metni yoksa eski değer görülen yerde yeni değer yazılır. Görev Ekle listelerinde öğrenilen firmalar ve kişiler seçenek olarak görünür.
- "belirsiz", "bilinmiyor", "yok" gibi yer tutucular kişi ya da firma adı olarak öğrenilmez; eski kayıtlarda kalmış böyle değerler okunurken temizlenir.
- Ayarlar → **Öğrenme** bölümünde öğrenilen kişi, firma, terim, düzeltme ve görev ekleme sayıları yazar. **Öğrenilenleri gör** bölümü açılınca öğrenilen kişiler, firmalar, terimler ve son düzeltme örnekleri listelenir. Her kaydın yanındaki **×** düğmesi yalnız o kaydı siler (sunucuya tek kayıt silme isteği gider). **Öğrenilenleri sıfırla** düğmesi bunların hepsini siler (görevler ve ayarlar silinmez).

### Gün devri ve veriler
- **Gün Devri** → bugün tamamlananlar ve kalanların öncelik sırasına göre metni; **Kopyala** ile panoya. Rapor her açılışta bu bilgisayara (`veri/devirler.json`) kaydedilir; **Eski gün raporları** listesinde son 60 günün raporu **Göster** ve **Kopyala** düğmeleriyle çıkar.
- **Görevler hem tarayıcıda hem `veri/gorevler.json` dosyasında tutulur.** Her değişiklikten sonra dosyaya yazılır; tarayıcı verisi kaybolsa bile uygulama açılışta görevleri dosyadan geri yükler.
- **Otomatik yedek:** Sunucu her gün ilk kayıtta `veri/yedek/gorevler-YYYY-AA-GG.json` dosyasına otomatik yedek yazar (son 14 gün saklanır). Bu yedekte görevler, ayarlar ve öğrenilenler vardır; API anahtarı yazılmaz.
- **Görünüm:** Koyu-altın tema korunur. Arka planda dönen altın-mavi ışık halesi, nefes alan ışıklar, yükselen altın ve mavi toz ile kayan ince ızgara vardır; panel gizliyken ve "Sade" seçilince arka plan hareketi durur. Başlık ve "Hatırlatmalar" yazısı parıldar, üst çubukta altın çizgi akar, düğmelerde ışık süpürmesi olur. Asistan kartı ve hatırlatma bölmesi nefes alır; kartlar hover'da ışıkla parlar, vadesi geçen hatırlatma kırmızı nabız atar. Bu efektler sistemde "hareketi azalt" açık olsa da çalışır (Pati gibi); durdurmak için Ayarlar → Görünüm → Arka plan: Sade seçilir.
- **Ayarlar** → API anahtarı, model, bağlam sözlüğü (kişiler, firmalar, iş terimleri), **personel grupları** (her satıra bir grup: `Mekanik: Murat, Erşah`), **Görünüm** (yazı boyutu Küçük/Normal/Büyük, panel genişliği 400/440/520 piksel ve arka plan: **Dinamik (ışıklı, hareketli)** ya da **Sade (sabit)** — hemen uygulanır ve hatırlanır), öğrenme özeti ve sıfırlama, JSON yedek indir / geri yükle, örnek veri yükle, tüm görevleri sil.
- **Yedek indir** artık görevlerin yanında ayarları (kişiler, firmalar, terimler, gruplar, model) ve öğrenilenleri de indirir (API anahtarı hariç). **Yedeği geri yükle** dosyayı doğrular ve kaç görev/ayar/öğrenilen kaydın üzerine yazılacağını sorar; onaylamadan hiçbir şey değişmez, sonrasında **Geri al** ile eski listeye dönülebilir.

### Sürüm 1.7.0
- PowerShell betikleri kaldırıldı: başlatma, kurulum, kaldırma, durdurma ve pencere izleyicisi artık Node.js (`.mjs`) ve küçük derlenmiş `.exe` dosyalarıyla çalışır (`pencere.cs` → `pencere.exe`, `kisayol.cs` → `kisayol.exe`). Antivirüslerin gizli PowerShell ve kendini güncelleme uyarıları önlenir.
- Pencere izleyicisi aynı özellikleri korur: çerçevesiz pencere, ekran kenarına yapışma, fareyle açılıp kapanma, saydamlık, her zaman üstte kalma, görev çubuğunda görünmeme.
- Otomatik indirme kaldırıldı: uygulama artık yalnızca sürüm denetimi yapar; yeni sürümü **İndir** düğmesiyle tarayıcıda zip olarak indirip **Kur.cmd** ile kurarsın (`Guncelle.cmd` kaldırıldı). Sunucu ucu: `GET /api/guncelleme`.
- Kurulum eski sürümden kalan `.ps1` dosyalarını ve `Guncelle.cmd` dosyasını temizler.

### Sürüm 1.6.0
- GitHub'a yükleme, kurulum (**Kur.cmd**, **Kaldir.cmd**) ve otomatik güncelleme eklendi.

### Sürüm 1.5.0
- Şaşalı ve hareketli görünüm: dönen ışık halesi, parıldayan başlık, yükselen toz, akan üst çizgi, nefes alan düğmeler, kartlarda ışık geçişi, hatırlatmada kırmızı nabız. Arka plan hareketi "Sade" seçilince durur.

### Sürüm 1.4.0
- Görev Ekle paneli bölündü: ana sayfada **+ Görev Ekle** ve **+ Hatırlatma Ekle** düğmeleri var. Tekrar seçeneği görev formundan kaldırıldı; tekrarlı ve tek seferlik hatırlatmalar ayrı **Hatırlatmalar** bölmesinde tutulur (`veri/hatirlatmalar.json`, günlük yedekte).

### Sürüm 1.3.0
- Görünüm yenilemesi: dinamik ışıklı arka plan (varsayılan), yapışkan üst çubuk, cam yüzeyler, kart hareketleri ve Ayarlar → Görünüm'de **Arka plan** seçimi (Dinamik / Sade).

### Klavye kısayolları
| Kısayol | İş |
|---|---|
| `N` | Görev Ekle penceresini açar (yazı kutusundayken çalışmaz). |
| `/` | Arama kutusuna gider. |
| `T` | Tamamlananlar sayfasını açar. |
| `D` | Gün Devri sayfasını açar. |
| `B` | Toplu seçimi açar / kapatır. |
| `Alt+1` / `Alt+2` / `Alt+3` | Çok acil / Bugün / Normal. Görev Ekle penceresi kapalıysa pencereyi bu öncelikle açar. |
| `Ctrl+Shift+V` | Son firmayı seçer; pencere kapalıysa Görev Ekle'yi son firmayla açar. |
| `Enter` | Görev Ekle penceresinde formu kaydeder; yeni firma ya da kişi kutusunda ekler. |
| `Esc` | Açık pencereyi (öne çıkan görev, düzenleme, ekleme, ayarlar) kapatır. |

## Yapay zekâ nasıl çalışıyor?
- İstem `server.mjs` içinde: sekreter rolü, kişi/firma/terim sözlüğü, anlık tarih-saat ve katı JSON şeması (başlık, iş tipi, firma, isteyen, aciliyet, önem, süre ipucu, saat, ek alan, güven, belirsiz).
- Ses kaydı (webm/opus) + canlı metin birlikte gönderilir; model sesi dinler, metni ipucu olarak kullanır. Yanıt `responseMimeType: application/json` ile istenir, sunucu alanları kırpar ve doğrular.
- "Saat 3'te" gibi ifadeler iş saatine göre 15:00 kabul edilir; geçmişte kalan ya da "yarın" denilen saat yarına atılır.
- İnternet/servis hatasında metin varsa yerel analiz devreye girer, kullanıcıya nedeni bildirilir.

## Dosyalar
| Dosya | Ne yapar |
|---|---|
| `Baslat.cmd` / `baslat.mjs` | Sunucuyu (gerekirse) açar, uygulamayı Edge uygulama penceresinde açar |
| `Kur.cmd` / `kur.mjs` | Kurulum: uygulamayı `%LOCALAPPDATA%\SultaninAjandasi` klasörüne kopyalar, masaüstü ve başlat menüsü kısayolunu oluşturur, başlatır |
| `Kaldir.cmd` / `kaldir.mjs` | Kaldırma: uygulamayı kapatır, kısayolları siler, istenirse klasörü kaldırır |
| `index.html`, `style.css` | Arayüz: panel, bileşenler, Pati katmanı ve stilleri, yapay zekâ rozeti, hafif saydam panel |
| `Durdur.cmd` / `durdur.mjs` | 5280 portundaki sunucuyu kapatır |
| `pencere.cs` / `pencere.exe` | Arka planda çalışan pencere izleyicisi (C#, .NET): çerçeveyi kaldırır, sol/sağ kenara yapıştırır, fareyle açılıp kapanırken kaydırır, her zaman üstte tutar. Derleme: `csc.exe /nologo /target:winexe /out:pencere.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll pencere.cs` |
| `kisayol.cs` / `kisayol.exe` | Kurulumun masaüstü ve başlat menüsü kısayolunu (.lnk) oluşturan küçük araç |
| `arac.mjs` | Betiklerin ortak yardımcıları: port, sunucu/izleyici kapatma, kısayol klasörleri, simge yolu |
| `server.mjs` | Yerel sunucu: statik dosyalar + `/api/ayarlar` + `/api/analiz` + `/api/ogren` + `/api/gorevler` + `/api/devir` + `/api/pencere` + `/api/kapat` |
| `pati/` | Pati'nin kareleri: 54 WebP (`pati-<eylem>-<0..N>.webp`; Mimi, MIT) ve `LISANS.txt` (atıf, kaynak adres, değişiklik notu) |
| `logic.js` | Saf mantık: skor/sıralama, geri sayım, şablonlar, aşama ilerletme, yerel analiz, devir metni |
| `app.js` | Arayüz, kayıt, Görev Ekle penceresi, öne çıkan görev, mikrofon, API çağrıları, yedek |
| `tests/logic.test.mjs` | Mantık testleri |
| `veri/` | Çalışırken oluşur: `ayarlar.json` (anahtar), `ogrenme.json` (öğrenilenler), `gorevler.json` (görevler), `devirler.json` (gün devri geçmişi), `yedek/` (günlük otomatik yedekler, son 14 gün), `profil/` (Edge profili), `sunucu.log` |

## Doğrulama
- Sürüm 1.7.0: PowerShell betikleri kaldırıldı; `pencere.exe` (C#, kaynak `pencere.cs`) gerçek Edge penceresiyle denendi: pencere bulundu, `aciliyor`/`kapaniyor` kaydırması ve `veri/pencere-durum.json` (`bulundu:true`, `acik:false`) çalıştı; süreç listesinde yalnız `node` ve `pencere` vardı, PowerShell yoktu. `kur.mjs` geçici klasöre kurulumu (22 dosya/klasör, `veri` hariç), `kisayol.exe` .lnk oluşturmayı, `kaldir.mjs` gecikmeli klasör silmeyi, `arac.mjs` çalışan sunucuyu bulmayı denedi. `/api/guncelleme` artık yalnızca `GET` döndürür (`repo`, `dal` alanlarıyla).
- `node tests/logic.test.mjs` → 165 kontrol geçti (skor/sıralama, panik ve saat kuralları, saat ayrıştırma, şablonlar, aşama ilerletme, yapay zekâ sonucu doğrulama, yerel analiz, öğrenme temizliği, düzeltme uygulama, arama/filtre, devir metni, örnek veri; yeni: sabitleme, sıralama seçimi, Sabit ve Saati gelen filtreleri, hızlı erteleme, tekrarlayan görev, mükerrer bulma, not geçmişi, kaçırılan uyarı listesi, yedek doğrulama).
- Sürüm 1.2.0 duman testi geçici kopyada sunucu + başsız Edge (CDP) ile denendi (53/53): görev ekleme + günlük tekrar; mükerrer uyarısında onay hayır → eklenmedi; sabitleme; 10 dk erteleme; silme → bildirimden **Geri al**; firmaya tıklayıp süzme; sıralama seçimi; toplu seçim (kart tıklama, Tümünü Seç, çubuk); geçmiş saate düzenleme → uyarı çubuğu → **Gördüm**; tekrarlayan görevi tamamlayınca yeni tekrarın açılması; Tamamlananlar'da düzenle/sil/temizle düğmeleri; Ayarlar'da personel grupları düzenlenip kaydedilmesi, yazı boyutu ve panel genişliğinin anında uygulanması; öğrenilen tek firmayı × ile silme; Gün Devri'nin kaydedilmesi ve eski raporun gösterilmesi; `N`, `B`, `Esc` kısayolları; `veri/gorevler.json` dosyasına yazma, `veri/yedek/gorevler-*.json` otomatik yedeği (ayarlar + öğrenme var, apiKey yok); localStorage boşken görevlerin dosyadan geri yüklenmesi; sayfada JS hatası yok.
- Yeni öğrenme, ses taslakları, arama/filtre ve Görev Ekle geliştirmeleri geçici proje kopyasında sunucu + başsız Edge (CDP) ile denendi (50/50): eski hatalı "belirsiz" kişi okunurken temizlendi; ses metni olmayan manuel düzeltme eski → yeni olarak öğrenildi; firma/kişi/terim öğrenildi; yeni kişi kutusu kişiyi seçti ve öğrendi; arama, boş sonuç ve filtre çipleri çalıştı; yazı analizi doğrudan eklemek yerine **Görev Taslakları** penceresini açtı, firma düzenlenip seçilen taslak eklendi, firmasız zorunlu taslak eklenmedi, **Vazgeç** hiçbir şey eklemedi; Ayarlar → **Öğrenilenleri gör** kişi/firma/terim/düzeltmeleri gösterdi. Bu testten sonra eklenen Ek bilgi seçenekleri, taslak tip etiketi güncellemesi, Seçimi Kaldır düğmesi ve taslak ek bilgi kutusu da aynı yöntemle ayrıca denendi (24/24).
- Sunucu: `/api/ayarlar` GET/POST, anahtarsız `/api/analiz` → `ANAHTAR_YOK`, `/api/pencere`, statik dosyalar, `/veri/...` → 403.
- Başsız Edge + CDP ile arayüz kontrolleri: ana ekranda form yok; tek ekranlık Görev Ekle formu (iş tipi, kim istedi, firma, aciliyet, zaman, Görevi Ekle) tek bakışta görünüyor; firma zorunlu uyarısı, `Enter` ile kaydetme, son firma düğmesi, kişi ve zaman seçenekleri; görev ekleme; en üste çıkan görevde 3 saniyelik öne çıkma; sıraya girmeyen görevde öne çıkma olmaması; tamamlanınca yeni üst görevin öne çıkması. Ekran görüntüleriyle düzen kontrol edildi.
- `pencere.ps1` gerçek Edge penceresiyle denendi: çerçeve kaldırıldı (`style=0x96000000`, `ex=0x88`; başlık çubuğu yok, görev çubuğunda yok), pencere bolgesiyle Edge'nin görünmez 7 piksel yan kenarlığı kırpıldı. Sol gizliyken ekranda yalnız 4 piksel iz kalıyor (x=-443, görünen içerik x=0..4; piksel örneği: koyu zemin + altın çizgi), sağ gizliyken x=1909 (görünen x=1916..1920). Sol açık x=-7 (içerik x=0..440), sağ açık x=1473 (içerik x=1480..1920); çalışma alanı 1920×1040. Açılma/kapanma kayması izleyici günlüğünde `aciliyor` / `kapaniyor` olarak görüldü (230 ms açılış, 190 ms kapanış).
- widget-js/widgets tasarım dili (shadcn koyu tema) uygulandı; başsız Edge + CDP ile örnek verilerle ana ekran, Görev Ekle ve Ayarlar ekran görüntüleri alınıp düzen kontrol edildi (nötr koyu yüzey, ince saydam kenarlık, 10–14 px köşe, açık birincil düğme, altın yalnız seçili/uyarı ve marka çizgisinde; saydamlık ve blur sürüyor).
- Başsız CDP fare olayıyla: ince ize gelince panel açılıyor (gövde sınıfı `gizli` kalkıyor, pencere kayıyor), `mouseleave` sonrası panel geri çekiliyor. Sağ kenara geçiş, sağ kenardan açılma/kapanma ve gizliyken yeni görevde 3 saniyelik öne çıkma (panel açılıyor, görev kartı görünüyor, süre bitince kapanıyor) denendi; ekran görüntüleriyle çerçevesiz görünüm, altın iç çizgi ve yerleşim kontrol edildi.
- Tek ekranlı Görev Ekle formu başsız Edge + CDP ile denendi: açılınca firma kutusuna odaklanıyor; firma boşken zorunlu tipte kırmızı uyarı veriyor; firma yazıp `Enter`'a basınca görev listeye giriyor; iş tipi, kişi, aciliyet, zaman değişince form korunuyor; **Son firma** dolduruyor.
- Öğrenme uçları denendi: görev ekleyince firma/kişi `veri/ogrenme.json`'a öğrenildi; düzeltme gönderimi düzeltme örneklerini ekledi (`duzeltmeSayisi: 2`); `temizle: true` tüm öğrenilenleri sıfırladı. Panel hafif saydam: `pencere.json` içinde `saydamlik: 242` (açık) / `235` (gizli iz) gönderilir; açılır pencerenin zemini `rgba(18,18,21,0.90)` + `blur(16px)`, öne çıkan görev kartı `rgba(23,23,26,0.92)` + `blur(14px)` ölçüldü.
- Pati (Mimi, 9 hareket / 54 WebP kare) başsız Edge + CDP ile denendi (ana test 31/32 geçti, 1 bilgi notu; kovalama testi 7/7): `.webp` kareleri `image/webp` olarak 200 döndü (54/54) ve tüm karelerde görsel içerik doğrulandı (boş kare yok); eski Bambi dosyaları kalktı; kedi kutusu 104×104, katman 420×888, Mimi karesi 192×208 doğal boyda, ekranda 68×74 ve `image-rendering: auto`. Fare panel dışındayken kendi kendine gezdi (gez, otur, bakim, loaf, curled, surtun; 50–603 farklı konum, 173–484 piksel mesafe); düğmeye 2–5 piksel yakınlıkta durup `pet` (el sallama) karesiyle sürtündü ve hiçbir düğmeyi kapatmadı (`kapatilan: []`); dinlenme çeşitleri (review + karpuz/balık/çalışma) ve uyku döngüsü yat → uyu (Zzz = 1, `sleep` karesi) → uyan (ters `sleep` kareleri) işledi; yürürken tıklama alanı `pointer-events: none`, dinlenirken `auto` ölçüldü. Fare kediye değince hemen `surtun`, `pet` karesi, "Mır mır…" yazısı ve kalpler çıktı; kediye tıklayınca `sevinc`, `joy` karesi, "Miyav!" balonu; sevinç bitince sakinleşti; dinliyor → `idle`, düşünüyor → `review`, mutlu → `joy` kareleri; düğmeye tıklayınca `kucuk-tepki` ve Görev Ekle açıldı; kedi panel sınırları içinde kaldı. Ekran görüntüleriyle yürüme, düğmeye sürtünme, uyku, fareyle sürtünme, miyav, asistan durumları ve açık form kontrol edildi; kedi küçük ve görüşü engellemiyor, formun arkasında kalıyor.
- Nadir fare kovalama ayrı testte denendi (7/7): fare panel içinde sabitken ilk kovalama 21,3 saniye sonra başladı; 1 kez `gel` görüldü, 2,8 saniye sürdü, kedi fareye yaklaştı (472 → 127 piksel), yürüme karesi oynadı; sürenin %9'u kovalamayla geçti. Kovalama bitince kedi düğmeyi kapatmadan (engel örneği 0) başka hedefe gitti.
- **Denenmeyenler:** Mimi'nin gerçek panel penceresinde gözle incelenmesi (başsız Edge + CDP ve ekran görüntüleriyle denendi, gerçek pencerede fareyle sürtünme/tıklama ve görünüm gözle kontrol edilmedi); fareyle düğme sürtünmesinin gerçek kullanımda uzun süreli gözlemi; gerçek fiziksel fareyle kenara gidip yarım saniye bekleme, hızlı geçişte açılmama ve 1,5 saniyelik soğuma (bekleme/soğuma mantığı kod incelemesiyle doğrulandı, kullanıcı faresiyle gözle bakılmadı); gerçek Edge penceresinde opak görünümün gözle kontrolü (alfa 255 gönderiliyor); gerçek mikrofonla ses kaydı ve Gemini anahtarıyla canlı ses analizi.
- Yeni Görev Ekle formu başsız Edge + CDP ile denendi (23 kontrol): formda açılır liste yok; 9 iş tipi, 11 kişi (Mekanik/Elektrik/Patronlar/Diğer), 8 zaman ve 4 aciliyet düğmesi tıklamayla seçiliyor; kişiye tekrar tıklamak seçimi kaldırıyor; not yazılıp seçim değişince korunuyor; not, kişi, zaman ve aciliyetle görev kaydediliyor; asistan kartı, “Yapay Zekâ Asistanı · Pati” rozeti ve “Görev eklendi!” balonu görünüyor; maskot bir süre sonra hazır durumuna dönüyor. Ekran görüntüleriyle form, ana ekran ve maskot kontrol edildi.

## Bilinen sınırlar
- Ses tarayıcıdan alınır; hoparlör kaydı parazitliyse model yine de zorlanabilir. En temiz sonuç için telefonu mikrofonun yanına koy ya da kulaklık kullan.
- Ses kaydı diske yazılmaz; yalnızca analiz için gönderilir. Görevler ve ham duyulan metin bu bilgisayarda saklanır.
- Aynı anda tek kayıt/analiz yapılır, kayıt en fazla 10 dakikadır.
- Uyarılar sesli değildir ve Windows bildirimi göndermez; saati gelen görevler panel içindeki uyarı çubuğu, kırmızı kart ve 3 saniyelik öne çıkan kartla gösterilir.
- Yerel analiz kural tabanlıdır: basit cümlelerde iyi, çok parazitli ya da dolaylı anlatımlarda yapay zekâ kadar iyi değildir.
- Pencere denetimi `pencere.exe` izleyicisine dayanır; Edge her açıldığında izleyicinin çalışıyor olması gerekir. `Baslat.cmd` bunu kendiliğinden başlatır. Pencere açıkken sunucu kapansa bile panel çalışmaya devam eder; `Durdur.cmd` sunucuyu kapatır, paneli kapatmak için Ayarlar → Uygulamayı kapat kullan.
- Tek pencere/tek kullanıcı içindir; cihazlar arası eşitleme yoktur (JSON yedekle taşınabilir).
