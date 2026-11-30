import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useId, useRef, useState } from "react"
import { Controller, useForm } from "react-hook-form"

import {
  answersFormSchema,
  toFormValues,
  type AnswersFormValues,
} from "@/features/booking/questions/answersForm"
import {
  DurationNotice,
  type DurationNoticeProps,
} from "@/features/booking/questions/DurationNotice"
import { QuestionField } from "@/features/booking/questions/QuestionField"
import {
  QUESTIONS,
  type QuestionId,
} from "@/features/booking/questions/questions"
import type { Answers } from "@/features/booking/schemas"
import { translate } from "@/i18n"

export type QuestionsCardProps = Omit<
  DurationNoticeProps,
  "ref" | "hasInteracted"
> & {
  /** The source of truth: the form follows it, also when a failed save is rolled back. */
  answers: Answers
  /** Called for every change, including a cleared answer. */
  onAnswerChange: (nextAnswers: Answers, questionId: QuestionId) => void
}

export function QuestionsCard({
  answers,
  onAnswerChange,
  ...noticeProps
}: QuestionsCardProps) {
  const { locale, notice, saveState } = noticeProps
  const headingId = useId()
  const { control, handleSubmit, reset } = useForm<
    AnswersFormValues,
    unknown,
    Answers
  >({
    resolver: zodResolver(answersFormSchema),
    defaultValues: toFormValues(answers),
  })

  // Not React Hook Form's `values`: it skips the reset when the parent refuses a change
  // and keeps the same answers.
  useEffect(() => {
    reset(toFormValues(answers))
  }, [answers, saveState, reset])

  // Only the customer's own change animates the notice and lets it float.
  // A message that arrives with the loaded booking does neither.
  const [hasInteracted, setHasInteracted] = useState(false)

  const formRef = useRef<HTMLFormElement>(null)
  const noticeRef = useRef<HTMLDivElement>(null)
  useEffect(
    () => revealKeyboardFocus(formRef.current, noticeRef.current),
    [notice, saveState]
  )

  return (
    <form
      ref={formRef}
      onFocus={() => revealKeyboardFocus(formRef.current, noticeRef.current)}
      aria-labelledby={headingId}
      noValidate
      onSubmit={(event) => event.preventDefault()}
      className="rounded-xl border bg-card px-4 pt-5 sm:px-6 sm:pt-6"
    >
      <h2 id={headingId} className="text-xl/7 font-semibold">
        {translate(locale, "questions.heading")}
      </h2>
      <p className="mt-1">{translate(locale, "questions.intro")}</p>
      <p className="mt-1 text-sm text-text-2">
        {translate(locale, "questions.privacy")}
      </p>

      <div className="mt-6 grid gap-8 pb-4">
        {QUESTIONS.map((question) => (
          <Controller
            key={question.id}
            name={question.id}
            control={control}
            render={({ field }) => (
              <QuestionField
                locale={locale}
                question={question}
                value={field.value}
                onChange={(value) => {
                  setHasInteracted(true)
                  field.onChange(value)
                  void handleSubmit((next) =>
                    onAnswerChange(next, question.id)
                  )()
                }}
              />
            )}
          />
        ))}
      </div>

      <DurationNotice
        {...noticeProps}
        ref={noticeRef}
        hasInteracted={hasInteracted}
        onKeep60={() => {
          setHasInteracted(true)
          noticeProps.onKeep60()
        }}
        onRetry={() => {
          setHasInteracted(true)
          noticeProps.onRetry()
        }}
      />
    </form>
  )
}

/**
 * The floating notice must not hide the option that has keyboard focus (WCAG 2.4.11).
 * After a tap nothing scrolls: an option must not move under the finger.
 */
function revealKeyboardFocus(
  form: HTMLElement | null,
  notice: HTMLElement | null
) {
  const focused = document.activeElement
  if (!form || !notice || !focused?.matches(":focus-visible")) return
  if (!form.contains(focused) || notice.contains(focused)) return

  const target = (focused.closest("label") ?? focused).getBoundingClientRect()
  const cover = notice.getBoundingClientRect()
  if (target.top < cover.bottom && target.bottom > cover.top) {
    window.scrollBy({ top: target.bottom - cover.top + 8 })
  }
}
