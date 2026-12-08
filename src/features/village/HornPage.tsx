import { useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import type { HornMelody } from "@/data/schema";
import { useDataset } from "@/data/store";
import { ListPage } from "@/components/Page";
import { Select } from "@/components/Select";
import { useLocaleText } from "@/i18n/useLocaleText";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";
import { HornNotes, useNotesLabel } from "./HornNotes";

function MelodyRow({ melody }: { melody: HornMelody }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-b border-line py-2.5 sm:grid-cols-[7rem_1fr_auto]">
      <HornNotes notes={melody.song} size={22} />
      <span className="text-sm">{melody.effects.map((effect) => tr(effect)).join(", ")}</span>
      <span className="tabular col-span-2 font-mono text-xs text-faint sm:col-span-1 sm:text-right">
        {melody.duration !== "N/A" && t`${melody.duration} s`}
        {melody.extension !== "N/A" && ` · ${melody.extension}`}
      </span>
    </li>
  );
}

export default function HornPage() {
  const { t } = useLingui();
  const { horn } = useDataset("misc");
  const { locale } = useLocaleText();
  const [notes, setNotes] = useUrlState("notes", "");
  const notesLabel = useNotesLabel();
  useDocumentTitle(t`Horn melodies`);

  const noteSets = useMemo(() => [...new Set(horn.map((melody) => melody.notes))], [horn]);
  const selected = notes && noteSets.includes(notes) ? notes : noteSets[0] ?? "";
  const melodies = horn.filter((melody) => melody.notes === selected);

  return (
    <ListPage
      title={t`Horn melodies`}
      count={melodies.length}
      filters={
        <div className="space-y-1.5 sm:w-80">
          <p className="text-sm text-muted">{t`Notes of your horn`}</p>
          <Select
            label={t`Notes of your horn`}
            value={selected}
            onChange={setNotes}
            options={noteSets.map((value) => ({
              value,
              label: notesLabel(value),
              icon: <HornNotes notes={value} size={20} />,
            }))}
          />
        </div>
      }
    >
      {locale === "fr" && (
        <p className="mb-3 text-sm text-faint">{t`Melody effects are only available in English in the sources.`}</p>
      )}
      <ul>
        {melodies.map((melody) => (
          <MelodyRow key={melody.song} melody={melody} />
        ))}
      </ul>
    </ListPage>
  );
}
