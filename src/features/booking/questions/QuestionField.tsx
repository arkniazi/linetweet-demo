import { useId, useRef } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Question } from "@/features/booking/questions/questions"
import type { AnswersFormValues } from "@/features/booking/questions/answersForm"
import { translate, type Locale } from "@/i18n"

type Value = AnswersFormValues[Question["id"]]

type QuestionFieldProps = {
  locale: Locale
  question: Question
  value: Value
  /** `null` clears the answer. `option` is the row that was chosen. */
  onChange: (value: Value, option: HTMLElement | null) => void
}

export function QuestionField({
  locale,
  question,
  value,
  onChange,
}: QuestionFieldProps) {
  const legendId = useId()
  const groupRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={groupRef}>
      {/* One element is both fieldset and radiogroup, so the legend is read once. */}
      <RadioGroup
        render={<fieldset />}
        aria-labelledby={legendId}
        name={question.id}
        value={value}
        onValueChange={(next: Value, { event }) =>
          onChange(
            next,
            event.target instanceof Element
              ? event.target.closest("label")
              : null
          )
        }
        className="min-w-0 gap-1"
      >
        <legend id={legendId} className="mb-2 font-semibold text-pretty">
          {translate(locale, question.legend)}
        </legend>
        {question.options.map((option) => (
          <Label
            key={option.value}
            className="min-h-11 cursor-pointer gap-3 rounded-md px-3 py-2 font-normal ring-primary transition-colors duration-150 ease-out ring-inset hover:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:bg-accent-tint has-data-checked:ring-1"
          >
            {/* Scroll margin: keyboard focus stays clear of the floating notice. */}
            <RadioGroupItem
              value={option.value}
              className="scroll-mb-48 outline-none"
            />
            {translate(locale, option.label)}
          </Label>
        ))}
      </RadioGroup>
      {/* Always this high: it is also the gap to the next question, so nothing shifts. */}
      <div className="min-h-13 pb-2">
        {value !== null && (
          <Button
            variant="ghost"
            aria-describedby={legendId}
            onClick={() => {
              // This button is about to go, so focus moves to the question.
              groupRef.current
                ?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
                ?.focus()
              onChange(null, null)
            }}
            className="px-3 text-sm font-normal text-text-2 underline underline-offset-4"
          >
            {translate(locale, "questions.clear")}
          </Button>
        )}
      </div>
    </div>
  )
}
