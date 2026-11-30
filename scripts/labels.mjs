// Text rules for every rendered page (see DESIGN.md, bans 8 to 10).

// Fails anywhere in visible text.
export const FORBID_ALWAYS = [
  "—", // em dash; en dashes are allowed in time ranges (10:00–11:00)
  "lorem",
  "Lorem",
  "TODO",
  "Sample data",
  "undefined",
  "NaN",
  "[object Object]",
  // real companies: the store is fictional
  "Linetweet",
  "Fielmann",
  "Apollo-Optik",
  "Geers",
  "Amplifon",
  "Neuroth",
  "Hansaton",
  "Pearle",
  "Specsavers",
  "Audika",
  "Schoonenberg",
]

export const PLURALS =
  /\b1 (minutes|bookings|sessions|questions|confirmations|switches|Minuten|Termine|Fragen)\b/g
