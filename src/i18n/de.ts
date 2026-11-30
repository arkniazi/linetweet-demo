import type { Dictionary } from "@/i18n"

export const de: Dictionary = {
  "store.name": "Demo Hörakustik",
  "store.branch": "Berlin Mitte",
  "language.label": "Sprache",

  "confirmation.title": "Ihr Termin ist bestätigt.",
  "confirmation.loading": "Ihr Termin wird geladen",
  "confirmation.loadError":
    "Wir konnten Ihren Termin nicht laden. Er ist weiterhin gebucht.",
  "confirmation.reload": "Erneut laden",

  "summary.heading": "Ihr Termin",
  "summary.service": "Leistung",
  "summary.serviceName": "Hörtest",
  "summary.date": "Datum",
  "summary.time": "Uhrzeit",
  "summary.timeValue": "{range} Uhr",
  "summary.duration": "Dauer",
  "summary.durationValue": "{minutes} Minuten",
  "summary.address": "Adresse",
  "summary.staff": "Bei",
  "summary.reference": "Buchungsnummer",

  "notFound.title": "Seite nicht gefunden",
  "notFound.body":
    "Diese Seite gibt es nicht. Ihr Termin ist davon nicht betroffen.",
  "notFound.home": "Zu Ihrem Termin",

  "questions.heading": "Helfen Sie uns bei der Vorbereitung",
  "questions.intro": "Freiwillig, dauert etwa 20 Sekunden.",
  "questions.privacy":
    "Wir nutzen Ihre Antworten nur zur Vorbereitung Ihres Termins. Änderungen werden automatisch gespeichert.",
  "questions.clear": "Antwort löschen",
  "questions.clearShort": "Löschen",
  "questions.wearsHearingAids": "Tragen Sie bereits Hörgeräte?",
  "questions.wearsHearingAids.yes": "Ja",
  "questions.wearsHearingAids.no": "Nein",
  "questions.testedRecently":
    "Haben Sie in den letzten 12 Monaten einen Hörtest gemacht?",
  "questions.testedRecently.yes": "Ja",
  "questions.testedRecently.no": "Nein",
  "questions.testedRecently.notSure": "Ich bin nicht sicher",
  "questions.need": "Was benötigen Sie?",
  "questions.need.full": "Vollständiger Hörtest",
  "questions.need.quick": "Kurzer Hörcheck",
  "questions.need.notSure": "Ich bin nicht sicher",

  "duration.label": "Termindauer",
  "duration.shortened":
    "Gute Nachricht: Ihr Termin dauert jetzt 30 Minuten, {range} Uhr.",
  "duration.keep60": "60 Minuten behalten",
  "duration.kept60": "Ihr Termin bleibt bei 60 Minuten, {range} Uhr.",
  "duration.backTo60": "Ihr Termin dauert wieder 60 Minuten, {range} Uhr.",
  "duration.saving": "Wird gespeichert",
  "duration.saveError":
    "Ihre letzte Änderung wurde nicht gespeichert. Ihr Termin ist weiterhin {range} Uhr.",
  "duration.retry": "Erneut versuchen",

  "kpi.internal": "Interne Ansicht für Mitarbeitende",
  "kpi.back": "Zurück zur Bestätigungsseite",
  "kpi.title": "Gewonnene Zeit durch die freiwilligen Fragen",
  "kpi.intro":
    "Wie oft Fragen beantwortet werden, wie viele Termine kürzer werden und wie viele wieder auf 60 Minuten geändert werden. Die Zahlen stammen nur aus diesem Browser.",
  "kpi.period": "Zeitraum: {range}",
  "kpi.noData": "Noch keine Daten",
  "kpi.seed": "Demodaten erzeugen",
  "kpi.seeded": "Demodaten hinzugefügt. Bestätigungen insgesamt: {count}.",
  "kpi.reset": "Zurücksetzen",
  "kpi.reset.question": "Alle Daten in diesem Browser löschen?",
  "kpi.reset.detail":
    "Bestätigungen, die verloren gehen: {live} echte, {demo} aus Demodaten. Das lässt sich nicht rückgängig machen.",
  "kpi.reset.cancel": "Daten behalten",
  "kpi.reset.confirm": "Alle Daten löschen",
  "kpi.reset.done": "Alle Daten wurden gelöscht.",
  "kpi.demoNotice":
    "Enthält Demodaten. Bestätigungen aus Demodaten: {demo} von {total}. Sie sind erfunden und beschreiben keine echten Personen.",
  "kpi.empty.title": "Noch keine Bestätigungen",
  "kpi.empty.body":
    "Zahlen erscheinen, sobald jemand die Fragen auf der Bestätigungsseite sieht. Um diese Ansicht jetzt auszuprobieren, erzeugen Sie Demodaten.",
  "kpi.metrics.heading": "Ergebnisse",
  "kpi.minutes.label": "Gewonnene Arbeitsminuten",
  "kpi.minutes.definition.one":
    "{count} Termin weiterhin bei 30 Minuten, {minutes} Minuten gewonnen. Termine, die wieder auf 60 Minuten geändert wurden, bringen keine Zeit.",
  "kpi.minutes.definition.other":
    "{count} Termine weiterhin bei 30 Minuten, je {minutes} Minuten gewonnen. Termine, die wieder auf 60 Minuten geändert wurden, bringen keine Zeit.",
  "kpi.answer.label": "Antwortquote",
  "kpi.answer.definition.one":
    "{count} von {total} Bestätigung mit mindestens einer Antwort.",
  "kpi.answer.definition.other":
    "{count} von {total} Bestätigungen mit mindestens einer Antwort.",
  "kpi.shortened.label": "Mindestens einmal verkürzt",
  "kpi.shortened.definition.one":
    "{count} von {total} Bestätigung auf 30 Minuten verkürzt, auch wenn später wieder auf 60 geändert.",
  "kpi.shortened.definition.other":
    "{count} von {total} Bestätigungen auf 30 Minuten verkürzt, auch wenn später wieder auf 60 geändert.",
  "kpi.revert.label": "Rückgängig gemacht",
  "kpi.revert.definition.one":
    "{count} von {total} verkürzten Termin mindestens einmal wieder auf 60 Minuten geändert.",
  "kpi.revert.definition.other":
    "{count} von {total} verkürzten Terminen mindestens einmal wieder auf 60 Minuten geändert.",
  "kpi.revert.none": "Noch kein Termin wurde verkürzt.",
  "kpi.revert.causes":
    "Letzter Grund: {keep60}-mal 60 Minuten behalten, {answerChanged}-mal eine Antwort geändert.",
  "kpi.funnel.heading": "Von den Fragen zum kürzeren Termin",
  "kpi.funnel.caption":
    "Anzahl und Anteil an allen Bestätigungen, bei denen die Fragen gesehen wurden.",
  "kpi.funnel.skipped": "Ohne Antwort verlassen: {skipped}.",
  "kpi.funnel.viewed": "Fragen gesehen",
  "kpi.funnel.answered": "Mindestens eine Antwort",
  "kpi.funnel.shortened": "Mindestens einmal verkürzt",
  "kpi.funnel.kept": "Weiterhin bei 30 Minuten",
}
