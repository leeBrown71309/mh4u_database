import { useMemo } from "react";
import { useLingui } from "@lingui/react/macro";
import { useDataset } from "@/data/store";
import { byId } from "@/data/selectors";
import { ListPage, Section } from "@/components/Page";
import { Select } from "@/components/Select";
import { Pill } from "@/components/Badges";
import { useLocaleText } from "@/i18n/useLocaleText";
import { COOKING, useLabels } from "@/i18n/labels";
import { useDocumentTitle, useUrlState } from "@/lib/hooks";

export default function CanteenPage() {
  const { t } = useLingui();
  const { tr } = useLocaleText();
  const label = useLabels();
  const { food, felyneSkills } = useDataset("misc");
  const [bonus, setBonus] = useUrlState("bonus", "all");
  useDocumentTitle(t`Canteen`);

  const skills = byId(felyneSkills);
  const bonuses = useMemo(() => [...new Set(food.map((combo) => combo.bonus))], [food]);
  const visible = food.filter((combo) => bonus === "all" || combo.bonus === bonus);

  return (
    <ListPage
      title={t`Canteen`}
      count={visible.length}
      filters={
        <Select
          className="sm:w-64"
          label={t`Meal bonus`}
          value={bonus}
          onChange={setBonus}
          options={[
            { value: "all", label: t`All bonuses` },
            ...bonuses.map((value) => ({ value, label: label(COOKING, value) })),
          ]}
        />
      }
    >
      <ul>
        {visible.map((combo, index) => (
          <li
            key={index}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line py-2.5 sm:grid-cols-[1.2fr_auto_1fr]"
          >
            <span className="text-sm">
              {label(COOKING, combo.ingredients[0])} + {label(COOKING, combo.ingredients[1])}
              <span className="text-faint"> · {label(COOKING, combo.cooked)}</span>
            </span>
            <Pill tone="accent">{label(COOKING, combo.bonus)}</Pill>
            <span className="col-span-2 text-xs text-muted sm:col-span-1 sm:text-right">
              {[...new Set(combo.skills)].map((id) => tr(skills.get(id)?.name)).join(", ")}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-10">
        <Section title={t`Felyne skills`} count={felyneSkills.length}>
          <ul className="grid gap-x-8 md:grid-cols-2">
            {felyneSkills.map((skill) => (
              <li key={skill.id} className="border-b border-line py-2">
                <p className="text-sm font-medium">{tr(skill.name)}</p>
                {skill.description && <p className="text-xs text-muted">{tr(skill.description)}</p>}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </ListPage>
  );
}
