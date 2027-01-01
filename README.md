# Toshkent poyga

Brauzerda o‘ynaladigan mashina poygasi, Blur (2010) uslubidagi aslahalar bilan. Bir kishi xona ochadi va 3 xonali kod oladi, qolganlar shu kod va ismi bilan kiradi. Bitta xonada 8 tagacha o‘yinchi.

## Android APK: internetsiz va Wi-Fi

Android ilovasi o‘yin fayllari va Node.js ish muhitini APK ichida olib yuradi. Ishlash uchun Render, VPS yoki tashqi internet serveri kerak emas.

- **Botlar bilan:** ilovani oching, “Shu telefon — xona ochish / botlar”ni tanlang, keyin “Botlar bilan poyga”ni bosing.
- **Bir Wi-Fi’da:** xona egasi o‘z telefonida “Shu telefon — xona ochish / botlar”ni tanlaydi va “Xona ochish”ni bosadi. Lobbida ko‘rsatilgan IP manzilni do‘stlariga beradi.
- **Ulanadigan telefonlar:** hammasi o‘sha Wi-Fi’da bo‘lsin. Ilovada “Boshqa telefonga ulanish”ni tanlab, xona egasining IP manzilini kiriting; keyin 3 xonali xona kodini yozing.
- Xona egasi lobbida “Bot qo‘shish” orqali botlarni ham qo‘sha oladi.

Xona egasining telefoni Wi-Fi tarmog‘idagi mahalliy o‘yin serveri vazifasini bajaradi. Internet/cloud server ishlatilmaydi.

## Ishga tushirish

