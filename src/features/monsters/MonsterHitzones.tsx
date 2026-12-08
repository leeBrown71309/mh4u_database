import { useLingui } from "@lingui/react/macro";
import type { Hitzone } from "@/data/schema";
import { DataTable } from "@/components/DataTable";
import { GameIcon } from "@/components/GameIcon";
import { useLocaleText } from "@/i18n/useLocaleText";

/**
 * Values at or above these thresholds are the parts worth aiming for. They follow the usual
 * community rule of thumb: 45 for raw damage, 20 for elemental damage.
 */
const RAW_WEAK = 45;
const ELEMENT_WEAK = 20;

/** Element columns of `Hitzone.values` (indices 3 to 7) and their icons. */
const ELEMENT_COLUMNS = [
  { index: 3, icon: "ui/fire" },
  { index: 4, icon: "ui/water" },
  { index: 5, icon: "ui/ice" },
  { index: 6, icon: "ui/thunder" },
  { index: 7, icon: "ui/dragon" },
];

function Value({ value, weakAt }: { value: number | undefined; weakAt?: number }) {
  if (value === undefined || value < 0) return <span className="text-faint">·</span>;
  const weak = weakAt !== undefined && value >= weakAt;
  return <span className={weak ? "font-semibold text-accent" : value === 0 ? "text-faint" : ""}>{value}</span>;
}

export function MonsterHitzones({ hitzones }: { hitzones: Hitzone[] }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const elementNames = [t`Fire`, t`Water`, t`Ice`, t`Thunder`, t`Dragon`];
  return (
    <DataTable
      caption={t`Hitzone values`}
      columns={[
        { key: "part", header: t`Part` },
        { key: "cut", header: t`Cut`, numeric: true },
        { key: "impact", header: t`Impact`, numeric: true },
        { key: "shot", header: t`Shot`, numeric: true },
        ...ELEMENT_COLUMNS.map((column, position) => ({
          key: column.icon,
          header: (
            <span className="inline-flex" title={elementNames[position]}>
              <GameIcon path={column.icon} size={16} alt={elementNames[position]} />
            </span>
          ),
          numeric: true,
        })),
        { key: "ko", header: t`Stun`, numeric: true },
      ]}
      rows={hitzones.map((zone, index) => ({
        key: index,
        cells: [
          tr(zone.part),
          <Value key="cut" value={zone.values[0]} weakAt={RAW_WEAK} />,
          <Value key="impact" value={zone.values[1]} weakAt={RAW_WEAK} />,
          <Value key="shot" value={zone.values[2]} weakAt={RAW_WEAK} />,
          ...ELEMENT_COLUMNS.map((column) => (
            <Value key={column.icon} value={zone.values[column.index]} weakAt={ELEMENT_WEAK} />
          )),
          <Value key="ko" value={zone.values[8]} />,
        ],
      }))}
    />
  );
}
