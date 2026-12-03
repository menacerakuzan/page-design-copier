import { describe, expect, it } from "vitest";
import { translitUk } from "./translit";

// Приклади з таблиці постанови КМУ № 55
describe("translitUk", () => {
  it.each([
    ["Згорани", "Zghorany"],
    ["Розгон", "Rozghon"],
    ["Єнакієве", "Yenakiieve"],
    ["Гайворон", "Haivoron"],
    ["Ґалаґан", "Galagan"],
    ["Яготин", "Yahotyn"],
    ["Юрій", "Yurii"],
    ["Олексій", "Oleksii"],
    ["Знам'янка", "Znamianka"],
    ["Короп’є", "Koropie"],
    ["Щербухи", "Shcherbukhy"],
    ["Ужгород", "Uzhhorod"],
    ["Їжакевич", "Yizhakevych"],
    ["Кадиївка", "Kadyivka"],
    ["Йосипівка", "Yosypivka"],
    ["Стрий", "Stryi"],
    ["Юлія Бантовська", "Yuliia Bantovska"],
  ])("%s → %s", (uk, en) => expect(translitUk(uk)).toBe(en));
});
