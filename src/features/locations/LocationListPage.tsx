import { Link } from "react-router";
import { useLingui } from "@lingui/react/macro";
import { useDataset } from "@/data/store";
import { entityHref } from "@/data/links";
import { ListPage } from "@/components/Page";
import { GameIcon } from "@/components/GameIcon";
import { useLocaleText } from "@/i18n/useLocaleText";
import { useDocumentTitle } from "@/lib/hooks";

export default function LocationListPage() {
  const { t } = useLingui();
  const locations = useDataset("locations");
  const { tr, other } = useLocaleText();
  useDocumentTitle(t`Locations`);
  return (
    <ListPage title={t`Locations`} count={locations.length}>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((location) => (
          <li key={location.id}>
            <Link
              to={entityHref("location", location.id)}
              className="pressable flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5 hover:border-faint"
            >
              <GameIcon path={`${location.map}-mini`} size={56} className="rounded-md" />
              <span className="min-w-0">
                <span className="block font-medium">{tr(location.name)}</span>
                {other(location.name) && <span className="block truncate text-xs text-faint">{other(location.name)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ListPage>
  );
}