[Node.js](https://nodejs.org) kerak (18 yoki yangiroq). Birinchi safar kutubxonalarni yuklash uchun internet kerak bo‘ladi, keyin kerak emas.

- Linux, macOS: `./ishga-tushirish.sh`
- Windows: `ishga-tushirish.bat` ustiga ikki marta bosing

Oynada ikki xil manzil chiqadi. `localhost` faqat shu kompyuterda ochiladi. Ikkinchisini (masalan, `http://192.168.1.5:3200`) bitta Wi-Fi’dagi boshqa telefon va kompyuterlarda oching.

Boshqa qurilmada ochilmasa, odatda kompyuterning xavfsizlik devori 3200-portni to‘sgan bo‘ladi. Portni almashtirish: `PORT=4000 ./ishga-tushirish.sh`.

## Internet orqali multiplayer server

Loyihani umumiy internetga chiqarish uchun Docker konfiguratsiyasi va Render Blueprint qo‘shilgan.

1. GitHub repozitoriyingizni Render hisobiga ulang.
2. Render’da **New → Blueprint** ni tanlang va ushbu repozitoriyani belgilang.
3. Render `render.yaml` orqali servisni yaratadi. Server `PORT` muhit o‘zgaruvchisidan foydalanadi, WebSocket manzili esa shu domenning `/ws` yo‘lida ishlaydi.
4. Deploy tugagach, Render bergan `https://...onrender.com` manzilini oching va boshqa internet tarmog‘idagi do‘stlaringizga ham yuboring.

**Muhim:** Render’ning bepul rejasi uzoq vaqt so‘rov bo‘lmasa uxlab qolishi mumkin. Shu sabab u 24/7 uzluksiz o‘yin serveri kafolati emas; uyg‘onish vaqtida birinchi ulanish sekinlashishi mumkin. Doimiy multiplayer uchun doim ishlaydigan VPS yoki pullik hosting kerak bo‘ladi.

Server holatini tekshirish: `https://SIZNING-DOMENINGIZ/holat`.

## O‘yin

1. Ismingizni yozing, mashina va rang tanlang, **Xona ochish** ni bosing.
2. Kodni ayting yoki **Havolani nusxalash** orqali yuboring. Havolada kod tayyor turadi.
3. Hamma **Tayyorman** ni bosgach, xona egasi poygani boshlaydi.

| Klaviatura | Vazifasi |
|---|---|
| W S | gaz, tormoz va orqaga |
| A D yoki ← → | burilish |
| Bo‘sh joy | qo‘l tormozi, sirpanish |
| ↑ | aslahani oldinga ishlatish |
| ↓ | aslahani orqaga ishlatish |
| F | aslahani almashtirish |
| 1 2 3 | aslahani raqami bilan tanlash |
| R | trassaga qaytish |
| C | kamera |
| Esc | sozlama |

Telefonda ekran tugmalari chiqadi. Geympad ham ulanadi: RT gaz, LT tormoz, A qo‘l tormozi, RB aslaha oldinga, LB orqaga, X keyingi aslaha, Y trassaga qaytish.

Sozlamada kadr tezligi 50 dan 100 gacha tanlanadi. Brauzer monitor tezligidan oshira olmaydi: 60 Hz ekranda 100 tanlansa ham 60 chiqadi. Fizika har doim sekundiga 120 marta hisoblanadi, shuning uchun FPS mashinaning yurishiga ta’sir qilmaydi.

## Aslahalar

Yo‘ldagi belgilar ustidan o‘tsangiz, aslaha olasiz. Bir vaqtda 3 tagacha saqlanadi, olingan belgi 6 soniyada qayta chiqadi.

| Aslaha | Oldinga | Orqaga | Zarar |
|---|---|---|---|
| Shunt | oldindagi eng yaqin raqibni quvib uradi | yo‘lda to‘siq bo‘lib qoladi | 35 |
| Bolt | ketma-ket 3 ta o‘q; mina va Shunt’ni ham yo‘q qiladi | orqaga 3 ta o‘q | 9 × 3 |
| Shock | birinchi ketayotganning oldiga 3 ta chaqmoq maydoni | xuddi shu | 16 |
| Barge | 13 metr ichidagilarni itaradi, minalarni yo‘q qiladi | xuddi shu | 12 |
| Mine | oldinga uloqtiriladi | orqaga qo‘yiladi | 30 |
| Shield | 5 soniya hech narsa tegmaydi | xuddi shu | |
| Nitro | 2,4 soniya keskin tezlanish | keskin tormoz | |
| Repair | jonni to‘liq tiklaydi | xuddi shu | |
| Magnit | 7 soniya yo‘lga yopishadi, burilish oldidan o‘zi sekinlaydi, rulni silliqlaydi | xuddi shu | |

Jon 100. Devorga qattiq urilish ham jonni oladi, lekin o‘zi portlatmaydi. Jon tugasa mashina portlaydi va 2,6 soniyadan keyin to‘la jon bilan qaytadi. Sizni Shunt quvlayotgan bo‘lsa, ekranda masofasi chiqadi: keskin chetga qoching, qalqon yoqing yoki orqaga Bolt oting.

## Fayllar

| Joy | Ichida |
|---|---|
| `umumiy/fizika.js` | mashina fizikasi (shina, tormoz, burilish, to‘qnashuv) |
| `umumiy/mashinalar.js` | mashinalar va shina sozlamalari |
| `umumiy/yol.js` | trassa |
| `umumiy/tarmoq.js` | paket formati, raqibni silliq ko‘rsatish, vaqtni moslash |
| `umumiy/qurol.js` | aslahalar soni, joyi va mashinaga ta’siri |
| `server.js` | xonalar, aylana va marra hakamligi |
| `jang.js` | aslahalar hakami: kim oldi, kimga tegdi, jon |
| `web/` | sahifa, 3D sahna, ovoz |
| `ovozlar/` | har mashinaning dvigatel ovozi va ularni yozadigan dastur |
| `sinov/` | sinovlar va o‘lchovlar |
| `godot/` | alohida Godot prototipi, bu o‘yinga bog‘liq emas |

## Tekshirish

```bash
npm test                       # fizika, effekt, xona, aslaha va ovoz sinovlari, 40 soniyacha
npm run olchov                 # eski va yangi fizika yonma-yon
node sinov/klaviatura.mjs      # faqat klaviatura bilan haydab bo‘ladimi
node sinov/aylana.mjs          # olti mashinaning aylana vaqti
node sinov/tarmoq-olchov.mjs   # raqib joyi qancha xato ko‘rinadi
```

Fizika o‘lchovlari `sinov/natija.md` da.

## Modellar va ovozlar

Jiguli, BMW va Batmobil modellari Sketchfab’dan, CC BY 4.0: Abram, Mpgs Studios, kulonee. Chiron, Aventador va 458 Italia modellarining manbasi hali yozilmagan. Batafsil: `modellar/MUALLIFLAR.md`.

Dvigatel ovozlari [Firing Order](https://github.com/Meenic/firing-order) dasturida hisoblangan (Meenic, MIT). Batafsil: `ovozlar/MUALLIFLAR.md`. Barlow shrifti OFL litsenziyasida.
