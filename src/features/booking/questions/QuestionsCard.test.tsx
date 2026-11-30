import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { afterEach, describe, expect, test, vi } from "vitest"

import {
  initialDurationState,
  nextDurationState,
  type DurationAction,
  type DurationState,
} from "@/features/booking/questions/durationState"
import {
  QuestionsCard,
  type QuestionsCardProps,
} from "@/features/booking/questions/QuestionsCard"
import type { Answers } from "@/features/booking/schemas"

const defaults: QuestionsCardProps = {
  locale: "en",
  answers: {},
  notice: null,
  timeRange: "10:00–11:00",
  saveState: "idle",
  onAnswerChange: () => undefined,
  onKeep60: () => undefined,
  onRetry: () => undefined,
}

function renderCard(props: Partial<QuestionsCardProps> = {}) {
  const view = render(<QuestionsCard {...defaults} {...props} />)
  return {
    update: (next: Partial<QuestionsCardProps>) =>
      view.rerender(<QuestionsCard {...defaults} {...props} {...next} />),
  }
}

/** The card wired to the real rules, as the confirmation page does it. */
function ConnectedCard({ initial = {} }: { initial?: Partial<DurationState> }) {
  const [state, setState] = useState({ ...initialDurationState, ...initial })
  const dispatch = (action: DurationAction) =>
    setState((previous) => nextDurationState(previous, action).state)

  return (
    <>
      <QuestionsCard
        {...defaults}
        answers={state.answers}
        notice={state.notice}
        timeRange={state.durationMinutes === 30 ? "10:00–10:30" : "10:00–11:00"}
        onAnswerChange={(answers) =>
          dispatch({ type: "answersChanged", answers })
        }
        onKeep60={() => dispatch({ type: "keep60" })}
      />
      <a href="#next">After the card</a>
    </>
  )
}

const NEED = "What do you need?"
const WEARS = "Do you already wear hearing aids?"
const TESTED = "Have you had a hearing test in the last 12 months?"

const question = (name: string) => screen.getByRole("radiogroup", { name })
const option = (name: string, label: string) =>
  within(question(name)).getByRole("radio", { name: label })
const status = () => screen.getByRole("status")
const floatingLayer = () =>
  status().closest("[data-slot=duration-notice-content]")
const button = (name: string) => screen.getByRole("button", { name })

describe("structure", () => {
  test("is a named form with one labelled radio group per question", () => {
    renderCard()
    expect(
      screen.getByRole("form", { name: "Help us prepare" })
    ).toBeInTheDocument()
    expect(screen.getByText("Optional, about 20 seconds.")).toBeVisible()

    expect(
      [WEARS, TESTED, NEED].map((name) =>
        within(question(name))
          .getAllByRole("radio")
          .map((radio) => radio.closest("label")?.textContent)
      )
    ).toEqual([
      ["Yes", "No"],
      ["Yes", "No", "Not sure"],
      ["Full hearing test", "Quick hearing check", "Not sure"],
    ])
    for (const group of screen.getAllByRole("radiogroup")) {
      expect(group.tagName).toBe("FIELDSET")
    }
  })

  test("has no submit button and nothing is required or selected", () => {
    renderCard()
    expect(screen.queryAllByRole("button")).toEqual([])
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeChecked()
      expect(radio).not.toBeRequired()
    }
  })

  test("renders in German", () => {
    renderCard({ locale: "de", notice: "shortened", timeRange: "10:00–10:30" })
    expect(
      screen.getByRole("heading", {
        name: "Helfen Sie uns bei der Vorbereitung",
      })
    ).toBeInTheDocument()
    expect(status()).toHaveTextContent(
      "Ihr Termin dauert jetzt 30 Minuten, 10:00–10:30 Uhr."
    )
  })
})

