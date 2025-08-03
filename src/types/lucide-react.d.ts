declare module 'lucide-react' {
  import { FC, SVGProps } from 'react'
  
  export interface IconProps extends SVGProps<SVGSVGElement> {
    size?: string | number
    color?: string
    strokeWidth?: string | number
  }
  
  export type Icon = FC<IconProps>
  
  export const X: Icon
  export const Check: Icon
  export const ChevronDown: Icon
  export const ChevronUp: Icon
  export const Plus: Icon
  export const Pencil: Icon
  export const Trash2: Icon
  export const Settings: Icon
  export const Search: Icon
  export const Download: Icon
  export const ArrowUpDown: Icon
  export const FileText: Icon
  export const ExternalLink: Icon
} 