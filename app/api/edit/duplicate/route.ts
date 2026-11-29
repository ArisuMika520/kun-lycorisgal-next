import { NextRequest, NextResponse } from 'next/server'
import { kunParseGetQuery } from '~/app/api/utils/parseQuery'
import { verifyHeaderCookie } from '~/middleware/_verifyHeaderCookie'
import { prisma } from '~/prisma/index'
import { duplicateSchema } from '~/validations/edit'
import { parseVndbWorkId } from '~/utils/vndbId'

// 只用于提醒，列出前若干条足够让发布者判断，避免异常数据一次返回过多
const MAX_DUPLICATES = 20

/**
 * 查找已使用同一 VNDB ID 的条目。
 *
 * VNDB ID 不是唯一字段（同一作品可能有多个条目），创建和编辑都不会因此被拦截；
 * 这里的结果只用于在表单里提醒发布者。`excludePatchId` 用于编辑页排除当前条目。
 */
const findVndbDuplicates = async (
  vndbId: string,
  excludePatchId?: number
): Promise<VndbDuplicatePatch[]> => {
  const patches = await prisma.patch.findMany({
    where: {
      vndb_id: { equals: vndbId, mode: 'insensitive' },
      ...(excludePatchId ? { id: { not: excludePatchId } } : {})
    },
    select: { unique_id: true, name: true, created: true },
    orderBy: { created: 'asc' },
    take: MAX_DUPLICATES
  })

  return patches.map((patch) => ({
    uniqueId: patch.unique_id,
    name: patch.name,
    created: patch.created
  }))
}

export const GET = async (req: NextRequest) => {
  const input = kunParseGetQuery(req, duplicateSchema)
  if (typeof input === 'string') {
    return NextResponse.json({ error: input }, { status: 400 })
  }

  // 返回的是条目名称列表（含 NSFW 条目），与创建权限保持一致，仅管理员可查
  const payload = await verifyHeaderCookie(req)
  if (!payload) {
    return NextResponse.json({ error: '用户未登录' }, { status: 401 })
  }
  if (payload.role < 3) {
    return NextResponse.json({ error: '本接口仅管理员可用' }, { status: 403 })
  }

  const parsed = parseVndbWorkId(input.vndbId)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.message }, { status: 400 })
  }

  const patches = await findVndbDuplicates(parsed.id, input.excludeId)
  return NextResponse.json({
    vndbId: parsed.id,
    patches
  } satisfies VndbDuplicateResponse)
}
