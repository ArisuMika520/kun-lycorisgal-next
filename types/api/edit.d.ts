/**
 * `GET /api/edit/duplicate` 返回的同 VNDB ID 条目。
 * VNDB ID 允许重复，这份列表只用于提醒发布者，不阻止发布。
 */
interface VndbDuplicatePatch {
  uniqueId: string
  name: string
  created: Date | string
}

interface VndbDuplicateResponse {
  vndbId: string
  patches: VndbDuplicatePatch[]
}
