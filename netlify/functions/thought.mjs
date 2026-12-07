// Receives a quick thought (plain text) and commits it to the repo as a new
// file in src/content/thoughts/. Netlify then rebuilds the site.
//
// Needs two environment variables in Netlify:
//   GITHUB_TOKEN  - fine-grained token with "Contents: read and write" on this repo
//   POST_SECRET   - any long random password; the phone sends it in the
//                   "X-Secret" header so nobody else can post
// Optional: GITHUB_REPO (default "Ivanhunter23/ipse"), GITHUB_BRANCH (default "main")

export const config = { path: '/api/thought' };

export default async (req) => {
  if (req.method !== 'POST') return text('Use POST', 405);

  const secret = process.env.POST_SECRET;
  const token = process.env.GITHUB_TOKEN;
  if (!secret || !token) return text('Server is missing POST_SECRET or GITHUB_TOKEN', 500);
  if (req.headers.get('x-secret') !== secret) return text('Wrong secret', 401);

  const body = (await req.text()).trim();
  if (!body) return text('Empty thought, nothing posted', 400);
  if (body.length > 20000) return text('Too long', 413);

  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15); // 20261207-153055
  const path = `src/content/thoughts/${stamp}.md`;
  const file = `---\ndate: ${now.toISOString()}\n---\n${body}\n`;

  const repo = process.env.GITHUB_REPO || 'Ivanhunter23/ipse';
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ipse-blog',
    },
    body: JSON.stringify({
      message: `Thought ${stamp}`,
      content: Buffer.from(file, 'utf8').toString('base64'),
      branch: process.env.GITHUB_BRANCH || 'main',
    }),
  });

  if (!res.ok) return text(`GitHub said ${res.status}: ${await res.text()}`, 502);
  return text('Posted ✓ It will appear on the blog in about a minute.', 201);
};

function text(msg, status = 200) {
  return new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
