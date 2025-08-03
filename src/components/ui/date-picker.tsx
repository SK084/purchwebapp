import { forwardRef } from 'react'
import ReactDatePicker from 'react-datepicker'
import { Control, Controller, FieldValues, Path } from 'react-hook-form'
import { cn } from '@/lib/utils'
import "react-datepicker/dist/react-datepicker.css"

interface DatePickerProps<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  className?: string
  dateFormat?: string
  disabled?: boolean
  placeholder?: string
}

export function DatePicker<T extends FieldValues>({ 
  control, 
  name,
  className,
  dateFormat = "yyyy-MM-dd",
  disabled,
  placeholder,
}: DatePickerProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => (
        <ReactDatePicker
          selected={value}
          onChange={onChange}
          className={cn(
            'block w-full rounded-md border-gray-300 shadow-sm',
            'focus:border-primary focus:ring-primary sm:text-sm',
            'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500',
            className
          )}
          dateFormat={dateFormat}
          disabled={disabled}
          placeholderText={placeholder}
        />
      )}
    />
  )
} 