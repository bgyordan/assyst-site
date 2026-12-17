import { marked } from 'marked';
import { load as yamlLoad } from 'js-yaml';
import fs from 'node:fs';

/** Points the site's own links in a piece of HTML to the pages of the given language. */
export const localizeHtml = (html: string, lang: Lang = 'bg') =>
  lang === 'en' ? html.replace(/(<a\b[^>]*?\bhref=")(\/[^"]*)"/g, (m, pre, href) => (/\bhreflang=/.test(pre) ? m : `${pre}${L(href, lang)}"`)) : html;
export const md = (s?: string, lang: Lang = 'bg') => (s ? localizeHtml(marked.parse(s, { async: false }) as string, lang) : '');
export const mdInline = (s?: string, lang: Lang = 'bg') => (s ? localizeHtml(marked.parseInline(s, { async: false }) as string, lang) : '');
/** "Текст *акцент*" → Текст <em>акцент</em> */
export const accent = (s?: string) => mdInline(s);

export type Settings = {
  site_name: string; tagline: string; logo: string; phone: string; email: string; facebook?: string;
  footer_text: string; legal_name?: string; eik?: string; address?: string; menu: { text: string; link: string; children?: { text: string; link: string }[] }[];
  donate_button?: { text: string; link: string };
  categories: { name: string; slug: string }[];
};
export const settings = yamlLoad(fs.readFileSync('src/data/settings.yml', 'utf8')) as Settings;
export const tel = (p: string) => 'tel:' + p.replace(/[^+\d]/g, '');

const months = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const monthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDate = (d: Date, lang: Lang = 'bg') => `${d.getUTCDate()} ${(lang === 'en' ? monthsEn : months)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

// ---------- languages ----------
// Bulgarian lives at the normal addresses, English under /en/.
// Any object in the content may carry an `en:` block with the English text of its own fields,
// e.g. { heading: 'Заглавие', en: { heading: 'Heading' } }. Empty English text falls back to Bulgarian.
export type Lang = 'bg' | 'en';
export const LANGS: Lang[] = ['bg', 'en'];

const filled = (v: any) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.some((x) => x !== '' && x != null));
/** The content in one language: Bulgarian, with the English text on top where it exists. */
export function loc<T = any>(v: T, lang: Lang): T {
  if (Array.isArray(v)) return v.map((x) => loc(x, lang)) as any;
  if (!v || typeof v !== 'object' || v instanceof Date) return v;
  const src = v as Record<string, any>;
  const out: Record<string, any> = {};
  for (const [k, x] of Object.entries(src)) if (k !== 'en') out[k] = loc(x, lang);
  if (lang === 'en' && src.en && typeof src.en === 'object') {
    for (const [k, x] of Object.entries(src.en)) {
      if (!filled(x)) continue;
      // A list of strings may be translated only in part: keep Bulgarian for the missing lines.
      if (Array.isArray(x) && Array.isArray(out[k])) out[k] = out[k].map((b: any, i: number) => (filled(x[i]) ? x[i] : b));
      else if (typeof x !== 'object') out[k] = x;
    }
  }
  return out as T;
}

