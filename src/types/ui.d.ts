declare module '@/components/ui/command' {
  import { Command as CommandPrimitive } from 'cmdk'
  import * as React from 'react'

  export const Command: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive>>
  export const CommandInput: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>>
  export const CommandList: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>>
  export const CommandEmpty: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>>
  export const CommandGroup: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>>
  export const CommandItem: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>>
  export const CommandSeparator: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>>
}

declare module '@/components/ui/popover' {
  import * as PopoverPrimitive from '@radix-ui/react-popover'
  import * as React from 'react'

  export const Popover: typeof PopoverPrimitive.Root
  export const PopoverTrigger: typeof PopoverPrimitive.Trigger
  export const PopoverContent: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>>
}

declare module '@/components/ui/dialog' {
  import * as DialogPrimitive from '@radix-ui/react-dialog'
  import * as React from 'react'

  export const Dialog: typeof DialogPrimitive.Root
  export const DialogTrigger: typeof DialogPrimitive.Trigger
  export const DialogContent: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>>
  export const DialogHeader: React.FC<React.HTMLAttributes<HTMLDivElement>>
  export const DialogFooter: React.FC<React.HTMLAttributes<HTMLDivElement>>
  export const DialogTitle: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>
  export const DialogDescription: React.ForwardRefExoticComponent<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>
} 