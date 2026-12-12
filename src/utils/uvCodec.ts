import type { ProxyCodec, UvProxyConfig } from '../types/os';

export const DEFAULT_UV_PROXY_CONFIG: UvProxyConfig = {
  prefix: '/api/uv/service/',
  bare: '/api/uv/bare/',
  codec: 'xor',
  enabled: true,
  stripFrameHeaders: true,
  searchEngine: 'https://duckduckgo.com/?q=%s',
};

/**
 * Ultraviolet XOR URL codec:
 * Encodes UTF-8 URI-encoded string by XORing odd-indexed characters with 2.
 */
export function encodeXor(str: string): string {
  if (!str) return '';
  const encoded = encodeURIComponent(str);
  let out = '';
  for (let i = 0; i < encoded.length; i++) {
    const code = encoded.charCodeAt(i);
    out += i % 2 ? String.fromCharCode(code ^ 2) : encoded[i];
  }
  return encodeURIComponent(out);
}

export function decodeXor(str: string): string {
  if (!str) return '';
  try {
    const decodedOuter = decodeURIComponent(str);
    let out = '';
    for (let i = 0; i < decodedOuter.length; i++) {
      const code = decodedOuter.charCodeAt(i);
      out += i % 2 ? String.fromCharCode(code ^ 2) : decodedOuter[i];
    }
    return decodeURIComponent(out);
  } catch {
    return '';
  }
}

export function encodeBase64Url(str: string): string {
  if (!str) return '';
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeBase64Url(encoded: string): string {
  if (!encoded) return '';
  try {
    const norm = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
    const bin = atob(norm + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

export function encodeUvUrl(url: string, codec: ProxyCodec): string {
  if (codec === 'xor') return encodeXor(url);
  if (codec === 'base64') return encodeBase64Url(url);
  return encodeURIComponent(url);
}

export function decodeUvUrl(encoded: string, codec: ProxyCodec): string {
  if (codec === 'xor') return decodeXor(encoded);
  if (codec === 'base64') return decodeBase64Url(encoded);
  try {
    return decodeURIComponent(encoded);
  } catch {
    return '';
  }
}

export function buildProxiedUrl(targetUrl: string, config: UvProxyConfig): string {
  const prefix = config.prefix.endsWith('/') ? config.prefix : `${config.prefix}/`;
  const encoded = encodeUvUrl(targetUrl, config.codec);
  return `${prefix}${config.codec}/${encoded}`;
}

export function normalizeAddressInput(input: string, searchEngine: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'about:newtab';
  if (trimmed.startsWith('about:')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!trimmed.includes(' ') && /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  const template = searchEngine.includes('%s')
    ? searchEngine
    : 'https://duckduckgo.com/?q=%s';
  return template.replace('%s', encodeURIComponent(trimmed));
}

export function validateProfileName(
  firstName: string,
  lastName: string,
): { valid: boolean; error?: string } {
  const first = firstName.trim();
  const last = lastName.trim();
  if (first.length < 1) {
    return { valid: false, error: 'First name is required.' };
  }
  if (first.length > 60) {
    return { valid: false, error: 'First name must be 60 characters or fewer.' };
  }
  if (last.length > 60) {
    return { valid: false, error: 'Last name must be 60 characters or fewer.' };
  }
  return { valid: true };
}

export function validatePinCode(pin: string): { valid: boolean; error?: string } {
  const trimmed = pin.trim();
  if (!/^[0-9]{4,12}$/.test(trimmed)) {
    return { valid: false, error: 'PIN must be 4 to 12 digits (numbers only).' };
  }
  return { valid: true };
}

export function validateProxyJson(
  raw: string,
): { valid: boolean; config?: UvProxyConfig; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<UvProxyConfig>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'proxy.json must be a JSON object.' };
    }
    const codec = parsed.codec;
    if (codec !== 'xor' && codec !== 'plain' && codec !== 'base64') {
      return { valid: false, error: 'codec must be "xor", "plain", or "base64".' };
    }
    const prefix = typeof parsed.prefix === 'string' ? parsed.prefix.trim() : '';
    if (!prefix || prefix.length > 120 || !prefix.startsWith('/')) {
      return { valid: false, error: 'prefix must be a relative path starting with "/".' };
    }
    const bare = typeof parsed.bare === 'string' && parsed.bare.trim() ? parsed.bare.trim() : '/api/uv/bare/';
    const searchEngine =
      typeof parsed.searchEngine === 'string' && parsed.searchEngine.trim()
        ? parsed.searchEngine.trim()
        : DEFAULT_UV_PROXY_CONFIG.searchEngine;
    if (searchEngine.length > 256) {
      return { valid: false, error: 'searchEngine URL is too long.' };
    }
    return {
      valid: true,
      config: {
        prefix,
        bare,
        codec,
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
        stripFrameHeaders:
          typeof parsed.stripFrameHeaders === 'boolean' ? parsed.stripFrameHeaders : true,
        searchEngine,
      },
    };
  } catch {
    return { valid: false, error: 'Invalid JSON syntax in proxy.json.' };
  }
}

/**
 * Rewrites HTML links and injects a <base> tag so proxied documents resolve assets
 * and keep anchor navigation inside the Ultraviolet proxy prefix.
 */
export function rewriteHtmlForProxy(
  html: string,
  baseUrl: string,
  prefix: string,
  codec: ProxyCodec,
): string {
  const safeBase = baseUrl.replace(/"/g, '&quot;');
  const cleanPrefix = prefix.endsWith('/') ? prefix : `${prefix}/`;

  const resolveAndProxy = (rawHref: string): string => {
    const trimmed = rawHref.trim();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('javascript:') ||
      trimmed.startsWith('mailto:') ||
      trimmed.startsWith('data:')
    ) {
      return rawHref;
    }
    try {
      const abs = new URL(trimmed, baseUrl).toString();
      if (!/^https?:\/\//i.test(abs)) return rawHref;
      return `${cleanPrefix}${codec}/${encodeUvUrl(abs, codec)}`;
    } catch {
      return rawHref;
    }
  };

  let rewritten = html
    .replace(/\s+crossorigin(?:=(["'])[^"']*\1)?/gi, '')
    .replace(
      /(<(?:a|link)\b[^>]*?\bhref=)(["'])([^"']+)\2/gi,
      (_m, pre: string, quote: string, href: string) =>
        `${pre}${quote}${resolveAndProxy(href)}${quote}`,
    )
    .replace(
      /(<(?:script|img|source|video|audio)\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi,
      (_m, pre: string, quote: string, src: string) =>
        `${pre}${quote}${resolveAndProxy(src)}${quote}`,
    );

  const baseTag = `<base href="${safeBase}">`;
  if (/<head[^>]*>/i.test(rewritten)) {
    rewritten = rewritten.replace(/<head[^>]*>/i, (m) => `${m}\n${baseTag}`);
  } else {
    rewritten = `${baseTag}\n${rewritten}`;
  }

  return rewritten;
}
