/** Removes scripts, HTML tags, and invisible control characters. */
export function cleanText(input: string): string {
  let s = input;
  for (let i = 0; i < 5; i++) {
    const before = s;
    s = s
      .replace(/<(script|style|iframe|object|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi, '');
    if (s === before) break;
  }
  return s
    // oxlint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u200b\u2028\u2029\u2060\ufeff\u202a-\u202e]/g, '')
    .replace(/\r\n?/g, '\n');
}

/** Keeps web, email, and phone links. Everything else becomes empty. */
export function safeUrl(input: string): string {
  const s = cleanText(input).trim();
  if (!s) return '';
  if (/^(mailto|tel):[^\s]+$/i.test(s)) return s;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[\w.-]+\.[a-z]{2,}:\d/i.test(s) ? s : `https://${s.replace(/^\/+/, '')}`;
  try {
    const url = new URL(candidate);
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname.includes('.')) return '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

/** "example.com/work" for "https://www.example.com/work/" */
export const showUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
