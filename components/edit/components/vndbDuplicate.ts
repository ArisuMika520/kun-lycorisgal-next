import { kunFetchGet } from '~/utils/kunFetch'
import { parseVndbWorkId } from '~/utils/vndbId'

/**
 * 查询已使用同一 VNDB ID 的条目，供创建/编辑表单提醒发布者。
 *
 * VNDB ID 允许重复，结果不会阻止发布。ID 为空或格式不合法时直接返回空列表，
 * 格式错误由表单原有校验提示，这里不重复报错。请求失败时抛出，由调用方决定是否忽略。
 */
export const fetchVndbDuplicates = async (
  rawVndbId: string,
  excludePatchId?: number
): Promise<VndbDuplicatePatch[]> => {
  if (!rawVndbId.trim()) {
    return []
  }

  const parsed = parseVndbWorkId(rawVndbId)
  if (!parsed.ok) {
    return []
  }

  const query: Record<string, string | number> = { vndbId: parsed.id }
  if (excludePatchId) {
    query.excludeId = excludePatchId
  }

  const response = await kunFetchGet<VndbDuplicateResponse>(
    '/api/edit/duplicate',
    query
  )
  return response.patches
}
