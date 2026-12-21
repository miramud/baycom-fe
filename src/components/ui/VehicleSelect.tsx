'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, ChevronDown, X, Plus, Loader2, Truck } from 'lucide-react'

export interface VehicleOption {
  id: number
  plate_number: string
  vehicle_type?: string
  capacity?: string | number
  default_driver_name?: string | null
  activity?: string | null
  status?: string
}

interface VehicleSelectProps {
  vehicles: VehicleOption[]
  /** Currently-selected value = plate_number string (parent holds the id separately). */
  value: string
  onChange: (plate: string, id: number | null) => void
  onCreateNew: (plate: string) => Promise<VehicleOption | null>
  placeholder?: string
  disabled?: boolean
  loading?: boolean
}

export function VehicleSelect({
  vehicles,
  value,
  onChange,
  onCreateNew,
  placeholder = 'Search truck by plate…',
  disabled = false,
  loading = false,
}: VehicleSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [active, setActive] = useState(0)     // the highlighted truck: Enter or Tab picks it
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
    if (isOpen && inputRef.current) inputRef.current.focus()
  }, [isOpen])

  const searchLower = search.toLowerCase().trim()
  const filtered = vehicles.filter(v =>
    v.plate_number.toLowerCase().includes(searchLower) ||
    (v.vehicle_type && v.vehicle_type.toLowerCase().includes(searchLower)) ||
    (v.default_driver_name && v.default_driver_name.toLowerCase().includes(searchLower))
  )
  const exactMatch = vehicles.some(v => v.plate_number.toLowerCase() === searchLower)
  const shown = filtered.slice(0, 50)
  useEffect(() => { setActive(0) }, [search])

  const handleSelect = (v: VehicleOption) => {
    onChange(v.plate_number, v.id)
    setSearch('')
    setIsOpen(false)
  }

  // Keyboard: ↑/↓ move, Enter or Tab picks the highlighted truck, Esc closes
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(i + 1, Math.max(shown.length - 1, 0))) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (search.trim() && shown[active]) handleSelect(shown[active]) }
    else if (e.key === 'Tab') { if (search.trim() && shown[active]) handleSelect(shown[active]); else setIsOpen(false) }
    else if (e.key === 'Escape') setIsOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange('', null)
    setSearch('')
  }

  const handleCreateNew = async () => {
    if (!search.trim()) return
    setCreating(true)
    try {
      const created = await onCreateNew(search.trim())
      if (created) {
        onChange(created.plate_number, created.id)
        setSearch('')
        setIsOpen(false)
      }
    } finally {
      setCreating(false)
    }
  }

  const handleInputChange = (val: string) => {
    setSearch(val)
    onChange(val, null)
    if (!isOpen) setIsOpen(true)
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={`flex items-center border rounded-lg transition-colors ${
          isOpen
            ? 'border-[#780E20] ring-2 ring-[#780E20]/10'
            : 'border-gray-200 hover:border-gray-300'
        } ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white cursor-text'}`}
        onClick={() => { if (!disabled) { setIsOpen(true); setSearch(value || '') } }}
      >
        <Truck className="w-4 h-4 text-gray-400 ml-3 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          className="flex-1 px-2.5 py-2 text-sm bg-transparent outline-none placeholder:text-gray-400"
          placeholder={placeholder}
          value={isOpen ? search : value}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => { setIsOpen(true); setSearch(value || '') }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        {loading && <Loader2 className="w-4 h-4 text-gray-300 animate-spin mr-2 shrink-0" />}
        {value && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear truck"
            onClick={handleClear}
            className="p-1 mr-1 text-gray-300 hover:text-gray-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <ChevronDown
          className={`w-4 h-4 text-gray-400 mr-2.5 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl ring-1 ring-black/5 overflow-hidden animate-dialog-enter">
          <div className="overflow-y-auto max-h-52 py-1">
            {filtered.length === 0 && !search.trim() ? (
              <div className="px-4 py-6 text-center text-gray-400 text-sm">
                Start typing to search trucks
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-4 py-4 text-center text-gray-400 text-sm">
                No trucks match &quot;{search}&quot;
              </div>
            ) : (
              shown.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => handleSelect(v)}
                  className={`w-full px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    i === active && search.trim() ? 'bg-[#780E20]/[0.06]' : v.plate_number === value ? 'bg-[#780E20]/[0.03]' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-gray-900">{v.plate_number}</span>
                      {v.vehicle_type && (
                        <span className="text-xs text-gray-400 ml-2">{v.vehicle_type}</span>
                      )}
                    </div>
                    {v.default_driver_name && (
                      <span className="text-[10px] text-gray-400 truncate ml-2 max-w-[40%]">
                        {v.default_driver_name}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-gray-100 p-2">
            {search.trim() && !exactMatch ? (
              <button
                type="button"
                onClick={handleCreateNew}
                disabled={creating}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#780E20] hover:bg-[#780E20]/[0.04] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add &quot;{search.trim()}&quot; as new truck
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { if (search.trim()) handleCreateNew() }}
                disabled={!search.trim() || creating}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-gray-500 hover:text-[#780E20] hover:bg-[#780E20]/[0.04] rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-gray-500"
              >
                <Plus className="w-4 h-4" />
                {search.trim() ? `Add "${search.trim()}" as new truck` : 'Type a plate number to add new truck'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
