/**
 * Транслітерація українських імен латиницею за постановою КМУ № 55 (2010) —
 * та сама, що в паспортах: «Щербина» → «Shcherbyna», «Юлія» → «Yuliia».
 * Є, Ї, Й, Ю, Я на початку слова — ye, yi, y, yu, ya, в інших позиціях — ie, i, i, iu, ia;
 * «зг» → «zgh»; м'який знак і апостроф не передаються.
 */
const MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
  ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia",
};
const AT_START: Record<string, string> = { є: "ye", ї: "yi", й: "y", ю: "yu", я: "ya" };
const APOSTROPHES = /['’ʼ`]/;
const LETTER = /[а-яіїєґ]/i;

export function translitUk(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const lower = ch.toLowerCase();
    if (APOSTROPHES.test(ch)) continue;
    if (!(lower in MAP)) {
      out += ch;
      continue;
    }
    const prev = text[i - 1];
    const wordStart = !prev || !(LETTER.test(prev) || APOSTROPHES.test(prev));
    let lat = wordStart && AT_START[lower] ? AT_START[lower] : MAP[lower];
    if (lower === "г" && text[i - 1]?.toLowerCase() === "з") lat = "gh";
    if (ch !== lower && lat) lat = lat[0].toUpperCase() + lat.slice(1);
    out += lat;
  }
  return out;
}
