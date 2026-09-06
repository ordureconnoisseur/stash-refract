import { useEffect, useRef } from "react";
import { mousetrap } from "../plugin-api";
import { useStashConfiguration } from "../stash-service";

/*
   Stash's rating keybinds, rebuilt.

   `useRatingKeybinds` (`src/hooks/keybinds.ts`) is not exported through
   PluginApi, and it is the one thing the owned performer page left a
   user unable to do. It is sixty lines, so here it is rebuilt rather
   than dropped, behaviour for behaviour:

   `r` arms a one-second window. In STARS mode 0 to 5 set the rating in
   whole stars, with 0 clearing it. In DECIMAL mode the window takes two
   digits, so `r` `8` `5` is 8.5 and `r` `0` `0` is 10, and backtick
   clears. The window closes on a timer whether or not it was used, which
   is what keeps the digits from swallowing the player's own keys.

   The blur before arming is Stash's and is kept: numeric keypresses get
   caught by the player, so the focused element gives them up first.
*/

const STAR_SHORTCUTS: Record<string, number> = {
    "0": NaN,
    "1": 20,
    "2": 40,
    "3": 60,
    "4": 80,
    "5": 100,
};

export function useRatingKeybinds(setRating: (v: number) => void): void {
    const firstChar = useRef<string | undefined>(undefined);
    const { ui } = useStashConfiguration();
    const starsMode = (ui.ratingSystemOptions && ui.ratingSystemOptions.type) !== "decimal";

    useEffect(() => {
        const mt = mousetrap();
        if (!mt) return undefined;

        function armStars() {
            const mtt = mousetrap();
            if (!mtt) return;
            for (const key of Object.keys(STAR_SHORTCUTS)) {
                mtt.bind(key, () => setRating(STAR_SHORTCUTS[key]));
            }
            window.setTimeout(() => {
                const m2 = mousetrap();
                if (!m2) return;
                for (const key of Object.keys(STAR_SHORTCUTS)) {
                    try {
                        m2.unbind(key);
                    } catch {
                        /* ignore */
                    }
                }
            }, 1000);
        }

        function armDecimal() {
            const mtt = mousetrap();
            if (!mtt) return;
            mtt.bind("`", () => setRating(NaN));
            for (let i = 0; i <= 9; ++i) {
                mtt.bind(String(i), () => {
                    if (firstChar.current !== undefined) {
                        let combined = parseInt(firstChar.current + String(i), 10);
                        if (combined === 0) combined = 100;
                        setRating(combined);
                        firstChar.current = undefined;
                    } else {
                        firstChar.current = String(i);
                    }
                });
            }
            window.setTimeout(() => {
                firstChar.current = undefined;
                const m2 = mousetrap();
                if (!m2) return;
                try {
                    m2.unbind("`");
                    for (let i = 0; i <= 9; ++i) m2.unbind(String(i));
                } catch {
                    /* ignore */
                }
            }, 1000);
        }

        mt.bind("r", () => {
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            if (starsMode) armStars();
            else armDecimal();
        });

        return () => {
            try {
                mt.unbind("r");
            } catch {
                /* ignore */
            }
        };
    }, [setRating, starsMode]);
}
