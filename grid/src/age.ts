/*
   A performer's age in whole years, stopped at the death date when she has
   one.

   This is Stash's own rule (`TextUtils.age(birthdate, death_date)` in its
   PerformerCard), and before the canvas cards every card got it for free by
   reading Stash's markup. The canvas worked the age out from the birthdate
   alone, so a performer who died at 33 went on ageing on the Performers
   page while her profile still said 33.

   Dates are read the way Stash reads them: plain year, month and day
   numbers, with a missing month taken as January and a missing day as the
   1st (Stash stores partial dates). Never `new Date("1985-03-01")`: that is
   midnight UTC, the evening before west of Greenwich, and an age read off
   it turns a day early.

   refract.js carries an ES5 twin, `refractYearsOld`, for the DOM cards and
   the flip. Change both together. */
const DATE = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/

function parts(s: string | null | undefined): [number, number, number] | null {
  if (!s) return null
  const m = DATE.exec(String(s).trim())
  if (!m) return null
  const mo = m[2] ? Number(m[2]) : 1
  const d = m[3] ? Number(m[3]) : 1
  return [Number(m[1]), mo >= 1 && mo <= 12 ? mo : 1, d >= 1 && d <= 31 ? d : 1]
}

export function yearsOld(
  birthdate: string | null | undefined,
  deathDate?: string | null,
  now: Date = new Date(),
): number | null {
  const b = parts(birthdate)
  if (!b) return null
  const e = parts(deathDate) ?? [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  let a = e[0] - b[0]
  if (e[1] < b[1] || (e[1] === b[1] && e[2] < b[2])) a--
  return a > 0 && a < 130 ? a : null
}
