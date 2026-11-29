# Shaxmat o'yinlari arxivi

Tarixiy va jonli shaxmat o'yinlarini doskada avtomatik yoki qadamba-qadam ko'rish sayti.

## Imkoniyatlar
- Avtomatik va qadamba-qadam ko'rish (← → tugmalari, probel, `f` doskani aylantiradi)
- Har yurishga sarflangan vaqt (`[%clk]` / `[%emt]`), shaxmat soati, vaqt nazorati va o'yin turi
- Jahon chempionati, olimpiada, FIDE turnirlari bo'yicha filtr, shaxmatchi va debyut bo'yicha qidiruv
- Lichess efirlaridan istalgan rasmiy turnirni yuklash
- Shaxmatchi kartochkasi: rasm (Wikimedia Commons), o'yin vaqtidagi va eng yuqori reyting, Wikidata reyting grafigi, o'zaro o'yinlar statistikasi
- Stockfish 19 bahosi chizig'i va butun o'yin tahlili (xatolarni belgilaydi)
- O'zbek shaxmatchilari bo'limi
- O'z PGN faylingizni yuklash

## Ishga tushirish
Statik sayt: `python3 -m http.server` bilan ochish yoki GitHub Pages orqali joylash kifoya. Build talab qilinmaydi.

## Manbalar va litsenziyalar
- O'yinlar: [Lichess broadcast API](https://lichess.org/api) (ochiq ma'lumot), tarixiy partiyalar va python-chess test to'plami
- Rasmlar: Wikipedia / Wikimedia Commons (har bir rasm muallifi va litsenziyasi fayl sahifasida)
- Reyting tarixi: Wikidata (CC0)
- Debyut nomlari: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- `engine/`: [stockfish.js](https://github.com/nmrugg/stockfish.js) 19, GPL-3.0 (`engine/COPYING-stockfish.txt`)
- `js/chess.js`: [chess.js](https://github.com/jhlywa/chess.js) 0.10.3, BSD-2 (`js/LICENSE-chess.js.txt`)
