'use client'

import { useEffect, useState } from 'react'
import { Link } from '@heroui/react'
import { TriangleAlert } from 'lucide-react'
import { useDebounce } from 'use-debounce'
import { fetchVndbDuplicates } from './vndbDuplicate'

/** 同 VNDB ID 条目列表，链接新开标签页，避免丢失正在填写的表单 */
export const VndbDuplicateList = ({
  patches
}: {
  patches: VndbDuplicatePatch[]
}) => (
  <ul className="space-y-1">
    {patches.map((patch) => (
      <li key={patch.uniqueId}>
        <Link
          isExternal
          showAnchorIcon
          href={`/${patch.uniqueId}`}
          size="sm"
          underline="hover"
        >
          {patch.name}（/{patch.uniqueId}）
        </Link>
      </li>
    ))}
  </ul>
)

interface Props {
  vndbId: string
  // 编辑页传入当前条目 ID，避免把自己算作重复
  excludePatchId?: number
}

/**
 * 输入 VNDB ID 后自动提示已使用同一 ID 的条目。
 * 只做提醒：查询失败时静默不显示，不影响填写和发布。
 */
export const VndbDuplicateNotice = ({ vndbId, excludePatchId }: Props) => {
  const [debouncedVndbId] = useDebounce(vndbId.trim(), 500)
  const [patches, setPatches] = useState<VndbDuplicatePatch[]>([])

  useEffect(() => {
    let cancelled = false

    fetchVndbDuplicates(debouncedVndbId, excludePatchId)
      .then((result) => {
        if (!cancelled) setPatches(result)
      })
      .catch(() => {
        if (!cancelled) setPatches([])
      })

    return () => {
      cancelled = true
    }
  }, [debouncedVndbId, excludePatchId])

  if (!patches.length) {
    return null
  }

  return (
    <div className="flex gap-2 p-3 text-sm border rounded-lg border-warning-200 bg-warning-50 text-warning-700">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        <p>
          已有 {patches.length} 个游戏使用了该 VNDB ID。VNDB ID
          允许重复，请确认不是重复发布。
        </p>
        <VndbDuplicateList patches={patches} />
      </div>
    </div>
  )
}
