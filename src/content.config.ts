import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// English text of an object's own fields (see loc() in src/lib/util.ts).
const en = z.record(z.string(), z.any()).optional();
const link = z.object({ text: z.string(), link: z.string(), outline: z.boolean().optional(), en });
const item = z.object({
  title: z.string().optional(), text: z.string().optional(), link: z.string().optional(), meta: z.string().optional(), en,
});
const stat = z.object({ value: z.coerce.string(), label: z.string(), en });

const section = z.object({
  type: z.enum(['text', 'cards', 'stats', 'mission', 'list', 'quote', 'cta', 'team', 'documents', 'posts', 'events', 'contact']),
  label: z.string().optional(),
  heading: z.string().optional(),
  intro: z.string().optional(),
  text: z.string().optional(),
  body: z.string().optional(),
  note: z.string().optional(),
  style: z.string().optional(),
  columns: z.coerce.number().optional(),
  count: z.coerce.number().optional(),
  filters: z.boolean().optional(),
  profiles: z.boolean().optional(),
  contacts: z.boolean().optional(),
  items: z.array(z.union([z.string(), item])).optional(),
  stats: z.array(stat).optional(),
  buttons: z.array(link).optional(),
  aside_title: z.string().optional(),
  aside_big: z.coerce.string().optional(),
  aside_items: z.array(z.string()).optional(),
  aside_contacts: z.boolean().optional(),
  aside_note: z.string().optional(),
  en,
}).passthrough();

const pages = defineCollection({
  loader: glob({ pattern: '*.{yml,yaml}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    description: z.string().optional(),
    hero: z.object({
      style: z.string().optional(),
      image: z.string().optional(),
      label: z.string().optional(),
      watermark: z.string().optional(),
      title: z.string(),
      subtitle: z.string().optional(),
      text: z.string().optional(),
      buttons: z.array(link).optional(),
      links: z.array(item).optional(),
      stats: z.array(stat).optional(),
      en,
    }),
    sections: z.array(section).default([]),
    body: z.string().optional(),
    en,
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    categories: z.array(z.string()).default([]),
    image: z.string().optional(),
    gallery: z.array(z.string()).default([]),
    excerpt: z.string().optional(),
    draft: z.boolean().default(false),
    en,
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    start: z.coerce.date(),
    end: z.coerce.date().optional(),
    time: z.string().optional(),
    location: z.string().optional(),
    image: z.string().optional(),
    gallery: z.array(z.string()).default([]),
    link: z.string().optional(),
    en,
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/team' }),
  schema: z.object({
    name: z.string(), role: z.string().optional(), short: z.string().optional(), tagline: z.string().optional(),
    photo: z.string().optional(), order: z.coerce.number().default(99), en,
  }),
});

const documents = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/documents' }),
  schema: z.object({
    title: z.string(), description: z.string().optional(), file: z.string().optional(), order: z.coerce.number().default(99), en,
  }),
});

export const collections = { pages, posts, events, team, documents };
