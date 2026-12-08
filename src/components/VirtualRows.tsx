import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface VirtualRowsProps<T> {
  items: T[];
  rowHeight: number;
  getKey: (item: T) => string | number;
  renderRow: (item: T, index: number) => ReactNode;
}

/**
 * Window-scrolled virtual list: only visible rows are in the DOM, so lists of 3 000 armor pieces
 * stay instant on phones while the page keeps its native scroll (and scroll restoration).
 */
export function VirtualRows<T>({ items, rowHeight, getKey, renderRow }: VirtualRowsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  useLayoutEffect(() => {
    setOffset(listRef.current?.offsetTop ?? 0);
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: items.length,
    estimateSize: () => rowHeight,
    overscan: 10,
    scrollMargin: offset,
    getItemKey: (index) => getKey(items[index]!),
    // The list only follows the page scroll, it never drives it. Left to itself, the virtualizer
    // scrolls the window back to the offset it saw when it mounted, which is the previous page's
    // position: a new page then opened halfway down instead of at its top.
    scrollToFn: () => undefined,
  });

  return (
    <div ref={listRef} role="list" className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((row) => (
        <div
          key={row.key}
          role="listitem"
          className="absolute inset-x-0"
          style={{ height: row.size, transform: `translateY(${row.start - virtualizer.options.scrollMargin}px)` }}
        >
          {renderRow(items[row.index]!, row.index)}
        </div>
      ))}
    </div>
  );
}
