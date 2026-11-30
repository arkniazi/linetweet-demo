import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useId, useRef } from "react"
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

export type QuestionsCardProps = Omit<DurationNoticeProps, "ref"> & {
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

  // The notice floats at the end of the screen. If it covers the option just chosen,
  // scroll by as much as it takes to show it.
  const noticeRef = useRef<HTMLDivElement>(null)
  const chosenOption = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!chosenOption.current || !noticeRef.current) return
    const option = chosenOption.current.getBoundingClientRect()
    const cover = noticeRef.current.getBoundingClientRect()
    if (option.top < cover.bottom && option.bottom > cover.top) {
      window.scrollBy({ top: option.bottom - cover.top + 8 })
    }
  }, [notice, saveState])

  return (
    <form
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

      <div className="mt-6">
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
                onChange={(value, option) => {
                  chosenOption.current = option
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

      <DurationNotice ref={noticeRef} {...noticeProps} />
    </form>
  )
}
