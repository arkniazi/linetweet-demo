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
  /** `null` clears the answer. */
  onChange: (value: Value) => void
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
    <div ref={groupRef} className="relative">
      {/* Beside the question, in space the legend leaves free, so nothing shifts when it appears. */}
      {value !== null && (
        <Button
          variant="ghost"
          aria-label={translate(locale, "questions.clear")}
          aria-describedby={legendId}
          onClick={() => {
            // This button is about to go, so focus moves to the question.
            groupRef.current
              ?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
              ?.focus()
            onChange(null)
          }}
          className="absolute -top-2.5 right-0 z-1 px-3 text-sm font-normal text-text-2 underline underline-offset-4"
        >
          {translate(locale, "questions.clearShort")}
        </Button>
      )}
      {/* One element is both fieldset and radiogroup, so the legend is read once. */}
      <RadioGroup
        render={<fieldset />}
        aria-labelledby={legendId}
        name={question.id}
        value={value}
        onValueChange={(next: Value) => onChange(next)}
        className="min-w-0 gap-1"
      >
        <legend
          id={legendId}
          className="mb-2 max-w-[calc(100%-5rem)] font-semibold text-pretty"
        >
          {translate(locale, question.legend)}
        </legend>
        {question.options.map((option) => (
          <Label
            key={option.value}
            className="min-h-11 cursor-pointer gap-3 rounded-md px-3 py-2 font-normal ring-primary transition-colors duration-150 ease-out ring-inset hover:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-data-checked:bg-accent-tint has-data-checked:ring-1"
          >
            <RadioGroupItem value={option.value} className="outline-none" />
            {translate(locale, option.label)}
          </Label>
        ))}
      </RadioGroup>
    </div>
  )
}
