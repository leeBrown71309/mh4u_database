import { useLingui } from "@lingui/react/macro";
import { GameIcon } from "@/components/GameIcon";

/** Note letters of the source data and the matching in-game note icon. */
const NOTE_ICONS: Record<string, string> = {
  W: "ui/note-white",
  R: "ui/note-red",
  B: "ui/note-blue",
  G: "ui/note-green",
  C: "ui/note-aqua",
  Y: "ui/note-yellow",
  P: "ui/note-purple",
  O: "ui/note-orange",
};

function useNoteNames(): Record<string, string> {
  const { t } = useLingui();
  return {
    W: t`White`,
    R: t`Red`,
    B: t`Blue`,
    G: t`Green`,
    C: t`Cyan`,
    Y: t`Yellow`,
    P: t`Purple`,
    O: t`Orange`,
  };
}

/** "WBR" -> "White, Blue, Red" in the active language. */
export function useNotesLabel(): (notes: string) => string {
  const names = useNoteNames();
  return (notes) => [...notes].map((note) => names[note] ?? note).join(", ");
}

/** A sequence of horn notes ("WRB") drawn with the game's note icons. */
export function HornNotes({ notes, size = 20 }: { notes: string; size?: number }) {
  const label = useNotesLabel()(notes);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label} title={label}>
      {[...notes].map((note, index) => (
        <GameIcon key={index} path={NOTE_ICONS[note]} size={size} />
      ))}
    </span>
  );
}
