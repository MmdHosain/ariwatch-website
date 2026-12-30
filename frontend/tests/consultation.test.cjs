const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

function loadTs(filename) {
  const instance = new Module(filename);
  instance.filename = filename;
  instance.require = id => require(id);
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  instance._compile(code, filename);
  return instance.exports;
}

const {
  buildConsultationMessage,
  buildWhatsappConsultationUrl,
  buildTelegramConsultationUrl,
} = loadTs(path.resolve(__dirname, '../services/catalog/consultation.ts'));

test('buildConsultationMessage formats Persian and English messages with optional variant and SKU', () => {
  const faMsg = buildConsultationMessage({
    watchName: 'Omega Speedmaster',
    variantLabel: 'Black Dial',
    sku: 'OMG-310',
    pageUrl: 'https://ariwatch.ir/fa/watches/123',
    lang: 'fa',
  });
  assert.match(faMsg, /مدل: Omega Speedmaster/);
  assert.match(faMsg, /مدل\/رنگ: Black Dial/);
  assert.match(faMsg, /کد\/رفرنس: OMG-310/);
  assert.match(faMsg, /لینک: https:\/\/ariwatch\.ir\/fa\/watches\/123/);

  const enMsg = buildConsultationMessage({
    watchName: 'Tudor BB58',
    pageUrl: 'https://ariwatch.ir/en/watches/456',
    lang: 'en',
  });
  assert.match(enMsg, /Model: Tudor BB58/);
  assert.doesNotMatch(enMsg, /Variant:/);
  assert.doesNotMatch(enMsg, /Ref\/SKU:/);
  assert.match(enMsg, /Link: https:\/\/ariwatch\.ir\/en\/watches\/456/);
});

test('buildWhatsappConsultationUrl allows only HTTPS WhatsApp hosts and appends encoded text', () => {
  const waMe = new URL(buildWhatsappConsultationUrl('https://wa.me/989120000000', 'Hello World'));
  assert.equal(waMe.hostname, 'wa.me');
  assert.equal(waMe.searchParams.get('text'), 'Hello World');

  const apiWa = new URL(buildWhatsappConsultationUrl('https://api.whatsapp.com/send?phone=989120000000', 'Hi'));
  assert.equal(apiWa.searchParams.get('phone'), '989120000000');
  assert.equal(apiWa.searchParams.get('text'), 'Hi');

  for (const bad of ['', 'http://wa.me/989120000000', 'javascript:alert(1)', 'https://evil.example/989120000000']) {
    assert.equal(buildWhatsappConsultationUrl(bad, 'Hi'), null);
  }
});

test('buildTelegramConsultationUrl handles usernames, preserves invite links, and rejects invalid URLs', () => {
  const direct = new URL(buildTelegramConsultationUrl('https://t.me/ariwatch', 'سلام آری‌واچ'));
  assert.equal(direct.hostname, 't.me');
  assert.equal(direct.pathname, '/ariwatch');
  assert.equal(direct.searchParams.get('text'), 'سلام آری‌واچ');

  const invite = buildTelegramConsultationUrl('https://t.me/+abc123XYZ', 'Hello');
  assert.equal(invite, 'https://t.me/+abc123XYZ');

  const joinchat = buildTelegramConsultationUrl('https://telegram.me/joinchat/abc123', 'Hello');
  assert.equal(joinchat, 'https://telegram.me/joinchat/abc123');

  for (const bad of ['', 'https://t.me/', 'http://t.me/ariwatch', 'javascript:alert(1)', 'https://evil.example/ariwatch']) {
    assert.equal(buildTelegramConsultationUrl(bad, 'Hi'), null);
  }
});
