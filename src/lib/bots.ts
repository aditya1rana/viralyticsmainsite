// Crawlers worth knowing about: search engines, AI assistants and link previews. Shared by the
// proxy (which records their visits) and the visit tracker (which ignores them).

const BOTS: [RegExp, string][] = [
  [/OAI-SearchBot/i, "ChatGPT search"],
  [/ChatGPT-User/i, "ChatGPT (reading for a user)"],
  [/GPTBot/i, "OpenAI GPTBot"],
  [/Claude-SearchBot/i, "Claude search"],
  [/Claude-User/i, "Claude (reading for a user)"],
  [/ClaudeBot/i, "Anthropic ClaudeBot"],
  [/Perplexity-User/i, "Perplexity (reading for a user)"],
  [/PerplexityBot/i, "Perplexity"],
  [/Google-Extended|GoogleOther|Google-CloudVertexBot/i, "Google AI"],
  [/Googlebot/i, "Googlebot"],
  [/bingbot/i, "Bingbot"],
  [/Applebot/i, "Applebot"],
  [/meta-externalagent|meta-externalfetcher/i, "Meta AI"],
  [/Bytespider/i, "ByteDance"],
  [/Amazonbot/i, "Amazonbot"],
  [/DuckDuckBot|DuckAssistBot/i, "DuckDuckGo"],
  [/YandexBot/i, "Yandex"],
  [/CCBot/i, "Common Crawl"],
  [/Discordbot/i, "Discord link preview"],
  [/facebookexternalhit/i, "Facebook link preview"],
  [/Twitterbot/i, "X link preview"],
  [/WhatsApp/i, "WhatsApp link preview"],
  [/TelegramBot/i, "Telegram link preview"],
  [/Slackbot/i, "Slack link preview"],
  [/LinkedInBot/i, "LinkedIn link preview"],
];

/** The crawler's name, or null for anything not on the list. */
export function botName(ua: string): string | null {
  for (const [re, name] of BOTS) if (re.test(ua)) return name;
  return null;
}

/** Anything that announces itself as automated, named or not. */
export const isAutomated = (ua: string) => !ua || botName(ua) !== null || /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|go-http|node-fetch|axios/i.test(ua);
