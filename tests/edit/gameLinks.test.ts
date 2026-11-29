import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildGameLinkSection,
  normalizeGameLinkHref
} from '../../app/api/edit/_gameLinks'

test('adds https to links pasted without a scheme', () => {
  assert.equal(
    normalizeGameLinkHref('www.example.com'),
    'https://www.example.com/'
  )
  assert.equal(
    normalizeGameLinkHref('example.com:8080/game'),
    'https://example.com:8080/game'
  )
  assert.equal(
    normalizeGameLinkHref('  http://example.com/a  '),
    'http://example.com/a'
  )
})

test('drops empty and non-http links', () => {
  assert.equal(normalizeGameLinkHref(''), null)
  assert.equal(normalizeGameLinkHref('   '), null)
  assert.equal(normalizeGameLinkHref('javascript:alert(1)'), null)
  assert.equal(normalizeGameLinkHref('mailto:a@example.com'), null)
  assert.equal(normalizeGameLinkHref('ftp://example.com/'), null)
})

test('escapes characters that would break the kun-link directive', () => {
  const href = normalizeGameLinkHref('https://example.com/?q="a"}')
  assert.ok(href)
  assert.ok(!href.includes('"') && !href.includes('}'))
})

test('builds the related links section in the format the detail page parses', () => {
  const section = buildGameLinkSection(
    JSON.stringify([
      { name: '官方', link: 'www.example.com' },
      { name: '', link: 'https://example.org/' },
      { name: '空链接', link: '' },
      { name: '名称"带}引号', link: 'https://example.net/' }
    ])
  )

  assert.equal(
    section,
    '\n\n## 相关链接\n\n' +
      '::kun-link{text="官方" href="https://www.example.com/"}\n\n' +
      '::kun-link{text="链接" href="https://example.org/"}\n\n' +
      '::kun-link{text="名称带引号" href="https://example.net/"}'
  )
})

test('returns an empty string when there is nothing usable', () => {
  assert.equal(buildGameLinkSection(undefined), '')
  assert.equal(buildGameLinkSection('not json'), '')
  assert.equal(buildGameLinkSection('[]'), '')
  assert.equal(
    buildGameLinkSection(JSON.stringify([{ name: 'x', link: '' }])),
    ''
  )
})
