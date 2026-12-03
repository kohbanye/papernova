import { interestsSchema, type InterestPreferences } from "@papernova/contract"
import { useState } from "react"

type InterestPickerProps = {
  initialInterestKeys: string[]
  researchAreas: InterestPreferences["researchAreas"]
  onCancel?: () => void
  onSave: (interestKeys: string[]) => void
}

const toggle = (keys: string[], key: string) =>
  keys.includes(key) ? keys.filter((selectedKey) => selectedKey !== key) : [...keys, key]

const choiceClass =
  "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm hover:bg-muted has-checked:border-current has-checked:bg-muted"
const primaryButton =
  "rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"

export const InterestPicker = ({
  initialInterestKeys,
  researchAreas,
  onCancel,
  onSave,
}: InterestPickerProps) => {
  const [areaKeys, setAreaKeys] = useState(() =>
    researchAreas.filter(({ key }) => initialInterestKeys.includes(key)).map(({ key }) => key),
  )
  const [themeKeys, setThemeKeys] = useState(initialInterestKeys)
  const [step, setStep] = useState<"areas" | "themes">("areas")
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const selectedAreas = researchAreas.filter(({ key }) => areaKeys.includes(key))

  const save = async () => {
    const selectedThemes = selectedAreas.flatMap(({ themes }) =>
      themes.filter(({ key }) => themeKeys.includes(key)).map(({ key }) => key),
    )
    setSaving(true)
    setSaveFailed(false)
    try {
      const response = await fetch("/api/me/interests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interestKeys: [...areaKeys, ...selectedThemes] }),
      })
      if (!response.ok) {
        throw new Error("Could not save interests")
      }
      onSave(interestsSchema.parse(await response.json()).interestKeys)
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-10 max-w-xl" aria-labelledby="research-interests">
      <h2 id="research-interests" className="text-2xl font-semibold">
        {step === "areas" ? "Choose research areas" : "Choose topics to prioritize"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {step === "areas"
          ? "Select at least one area you want to follow."
          : "Pick any topics you want to see more often, or continue with your research areas."}
      </p>

      {step === "areas" ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {researchAreas.map(({ key, label }) => (
            <label key={key} className={choiceClass}>
              <input
                type="checkbox"
                checked={areaKeys.includes(key)}
                onChange={() => setAreaKeys((keys) => toggle(keys, key))}
              />
              {label}
            </label>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {selectedAreas.map(({ key: areaKey, label: areaLabel, themes }) => (
            <fieldset key={areaKey} disabled={saving}>
              <legend className="mb-2 text-sm font-medium">{areaLabel}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {themes.map(({ key, label }) => (
                  <label key={key} className={choiceClass}>
                    <input
                      type="checkbox"
                      checked={themeKeys.includes(key)}
                      onChange={() => setThemeKeys((keys) => toggle(keys, key))}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        {step === "areas" ? (
          <button
            className={primaryButton}
            type="button"
            disabled={areaKeys.length === 0}
            onClick={() => setStep("themes")}
          >
            Next
          </button>
        ) : (
          <>
            <button className={primaryButton} type="button" disabled={saving} onClick={save}>
              {saving ? "Saving…" : onCancel ? "Save interests" : "View feed"}
            </button>
            <button
              type="button"
              className="text-sm underline"
              disabled={saving}
              onClick={() => {
                setSaveFailed(false)
                setStep("areas")
              }}
            >
              Back
            </button>
          </>
        )}
        {onCancel && (
          <button type="button" className="text-sm underline" disabled={saving} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      {saveFailed && (
        <p className="mt-3" role="alert">
          Could not save interests. Try again.
        </p>
      )}
    </section>
  )
}
