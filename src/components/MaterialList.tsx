import type { Material } from "@/data/schema";
import { EntityLink } from "./EntityLink";
import { RowValue } from "./Detail";

/** Crafting materials: item link and quantity. */
export function MaterialList({ materials }: { materials: Material[] }) {
  return (
    <ul className="divide-y divide-line">
      {materials.map(([itemId, quantity]) => (
        <li key={itemId}>
          <EntityLink kind="item" id={itemId} className="min-h-10" trailing={<RowValue>×{quantity}</RowValue>} />
        </li>
      ))}
    </ul>
  );
}

/** Small uppercase heading above a sub-list inside a section. */
export function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-1 text-xs font-medium tracking-wide text-faint uppercase">{children}</h3>;
}
