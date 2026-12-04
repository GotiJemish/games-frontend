"use client";

import React from "react";

interface TableProps<T> {
  headers: React.ReactNode[];
  data: T[];
  renderRow: (item: T, index: number) => React.ReactNode;
  emptyMessage?: string;
  className?: string;
}

export function Table<T>({
  headers,
  data,
  renderRow,
  emptyMessage = "No records found.",
  className = ""
}: TableProps<T>) {
  return (
    <div className={`overflow-x-auto w-full border border-slate-300 dark:border-cyan-500/25 bg-white/95 dark:bg-[#081122]/90 rounded-[6px] surface-3d dark:backdrop-blur-xl ${className}`}>
      <table className="min-w-full divide-y divide-slate-200 dark:divide-cyan-500/15 text-left border-collapse select-none">
        <thead className="bg-gradient-to-b from-slate-100 to-slate-200/70 dark:from-slate-900/95 dark:to-[#040914]/95">
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                className="px-5 py-4 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-cyan-300 border-b border-slate-300 dark:border-cyan-500/25"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-850">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={headers.length}
                className="px-5 py-12 text-center text-xs text-zinc-500 dark:text-zinc-500 font-medium"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((item, index) => renderRow(item, index))
          )}
        </tbody>
      </table>
    </div>
  );
}
