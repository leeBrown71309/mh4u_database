export interface KiranicoQuestRow {
  stars: number;
  name: string;
  goal: string;
  subGoal: string;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

/** Decodes the HTML entities Kiranico uses (named Latin-1 accents and numeric references). */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code.startsWith("#x") || code.startsWith("#X")) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith("#")) return String.fromCodePoint(parseInt(code.slice(1), 10));
    const named = ENTITIES[code.toLowerCase()];
    if (named) return named;
    // Latin-1 accented letters: &eacute; &Egrave; &ecirc; &ccedil; ...
    const accent = /^([a-z])(acute|grave|circ|uml|cedil|tilde|ring)$/i.exec(code);
    if (accent) {
      const marks: Record<string, string> = {
        acute: "́",
        grave: "̀",
        circ: "̂",
        uml: "̈",
        cedil: "̧",
        tilde: "̃",
        ring: "̊",
      };
      return `${accent[1]}${marks[accent[2]!.toLowerCase()]}`.normalize("NFC");
    }
    if (code === "oelig") return "œ";
    if (code === "OElig") return "Œ";
    return whole;
  });
}

const clean = (text: string): string => decodeEntities(text).replace(/\s+/g, " ").trim();

/**
 * Parses a Kiranico quest list page. Each quest spans two table rows:
 * row 1 = "<Hub> <stars>", name link, type, monsters, main goal, rewards; row 2 = location, sub goal.
 */
export function parseKiranicoQuestRows(html: string): KiranicoQuestRow[] {
  const pattern =
    /<td rowspan="2" class="shrink">([^<]*)<\/td>\s*<td rowspan="2" class="shrink">\s*<a href="[^"]*">([^<]*)<\/a>[\s\S]*?<\/table>\s*<\/small>\s*<\/td>\s*<td><small>([^<]*)<\/small><\/td>[\s\S]*?<\/tr>\s*<tr>\s*<td><small>(?:<a [^>]*>)?[^<]*(?:<\/a>)?<\/small><\/td>\s*<td><small>([^<]*)<\/small><\/td>/g;
  const rows: KiranicoQuestRow[] = [];
  for (const match of html.matchAll(pattern)) {
    const starsMatch = /(\d+)\s*$/.exec(clean(match[1] ?? ""));
    rows.push({
      stars: starsMatch ? Number(starsMatch[1]) : 0,
      name: clean(match[2] ?? ""),
      goal: clean(match[3] ?? ""),
      subGoal: clean(match[4] ?? ""),
    });
  }
  return rows;
}

/** Comparison key that ignores case, accents, punctuation and spacing differences between sources. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}
