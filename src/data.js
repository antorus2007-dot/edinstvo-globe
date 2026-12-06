export const countries = [
  { code: 'ni', name: 'Никарагуа', region: 'Центральная Америка', brics: false },
  { code: 'cu', name: 'Куба', region: 'Карибский бассейн', brics: false },
  { code: 've', name: 'Венесуэла', region: 'Южная Америка', brics: false },
  { code: 'br', name: 'Бразилия', region: 'Южная Америка', brics: true },
  { code: 'rs', name: 'Сербия', region: 'Европа', brics: false },
  { code: 'by', name: 'Беларусь', region: 'Европа', brics: false },
  { code: 'za', name: 'ЮАР', region: 'Африка', brics: true },
  { code: 'eg', name: 'Египет', region: 'Африка', brics: true },
  { code: 'ru', name: 'Россия', region: 'Евразия', brics: true },
  { code: 'et', name: 'Эфиопия', region: 'Африка', brics: true },
  { code: 'am', name: 'Армения', region: 'Кавказ', brics: false },
  { code: 'ir', name: 'Иран', region: 'Западная Азия', brics: true },
  { code: 'ae', name: 'ОАЭ', region: 'Западная Азия', brics: true },
  { code: 'tj', name: 'Таджикистан', region: 'Центральная Азия', brics: false },
  { code: 'uz', name: 'Узбекистан', region: 'Центральная Азия', brics: false },
  { code: 'kz', name: 'Казахстан', region: 'Центральная Азия', brics: false },
  { code: 'kg', name: 'Кыргызстан', region: 'Центральная Азия', brics: false },
  { code: 'in', name: 'Индия', region: 'Южная Азия', brics: true },
  { code: 'la', name: 'Лаос', region: 'Юго-Восточная Азия', brics: false },
  { code: 'vn', name: 'Вьетнам', region: 'Юго-Восточная Азия', brics: false },
  { code: 'id', name: 'Индонезия', region: 'Юго-Восточная Азия', brics: true },
  { code: 'mn', name: 'Монголия', region: 'Восточная Азия', brics: false },
  { code: 'cn', name: 'Китай', region: 'Восточная Азия', brics: true },
]

export function findCountry(code) {
  return countries.find((c) => c.code === code) ?? null
}
