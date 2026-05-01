import * as React from 'react'

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onCheckedChange?: (checked: boolean) => void
}

export function Checkbox({ className = '', onCheckedChange, onChange, ...props }: CheckboxProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onCheckedChange?.(e.target.checked)
    onChange?.(e)
  }

  return (
    <input
      type="checkbox"
      className={`h-4 w-4 rounded border-gray-300 text-[#8B1A1A] focus:ring-[#8B1A1A] ${className}`}
      onChange={handleChange}
      {...props}
    />
  )
}
