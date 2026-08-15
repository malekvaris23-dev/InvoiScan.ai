import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import { Modal as BaseModal, Badge as BaseBadge, Avatar as BaseAvatar, Spinner as BaseSpinner } from '@/components/ui'

export function Card({ title, description, children, className }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <div className={clsx('glass-card rounded-md p-6', className)}>
      {title && <h2 className="text-lg font-bold text-text">{title}</h2>}
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      {title && <div className="mt-5" />}
      {children}
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}

export const Modal = BaseModal
export const Badge = BaseBadge
export const Avatar = BaseAvatar
export const Spinner = BaseSpinner
