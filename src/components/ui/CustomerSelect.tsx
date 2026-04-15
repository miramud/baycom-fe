'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, ChevronDown, X, Plus, Loader2 } from 'lucide-react'

export interface CustomerOption {
  id: number
  name: string
  code: string
  phone?: string
  customer_type?: string
}

interface CustomerSelectProps {
  customers: CustomerOption[]
  value: string
  onChange: (name: string) => void
  onCreateNew: (name: string) => Promise<CustomerOption | null>
  placeholder?: string
  disabled?: boolean
  loading?: boolean
}

export function CustomerSelect({
  customers,
  value,
  onChange,
  onCreateNew,
  placeholder = 'Search customer...',
  disabled = false,
  loading = false,
}: CustomerSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const searchLower = search.toLowerCase()
  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(searchLower) ||
    c.code.toLowerCase().includes(searchLower) ||
    (c.phone && c.phone.includes(search))
  )

  const exactMatch = customers.some(c => c.name.toLowerCase() === searchLower)

  const handleSelect = (customer: CustomerOption) => {
    onChange(customer.name)
    setSearch('')
    setIsOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange('')
    setSearch('')
  }

  const handleCreateNew = async () => {
    if (!search.trim()) return
    setCreating(true)
    try {
      const newCustomer = await onCreateNew(search.trim())
      if (newCustomer) {
        onChange(newCustomer.name)
        setSearch('')
        setIsOpen(false)
      }
    } finally {
      setCreating(false)
    }
  }

  const handleInputChange = (val: string) => {
    setSearch(val)
    onChange(val)
    if (!isOpen) setIsOpen(true)
  }

  return (
    <div ref={wrapperRef} className="relative">
      {/* Trigger / Input */}
      <div
        className={`flex items-center border rounded-lg transition-colors ${
          isOpen
            ? 'border-[#780E20] ring-2 ring-[#780E20]/10'
            : 'border-gray-200 hover:border-gray-300'
        } ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white cursor-text'}`}
        onClick={() => { if (!disabled) { setIsOpen(true); setSearch(value || '') } }}
      >
        <Search className="w-4 h-4 text-gray-400 ml-3 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          className="flex-1 px-2.5 py-2 text-sm bg-transparent outline-none placeholder:text-gray-400"
          placeholder={placeholder}
          value={isOpen ? search : value}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => { setIsOpen(true); setSearch(value || '') }}
          disabled={disabled}
        />
        {loading && <Loader2 className="w-4 h-4 text-gray-300 animate-spin mr-2 shrink-0" />}
        {value && !disabled && (
          <button type="button" onClick={handleClear} className="p-1 mr-1 text-gray-300 hover:text-gray-500 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <ChevronDown className={`w-4 h-4 text-gray-400 mr-2.5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl ring-1 ring-black/5 overflow-hidden animate-dialog-enter">
          {/* Results */}
          <div className="overflow-y-auto max-h-52 py-1">
            {filtered.length === 0 && !search.trim() ? (
              <div className="px-4 py-6 text-center text-gray-400 text-sm">
                Start typing to search customers
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-4 py-4 text-center text-gray-400 text-sm">
                No customers match &quot;{search}&quot;
              </div>
            ) : (
              filtered.slice(0, 50).map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => handleSelect(customer)}
                  className={`w-full px-4 py-2.5 text-left hover:bg-gray-50 transition-colors cursor-pointer ${
                    customer.name === value ? 'bg-[#780E20]/[0.03]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-gray-900">{customer.name}</span>
                      {customer.phone && (
                        <span className="text-xs text-gray-400 ml-2">{customer.phone}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono">{customer.code}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Add New Customer — always visible */}
          <div className="border-t border-gray-100 p-2">
            {search.trim() && !exactMatch ? (
              <button
                type="button"
                onClick={handleCreateNew}
                disabled={creating}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#780E20] hover:bg-[#780E20]/[0.04] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Add &quot;{search.trim()}&quot; as new customer
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { if (search.trim()) handleCreateNew(); }}
                disabled={!search.trim() || creating}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-gray-500 hover:text-[#780E20] hover:bg-[#780E20]/[0.04] rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-gray-500"
              >
                <Plus className="w-4 h-4" />
                {search.trim() ? `Add "${search.trim()}" as new customer` : 'Type a name to add new customer'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
