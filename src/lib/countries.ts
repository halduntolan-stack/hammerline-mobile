// Same countries as the registration form on the site. Names are written out because the phone's JavaScript engine cannot translate them.
import type { Locale } from './i18n';

const NAMES: Record<string, [en: string, fr: string, de: string, es: string]> = {
  TR: ["Turkey", "Turquie", "Türkei", "Turquía"],
  DE: ["Germany", "Allemagne", "Deutschland", "Alemania"],
  FR: ["France", "France", "Frankreich", "Francia"],
  GB: ["United Kingdom", "Royaume-Uni", "Vereinigtes Königreich", "Reino Unido"],
  US: ["United States", "États-Unis", "Vereinigte Staaten", "Estados Unidos"],
  CA: ["Canada", "Canada", "Kanada", "Canadá"],
  NL: ["Netherlands", "Pays-Bas", "Niederlande", "Países Bajos"],
  BE: ["Belgium", "Belgique", "Belgien", "Bélgica"],
  AT: ["Austria", "Autriche", "Österreich", "Austria"],
  CH: ["Switzerland", "Suisse", "Schweiz", "Suiza"],
  IT: ["Italy", "Italie", "Italien", "Italia"],
  ES: ["Spain", "Espagne", "Spanien", "España"],
  PT: ["Portugal", "Portugal", "Portugal", "Portugal"],
  IE: ["Ireland", "Irlande", "Irland", "Irlanda"],
  SE: ["Sweden", "Suède", "Schweden", "Suecia"],
  DK: ["Denmark", "Danemark", "Dänemark", "Dinamarca"],
  NO: ["Norway", "Norvège", "Norwegen", "Noruega"],
  FI: ["Finland", "Finlande", "Finnland", "Finlandia"],
  PL: ["Poland", "Pologne", "Polen", "Polonia"],
  CZ: ["Czechia", "Tchéquie", "Tschechien", "Chequia"],
  SK: ["Slovakia", "Slovaquie", "Slowakei", "Eslovaquia"],
  HU: ["Hungary", "Hongrie", "Ungarn", "Hungría"],
  RO: ["Romania", "Roumanie", "Rumänien", "Rumanía"],
  BG: ["Bulgaria", "Bulgarie", "Bulgarien", "Bulgaria"],
  GR: ["Greece", "Grèce", "Griechenland", "Grecia"],
  HR: ["Croatia", "Croatie", "Kroatien", "Croacia"],
  SI: ["Slovenia", "Slovénie", "Slowenien", "Eslovenia"],
  EE: ["Estonia", "Estonie", "Estland", "Estonia"],
  LV: ["Latvia", "Lettonie", "Lettland", "Letonia"],
  LT: ["Lithuania", "Lituanie", "Litauen", "Lituania"],
  LU: ["Luxembourg", "Luxembourg", "Luxemburg", "Luxemburgo"],
  MT: ["Malta", "Malte", "Malta", "Malta"],
  CY: ["Cyprus", "Chypre", "Zypern", "Chipre"],
  AE: ["United Arab Emirates", "Émirats arabes unis", "Vereinigte Arabische Emirate", "Emiratos Árabes Unidos"],
  SA: ["Saudi Arabia", "Arabie saoudite", "Saudi-Arabien", "Arabia Saudí"],
  QA: ["Qatar", "Qatar", "Katar", "Catar"],
  KW: ["Kuwait", "Koweït", "Kuwait", "Kuwait"],
  BH: ["Bahrain", "Bahreïn", "Bahrain", "Baréin"],
  OM: ["Oman", "Oman", "Oman", "Omán"],
  IL: ["Israel", "Israël", "Israel", "Israel"],
  SG: ["Singapore", "Singapour", "Singapur", "Singapur"],
  HK: ["Hong Kong SAR China", "R.A.S. chinoise de Hong Kong", "Sonderverwaltungsregion Hongkong", "RAE de Hong Kong (China)"],
  JP: ["Japan", "Japon", "Japan", "Japón"],
  KR: ["South Korea", "Corée du Sud", "Südkorea", "Corea del Sur"],
  CN: ["China", "Chine", "China", "China"],
  TW: ["Taiwan", "Taïwan", "Taiwan", "Taiwán"],
  AU: ["Australia", "Australie", "Australien", "Australia"],
  NZ: ["New Zealand", "Nouvelle-Zélande", "Neuseeland", "Nueva Zelanda"],
  IN: ["India", "Inde", "Indien", "India"],
  ID: ["Indonesia", "Indonésie", "Indonesien", "Indonesia"],
  MY: ["Malaysia", "Malaisie", "Malaysia", "Malasia"],
  TH: ["Thailand", "Thaïlande", "Thailand", "Tailandia"],
  VN: ["Vietnam", "Viêt Nam", "Vietnam", "Vietnam"],
  PH: ["Philippines", "Philippines", "Philippinen", "Filipinas"],
  BR: ["Brazil", "Brésil", "Brasilien", "Brasil"],
  MX: ["Mexico", "Mexique", "Mexiko", "México"],
  AR: ["Argentina", "Argentine", "Argentinien", "Argentina"],
  CL: ["Chile", "Chili", "Chile", "Chile"],
  CO: ["Colombia", "Colombie", "Kolumbien", "Colombia"],
  ZA: ["South Africa", "Afrique du Sud", "Südafrika", "Sudáfrica"],
  EG: ["Egypt", "Égypte", "Ägypten", "Egipto"],
  MA: ["Morocco", "Maroc", "Marokko", "Marruecos"],
  NG: ["Nigeria", "Nigeria", "Nigeria", "Nigeria"],
  KE: ["Kenya", "Kenya", "Kenia", "Kenia"],
  RU: ["Russia", "Russie", "Russland", "Rusia"],
  UA: ["Ukraine", "Ukraine", "Ukraine", "Ucrania"],
  KZ: ["Kazakhstan", "Kazakhstan", "Kasachstan", "Kazajistán"],
  GE: ["Georgia", "Géorgie", "Georgien", "Georgia"],
  AZ: ["Azerbaijan", "Azerbaïdjan", "Aserbaidschan", "Azerbaiyán"],
  ZZ: ["Other country", "Autre pays", "Anderes Land", "Otro país"],
};
const INDEX: Record<Locale, number> = { en: 0, fr: 1, de: 2, es: 3 };

export function countryName(code: string | null | undefined, locale: Locale): string {
  const key = String(code || '').trim().toUpperCase();
  return NAMES[key]?.[INDEX[locale]] ?? key;
}

export function countryList(locale: Locale): { code: string; name: string }[] {
  return Object.keys(NAMES)
    .map((code) => ({ code, name: countryName(code, locale) }))
    .sort((a, b) => (a.code === 'ZZ' ? 1 : b.code === 'ZZ' ? -1 : a.name.localeCompare(b.name, locale)));
}

export function isCountry(code: string | null | undefined): boolean {
  return Boolean(NAMES[String(code || '').trim().toUpperCase()]);
}
