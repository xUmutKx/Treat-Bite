// Two interface languages. Each line: Turkish|English. Source strings may be in either language.
import {cfg} from './store.js';
const D=`Envanter|Inventory
Konuş|Talk
Tokat|Slap
Diz|Knee
Tekme|Kick
Aç|Open
Kapat|Close
Hepsini al|Take everything
Dinlen|Rest
Otur|Sit
İç|Drink
Ye|Eat
İçeri gir|Go in
Yukarı çık|Go up
Oyun tuşları|Game buttons
Burada şu an bir şey yok.|Nothing here right now.
Aşağı in|Go down
Al|Take
Giy|Wear
Çıkar|Take off
Bırak|Drop
Kullan|Use
Bak|Look at
Oyunun menüsü|Game menu
Başka|Other
Yıkan|Wash
Üstünde bir şey yok.|You carry nothing.
Görünüşün|Your figure
Görsellerin küçük kopyaları|Small copies of the pictures
Odalar, mobilyalar ve kişiler 200 pikselde tek zip; bütün oyun yerine birkaç megabayt|Rooms, furniture and people at 200 pixels in one zip, a few megabytes instead of the whole game
Kaldığın yerden devam ediyor|Continuing where you left off
Otomatik kayıt|Autosave
Devam et|Continue
Uygulamaya kopyala|Copy into the app
Kopyalanıyor, oyun böyle daha hızlı açılır|Copying, this makes the game faster
Tamamlandı|Done
Oyunu sil|Delete game
Silindi|Deleted
Abone anahtarını şimdi gir|Enter the subscriber key now
Önce ana ekranda Özelleştir altına anahtarını yaz|Write your key under Customize on the home screen first
7 rakam|7 digits
Geliştirici modu açık|Developer mode is on
Geliştirici modu kapalı|Developer mode is off
.gblorb veya .ulx dosyası seç|Choose a .gblorb or .ulx file
Kayıtlar|Saves
Kaydet ve yükle|Save and load
Şimdi kaydet|Save now
Henüz kayıt yok.|No saves yet.
Kayıt dosyası ekle|Add save files
Üstüne yaz|Overwrite
Yükle|Load
Bugün|Today
Yüklendi|Loaded
Not|Note
Diğer|More
Dışa aktar|Export
Kaydı sil|Delete save
Oyun yanıt vermedi. Kendi menüsünden dene|The game did not answer. Try it from its own menu
Oyun komut kabul edince yüklenecek|It loads as soon as the game accepts commands
Anahtar dolduruldu|Key filled in
Özelleştir|Customize
Kapak görseli|Cover picture
Özgün kapak|Original cover
Ad|Name
Abone anahtarı|Subscriber key
Oyun her sorduğunda senin yerine yazılır. Bu cihazda kalır.|Typed in for you whenever the game asks for it. Stays on this device.
Aranacak soru|Question to look for
Otomatik|Automatic
Yalnız anahtar kendiliğinden dolmazsa: sorudan birkaç kelime|Only if the key is not filled in by itself: a few words from the question
Anahtarı göster|Show key
Kilitle|Lock
Adı ve resmi kapanır, açmak için PIN gerekir|Name and picture are covered, opening needs the PIN
Gizle|Hide
Hiçbir listede görünmez. Ayarlar › Gizli oyunlar geri getirir|Not shown in any list. Settings › Hidden games brings it back
Gizlendi. Ayarlar › Gizli oyunlar içinde|Hidden. Find it in Settings › Hidden games
Gizli oyunlar|Hidden games
Gizlediğin oyunları gösterir, PIN ister|Shows the games you hid, needs the PIN
Gizli oyunlar görünüyor|Hidden games are shown
Yeniden gizle|Hide again
Göster|Show
Kilitli ve gizli oyunlar için|For locked and hidden games
Ayarla|Set
Değiştir|Change
PIN kaydedildi|PIN saved
Kilitli|Locked
PIN girmek için dokun|Tap to enter the PIN
Yeni PIN|New PIN
En az 4 rakam. Unutursan geri getirilemez.|At least 4 digits. It cannot be recovered if you forget it.
En az 4 rakam|At least 4 digits
PIN tekrar|PIN again
PIN’ler aynı değil|The PINs do not match
PIN gir|Enter PIN
Yanlış PIN|Wrong PIN
Çok fazla deneme, biraz bekle|Too many tries, wait a little
Ad veya numara|Name or number
Harita ve odalar|Map and rooms
Sahneler|Scenes
Düğmeler ve simgeler|Buttons and icons
Kıyafetler|Clothing
Mobilya ve eşya|Furniture and objects
Kişiler ve geri kalanlar|People and the rest
Bu resimde ne var?|What is in this picture?
Görsel listesi|Picture list
Her görselin numarası ve adı, metin dosyası olarak|Number and name of every picture as a text file
Resim gören yapay zekâ için sayfalar|Sheets for an AI that sees pictures
Adı olmayan görseller için numaralı sayfalar ve prompt|Numbered contact sheets with a prompt, for pictures without a name
Görsel adlarını yükle|Load picture names
Şöyle satırlar içeren metin dosyası: 345: pembe duvar, kuzeyi açık|A text file with lines like 345: pink wall, open to the north
Harita karoları için prompt|Prompt for map tiles
Görsel çizen yapay zekâ için: bu oyunun katmanlı zemin ve duvarları|For an image AI: floors and walls in the layers this game uses
Odayı düzenle|Arrange the room
Taşımak için sürükle, değiştirmek için dokun|Drag things to move them, tap one to change it
Zemin resmi|Floor picture
Duvar resmi|Wall picture
Bitti|Done
Ayakta|Stands
Dolgun|Solid
Yerde|On the floor
Duvarda|On the wall
Gizli|Hidden
Küçült|Smaller
Büyüt|Bigger
Resim|Picture
Sıfırla|Reset
Burada zaten seçtiğin bir resim var.|You already chose a picture here.
Kaldır|Remove it
3B görünüm|3D view
3B görünüm, oyun haritasını gösterince açılır|The 3D view appears once the game shows its map
Bu cihazda 3B görünüm yok|3D view is not available on this device
Sola dön|Turn left
Sağa dön|Turn right
İleri|Forward
Küçük veya tam görünüm|Small or full view
Haritaya dön|Back to the map
Satır aralığı|Line spacing
Kalın yazı|Bold text
Nereye kaydedileceğini sor|Ask where to save
Kapalıyken dosyalar doğrudan Download/Treat-Bite klasörüne gider|When off, files go straight to Download/Treat-Bite
Yapay zekâ istemi|Prompt for an AI
İlk satırları kendi fikrinle değiştir, istediğin yapay zekâya yapıştır, sonra verdiği zip, json veya txt dosyasını al.|Change the first lines to your idea, copy it into any AI, then import the zip, json or txt it gives you.
Dosya olarak kaydet|Save as file
Ek paketler|Add-on packs
Kendi hikâyesi, karakterleri ve mini oyunları olan ek yerler. Oyunun üstünde açılır, ilerlemesi ayrıdır, oyun dosyası değişmez.|Extra places with their own story, characters and mini-games. They open over the game and keep their own progress; the game file is not changed.
Paket al|Import pack
Yeni paket|New pack
Paket adı|Pack name
Paketi düzenle|Edit pack
Paketi sil|Delete pack
Oyuna dön|Back to the game
Sahne resmi|Scene picture
Paketi baştan başlat|Start this pack over
Baştan başlat|Start over
Bu paketteki ilerleme silinir. Asıl oyuna dokunulmaz.|Progress in this pack is cleared. The main game is not touched.
Görsel üreticin için istem:|Prompt for your image generator:
İstemi kopyala|Copy prompt
Kopyalandı|Copied
Resim seç|Choose picture
Resmi kaldır|Remove picture
Evet|Yes
Hayır|No
Dur|Stop
Çevir|Spin
Sirk|Fairground
Gece Yarısı Lunaparkı ekini açar|Opens the Midnight Fairground add-on
Oyunlarda ara|Search games
Projelerde ara|Search projects
Dosyalarda ara|Search files
Oyunlar|Games
Projeler|Projects
Dosyalar|Files
Ayarlar|Settings
Oyun ekle|Add game
Proje ekle|Add project
Oyununu ekle|Add your game
.gblorb veya .ulx dosyanı seç. 1 GB ve üstü dosyalar belleğe yüklenmez, parça parça okunur.|Choose a .gblorb or .ulx file. Files over 1 GB are read piece by piece instead of being loaded into memory.
Dosya seç|Choose file
Oyna|Play
Düzenle|Edit
Kopyalanan oyun uygulamanın gizli klasöründe durur, galeride ve dosya yöneticisinde görünmez.|A copied game stays in the app’s private folder. The gallery and file managers cannot see it.
Uygulamaya kopyala|Copy into the app
Özgün dosyayı sonra silebilirsin|You can delete the original afterwards
Olduğu yerden oku|Read from where it is
Ek yer kaplamaz, dosyayı taşırsan açılmaz|Takes no extra space, stops working if you move the file
Oyun ekleniyor|Adding game
Dosya açılamadı|Could not open the file
Kendi oyununu yap|Make your own game
Inform 7 projesini burada yaz, görsel ekle, internetsiz derle ve hemen oyna. Kaynak zip’i de açılır.|Write an Inform 7 project here, add pictures, compile offline and play at once. Source zips open too.
Yeni proje|New project
Zip aç|Open zip
Boş bir Inform 7 oyunu|An empty Inform 7 game
GitHub’dan indirdiğin kaynak dahil|Including source downloaded from GitHub
Projenin adı|Project name
Yeni Oyun|New game
Zip açılıyor|Opening zip
Kayıtlar ve oyun verileri yalnız bu uygulamanın içinde durur.|Saves and game data stay inside this app only.
Henüz oyun yok.|No games yet.
Kayıt ekle|Add save file
Hepsini yedekle|Back up all
Dışa aktar|Export
Yeniden adlandır|Rename
Yeni ad|New name
Sil|Delete
Dosyayı sil|Delete file
Yazı boyutu|Text size
Oyun metni|Game text
Tırnaklı yazı tipi|Serif font
Kitap gibi okumak için|Reads like a book
Oyunun yazı renkleri|Game text colours
Koyu renkler siyah üstünde okunacak kadar açılır|Dark colours are lightened until they are readable
Türkçe harfleri düzelt|Fix Turkish letters
Komuttaki ı, ş, ğ gibi harfler i, s, g olarak gider|Letters such as ı, ş, ğ are sent as i, s, g
Görsel önbelleği|Image cache
Az RAM’li telefonda düşür|Lower it on phones with little memory
Gizli ekran|Private screen
Ekran görüntüsünü ve son uygulamalardaki önizlemeyi kapatır|Blocks screenshots and the preview in recent apps
Dil|Language
Tema|Theme
Vurgu rengi|Accent colour
Oyun ve uygulama görünümü|Look of the app and the player
Düğmeler, seçimler|Buttons and selections
Klavye|Keyboard
Uygulamanınki ekranda yüzer, Android’inki kendi klavyendir|The built-in one floats, the Android one is your own keyboard
Uygulama klavyesi|Built-in, floating
Android klavyem|My Android keyboard
Klavye dili|Keyboard layout
Türkçe Q|Turkish Q
AMOLED siyah|AMOLED black
Koyu gri|Dark grey
Açık|Light
Tamam|OK
Vazgeç|Cancel
Hazırlanıyor…|Preparing…
Geri|Back
Görseller|Images
Metinler|Text
Araçlar|Tools
Görsel numarası|Image number
Süzgeç|Filter
Hepsi|All
Değişenler|Changed
Büyükten küçüğe|Largest first
Yeni görsel ekle|Add image
Toplu değiştir|Replace many
Bu dosya görsel olarak açılamadı|This file could not be opened as an image
Değiştir|Replace
Kaydet|Save
Boyut farklı|Different size
Ölçüye sığdır|Fit to size
Özgüne dön|Restore original
Dosya adlarında görsel numarası olmalı: 12.png, gorsel-345.jpg gibi. Zip de olur.|File names must contain the image number, like 12.png or image-345.jpg. A zip works too.
Dosyaları seç|Choose files
Oyun metninde ara|Search the game text
Ara|Search
Metinler çözülüyor…|Decoding text…
Daha fazla|Show more
Yalnız değiştirdiklerim|Only my changes
Metni düzenle|Edit text
İstediğin kadar uzatabilirsin. Değişken kısımlar (isim, renk) ayrı parçalardır.|It can be as long as you like. Variable parts (names, colours) are separate pieces.
Kaydedildi. Oyunu yeniden açınca görünür|Saved. Reopen the game to see it
Yol veya numara ara|Search path or number
Metinler işleniyor…|Processing text…
Dosya hazırlanıyor|Preparing file
Yazılıyor…|Writing…
Değişikliklerle dışa aktar|Export with changes
Yeni bir .gblorb üretir|Makes a new .gblorb
Küçülterek dışa aktar|Export smaller
Saydam olmayan görselleri JPEG yapar, ölçüler aynı kalır. Büyük oyunda uzun sürer|Turns opaque images into JPEG at the same size. Slow for big games
Resimsiz dışa aktar|Export without images
Yalnız oyunun kodu ve metni kalır. Birine gönderip düzelttirmek için|Keeps only code and text, for sending to someone who fixes it
Hikâye dosyasını değiştir|Replace the story file
Düzeltilmiş .ulx veya resimsiz .gblorb seç, resimler bu oyundan gelir|Choose a fixed .ulx or image-free .gblorb. Images come from this game
Metin düzenlemeleri|Text edits
Metin değişikliklerin eski dosyanın adreslerine bağlı, yeni hikâyede silinir.|Your text edits belong to the old file and are removed with the new story.
Hikâye değişti, resimler korundu|Story replaced, images kept
Özgün hikâyeye dön|Go back to the original story
Değiştirdiğin hikâye dosyası kaldırılır|Removes the story file you put in
Adını değiştir|Rename
Oyunun adı|Game title
Tüm değişiklikleri geri al|Undo all changes
Özgün görseller ve metinler geri gelir|Brings back the original images and text
Değişiklikleri geri al|Undo changes
Bütün görsel ve metin düzenlemelerin silinir.|All your image and text edits are deleted.
Geri al|Undo
Oyunu sil|Delete game
Kayıtların da silinir|Your saves are deleted too
Proje menüsü|Project menu
Derle|Build
Dosya adı veya içerikte ara|Search names and contents
Yeni dosya|New file
Dosya ekle|Add file
Görsel ekle|Add image
Üst klasör|Parent folder
Aranıyor…|Searching…
Sonuç yok.|No results.
ad eşleşti|name match
Yeni yol|New path
Taşı veya adlandır|Move or rename
Değişti|Replaced
kayıtlı|saved
Dosya menüsü|File menu
Dosya yolu|File path
klasor/dosya.i7x|folder/file.i7x
Bu adda dosya var|A file with this name exists
Projede story.ni yok|This project has no story.ni
Zip olarak dışa aktar|Export as zip
Resim paketi (zip)|Picture pack (zip)
Her resim kendi adıyla, klasörlere ayrılmış. Büyük oyunlarda birkaç zip çıkar|Every picture as a file named after it, sorted into folders. Large games come in several zips
Resim paketi yükle|Load a picture pack
Resimler ada göre eşleşir; başka oyunun paketi ortak olanları doldurur|Matches pictures by name, so a pack from another game fills the ones both games share
Hangi resimler?|Which pictures?
Yalnız eksikler|Only missing ones
Eşleşen hepsini değiştir|Replace every match
Zip hazırlanıyor|Preparing zip
Projeyi yeniden adlandır|Rename project
Proje adı|Project name
Projeyi sil|Delete project
Derleniyor|Building
Dosyalar hazırlanıyor…|Preparing files…
Derleyici yükleniyor…|Loading the compiler…
Paketleniyor…|Packaging…
Derleyici açılamadı|The compiler did not start
Derlenemedi|Build failed
Inform 7 kaynakta hata buldu|Inform 7 found a problem in the source
Inform 6 hata verdi|Inform 6 reported an error
Bazı eklenti dosyaları projede yok. Kaynağın herkese açık sürümünden çıkarılmış olabilir.|Some extension files are missing. They may have been left out of the public version of this source.
Günlük boş|The log is empty
Günlüğü kaydet|Save log
Dosya aç|Open file
Dosya kaydet|Save file
Dosya adı|File name
Üzerine yaz|Overwrite
Yaz|Overwrite
Kayıt yok.|No saves.
Bu dosya .gblorb / .ulx değil|This is not a .gblorb or .ulx file
Dosyada oyun (Exec) bulunamadı|No game found inside this file
Tarayıcının depolama alanı yetmedi|The browser ran out of storage
Oyun dosyası bu cihazda bulunamadı, tekrar ekle|The game file is not on this device any more, add it again
Oyun dosyası okunamadı|Could not read the game file
Geçerli bir zip değil|Not a valid zip
Şifreli zip açılamaz|Encrypted zips cannot be opened
Zip boş|The zip is empty
Bu bir Glulx oyunu değil|This is not a Glulx game
Yığın taştı (sonsuz özyineleme)|Stack overflow (endless recursion)
Oyundan çık|Leave game
Son komutu geri al|Undo last command
Düzeni değiştir|Change layout
Tam ekran|Full screen
Tam ekrandan çık|Leave full screen
Menü|Menu
Panel boyutu|Resize panels
Komut yaz|Type a command
Komut|Command
Yön tuşları|Direction pad
Gönder|Send
Devam|Continue
Metni göster|Show text
Oyun ve metin|Game and text
Yalnız oyun|Game only
Yalnız metin|Text only
Bekle|Wait
Bak|Look
Yukarı|Up
Aşağı|Down
Sol|Left
Sağ|Right
İçeri|Inside
Dışarı|Outside
Kuzey|North
Güney|South
Doğu|East
Batı|West
Kuzeybatı|North-west
Kuzeydoğu|North-east
Güneybatı|South-west
Güneydoğu|South-east
Düğmeler ve komutlar|Buttons and commands
Sonu … olan komutlar kutuya yazılır, devamını sen tamamlarsın. Düzenlemek için düğmeye basılı tut.|Commands ending with … are typed into the box, you finish them. Hold a button to edit it.
Yönler|Directions
Düğmeleri düzenle|Edit buttons
Geçmiş|Transcript
Henüz metin yok.|No text yet.
Görünüm|Display
Android klavyesini kullan|Use the Android keyboard
Uygulama klavyesini kullan|Use the built-in keyboard
Ekranı döndür|Rotate the screen
Motor bilgisi|Engine info
Oyunu baştan başlat|Restart the game
Oyun yeniden açılır. Kayıt dosyaların silinmez.|The game opens again. Your save files stay.
Yeniden başlat|Restart
Düzen|Layout
Oyun tuvali|Game canvas
Geniş|Wide
Uzun|Tall
Büyük harita|Large map
Oyunun kendi arayüzünü çizdiği şekil|Shape the game draws its own interface in
Oyunun panelleri siyah|Black game panels
Oyunun arayüzündeki koyu griler tam siyah olur|Dark grey in the game’s own interface becomes pure black
Düğme çubuğu|Button bar
Alt çubuk|Bottom bar
Gizli|Hidden
Düğme boyutu|Button size
Küçük|Small
Orta|Medium
Büyük|Large
Düğme yazıları|Button labels
Panel boyutlarını sıfırla|Reset panel sizes
Oyun durdu|The game stopped
Kapat|Close
Yeniden oyna|Play again
Motor başlatılamadı|Engine failed to start
Geri alınacak komut yok|Nothing to undo
Ekran düzeni değişti, buradan öteye geri alınamıyor|The screen layout changed, cannot undo past this point
Bir düğmeye dokunup simgesini, adını veya komutunu değiştir. Bunlar yalnız bu oyuna ait.|Tap a button to change its icon, label or command. These belong to this game only.
Yeni düğme|New button
Düğmeyi düzenle|Edit button
Varsayılana dön|Reset to default
Yukarı taşı|Move up
Aşağı taşı|Move down
Ad|Label
Komut, örnek: open chest|Command, for example: open chest
Oyun görseli no|Game image number
Kutuya yaz, devamını ben tamamlayayım|Type it into the box and let me finish it
Resim yükle|Upload picture
Bu dosya resim değil|This file is not a picture
Önce komut yaz|Write a command first
Daha küçük|Smaller
Daha büyük|Bigger
Saydam|See-through
Klavyeyi gizle|Hide keyboard
Envanter|Inventory
Uzun bekle|Long wait
Tekrar|Again
Ayağa kalk|Stand
Diz çök|Kneel
İncele…|Examine…
Konuş…|Talk…
Tokat…|Slap…
Diz at…|Knee…
Tekme…|Kick…
Diren|Resist
Boyun eğ|Submit
Al…|Take…
Bırak…|Drop…
Aç…|Open…
İç…|Drink…
Ye…|Eat…
Giy…|Wear…
Çıkar…|Remove…
Üret…|Craft…
Tarifler|Recipes
Görevler|Quests
Bulunduğun yeri yeniden anlatır|Describes where you are again
Giydiklerini ve taşıdıklarını listeler|Lists what you wear and carry
Bir tur geçirir|Lets one turn pass
Birden çok tur geçirir|Lets several turns pass
Son komutu yineler|Repeats the last command
Dizlerinin üstünden kaldırır|Gets you off your knees
Tuzak tellerinin altından geçirir, basınç plakalarından korur|Goes under tripwires, avoids pressure pads
Bir şeye yakından bakar|Takes a close look at something
Karakterle konuşur, seni fark etmesini de sağlar|Talks to a character, also makes them notice you
Hızlı, hafif saldırı|Quick, light attack
Her kullanımda yorulur, sonraki daha hafif vurur|Gains fatigue each use, so it hits softer next time
Ağır saldırı, yorgunluk ekler|Heavy attack, gains fatigue
Yakalandığında karşı koyar|Struggles when someone has grabbed you
Direnmeyi bırakır|Stops resisting
Bir şey alır|Picks something up
Bir şey bırakır|Puts something down
Kutu veya kapı açar|Opens a container or door
Bir şey içer|Drinks something
Bir şey yer|Eats something
Giysi giyer|Puts on clothing
Giysi çıkarır|Takes off clothing
Tarifini bildiğin eşyayı üretir|Makes an item you know the recipe for
Öğrendiğin tarifleri listeler|Lists the recipes you remember
Açık görevleri listeler|Lists open quests
Oyunun kendi ayar menüsü|The game’s own settings menu`;
// templated Turkish strings -> English
const R=[[/^(.*) eklendi$/,(m,a)=>/^\d+ dosya$/.test(a)?a.replace('dosya','files')+' added':a+' added'],[/^(\d+) dosya · (.*)$/,'$1 files · $2'],[/^(\d+) dosya$/,'$1 files'],[/^(\d+) görsel · (\d+) değişiklik$/,'$1 images · $2 changes'],[/^(.*) metin parçası · (\d+) değişiklik$/,'$1 pieces of text · $2 changes'],[/^(.*) · (\d+) görsel$/,'$1 · $2 images'],[/^(.*) · yerinden okunuyor$/,'$1 · read in place'],[/^(\d+) görsel ve (\d+) metin değişikliğin var\..*$/,'You have changed $1 images and $2 pieces of text. The game file itself is never touched, changes are laid on top.'],[/^Görsel (\d+) değişti, oyunda hemen görünür$/,'Image $1 replaced'],[/^Görsel (\d+) numarayla eklendi$/,'Image added as number $1'],[/^Görseller (.*) numarayla eklendi$/,'Images added as numbers $1'],[/^Görsel (\d+)\/(\d+) · (.*) azaldı$/,'Image $1/$2 · $3 saved'],[/^Görsel (\d+)$/,'Image $1'],[/^(.*) · değiştirildi$/,'$1 · changed'],[/^Oyundaki görsel (.*), seninki (.*)\. Aynı.*$/,'The game’s image is $1, yours is $2. Fitting it to the same size keeps the layout intact.'],[/^(\d+) görsel değişti(?:, (\d+) dosya eşleşmedi)?$/,(m,a,b)=>a+' images replaced'+(b?', '+b+' files did not match':'')],[/^(.*) hazır(?: · (.*) küçüldü)?$/,(m,a,b)=>a+' ready'+(b?' · '+b+' smaller':'')],[/^(.*) ve bütün kayıtları silinir\.$/,'$1 and all its saves are deleted.'],[/^(.*) ve bütün dosyaları silinir\.$/,'$1 and all its files are deleted.'],[/^(.*) kalıcı olarak silinir\.$/,'$1 is deleted for good.'],[/^(.*) değişecek\.$/,'$1 will be replaced.'],[/^kayıt(.*)$/,'save$1'],[/^Derlendi: (.*)$/,'Built: $1'],[/^Eklendi\. Göstermek için: (.*)$/,'Added. To show it: $1'],[/^Kullanılan alan: (.*)$/,'Storage used: $1'],[/^Eklenemedi: (.*)$/,'Could not add it: $1']];
const E=new Map(),T=new Map();for(const l of D.split('\n')){const i=l.lastIndexOf('|'),a=l.slice(0,i),b=l.slice(i+1);E.set(a,b);if(!T.has(b))T.set(b,a)}
export function tr(s){if(!s||s.length>260)return s;if(cfg.lang==='tr')return T.get(s)??s;const e=E.get(s);if(e!==undefined)return e;for(const[r,x]of R)if(r.test(s))return s.replace(r,x);return s}
