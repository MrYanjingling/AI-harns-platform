import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Card } from '../ui/Card'

export function ListTableCard({
  children,
  pagination,
  className,
  scrollClassName,
}: {
  children: ReactNode
  pagination?: ReactNode
  className?: string
  scrollClassName?: string
}) {
  return (
    <Card className={cn('flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg', className)}>
      <div className={cn('min-h-0 flex-1 overflow-auto', scrollClassName)}>{children}</div>
      {pagination ? (
        <div className="flex shrink-0 items-center justify-end overflow-x-auto border-t border-border bg-surface px-4 py-2.5">
          {pagination}
        </div>
      ) : null}
    </Card>
  )
}
