import * as React from 'react'
import { cn } from '@/lib/utils'
import { ChevronDown, Check } from 'lucide-react'

interface SelectContextValue {
  value?: string
  onValueChange?: (value: string) => void
  open: boolean
  setOpen: (open: boolean) => void
  selectedLabel?: string
  setSelectedLabel?: (label: string) => void
}

const SelectContext = React.createContext<SelectContextValue>({
  open: false,
  setOpen: () => {},
})

interface SelectProps {
  value?: string
  onValueChange?: (value: string) => void
  children: React.ReactNode
}

const Select = ({ value, onValueChange, children }: SelectProps) => {
  const [open, setOpen] = React.useState(false)
  const [selectedLabel, setSelectedLabel] = React.useState<string>('')
  const ref = React.useRef<HTMLDivElement>(null)

  // Find and set label when value changes (for pre-selected values or external changes)
  React.useEffect(() => {
    if (!value) {
      setSelectedLabel('')
      return
    }

    // Try to find the label from the DOM
    const findLabel = () => {
      const wrapper = ref.current
      if (!wrapper) return null
      const items = wrapper.querySelectorAll('[data-select-value]')
      let found: string | null = null
      items.forEach((item) => {
        if (item.getAttribute('data-select-value') === value) {
          // Get text content but remove the checkmark icon text
          const fullText = item.textContent || ''
          found = fullText
        }
      })
      return found
    }

    const label = findLabel()
    if (label) {
      setSelectedLabel(label)
    } else {
      // Retry after a delay for async-loaded options
      const timeoutId = setTimeout(() => {
        const delayedLabel = findLabel()
        if (delayedLabel) {
          setSelectedLabel(delayedLabel)
        }
      }, 100)
      return () => clearTimeout(timeoutId)
    }
  }, [value])

  React.useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open])

  return (
    <SelectContext.Provider value={{ value, onValueChange, open, setOpen, selectedLabel, setSelectedLabel }}>
      <div ref={ref} className="relative">
        {children}
      </div>
    </SelectContext.Provider>
  )
}

interface SelectTriggerProps {
  className?: string
  children: React.ReactNode
}

const SelectTrigger = React.forwardRef<HTMLDivElement, SelectTriggerProps>(
  ({ className, children }, ref) => {
    const { open, setOpen } = React.useContext(SelectContext)

    const handleClick = (e: React.MouseEvent) => {
      // Only toggle if the click target is the trigger itself or SelectValue,
      // not a SelectItem inside a nested SelectContent
      const target = e.target as HTMLElement
      if (target.closest('[data-select-item]')) return
      setOpen(!open)
    }

    return (
      <div ref={ref} className="relative">
        <div
          role="combobox"
          aria-expanded={open}
          onClick={handleClick}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-lg border border-slate-200',
            'bg-white px-3 py-2 text-sm shadow-sm cursor-pointer',
            'hover:border-slate-300 hover:bg-slate-50/50',
            'focus:outline-none focus:ring-2 focus:ring-[#780E20]/20 focus:border-[#780E20]/40',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'transition-all duration-200',
            open && 'ring-2 ring-[#780E20]/20 border-[#780E20]/40',
            className,
          )}
        >
          <span className="truncate text-left flex-1">{
            // Render only SelectValue children in the trigger display area;
            // SelectContent children are rendered but positioned absolutely
            React.Children.map(children, (child) => {
              if (React.isValidElement(child) && (child.type === SelectValue)) {
                return child
              }
              return null
            })
          }</span>
          <ChevronDown className={cn(
            'ml-2 h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-200',
            open && 'rotate-180 text-[#780E20]',
          )} />
        </div>
        {/* Render SelectContent children (positioned absolutely, outside the button-like div) */}
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child) && child.type === SelectContent) {
            return child
          }
          return null
        })}
      </div>
    )
  },
)
SelectTrigger.displayName = 'SelectTrigger'

const SelectValue = ({ placeholder }: { placeholder?: string }) => {
  return <SelectValueInner placeholder={placeholder} />
}

const SelectValueInner = ({ placeholder }: { placeholder?: string }) => {
  const { value, selectedLabel } = React.useContext(SelectContext)

  // Use the stored label if available, otherwise show placeholder
  const displayText = selectedLabel || placeholder || 'Select...'
  const isPlaceholder = !selectedLabel

  return (
    <span className={cn(isPlaceholder && 'text-slate-400')}>
      {displayText}
    </span>
  )
}

interface SelectContentProps {
  children: React.ReactNode
  className?: string
}

const SelectContent = ({ children, className }: SelectContentProps) => {
  const { open } = React.useContext(SelectContext)
  const contentRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open || !contentRef.current) return
    const el = contentRef.current
    const rect = el.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.top
    if (spaceBelow < rect.height && rect.top > rect.height) {
      el.style.bottom = '100%'
      el.style.top = 'auto'
      el.style.marginBottom = '4px'
      el.style.marginTop = '0'
    } else {
      el.style.top = '100%'
      el.style.bottom = 'auto'
      el.style.marginTop = '4px'
      el.style.marginBottom = '0'
    }
  }, [open])

  if (!open) {
    return (
      <div className="hidden" aria-hidden="true">
        {children}
      </div>
    )
  }

  return (
    <div
      ref={contentRef}
      className={cn(
        'absolute left-0 z-50 w-full',
        'mt-1 overflow-hidden rounded-xl border border-slate-200',
        'bg-white shadow-xl shadow-slate-200/50',
        'animate-in fade-in-0 zoom-in-95 duration-150',
        className,
      )}
      role="listbox"
    >
      <div className="max-h-64 overflow-y-auto p-1">
        {children}
      </div>
    </div>
  )
}

interface SelectItemProps {
  value: string
  children: React.ReactNode
  className?: string
}

const SelectItem = ({ value: itemValue, children, className }: SelectItemProps) => {
  const { value, onValueChange, setOpen, setSelectedLabel } = React.useContext(SelectContext)
  const isSelected = value === itemValue

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onValueChange?.(itemValue)
    // Store the label text when item is selected
    const labelText = typeof children === 'string' ? children : (e.currentTarget.textContent || '')
    setSelectedLabel?.(labelText)
    setOpen(false)
  }

  return (
    <div
      role="option"
      aria-selected={isSelected}
      data-select-value={itemValue}
      data-select-item="true"
      onClick={handleClick}
      className={cn(
        'relative flex items-center rounded-lg px-3 py-2.5 text-sm cursor-pointer select-none',
        'transition-colors duration-150',
        isSelected
          ? 'bg-[#780E20]/5 text-[#780E20] font-medium'
          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900',
        className,
      )}
    >
      <span className="flex-1 truncate">{children}</span>
      {isSelected && (
        <Check className="ml-2 h-4 w-4 flex-shrink-0 text-[#780E20]" />
      )}
    </div>
  )
}

export { Select, SelectTrigger, SelectContent, SelectItem, SelectValue }