describe("answering", () => {
  test("the whole row is the target, and the change is reported once", async () => {
    const onAnswerChange = vi.fn()
    renderCard({ answers: { wearsHearingAids: "no" }, onAnswerChange })

    await userEvent.click(screen.getByText("Quick hearing check"))

    await waitFor(() => expect(onAnswerChange).toHaveBeenCalledOnce())
    expect(onAnswerChange).toHaveBeenCalledWith(
      { wearsHearingAids: "no", need: "quick" },
      "need"
    )
  })

  test("choosing the selected option again reports nothing", async () => {
    const onAnswerChange = vi.fn()
    renderCard({ answers: { need: "quick" }, onAnswerChange })
    await userEvent.click(option(NEED, "Quick hearing check"))
    expect(onAnswerChange).not.toHaveBeenCalled()
  })

  test("works with the keyboard alone", async () => {
    const user = userEvent.setup()
    render(<ConnectedCard />)

    await user.tab()
    expect(option(WEARS, "Yes")).toHaveFocus()
    await user.keyboard(" ")
    expect(option(WEARS, "Yes")).toBeChecked()

    await user.tab() // Clear answer
    await user.tab()
    expect(option(TESTED, "Yes")).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(option(TESTED, "No")).toHaveFocus()
    await waitFor(() => expect(option(TESTED, "No")).toBeChecked())

    await user.keyboard("{ArrowUp}")
    await waitFor(() => expect(option(TESTED, "Yes")).toBeChecked())
    expect(status()).toHaveTextContent("now takes 30 minutes, 10:00–10:30.")
    expect(option(TESTED, "Yes")).toHaveFocus()
  })

  test("two quick answers both survive", async () => {
    render(<ConnectedCard />)
    await userEvent.click(option(WEARS, "No"))
    await userEvent.click(option(NEED, "Full hearing test"))
    await waitFor(() => expect(option(NEED, "Full hearing test")).toBeChecked())
    expect(option(WEARS, "No")).toBeChecked()
  })

  test("Enter in a radio does not submit or change anything", async () => {
    const user = userEvent.setup()
    const onAnswerChange = vi.fn()
    renderCard({ onAnswerChange })
    await user.tab()
    await user.keyboard("{Enter}")
    expect(onAnswerChange).not.toHaveBeenCalled()
  })
})

describe("clearing an answer", () => {
  test("is offered per answered question, described by that question", () => {
    renderCard({ answers: { need: "full" } })
    expect(button("Clear answer")).toHaveAccessibleDescription(NEED)
  })

  test("removes only that answer and keeps focus in the question", async () => {
    const onAnswerChange = vi.fn()
    const answers: Answers = { wearsHearingAids: "no", need: "quick" }
    const { update } = renderCard({ answers, onAnswerChange })

    const clear = screen.getAllByRole("button", { name: "Clear answer" }).at(-1)
    expect(clear).toBeDefined()
    if (clear) await userEvent.click(clear)

    await waitFor(() =>
      expect(onAnswerChange).toHaveBeenCalledExactlyOnceWith(
        { wearsHearingAids: "no" },
        "need"
      )
    )
    update({ answers: { wearsHearingAids: "no" } })
    for (const radio of within(question(NEED)).getAllByRole("radio")) {
      expect(radio).not.toBeChecked()
    }
    expect(question(NEED)).toContainElement(
      document.activeElement as HTMLElement
    )
    expect(option(WEARS, "No")).toBeChecked()
  })

  test("a cleared question can be answered again", async () => {
    render(<ConnectedCard initial={{ answers: { need: "full" } }} />)
    await userEvent.click(button("Clear answer"))
    await waitFor(() =>
      expect(option(NEED, "Full hearing test")).not.toBeChecked()
    )
    await userEvent.click(option(NEED, "Full hearing test"))
    expect(option(NEED, "Full hearing test")).toBeChecked()
  })
})

