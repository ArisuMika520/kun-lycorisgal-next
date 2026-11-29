import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  collectOfficialHrefs,
  pickOfficialSiteHref
} from '../../lib/nextmoe/affiliateUrl'

test('prefers a link labelled as the official site over earlier links', () => {
  assert.equal(
    pickOfficialSiteHref({
      links: [
        { label: 'Steam', href: 'https://store.steampowered.com/app/1/' },
        { label: '官网', href: 'https://example.com/' }
      ]
    }),
    'https://example.com/'
  )
})

test('falls back to the first related link when none is labelled official', () => {
  assert.equal(
    pickOfficialSiteHref({
      links: [
        { label: 'Steam', href: 'https://store.steampowered.com/app/1/' },
        { label: '汉化发布页', href: 'https://example.org/' }
      ]
    }),
    'https://store.steampowered.com/app/1/'
  )
})

test('skips relative and non-http links when falling back', () => {
  assert.equal(
    pickOfficialSiteHref({
      links: [
        { label: '站内', href: '/abcd1234' },
        { label: '链接', href: 'https://example.net/' }
      ]
    }),
    'https://example.net/'
  )
  assert.equal(
    pickOfficialSiteHref({ links: [{ label: '站内', href: '/abcd1234' }] }),
    null
  )
  assert.equal(pickOfficialSiteHref({ links: [] }), null)
})

test('also finds official links written in the introduction markdown', () => {
  assert.equal(
    pickOfficialSiteHref({
      markdown: '正文 [公式サイト](https://example.jp/)',
      links: [{ label: 'Steam', href: 'https://store.steampowered.com/' }]
    }),
    'https://example.jp/'
  )
})

test('recognises common hand-written official labels', () => {
  for (const label of ['官方', '游戏官网', '公式サイト', 'Official', '官网']) {
    assert.deepEqual(
      collectOfficialHrefs({
        links: [{ label, href: 'https://example.com/' }]
      }),
      ['https://example.com/'],
      label
    )
  }
  assert.deepEqual(
    collectOfficialHrefs({
      links: [{ label: 'Steam', href: 'https://example.com/' }]
    }),
    []
  )
})
