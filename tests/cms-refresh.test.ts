import assert from "node:assert/strict";
import { test } from "node:test";
import { refreshArticleHtml, SERVICE_METADATA } from "../lib/content/cms-refresh";
import { whatsappLink, settingsWhatsApp } from "../lib/contact/links";

test("public CMS cleanup keeps code, JSON-LD, external links and valid rel values intact", () => {
  const html = '<h1 id="title">Heading</h1><script type="application/ld+json">{"text":"<h1>keep</h1>"}</script><pre><h1>code</h1></pre><a href="/projects/gr-pest-control?via=blog#work" rel="nofollow noopener">Project</a><a href="https://external.example" rel="nofollow">External</a>';
  const cleaned = refreshArticleHtml(html);
  assert.equal(cleaned, '<h2 id="title">Heading</h2><script type="application/ld+json">{"text":"<h1>keep</h1>"}</script><pre><h1>code</h1></pre><a href="/projects/gr-pests-control?via=blog#work" rel="noopener">Project</a><a href="https://external.example" rel="nofollow">External</a>');
  assert.equal(refreshArticleHtml(cleaned), cleaned);
});

test("CMS cleanup does not rewrite third-party or unrelated links", () => {
  const html = '<a href="//example.org/projects/gr-pest-control" rel="nofollow">External</a><a href="https://amandigitalsolutions.com.evil.test/projects/gr-pest-control" rel="nofollow">External</a><a href="https://[" rel="nofollow">Malformed</a><!-- <h1>keep</h1> -->';
  assert.equal(refreshArticleHtml(html), html);
  assert.equal(refreshArticleHtml('<a href="https://www.amandigitalsolutions.com/projects/the-musafir-diaries/" rel="nofollow">Travel</a>'), '<a href="https://www.amandigitalsolutions.com/projects/the-musafir-diaries-travel-website/">Travel</a>');
});

test("service titles and descriptions are distinct", () => {
  const values = Object.values(SERVICE_METADATA);
  assert.equal(values.length, 9);
  assert.equal(new Set(values.map(v => v[0])).size, values.length);
  assert.equal(new Set(values.map(v => v[1])).size, values.length);
});

test("WhatsApp strips valid phone formatting and rejects invalid numbers", () => {
  assert.equal(whatsappLink("+91 (98765) 43210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink("+91 98765 43210", "Hello & goodbye"), "https://wa.me/919876543210?text=Hello%20%26%20goodbye");
  assert.equal(whatsappLink("abc919876543210"), undefined);
  assert.equal(whatsappLink("00919876543210"), undefined);
  assert.equal(whatsappLink("123"), undefined);
  assert.equal(settingsWhatsApp({ whatsappNumber: "invalid", contact: { whatsapp: "+91 9876543210" } }), "https://wa.me/919876543210");
});
