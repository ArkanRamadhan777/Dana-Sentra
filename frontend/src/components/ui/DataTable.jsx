import React from 'react';
import LoadingState from './LoadingState';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const DataTable = ({
  headers = [], // [{ key: 'name', label: 'Nama', render: (val, item) => ... }]
  data = [],
  loading = false,
  emptyMessage = 'Tidak ada data untuk ditampilkan.',
  pagination = null // { page: 1, totalPages: 5, onPageChange: (p) => ... }
}) => {
  return (
    <div className="memphis-card w-full overflow-hidden mb-6">
      <div className="overflow-x-auto no-visible-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white font-display border-b-3 border-slate-900">
              {headers.map((header) => (
                <th 
                  key={header.key} 
                  className="px-6 py-4 text-sm font-bold tracking-wider select-none first:rounded-tl-lg last:rounded-tr-lg"
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-8">
                  <LoadingState message="Memuat baris data..." />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-12 text-center text-slate-500 font-medium">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((item, index) => (
                <tr 
                  key={item.id || index} 
                  className="hover:bg-slate-50/50 transition-colors font-medium text-slate-700"
                >
                  {headers.map((header) => {
                    const value = item[header.key];
                    return (
                      <td key={header.key} className="px-6 py-4 text-sm whitespace-nowrap">
                        {header.render ? header.render(value, item) : (value !== null && value !== undefined ? String(value) : '-')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-slate-50 border-t-3 border-slate-900">
          <div className="text-sm font-bold text-slate-700 font-display">
            Halaman {pagination.page} dari {pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="p-2 border-2 border-slate-900 rounded bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="p-2 border-2 border-slate-900 rounded bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default DataTable;
