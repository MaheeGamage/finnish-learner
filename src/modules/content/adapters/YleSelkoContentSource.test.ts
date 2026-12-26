import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yleSelkoContentSource } from './YleSelkoContentSource.ts';

const id = (url: string) => `yle:${encodeURIComponent(url)}`;

/** Runs `run` with fetch answering `html`; returns the addresses it was asked for. */
async function withPage(html: string, run: () => Promise<void>): Promise<string[]> {
  const real = globalThis.fetch;
  const asked: string[] = [];
  globalThis.fetch = (async (url: string) => {
    asked.push(String(url));
    return new Response(html);
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return asked;
}

test('an article is its headings and paragraphs, without menus, icons or styling', async () => {
  const html =
    '<title>Selkouutiset | Yle</title><nav><p>Valikko tässä</p></nav><article><h2>Uutinen</h2>' +
    '<p class="a">Tänään sataa lunta.</p><svg><path d="M0"/></svg><button>Jaa</button>' +
    '<style>.x { color: red; }</style><p>Huomenna on aurinkoista.</p></article>';
  await withPage(html, async () => {
    const item = await yleSelkoContentSource.getById(id('https://yle.fi/a/74-1'));
    assert.equal(item?.content.replace(/\n+/g, '|'), 'Uutinen|Tänään sataa lunta.|Huomenna on aurinkoista.');
  });
});

test('only yle.fi pages are ever fetched', async () => {
  const others = ['http://localhost:3000/', 'https://notyle.fi/a', 'https://yle.fi.example.com/', 'http://yle.fi/a', 'x'];
  const asked = await withPage('<article><p>Salaisuus tässä.</p></article>', async () => {
    for (const url of others) assert.equal(await yleSelkoContentSource.getById(id(url)), null, url);
  });
  assert.deepEqual(asked, []);
});
