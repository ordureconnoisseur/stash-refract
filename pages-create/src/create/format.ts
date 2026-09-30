import { pluginApi } from "../plugin-api";

/*
   Dates as read-outs.

   The drawer's inputs keep ISO, because that is what Stash stores and what
   its DateInput edits. The back of the card reads the date as words, the
   way Stash's own performer panel does: `TextUtils.formatFuzzyDate`
   (ui/v2.5/src/utils/text.ts, v0.31.1), through react-intl, in the language
   the author chose in Stash's interface settings. Its rules, copied:

   - "1999"        the year alone                        "1999"
   - "1999-12"     month and year, the month in words    "December 1999"
   - "1999-12-15"  react-intl's "long" date format       "15 December 1999"
                   (en-GB; "December 15, 1999" in en-US)

   and every one of them formatted in UTC, so a date without a time never
   slides back a day west of Greenwich. Anything that is not one of those
   shapes is printed as typed: the form's validation already refuses it
   before a save, and the read-out should show what is in the field.

   The owned performer page prints its dates raw (`pages/src/performer/
   Readout.tsx`, "(1999-12-15)" after the age); that is a ledger row for its
   own lane, not a rule to copy.
*/

type IntlLike = { locale?: string };

/* Resolved once at load, so the hook below is either always called or
   never called for the life of the page. */
const intlLib = pluginApi() && pluginApi()!.libraries && pluginApi()!.libraries!.Intl;
const useIntlHook = intlLib && (intlLib.useIntl as (() => IntlLike) | undefined);

/* Stash's interface language, which is the locale Stash's own read-outs
   use; the browser's when react-intl is not published. */
export function useStashLocale(): string | undefined {
    if (typeof useIntlHook === "function") {
        const intl = useIntlHook();
        if (intl && intl.locale) return intl.locale;
    }
    try {
        return navigator.language || undefined;
    } catch {
        return undefined;
    }
}

const cache: Record<string, Intl.DateTimeFormat | null> = {};

function formatter(locale: string | undefined, opts: Intl.DateTimeFormatOptions, key: string): Intl.DateTimeFormat | null {
    const k = (locale || "") + "|" + key;
    if (k in cache) return cache[k];
    try {
        cache[k] = new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" });
    } catch {
        try {
            cache[k] = new Intl.DateTimeFormat(undefined, { ...opts, timeZone: "UTC" });
        } catch {
            cache[k] = null;
        }
    }
    return cache[k];
}

export function fuzzyDate(value: string, locale?: string): string {
    const v = (value || "").trim();
    if (!v) return "";
    let m = /^(\d{4})$/.exec(v);
    if (m) {
        const f = formatter(locale, { year: "numeric" }, "y");
        return f ? f.format(Date.UTC(Number(m[1]), 0)) : v;
    }
    m = /^(\d{4})-(\d{2})$/.exec(v);
    if (m) {
        const mo = Number(m[2]);
        if (mo < 1 || mo > 12) return v;
        const f = formatter(locale, { year: "numeric", month: "long" }, "ym");
        return f ? f.format(Date.UTC(Number(m[1]), mo - 1)) : v;
    }
    m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (m) {
        const y = Number(m[1]);
        const mo = Number(m[2]);
        const d = Number(m[3]);
        const t = Date.UTC(y, mo - 1, d);
        const back = new Date(t);
        /* 1999-02-31 is not a date; print it as typed rather than as 3 March. */
        if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return v;
        /* react-intl's "long" named format. */
        const f = formatter(locale, { year: "numeric", month: "long", day: "numeric" }, "ymd");
        return f ? f.format(t) : v;
    }
    return v;
}
