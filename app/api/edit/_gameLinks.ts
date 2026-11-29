interface GameLinkInput {
  name?: unknown
  link?: unknown
}

/**
 * 规范化发布者手填的链接地址。
 *
 * 没写协议的地址（如直接粘贴的 `www.example.com`）补成 `https://`：不补的话，
 * 详情页会把它当作站内相对路径，也不会被识别为“支持正版”的跳转目标。
 * 只保留 http(s)；`"` 和 `}` 会截断 `::kun-link{...}` 指令，转成百分号编码。
 */
export const normalizeGameLinkHref = (raw: string): string | null => {
  const value = raw.trim()
  if (!value) return null

  // `example.com:8080` 的冒号后是端口号，不算协议；`javascript:` 等协议保留原样，随后被丢弃
  const hasScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(value)
  const candidate = hasScheme ? value : `https://${value.replace(/^\/+/, '')}`

  let url: URL
  try {
    url = new URL(candidate)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (!url.hostname) return null

  return url.href.replace(/"/g, '%22').replace(/}/g, '%7D')
}

/** 链接名称同样写进指令属性，去掉会截断属性的字符，空名称回退为“链接” */
const normalizeGameLinkName = (raw: unknown) => {
  const value = typeof raw === 'string' ? raw.replace(/["{}]/g, '').trim() : ''
  return value || '链接'
}

/**
 * 把发布表单的 `gameLinks`（JSON 字符串）转成简介末尾的「相关链接」小节。
 * 格式必须与 `components/patch/header/data.ts` 的解析保持一致。
 * 解析失败或没有有效链接时返回空字符串。
 */
export const buildGameLinkSection = (raw?: string): string => {
  if (!raw) return ''

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    console.error('Error parsing gameLinks', error)
    return ''
  }
  if (!Array.isArray(parsed)) return ''

  const lines = (parsed as GameLinkInput[])
    .map((item) => {
      const href =
        typeof item?.link === 'string' ? normalizeGameLinkHref(item.link) : null
      if (!href) return null
      const text = normalizeGameLinkName(item.name)
      return `::kun-link{text="${text}" href="${href}"}`
    })
    .filter((line): line is string => Boolean(line))

  return lines.length ? `\n\n## 相关链接\n\n${lines.join('\n\n')}` : ''
}
