// Page lists shared by the Bulgarian (/) and English (/en/) routes.
import { getCollection } from 'astro:content';
import { settings } from './util';

export async function slugPaths() {
  const pages = (await getCollection('pages')).filter((p) => p.id !== 'home');
  const posts = (await getCollection('posts', (p) => !p.data.draft)).sort((a, b) => +b.data.date - +a.data.date);
  return [
    ...pages.map((p) => ({ params: { slug: p.id }, props: { kind: 'page', entry: p } })),
    ...posts.map((p) => ({ params: { slug: p.id }, props: { kind: 'post', entry: p, related: posts.filter((x) => x.id !== p.id).slice(0, 3) } })),
  ];
}
export const categoryPaths = () => settings.categories.map((c) => ({ params: { cat: c.slug }, props: { name: c.name } }));
export const eventPaths = async () => (await getCollection('events')).map((e) => ({ params: { slug: e.id }, props: { e } }));
