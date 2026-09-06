/*
   Font Awesome's icon definitions, from Stash's own copy.

   `PluginApi.libraries.FontAwesomeSolid` is the whole free-solid package,
   and `PluginApi.components.Icon` is Stash's registered wrapper around
   it. Composing those two rather than drawing our own paths means the
   glyphs in this panel are the same objects Stash's are, at the same
   weights, which is what 6.12 asks for: match whichever family the
   surrounding Stash context uses.

   The theme then hides these glyphs and paints a mask icon in their
   place on the controls it has drawn a matching set for. Rendering them
   anyway is what makes the panel correct with the theme's stylesheet
   absent, which is the state every one of these controls is in for the
   first paint.
*/
import { pluginApi } from "../plugin-api";

export type IconDef = unknown;

interface FaPackage {
    [name: string]: IconDef;
}

const fa = (() => {
    const api = pluginApi();
    const libs = api && (api.libraries as Record<string, unknown> | undefined);
    return (libs && (libs.FontAwesomeSolid as FaPackage | undefined)) || undefined;
})();

function icon(name: string): IconDef | undefined {
    return fa ? fa[name] : undefined;
}

export const faEye = icon("faEye");
export const faThumbsUp = icon("faThumbsUp");
export const faBox = icon("faBox");
export const faEllipsisV = icon("faEllipsisV");
export const faChevronDown = icon("faChevronDown");
