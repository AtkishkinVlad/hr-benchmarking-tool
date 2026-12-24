import type { ReactNode, SVGProps } from 'react'

interface IconProperties extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number
}

function Icon({ size = 20, children, ...rest }: IconProperties & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const PlusIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)

export const SearchIcon = (p: IconProperties) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4-4" />
  </Icon>
)

export const SparkleIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M12 3c.6 5.9 2.4 8.2 7 9-4.6.8-6.4 3.1-7 9-.6-5.9-2.4-8.2-7-9 4.6-.8 6.4-3.1 7-9z" />
  </Icon>
)

export const BarChartIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M4 4v16h16" />
    <path d="M8.5 16v-4M12.5 16V8M16.5 16v-6" />
  </Icon>
)

export const DatabaseIcon = (p: IconProperties) => (
  <Icon {...p}>
    <ellipse cx="12" cy="6" rx="7" ry="3" />
    <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
    <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
  </Icon>
)

export const CopyIcon = (p: IconProperties) => (
  <Icon {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Icon>
)

export const ChevronRightIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
)

export const CheckIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
)

export const WarningIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M12 4 2.8 19.5h18.4L12 4z" />
    <path d="M12 10v4.5M12 17.2v.1" />
  </Icon>
)

export const RefreshIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M20 12a8 8 0 1 1-2.5-5.8" />
    <path d="M20 4v5h-5" />
  </Icon>
)

export const ArrowUpIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
)

export const BookmarkIcon = ({ filled = false, ...p }: IconProperties & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M7 4h10v16l-5-3.5L7 20V4z" />
  </Icon>
)

export const MenuIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
)

export const FileIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M9.5 12.5h5M9.5 16h5" />
  </Icon>
)

export const UploadIcon = (p: IconProperties) => (
  <Icon {...p}>
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 14v5h14v-5" />
  </Icon>
)