describe("duration notice", () => {
  test("the live region is there before and after the message, as one element", async () => {
    render(<ConnectedCard />)
    const region = status()
    expect(region).toBeEmptyDOMElement()

    await userEvent.click(option(NEED, "Quick hearing check"))
    await waitFor(() =>
      expect(region).toHaveTextContent(
        "Good news: your appointment now takes 30 minutes, 10:00–10:30."
      )
    )
    await userEvent.click(button("Clear answer"))
    await waitFor(() =>
      expect(region).toHaveTextContent("back to 60 minutes, 10:00–11:00.")
    )
    expect(status()).toBe(region)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  test("Keep 60 is outside the announced text", () => {
    renderCard({ notice: "shortened" })
    expect(status()).not.toContainElement(button("Keep 60 minutes"))
  })

  test.each(["kept60", "backTo60", null] as const)(
    "no Keep 60 button for %s",
    (notice) => {
      renderCard({ notice })
      expect(
        screen.queryByRole("button", { name: "Keep 60 minutes" })
      ).not.toBeInTheDocument()
    }
  )

  test("Keep 60 by keyboard: announced, and focus stays in place", async () => {
    const user = userEvent.setup()
    render(
      <ConnectedCard
        initial={{
          answers: { need: "quick" },
          durationMinutes: 30,
          notice: "shortened",
        }}
      />
    )
    button("Keep 60 minutes").focus()
    await user.keyboard("{Enter}")

    expect(status()).toHaveTextContent(
      "Your appointment stays at 60 minutes, 10:00–11:00."
    )
    expect(option(NEED, "Quick hearing check")).toBeChecked()
    expect(
      screen.getByRole("group", { name: "Appointment duration" })
    ).toHaveFocus()
    await user.tab()
    expect(screen.getByRole("link", { name: "After the card" })).toHaveFocus()
  })

  test("a message from the loaded booking neither animates nor floats", () => {
    const { update } = renderCard()
    update({ answers: { need: "quick" }, notice: "shortened" })
    expect(status()).toHaveTextContent("Good news")
    expect(status().firstElementChild).not.toHaveClass("animate-in")
    expect(floatingLayer()).not.toHaveClass("z-10")
  })

  test("a message caused by the customer does both", async () => {
    render(<ConnectedCard />)
    await userEvent.click(option(NEED, "Quick hearing check"))
    await waitFor(() =>
      expect(status().firstElementChild).toHaveClass("animate-in")
    )
    expect(floatingLayer()).toHaveClass("z-10")
  })
})

describe("saving", () => {
  afterEach(() => vi.useRealTimers())
  const saving = () => screen.queryByText("Saving")
  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })

  test("a fast save shows nothing", () => {
    vi.useFakeTimers()
    const { update } = renderCard()
    update({ saveState: "saving" })
    advance(400)
    update({ saveState: "idle" })
    advance(2000)
    expect(saving()).not.toBeInTheDocument()
  })

  test("a slow save shows it long enough to read, outside the live region", () => {
    vi.useFakeTimers()
    const { update } = renderCard()
    update({ saveState: "saving" })
    advance(500)
    expect(saving()).toBeInTheDocument()
    expect(status()).toBeEmptyDOMElement()

    update({ saveState: "idle" })
    advance(500)
    expect(saving()).toBeInTheDocument()
    advance(100)
    expect(saving()).not.toBeInTheDocument()
  })

  test("an error replaces it at once", () => {
    vi.useFakeTimers()
    const { update } = renderCard()
    update({ saveState: "saving" })
    advance(500)
    update({ saveState: "error" })
    expect(saving()).not.toBeInTheDocument()
  })
})

describe("save error", () => {
  test("is announced once and can be retried without losing focus", async () => {
    const onRetry = vi.fn()
    const { update } = renderCard({ onRetry })
    const region = status()
    update({ saveState: "error" })

    expect(region).toHaveTextContent(
      "Your last change was not saved. Your appointment is still 10:00–11:00."
    )
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()

    await userEvent.click(button("Try again"))
    expect(onRetry).toHaveBeenCalledOnce()

    update({ saveState: "saving", notice: "shortened" })
    expect(
      screen.getByRole("group", { name: "Appointment duration" })
    ).toHaveFocus()
  })

  test("at 30 minutes the undo stays available", () => {
    renderCard({ notice: "shortened", saveState: "error" })
    expect(button("Try again")).toBeInTheDocument()
    expect(button("Keep 60 minutes")).toBeInTheDocument()
    expect(status()).not.toHaveTextContent("Good news")
  })

  test("focus survives when a rollback removes Keep 60", () => {
    const { update } = renderCard({
      answers: { need: "quick" },
      notice: "shortened",
      saveState: "saving",
    })
    act(() => button("Keep 60 minutes").focus())
    update({ answers: {}, notice: null, saveState: "error" })
    expect(
      screen.getByRole("group", { name: "Appointment duration" })
    ).toHaveFocus()
  })

  test("a rollback of the answers resets the radios", () => {
    const before: Answers = { wearsHearingAids: "no" }
    const { update } = renderCard({ answers: before })
    update({ answers: { ...before, need: "quick" }, saveState: "saving" })
    expect(option(NEED, "Quick hearing check")).toBeChecked()

    update({ answers: before, saveState: "error" })
    expect(option(NEED, "Quick hearing check")).not.toBeChecked()
    expect(option(WEARS, "No")).toBeChecked()
  })

  test("a refused change with the very same answers resets the radios too", async () => {
    const onAnswerChange = vi.fn()
    const answers: Answers = {}
    const { update } = renderCard({ answers, onAnswerChange })
    await userEvent.click(option(NEED, "Quick hearing check"))
    await waitFor(() => expect(onAnswerChange).toHaveBeenCalledOnce())

    update({ answers, saveState: "error" })
    expect(option(NEED, "Quick hearing check")).not.toBeChecked()
    expect(onAnswerChange).toHaveBeenCalledOnce()
  })
})