/** Does this address lead to a page of the site (and not to a file, the admin or the API)? */
export const isPageLink = (href: string) => {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const p = href.split(/[?#]/)[0];
  if (/^\/(en|admin|api|uploads|feed|_astro)(\/|$)/.test(p)) return false;
  return !/\.[a-z0-9]{2,5}$/i.test(p);
};
/** Address of a page in the given language. */
export const L = (href: string, lang: Lang) => (lang === 'en' && isPageLink(href) ? '/en' + href : href);
/** The same page in the other language. */
export const otherLangPath = (path: string, lang: Lang) =>
  lang === 'en' ? path.replace(/^\/en(?=\/|$)/, '') || '/' : '/en' + path;

export const settingsFor = (lang: Lang): Settings => loc(settings, lang);
export const catName = (name: string, lang: Lang) => (lang === 'en' ? (settings.categories.find((c) => c.name === name) as any)?.en?.name || name : name);

const UI = {
  bg: {
    skip: 'Към съдържанието', crisisQ: 'Преживели сте кризисно събитие? ', crisis: 'Кризисна помощ', danger: 'При непосредствена опасност за живота:',
    openMenu: 'Отвори менюто', closeMenu: 'Затвори менюто', menu: 'Меню', mainMenu: 'Основно меню', needHelp: 'Нужна е помощ?', call: 'Обадете се',
    about: 'Неправителствена организация в обществена полза, част от международната мрежа ASSYST Humanitarian & Research Projects.',
    nav: 'Навигация', contacts: 'Контакти', helpNow: 'Нужна е помощ сега?',
    helpNowText: 'При непосредствена опасност за живота звънете на', helpNowText2: '. За ранна психологическа подкрепа след кризисно събитие:',
    legal: 'Правна информация', privacy: 'Поверителност', cookies: 'Бисквитки', terms: 'Общи условия', documents: 'Документи', eik: 'ЕИК',
    noTrack: 'Без проследяване.', noTrackText: 'Сайтът не използва бисквитки за анализ или реклама.', cookiePolicy: 'Политика за бисквитки', ok: 'Разбрах',
    blog: 'Блог', moreFromBlog: 'Още от блога', readMore: 'Прочети още →', allPosts: 'Всички публикации', all: 'Всички', events: 'Събития',
    download: 'Изтегли →', soon: 'Предстои', callUs: 'Обадете ни се', writeUs: 'Изпратете ни съобщение', follow: 'Последвайте ни', contactUs: 'Свържете се с нас',
    noPosts: 'Все още няма публикации в тази категория.', blogOf: 'блог на', register: 'Регистрация / повече информация',
    eventsTitle: 'Събития', eventsDesc: 'Обучения и събития на ASSYST BULGARIA.', eventsLabel: 'Обучения и събития', eventsH1: 'Календар на <em>събитията</em>',
    photos: 'Снимки', photo: 'Снимка', of: 'от', close: 'Затвори', prev: 'Предишна', next: 'Следваща',
    switchTo: 'English', switchLabel: 'Switch to English', home: 'Начало',
  },
  en: {
    skip: 'Skip to content', crisisQ: 'Have you been through a crisis? ', crisis: 'Crisis support', danger: 'If a life is in immediate danger:',
    openMenu: 'Open menu', closeMenu: 'Close menu', menu: 'Menu', mainMenu: 'Main menu', needHelp: 'Need help?', call: 'Call us',
    about: 'A non-governmental public-benefit organisation, part of the international ASSYST Humanitarian & Research Projects network.',
    nav: 'Navigation', contacts: 'Contact', helpNow: 'Need help now?',
    helpNowText: 'If a life is in immediate danger, call', helpNowText2: '. For early psychological support after a crisis:',
    legal: 'Legal information', privacy: 'Privacy', cookies: 'Cookies', terms: 'Terms of use', documents: 'Documents', eik: 'UIC',
    noTrack: 'No tracking.', noTrackText: 'This site does not use cookies for analytics or advertising.', cookiePolicy: 'Cookie policy', ok: 'Got it',
    blog: 'Blog', moreFromBlog: 'More from the blog', readMore: 'Read more →', allPosts: 'All posts', all: 'All', events: 'Events',
    download: 'Download →', soon: 'Coming soon', callUs: 'Call us', writeUs: 'Send us an e-mail', follow: 'Follow us', contactUs: 'Get in touch',
    noPosts: 'There are no posts in this category yet.', blogOf: 'blog of', register: 'Registration / more information',
    eventsTitle: 'Events', eventsDesc: 'Trainings and events of ASSYST BULGARIA.', eventsLabel: 'Trainings and events', eventsH1: 'Calendar of <em>events</em>',
    photos: 'Photos', photo: 'Photo', of: 'of', close: 'Close', prev: 'Previous', next: 'Next',
    switchTo: 'Български', switchLabel: 'Превключи на български', home: 'Home',
  },
};
export type UIKey = keyof typeof UI.bg;
export const ui = (lang: Lang) => UI[lang];
export const postUrl = (id: string) => `/${id}/`;
export const catSlug = (name: string) => settings.categories.find((c) => c.name === name)?.slug ?? name.toLowerCase().replace(/\s+/g, '-');
