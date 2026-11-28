import { Tooltip } from '@heroui/tooltip'
import { Download, Eye, Heart, MessageSquare, Puzzle } from 'lucide-react'
import { cn } from '~/utils/cn'
import { formatNumber } from '~/utils/formatNumber'

interface Props {
  patch: GalgameCard
  disableTooltip?: boolean
  className?: string
  isMobile?: boolean
}

export const KunCardStats = ({
  patch,
  disableTooltip = true,
  isMobile = false,
  className
}: Props) => {
  return (
    <div
      className={cn(
        // 始终只显示一行：允许换行但把高度固定为单行（h-5 = leading-5）并裁掉溢出，
        // 宽度不足时末尾的整项会换到第二行被隐藏，不会出现半截数字，也不会拉高卡片。
        // 靠前的浏览数、下载数优先保留。leading-5 需放在 text-[13px] 之后，
        // 否则会被 tailwind-merge 当作冲突的行高去掉
        'flex h-5 flex-wrap items-center justify-between gap-x-2 overflow-hidden text-[13px] leading-5 text-default-500 sm:text-sm',
        // 卡片模式在多列网格里很窄，保持较小间距以尽量单行展示
        isMobile ? 'sm:justify-start' : 'sm:gap-x-3',
        className
      )}
    >
      <Tooltip isDisabled={disableTooltip} content="浏览数" placement="bottom">
        <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1">
          <Eye className="size-3.5 sm:size-4" />
          <span className="tabular-nums">{formatNumber(patch.view)}</span>
        </div>
      </Tooltip>

      <Tooltip isDisabled={disableTooltip} content="下载数" placement="bottom">
        <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1">
          <Download className="size-3.5 sm:size-4" />
          <span className="tabular-nums">{formatNumber(patch.download)}</span>
        </div>
      </Tooltip>

      <Tooltip isDisabled={disableTooltip} content="收藏数" placement="bottom">
        <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1">
          <Heart className="size-3.5 sm:size-4" />
          <span className="tabular-nums">
            {formatNumber(patch._count.favorite_folder || 0)}
          </span>
        </div>
      </Tooltip>

      {!isMobile && (
        <Tooltip
          isDisabled={disableTooltip}
          content="下载资源数"
          placement="bottom"
        >
          <div className="flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1">
            <Puzzle className="size-3.5 sm:size-4" />
            <span className="tabular-nums">
              {formatNumber(patch._count.resource || 0)}
            </span>
          </div>
        </Tooltip>
      )}

      <Tooltip isDisabled={disableTooltip} content="评论数" placement="bottom">
        <div
          className={cn(
            'flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1',
            isMobile && 'sm:flex hidden'
          )}
        >
          <MessageSquare className="size-3.5 sm:size-4" />
          <span className="tabular-nums">
            {formatNumber(patch._count.comment || 0)}
          </span>
        </div>
      </Tooltip>
    </div>
  )
}
