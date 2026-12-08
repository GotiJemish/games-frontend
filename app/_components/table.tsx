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
    <div className={`overflow-x-auto w-full border border-border bg-card/95 rounded-[6px] surface-3d dark:backdrop-blur-xl ${className}`}>
      <table className="min-w-full divide-y divide-border-subtle text-left border-collapse select-none">
        <thead className="bg-surface-subtle">
          <tr>
            {headers.map((header, idx) => (
              <th
                key={idx}
                className="px-5 py-4 font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={headers.length}
                className="px-5 py-12 text-center text-xs text-subtle-foreground font-medium"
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
