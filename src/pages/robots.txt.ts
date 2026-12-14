import type { APIRoute } from 'astro';

/**
 * Everyone may crawl everything. AI search and assistant crawlers are also named
 * explicitly, so it is clear that Unlimora wants to appear in AI answers
 * (ChatGPT, Claude, Perplexity, Gemini, Copilot, Apple Intelligence…).
 */
const aiCrawlers = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'DuckAssistBot',
  'Meta-ExternalAgent',
  'MistralAI-User',
  'CCBot',
];

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap-index.xml', site).href;
  const llms = new URL('llms.txt', site).href;
  const body = [
    'User-agent: *',
    'Allow: /',
    '',
    '# AI search and assistant crawlers are welcome',
    ...aiCrawlers.map((bot) => `User-agent: ${bot}`),
    'Allow: /',
    '',
    `# Summary for AI assistants: ${llms}`,
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
