import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react";
import type { SkillPoints } from "@/data/schema";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { ChipGroup, Segmented, Toggle } from "@/components/Controls";
import { Combobox, type ComboboxOption } from "@/components/Combobox";
import { Select } from "@/components/Select";
import { GameIcon } from "@/components/GameIcon";
import { ScrollTopButton } from "@/components/ScrollTopButton";
import { useLocaleText } from "@/i18n/useLocaleText";
import { HUNTER_TYPES, useLabels } from "@/i18n/labels";
import { useDocumentTitle, useSetUrlParams } from "@/lib/hooks";
import { armorIcon } from "@/features/armor/armor-utils";
import {
  activeSkill,
  ARMOR_SLOT_ORDER,
  computeSkillTotals,
  EMPTY_BUILD,
  formatTalisman,
  MAX_SLOTS,
  parseTalisman,
  resolveBuild,
  serializeBuild,
  TORSO_UP_TREE_ID,
  type Build,
  type BuildData,
} from "./build";
import { TalismanEditor } from "./GearCard";
import { MAX_RARITY, MAX_WANTED_SKILLS, parseCriteria, serializeSkills, type SearchCriteria } from "./search-params";
import type { SearchInput, SetResult } from "./set-search";
import { readSavedBuild } from "./use-build";
import { useSetSearch, type SearchState } from "./use-set-search";

const RESULT_LIMIT = 200;
/** Partial combinations tried at most: a safety net, the time budget usually stops first. */
const NODE_BUDGET = 100_000_000;
/** Longest search: enough for five skills on a phone, after that the criteria are too wide. */
const TIME_BUDGET_MS = 20_000;
const RESULTS_PAGE = 20;
/** Tailwind's `xl`: from here the form and the results sit side by side. */
const WIDE_LAYOUT_QUERY = "(min-width: 1280px)";

/* ------------------------------------------------------------------ wanted skills */

