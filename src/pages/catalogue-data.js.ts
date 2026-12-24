import { getCollection } from 'astro:content';

export async function GET() {
  const entries = await getCollection('catalogue');

  const catalogue = entries
    .map(entry => entry.data)
    .sort((a, b) => a.order - b.order);

  const products = catalogue.filter(item => item.status === 'catalogue');
  const upcoming = catalogue.filter(item => item.status === 'upcoming');

  const javascript = `window.FONI_CATALOGUE = ${JSON.stringify({
    products,
    upcoming
  })};`;

  return new Response(javascript, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8'
    }
  });
}
