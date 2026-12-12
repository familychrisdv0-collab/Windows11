import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProxiedUrl,
  decodeBase64Url,
  decodeUvUrl,
  decodeXor,
  DEFAULT_UV_PROXY_CONFIG,
  encodeBase64Url,
  encodeUvUrl,
  encodeXor,
  normalizeAddressInput,
  rewriteHtmlForProxy,
  validatePinCode,
  validateProfileName,
  validateProxyJson,
} from './uvCodec';

test('XOR codec roundtrips URLs with query params accurately', () => {
  const target = 'https://sites.google.com/nv.ccsd.net/classblox/solara-launched?pli=1&authuser=1';
  const encoded = encodeXor(target);
  assert.notEqual(encoded, target);
  assert.equal(decodeXor(encoded), target);
});

test('Base64URL codec roundtrips URLs accurately', () => {
  const target = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const encoded = encodeBase64Url(target);
  assert.equal(decodeBase64Url(encoded), target);
});

test('encodeUvUrl and decodeUvUrl support all codecs', () => {
  const target = 'https://www.youtube.com/';
  for (const codec of ['xor', 'base64', 'plain'] as const) {
    const encoded = encodeUvUrl(target, codec);
    assert.equal(decodeUvUrl(encoded, codec), target);
  }
});

test('buildProxiedUrl generates expected Ultraviolet service route', () => {
  const url = buildProxiedUrl('https://www.youtube.com', DEFAULT_UV_PROXY_CONFIG);
  assert.ok(url.startsWith('/api/uv/service/xor/'));
});

test('normalizeAddressInput resolves domains, full URLs, and search terms', () => {
  const engine = 'https://duckduckgo.com/?q=%s';
  assert.equal(normalizeAddressInput('youtube.com', engine), 'https://youtube.com');
  assert.equal(
    normalizeAddressInput('https://sites.google.com/nv.ccsd.net/classblox', engine),
    'https://sites.google.com/nv.ccsd.net/classblox',
  );
  assert.equal(
    normalizeAddressInput('windows 11 desktop', engine),
    'https://duckduckgo.com/?q=windows%2011%20desktop',
  );
});

test('validateProfileName enforces first name requirement and max length', () => {
  assert.equal(validateProfileName('', 'Smith').valid, false);
  assert.equal(validateProfileName('Alex', 'Mercer').valid, true);
  assert.equal(validateProfileName('A'.repeat(61), 'Mercer').valid, false);
});

test('validateProxyJson validates valid JSON and rejects malformed or invalid codecs', () => {
  const validResult = validateProxyJson(JSON.stringify(DEFAULT_UV_PROXY_CONFIG));
  assert.equal(validResult.valid, true);
  assert.equal(validResult.config?.codec, 'xor');

  const badCodec = validateProxyJson(
    JSON.stringify({ ...DEFAULT_UV_PROXY_CONFIG, codec: 'rot13' }),
  );
  assert.equal(badCodec.valid, false);

  const badJson = validateProxyJson('{broken');
  assert.equal(badJson.valid, false);
});

test('rewriteHtmlForProxy injects base tag and proxies anchor links', () => {
  const html = '<html><head><title>Test</title></head><body><a href="/watch?v=1">Go</a></body></html>';
  const out = rewriteHtmlForProxy(html, 'https://www.youtube.com/', '/api/uv/service/', 'xor');
  assert.ok(out.includes('<base href="https://www.youtube.com/">'));
  assert.ok(out.includes('/api/uv/service/xor/'));
});

test('validatePinCode enforces 4-12 numeric digits', () => {
  assert.equal(validatePinCode('1234').valid, true);
  assert.equal(validatePinCode('123456789012').valid, true);
  assert.equal(validatePinCode('123').valid, false);
  assert.equal(validatePinCode('1234567890123').valid, false);
  assert.equal(validatePinCode('12ab').valid, false);
  assert.equal(validatePinCode('').valid, false);
});