function WantedSkills({ skills, onChange }: { skills: SkillPoints[]; onChange: (skills: SkillPoints[]) => void }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const trees = useDataset("skills");
  const treeById = byId(trees);

  // Every positive skill, searchable by its name or its tree, in either language.
  const options = useMemo<ComboboxOption[]>(
    () =>
      trees
        .filter((tree) => tree.id !== TORSO_UP_TREE_ID)
        .flatMap((tree) =>
          tree.skills
            .filter((skill) => skill.points > 0)
            .map((skill) => ({
              value: `${tree.id}_${skill.points}`,
              label: tr(skill.name),
              hint: `${tr(tree.name)} · ${t`${skill.points} points`}`,
            })),
        )
        .sort((a, b) => a.label.localeCompare(b.label)),
    [trees, tr, t],
  );

  const add = (value: string | null) => {
    if (!value) return;
    const [treeId = 0, points = 0] = value.split("_").map(Number);
    // A second skill of the same tree replaces the first: only one threshold can apply.
    onChange([...skills.filter(([id]) => id !== treeId), [treeId, points]]);
  };

  return (
    <div className="space-y-2">
      {skills.length < MAX_WANTED_SKILLS ? (
        <Combobox label={t`Add a skill`} placeholder={t`Add a skill: attack, guard...`} options={options} value={null} onChange={add} />
      ) : (
        <p className="text-sm text-faint">{t`${MAX_WANTED_SKILLS} skills at most.`}</p>
      )}
      {skills.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {skills.map(([treeId, points]) => {
            const tree = treeById.get(treeId);
            const skill = tree?.skills.find((candidate) => candidate.points === points);
            const name = skill ? tr(skill.name) : tr(tree?.name);
            return (
              <li
                key={treeId}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft pr-0.5 pl-3 text-sm text-accent"
              >
                <span className="font-medium">{name}</span>
                <span className="tabular font-mono text-xs opacity-70">{points}</span>
                <button
                  type="button"
                  onClick={() => onChange(skills.filter(([id]) => id !== treeId))}
                  aria-label={t`Remove ${name}`}
                  className="pressable grid size-8 place-items-center rounded-full hover:bg-accent/15"
                >
                  <X size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ form */

function SearchForm({
  criteria,
  update,
  state,
  onSearch,
  onCancel,
}: {
  criteria: SearchCriteria;
  update: (changes: Record<string, string | null>) => void;
  state: SearchState;
  onSearch: () => void;
  onCancel: () => void;
}) {
  const { t } = useLingui();
  const label = useLabels();
  const running = state.status === "running";

  return (
    <div className="space-y-5">
      <section aria-labelledby="wanted-skills">
        <h2 id="wanted-skills" className="mb-2 text-base font-semibold">
          <Trans>Wanted skills</Trans>
        </h2>
        <WantedSkills skills={criteria.skills} onChange={(skills) => update({ s: serializeSkills(skills) })} />
      </section>

      <section aria-labelledby="search-gear" className="space-y-3">
        <h2 id="search-gear" className="text-base font-semibold">
          <Trans>Your gear</Trans>
        </h2>
        <div className="flex flex-wrap gap-2">
          <Segmented
            label={t`Hunter type`}
            value={criteria.hunter}
            onChange={(hunter) => update({ hunter: hunter === "gunner" ? "gunner" : null })}
            options={[
              { value: "blade", label: label(HUNTER_TYPES, "blade") },
              { value: "gunner", label: label(HUNTER_TYPES, "gunner") },
            ]}
          />
          <Segmented
            label={t`Gender`}
            value={criteria.gender}
            onChange={(gender) => update({ g: gender === "all" ? null : gender })}
            options={[
              { value: "all", label: t`All` },
              { value: "male", label: t`Male` },
              { value: "female", label: t`Female` },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">
              <Trans>Weapon slots</Trans>
            </span>
            <ChipGroup
              label={t`Weapon slots`}
              value={String(criteria.weaponSlots)}
              onChange={(value) => update({ ws: value === "0" ? null : value })}
              options={Array.from({ length: MAX_SLOTS + 1 }, (_, count) => ({ value: String(count), label: String(count) }))}
            />
          </div>
          <Select
            label={t`Highest armor rarity`}
            value={String(criteria.maxRarity)}
            onChange={(value) => update({ r: value === String(MAX_RARITY) ? null : value })}
            className="w-full sm:w-56"
            options={Array.from({ length: MAX_RARITY }, (_, index) => {
              const rarity = MAX_RARITY - index;
              return {
                value: String(rarity),
                label: rarity === MAX_RARITY ? t`Any rarity` : t`Rarity ${rarity} at most`,
                icon: <span className="size-2.5 rounded-full" style={{ background: `var(--rarity-${rarity})` }} />,
              };
            })}
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="mb-2 text-sm font-medium">
            <Trans>Talisman</Trans>
          </p>
          <TalismanEditor talisman={criteria.talisman} onChange={(talisman) => update({ t: formatTalisman(talisman) })} />
        </div>
        <Toggle checked={criteria.avoidPenalties} onChange={(checked) => update({ pen: checked ? null : "1" })}>
          {t`Leave out sets with a negative skill`}
        </Toggle>
      </section>

      {running ? (
        <div className="space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(state.done * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${Math.max(4, state.done * 100)}%` }} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted">{t`Searching... ${state.found} sets found`}</span>
            <button
              type="button"
              onClick={onCancel}
              className="pressable h-10 rounded-[10px] border border-line px-4 text-sm font-medium hover:border-faint"
            >
              <Trans>Cancel</Trans>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onSearch}
          disabled={criteria.skills.length === 0}
          className="pressable flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-accent text-[15px] font-medium text-accent-contrast disabled:opacity-50"
        >
          <MagnifyingGlass size={18} />
          <Trans>Search</Trans>
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ results */

function toBuild(result: SetResult, criteria: SearchCriteria): Build {
  return {
    ...EMPTY_BUILD,
    hunter: criteria.hunter,
    weaponSlots: criteria.weaponSlots,
    armor: result.armor,
    talisman: criteria.talisman,
    decorations: result.decorations,
  };
}

function ResultCard({ result, criteria, data, rank }: { result: SetResult; criteria: SearchCriteria; data: BuildData; rank: number }) {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const trees = byId(useDataset("skills"));
  const build = toBuild(result, criteria);
  const pieces = resolveBuild(build, data);
  const wanted = new Set(criteria.skills.map(([treeId]) => treeId));

  const skills = [...computeSkillTotals(pieces).total.entries()]
    .flatMap(([treeId, total]) => {
      const tree = trees.get(treeId);
      const skill = tree && activeSkill(tree, total);
      return skill ? [{ treeId, skill }] : [];
    })
    .sort((a, b) => Number(wanted.has(b.treeId)) - Number(wanted.has(a.treeId)) || b.skill.points - a.skill.points);

  const jewelCounts = new Map<number, number>();
  for (const piece of pieces) {
    for (const decoration of piece.decorations) jewelCounts.set(decoration.id, (jewelCounts.get(decoration.id) ?? 0) + 1);
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(serializeBuild(build))) if (value !== null) query.set(key, value);

  return (
    <li className="@container rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-3 border-b border-line px-3 py-2">
        <span className="tabular font-mono text-xs text-faint">#{rank}</span>
        <span className="text-sm text-muted">
          <Trans>
            Defense <span className="tabular font-mono font-semibold text-fg">{result.defense}</span>
          </Trans>
        </span>
        <Link
          to={`/builder?${query.toString()}`}
          className="pressable ml-auto inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-accent hover:bg-accent-soft"
        >
          <Trans>Open in the builder</Trans>
          <ArrowRight size={14} />
        </Link>
      </div>
      <ul className="grid gap-x-4 px-3 py-2 @md:grid-cols-2">
        {ARMOR_SLOT_ORDER.map((slot) => {
          const armor = pieces.find((piece) => piece.slot === slot)?.armor;
          return (
            <li key={slot} className="flex min-w-0 items-center gap-2 py-1">
              {armor ? <GameIcon path={armorIcon(armor)} size={22} /> : <span className="size-[22px] shrink-0" />}
              <span className={`truncate text-sm ${armor ? "" : "text-faint italic"}`}>{armor ? tr(armor.name) : t`Nothing`}</span>
            </li>
          );
        })}
      </ul>
      {jewelCounts.size > 0 && (
        <p className="flex flex-wrap gap-x-3 gap-y-0.5 border-t border-line px-3 py-2 text-xs text-muted">
          {[...jewelCounts.entries()].map(([id, count]) => (
            <span key={id} className="inline-flex items-center gap-1">
              <GameIcon path={data.decorations.get(id)?.icon} size={14} />
              {tr(data.decorations.get(id)?.name)}
              {count > 1 && <span className="tabular font-mono">×{count}</span>}
            </span>
          ))}
        </p>
      )}
      <p className="flex flex-wrap gap-x-3 gap-y-0.5 border-t border-line px-3 py-2 text-sm">
        {skills.map(({ treeId, skill }) => (
          <span
            key={treeId}
            className={skill.points < 0 ? "text-bad" : wanted.has(treeId) ? "font-medium text-good" : "text-muted"}
          >
            {tr(skill.name)}
          </span>
        ))}
      </p>
    </li>
  );
}

function SearchResults({ state, criteria, data }: { state: SearchState; criteria: SearchCriteria; data: BuildData }) {
  const { t } = useLingui();
  const [shown, setShown] = useState(RESULTS_PAGE);
  useEffect(() => setShown(RESULTS_PAGE), [state]);

  if (state.status === "idle" || state.status === "running") {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-faint">
        {state.status === "running" ? (
          <Trans>The search runs in the background: you can keep using the page.</Trans>
        ) : (
          <Trans>Choose the skills you want, then search: the sets that activate all of them show up here.</Trans>
        )}
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-6 text-center text-sm text-bad">
        <Trans>The search failed. Try again, or with fewer skills.</Trans>
      </p>
    );
  }

  const { results, exhaustive } = state.outcome;
  if (results.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
        {exhaustive ? (
          <Trans>
            No set activates all these skills. Try fewer skills, a weapon with more slots, a better talisman or a higher
            rarity.
          </Trans>
        ) : (
          <Trans>The search stopped before the end: too many combinations. Try fewer skills.</Trans>
        )}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {results.length >= RESULT_LIMIT
          ? t`The first ${RESULT_LIMIT} sets found, best defense first.`
          : exhaustive
            ? t`${results.length} sets found, best defense first.`
            : t`${results.length} sets found before the search stopped, best defense first.`}
      </p>
      <ul className="space-y-2.5">
        {results.slice(0, shown).map((result, index) => (
          <ResultCard key={index} result={result} criteria={criteria} data={data} rank={index + 1} />
        ))}
      </ul>
      {results.length > shown && (
        <button
          type="button"
          onClick={() => setShown((count) => count + RESULTS_PAGE)}
          className="pressable h-10 w-full rounded-[10px] border border-line text-sm text-muted hover:border-faint hover:text-fg"
        >
          {t`Show ${Math.min(RESULTS_PAGE, results.length - shown)} more`}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function SetSearchPage() {
  const { t } = useLingui();
  useDocumentTitle(t`Set search`);
  const [params] = useSearchParams();
  const setUrlParams = useSetUrlParams();
  const criteria = useMemo(() => parseCriteria(params), [params]);
  const armor = useDataset("armor");
  const decorations = useDataset("decorations");
  const trees = useDataset("skills");
  const { state, start, cancel } = useSetSearch();
  const resultsRef = useRef<HTMLDivElement>(null);

  const data = useMemo<BuildData>(
    () => ({ weapons: new Map(), armor: byId(armor), decorations: byId(decorations) }),
    [armor, decorations],
  );

  // On arrival only: start from the talisman already typed in the builder. (`setUrlParams` changes
  // with every URL change, so the ref keeps this to the first run.)
  const talismanChecked = useRef(false);
  useEffect(() => {
    if (talismanChecked.current) return;
    talismanChecked.current = true;
    if (params.has("t")) return;
    const saved = readSavedBuild();
    const talisman = saved ? new URLSearchParams(saved).get("t") : null;
    if (talisman && formatTalisman(parseTalisman(talisman))) setUrlParams({ t: talisman });
  }, [params, setUrlParams]);

  const search = () => {
    const pieces = armor
      .filter(
        (piece) =>
          (piece.hunter === "both" || piece.hunter === criteria.hunter) &&
          (criteria.gender === "all" || piece.gender === "both" || piece.gender === criteria.gender) &&
          piece.rarity <= criteria.maxRarity,
      )
      .map((piece) => ({
        id: piece.id,
        slot: piece.slot,
        slots: piece.slots,
        skills: piece.skills,
        defense: piece.maxDefense ?? piece.defense,
        torsoUp: piece.skills.some(([treeId]) => treeId === TORSO_UP_TREE_ID),
      }));
    const penaltyThresholds: Record<number, number> = {};
    for (const tree of trees) {
      const penalties = tree.skills.filter((skill) => skill.points < 0).map((skill) => skill.points);
      if (penalties.length > 0) penaltyThresholds[tree.id] = Math.max(...penalties);
    }
    const input: SearchInput = {
      required: criteria.skills,
      pieces,
      jewels: decorations.map(({ id, slots, skills }) => ({ id, slots, skills })),
      weaponSlots: criteria.weaponSlots,
      talisman: criteria.talisman,
      penaltyThresholds,
      avoidPenalties: criteria.avoidPenalties,
      limit: RESULT_LIMIT,
      nodeBudget: NODE_BUDGET,
      timeBudgetMs: TIME_BUDGET_MS,
    };
    start(input);
    // Wide screens: the results panel scrolls on its own, start the new list at its top. Narrower
    // screens: the results are below the form, bring them into view.
    requestAnimationFrame(() => {
      const results = resultsRef.current;
      if (!results) return;
      if (window.matchMedia(WIDE_LAYOUT_QUERY).matches) results.scrollTo({ top: 0 });
      else results.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="mr-auto text-2xl font-semibold tracking-tight md:text-3xl">
          <Trans>Set search</Trans>
        </h1>
        <Link to="/builder" className="text-sm font-medium text-accent hover:underline">
          <Trans>Open the builder</Trans>
        </Link>
      </div>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <SearchForm criteria={criteria} update={setUrlParams} state={state} onSearch={search} onCancel={cancel} />
        {/* Wide screens: the results scroll in their own panel, so the form stays in view to tweak
            the criteria. The form itself does not scroll: its dropdowns would be clipped. */}
        <div
          ref={resultsRef}
          className="scroll-mt-16 xl:sticky xl:top-8 xl:max-h-[calc(100dvh-4rem)] xl:self-start xl:overflow-y-auto xl:overscroll-contain xl:pr-2"
        >
          <SearchResults state={state} criteria={criteria} data={data} />
        </div>
      </div>
      <ScrollTopButton panelRef={resultsRef} />
    </div>
  );
}
