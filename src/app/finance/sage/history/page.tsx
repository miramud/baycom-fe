'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { useState, useEffect } from 'react'
import { Activity, Download, Upload, CheckCircle, XCircle, AlertCircle, Calendar, RefreshCw } from 'lucide-react'

interface SyncRecord {
  id: number
  sync_type: 'import' | 'export'
  data_type: 'chart_of_accounts' | 'transactions'
  status: 'success' | 'failed' | 'partial'
  records_count: number
  failed_count: number
  created_at: string
  created_by: string
  error_message?: string
}

export default function SyncHistoryPage() {
  const [records, setRecords] = useState<SyncRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    fetchSyncHistory()
  }, [])

  const fetchSyncHistory = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/finance/sage/history/', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setRecords(data.results || data)
      }
    } catch (error) {
      console.error('Error fetching sync history:', error)
      // Mock data for demonstration
      setRecords([
        {
          id: 1,
          sync_type: 'import',
          data_type: 'chart_of_accounts',
          status: 'success',
          records_count: 150,
          failed_count: 0,
          created_at: '2026-08-25T10:30:00Z',
          created_by: 'John Doe',
        },
        {
          id: 2,
          sync_type: 'export',
          data_type: 'transactions',
          status: 'success',
          records_count: 3242,
          failed_count: 0,
          created_at: '2026-08-24T14:15:00Z',
          created_by: 'Jane Smith',
        },
        {
          id: 3,
          sync_type: 'import',
          data_type: 'transactions',
          status: 'partial',
          records_count: 1200,
          failed_count: 15,
          created_at: '2026-08-23T09:00:00Z',
          created_by: 'John Doe',
          error_message: '15 records failed validation',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'partial':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    const classes = {
      success: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      partial: 'bg-yellow-100 text-yellow-800',
    }

    return (
      <span
        className={`px-2 py-1 text-xs font-medium rounded-full ${
          classes[status as keyof typeof classes]
        }`}
      >
        {status}
      </span>
    )
  }

  const filteredRecords = records.filter((record) => {
    const matchesType =
      filterType === 'all' || record.sync_type === filterType || record.data_type === filterType
    const matchesStatus = filterStatus === 'all' || record.status === filterStatus

    return matchesType && matchesStatus
  })

  return (
    <AppLayout>
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sage Sync History</h1>
          <p className="text-gray-600 mt-1">
            View history of all imports and exports with Sage accounting software
          </p>
        </div>
        <button
          onClick={fetchSyncHistory}
          disabled={loading}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Syncs</p>
              <p className="text-2xl font-bold text-gray-900">{records.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Successful</p>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.status === 'success').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Partial</p>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.status === 'partial').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Failed</p>
              <p className="text-2xl font-bold text-gray-900">
                {records.filter((r) => r.status === 'failed').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Types</option>
              <option value="import">Imports</option>
              <option value="export">Exports</option>
              <option value="chart_of_accounts">Chart of Accounts</option>
              <option value="transactions">Transactions</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="success">Successful</option>
              <option value="partial">Partial</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2" />
            <p>Loading sync history...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Activity className="w-8 h-8 mx-auto mb-2" />
            <p>No sync records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sync Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Records
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {new Date(record.created_at).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center gap-2">
                        {record.sync_type === 'import' ? (
                          <Upload className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Download className="w-4 h-4 text-green-600" />
                        )}
                        <span className="font-medium text-gray-900">
                          {record.sync_type === 'import' ? 'Import' : 'Export'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {record.data_type === 'chart_of_accounts'
                        ? 'Chart of Accounts'
                        : 'Transactions'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>
                        <div className="font-medium">{record.records_count} total</div>
                        {record.failed_count > 0 && (
                          <div className="text-red-600 text-xs">
                            {record.failed_count} failed
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(record.status)}
                        {getStatusBadge(record.status)}
                      </div>
                      {record.error_message && (
                        <div className="text-xs text-red-600 mt-1">
                          {record.error_message}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {record.created_by}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
    </AppLayout>
  )
}
