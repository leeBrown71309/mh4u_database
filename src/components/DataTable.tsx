import type { ReactNode } from "react";

export interface Column {
  key: string;
  header: ReactNode;
  /** Numbers are right-aligned and monospaced so columns can be compared at a glance. */
  numeric?: boolean;
}

interface DataTableProps {
  columns: Column[];
  rows: { key: string | number; cells: ReactNode[] }[];
  caption?: string;
}

/**
 * Dense comparison table (hitzones, status, ammo). Scrolls horizontally on phones with the
 * first column pinned so the row label stays visible.
 */
export function DataTable({ columns, rows, caption }: DataTableProps) {
  return (
    <div className="scroll-shadow-x -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key}
                scope="col"
                className={`border-b border-line px-2.5 pb-2 text-xs font-medium whitespace-nowrap text-faint ${
                  column.numeric ? "text-right" : "text-left"
                } ${index === 0 ? "sticky left-0 z-[1] bg-bg pl-0" : ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="group">
              {row.cells.map((cell, index) => {
                const column = columns[index];
                return index === 0 ? (
                  <th
                    key={column?.key ?? index}
                    scope="row"
                    className="sticky left-0 z-[1] border-b border-line bg-bg py-2 pr-3 text-left font-normal whitespace-nowrap group-hover:bg-surface-2"
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={column?.key ?? index}
                    className={`border-b border-line px-2.5 py-2 whitespace-nowrap group-hover:bg-surface-2 ${
                      column?.numeric ? "tabular text-right font-mono" : ""
                    }`}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
