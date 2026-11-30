export const en = {
  "store.name": "Demo Hörakustik",
  "store.branch": "Berlin Mitte",
  "language.label": "Language",

  "confirmation.title": "Your appointment is confirmed.",
  "confirmation.loading": "Loading your appointment",
  "confirmation.loadError":
    "We could not load your appointment. It is still booked.",
  "confirmation.reload": "Load again",

  "summary.heading": "Your appointment",
  "summary.service": "Service",
  "summary.serviceName": "Hearing test",
  "summary.date": "Date",
  "summary.time": "Time",
  "summary.timeValue": "{range}",
  "summary.duration": "Duration",
  "summary.durationValue": "{minutes} minutes",
  "summary.address": "Address",
  "summary.staff": "With",
  "summary.reference": "Booking reference",

  "notFound.title": "Page not found",
  "notFound.body":
    "This page does not exist. Your appointment is not affected.",
  "notFound.home": "Go to your appointment",

  "questions.heading": "Help us prepare",
  "questions.intro": "Optional, about 20 seconds.",
  "questions.privacy":
    "We use your answers only to prepare your appointment. Changes save automatically.",
  "questions.clear": "Clear answer",
  "questions.clearShort": "Clear",
  "questions.wearsHearingAids": "Do you already wear hearing aids?",
  "questions.wearsHearingAids.yes": "Yes",
  "questions.wearsHearingAids.no": "No",
  "questions.testedRecently":
    "Have you had a hearing test in the last 12 months?",
  "questions.testedRecently.yes": "Yes",
  "questions.testedRecently.no": "No",
  "questions.testedRecently.notSure": "Not sure",
  "questions.need": "What do you need?",
  "questions.need.full": "Full hearing test",
  "questions.need.quick": "Quick hearing check",
  "questions.need.notSure": "Not sure",

  "duration.label": "Appointment duration",
  "duration.shortened":
    "Good news: your appointment now takes 30 minutes, {range}.",
  "duration.keep60": "Keep 60 minutes",
  "duration.kept60": "Your appointment stays at 60 minutes, {range}.",
  "duration.backTo60": "Your appointment is back to 60 minutes, {range}.",
  "duration.saving": "Saving",
  "duration.saveError":
    "Your last change was not saved. Your appointment is still {range}.",
  "duration.retry": "Try again",

  "kpi.internal": "Internal staff view",
  "kpi.back": "Back to the confirmation page",
  "kpi.title": "Time freed by the optional questions",
  "kpi.intro":
    "How often customers answer, how many appointments get shorter, and how many are changed back. The numbers come from this browser only.",
  "kpi.period": "Period: {range}",
  "kpi.noData": "No data yet",
  "kpi.seed": "Seed demo data",
  "kpi.seeded": "Demo data added. Confirmations in total: {count}.",
  "kpi.reset": "Reset",
  "kpi.reset.question": "Delete all data in this browser?",
  "kpi.reset.detail":
    "Confirmations that will be lost: {live} live, {demo} demo. This cannot be undone.",
  "kpi.reset.cancel": "Keep data",
  "kpi.reset.confirm": "Delete all data",
  "kpi.reset.done": "All data was deleted.",
  "kpi.demoNotice":
    "Demo data included. Demo confirmations: {demo} of {total}. They are invented and do not describe real customers.",
  "kpi.empty.title": "No confirmations yet",
  "kpi.empty.body":
    "Numbers appear once a customer sees the questions on the confirmation page. To try this view now, seed demo data.",
  "kpi.metrics.heading": "Results",
  "kpi.minutes.label": "Staff minutes freed",
  "kpi.minutes.definition.one":
    "{count} booking still at 30 minutes, {minutes} minutes freed. Bookings changed back to 60 free no time.",
  "kpi.minutes.definition.other":
    "{count} bookings still at 30 minutes, {minutes} minutes freed by each. Bookings changed back to 60 free no time.",
  "kpi.answer.label": "Answer rate",
  "kpi.answer.definition.one":
    "{count} of {total} confirmation got at least one answer.",
  "kpi.answer.definition.other":
    "{count} of {total} confirmations got at least one answer.",
  "kpi.shortened.label": "Shortened at least once",
  "kpi.shortened.definition.one":
    "{count} of {total} confirmation switched to 30 minutes, even if changed back later.",
  "kpi.shortened.definition.other":
    "{count} of {total} confirmations switched to 30 minutes, even if changed back later.",
  "kpi.revert.label": "Revert rate",
  "kpi.revert.definition.one":
    "{count} of {total} shortened booking changed back to 60 minutes at least once.",
  "kpi.revert.definition.other":
    "{count} of {total} shortened bookings changed back to 60 minutes at least once.",
  "kpi.revert.none": "No booking has been shortened.",
  "kpi.revert.causes":
    "Last cause: {keep60} kept 60 minutes, {answerChanged} changed an answer.",
  "kpi.funnel.heading": "From the questions to a shorter appointment",
  "kpi.funnel.caption":
    "Number and share of all confirmations where the questions were seen.",
  "kpi.funnel.skipped": "Left without answering: {skipped}.",
  "kpi.funnel.viewed": "Questions seen",
  "kpi.funnel.answered": "At least one answer",
  "kpi.funnel.shortened": "Shortened at least once",
  "kpi.funnel.kept": "Still at 30 minutes",
} as const
