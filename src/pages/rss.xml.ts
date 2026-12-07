import rss from '@astrojs/rss';
import { SITE_TITLE, SITE_DESCRIPTION } from '../consts';
import { getTimeline } from '../lib';

export async function GET(context: { site: URL }) {
  const entries = await getTimeline();
  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site: context.site,
    items: entries.map((e) => ({
      title: e.collection === 'posts' ? e.data.title : e.body?.slice(0, 80) ?? 'Thought',
      pubDate: e.data.date,
      description: e.collection === 'posts' ? e.data.description : e.body,
      link: `/${e.collection}/${e.id}/`,
    })),
  });
}
