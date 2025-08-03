declare module '@heroicons/react/24/solid' {
  import { ComponentType, SVGProps } from 'react'
  
  export interface IconProps extends SVGProps<SVGSVGElement> {
    size?: string | number
    color?: string
    strokeWidth?: string | number
  }
  
  export type Icon = ComponentType<IconProps>
  
  export const ArrowLeftIcon: Icon
  export const CheckIcon: Icon
  export const ChevronUpDownIcon: Icon
  export const XMarkIcon: ComponentType<SVGProps<SVGSVGElement>>
} 