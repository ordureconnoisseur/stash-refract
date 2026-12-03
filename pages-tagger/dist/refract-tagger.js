var RefractTagger = function(exports) {
  "use strict";
  const host$2 = window;
  const React = host$2.PluginApi && host$2.PluginApi.React;
  if (!React) {
    throw new Error("refract-tagger: PluginApi.React is not available");
  }
  const R = React;
  R.createElement;
  R.cloneElement;
  R.Fragment;
  R.Component;
  R.memo;
  R.forwardRef;
  R.createContext;
  const useState = R.useState;
  const useEffect = R.useEffect;
  R.useLayoutEffect;
  const useMemo = R.useMemo;
  const useCallback = R.useCallback;
  const useRef = R.useRef;
  R.useContext;
  R.useReducer;
  R.isValidElement;
  R.Children;
  function pluginApi() {
    return window.PluginApi;
  }
  function stashService() {
    const api = pluginApi();
    return api && api.utils && api.utils.StashService || {};
  }
  function gqlModule() {
    const api = pluginApi();
    return api && api.GQL || {};
  }
  const SERVICE_FNS = [
    "stashBoxPerformerQuery",
    "stashBoxStudioQuery",
    "stashBoxTagQuery",
    "mutateStashBoxBatchPerformerTag",
    "mutateStashBoxBatchStudioTag",
    "mutateStashBoxBatchTagTag",
    "queryFindStudio",
    "queryFindTag",
    "useStudioCreate",
    "useTagCreate",
    "useJobsSubscribe",
    "useConfiguration",
    "useConfigureUISetting",
    "getClient",
    "evictQueries"
  ];
  const SERVICE_LISTS = [
    "performerMutationImpactedQueries",
    "studioMutationImpactedQueries"
  ];
  const GQL_FNS = [
    "usePerformerUpdateMutation",
    "useStudioUpdateMutation",
    "useTagUpdateMutation",
    "useFindTagsQuery",
    "useFindPerformersQuery",
    "useFindStudiosQuery"
  ];
  const GQL_VALUES = [
    "FindPerformersDocument",
    "FindStudiosDocument",
    "FindTagsDocument",
    "CriterionModifier",
    "JobStatusUpdateType",
    "GenderEnum"
  ];
  let cached;
  let missingNames = [];
  function services() {
    if (cached !== void 0) return cached;
    const ss = stashService();
    const gq = gqlModule();
    const missing = [];
    const out = {};
    SERVICE_FNS.forEach((n) => {
      if (typeof ss[n] === "function") out[n] = ss[n];
      else missing.push("StashService." + n);
    });
    SERVICE_LISTS.forEach((n) => {
      if (Array.isArray(ss[n])) out[n] = ss[n];
      else missing.push("StashService." + n);
    });
    GQL_FNS.forEach((n) => {
      if (typeof gq[n] === "function") out[n] = gq[n];
      else missing.push("GQL." + n);
    });
    GQL_VALUES.forEach((n) => {
      if (gq[n] !== void 0 && gq[n] !== null) out[n] = gq[n];
      else missing.push("GQL." + n);
    });
    missingNames = missing;
    cached = missing.length ? null : out;
    return cached;
  }
  function missingServices() {
    services();
    return missingNames;
  }
  const announced = {};
  function announceOnce(what) {
    if (announced[what]) return;
    announced[what] = true;
    try {
      console.info("[refract-tagger] " + what);
    } catch {
    }
  }
  function warnOnce(what, err) {
    if (announced["warn:" + what]) return;
    announced["warn:" + what] = true;
    try {
      if (err === void 0) console.warn("[refract-tagger] " + what);
      else console.warn("[refract-tagger] " + what, err);
    } catch {
    }
  }
  function errorText(e) {
    if (!e) return "";
    if (typeof e === "string") return e;
    const o = e;
    if (o.graphQLErrors && o.graphQLErrors.length && o.graphQLErrors[0].message) return o.graphQLErrors[0].message;
    if (o.networkError && o.networkError.message) return o.networkError.message;
    return o.message || String(e);
  }
  const SCENE_SERVICE_FNS = [
    "queryScrapeSceneQuery",
    "queryScrapeScene",
    "stashBoxSceneBatchQuery",
    "queryFindPerformer",
    "queryFindStudio",
    "queryFindTag",
    "useSceneUpdate",
    "usePerformerCreate",
    "usePerformerUpdate",
    "useStudioCreate",
    "useStudioUpdate",
    "useTagCreate",
    "useTagUpdate",
    "getClient"
  ];
  const SCENE_GQL_FNS = ["useSubmitStashBoxFingerprintsMutation"];
  const SCENE_GQL_VALUES = ["FindPerformersDocument", "FindStudiosDocument", "FindTagsDocument", "GenderEnum"];
  let sceneCached;
  let sceneMissing = [];
  function sceneServices() {
    if (sceneCached !== void 0) return sceneCached;
    const ss = stashService();
    const gq = gqlModule();
    const missing = [];
    const out = {};
    SCENE_SERVICE_FNS.forEach((n) => {
      if (typeof ss[n] === "function") out[n] = ss[n];
      else missing.push("StashService." + n);
    });
    SCENE_GQL_FNS.forEach((n) => {
      if (typeof gq[n] === "function") out[n] = gq[n];
      else missing.push("GQL." + n);
    });
    SCENE_GQL_VALUES.forEach((n) => {
      if (gq[n] !== void 0 && gq[n] !== null) out[n] = gq[n];
      else missing.push("GQL." + n);
    });
    if (typeof ss.useListSceneScrapers === "function") out.useListSceneScrapers = ss.useListSceneScrapers;
    sceneMissing = missing;
    sceneCached = missing.length ? null : out;
    return sceneCached;
  }
  function missingSceneServices() {
    sceneServices();
    return sceneMissing;
  }
  class RefractErrorBoundary extends R.Component {
    constructor(props) {
      super(props);
      this.state = { tripped: false };
    }
    static getDerivedStateFromError() {
      return { tripped: true };
    }
    componentDidCatch(error) {
      warnOnce("owned tagger threw, handing back to Stash's tagger", error);
      if (this.props.onTrip) {
        try {
          this.props.onTrip();
        } catch {
        }
      }
    }
    render() {
      if (this.state.tripped) return this.props.fallback;
      return this.props.children;
    }
  }
  const MARK = Symbol("refract.patchLink");
  const LINK_PROP = "__refractLink";
  const MAX_DEPTH = 5;
  const MAX_NODES = 200;
  function markLink(fn) {
    try {
      Object.defineProperty(fn, MARK, { value: true });
    } catch {
    }
    return fn;
  }
  function isMarked(type) {
    if (typeof type !== "function") return false;
    try {
      return type[MARK] === true;
    } catch {
      return false;
    }
  }
  const StableLink = (props, second) => {
    const { [LINK_PROP]: link, ...rest } = props;
    return link(rest, second);
  };
  StableLink.displayName = "RefractLink";
  function swap(node, depth, budget) {
    if (--budget.n < 0) return node;
    if (Array.isArray(node)) {
      let changed = false;
      const out = node.map((child) => {
        const r = swap(child, depth, budget);
        if (r !== child) changed = true;
        return r;
      });
      return changed ? out : node;
    }
    if (!R.isValidElement(node)) return node;
    const el = node;
    if (isMarked(el.type)) {
      const config = { ...el.props, [LINK_PROP]: el.type };
      if (el.key !== null) config.key = el.key;
      return R.createElement(StableLink, config);
    }
    if (depth >= MAX_DEPTH) return node;
    const kids = el.props ? el.props.children : void 0;
    if (kids === null || typeof kids !== "object") return node;
    const next = swap(kids, depth + 1, budget);
    if (next === kids) return node;
    if (Array.isArray(next) && next.length > 1) {
      return R.cloneElement(el, void 0, ...next);
    }
    return R.cloneElement(el, { children: next });
  }
  function keepLinkPlace(...args) {
    const result = args[args.length - 1];
    try {
      return swap(result, 0, { n: MAX_NODES });
    } catch {
      return result;
    }
  }
  const OWN_TAGGER_KEY = "refract.ownTagger";
  function ownTaggerEnabled() {
    try {
      return window.localStorage.getItem(OWN_TAGGER_KEY) === "1";
    } catch {
      return false;
    }
  }
  function mergeStashIDs(dest, src) {
    return dest.filter((i) => !src.find((j) => i.endpoint === j.endpoint)).concat(src);
  }
  function excludeFields(data, excluded) {
    Object.keys(data).forEach((k) => {
      if (excluded[k] || !data[k]) {
        data[k] = void 0;
      }
    });
  }
  const GENDER_ENUM = {
    Female: "FEMALE",
    Intersex: "INTERSEX",
    Male: "MALE",
    NonBinary: "NON_BINARY",
    TransgenderFemale: "TRANSGENDER_FEMALE",
    TransgenderMale: "TRANSGENDER_MALE"
  };
  function stringGenderMap(G) {
    return /* @__PURE__ */ new Map([
      ["Female", G.Female],
      ["Male", G.Male],
      ["Transgender Male", G.TransgenderMale],
      ["Transgender Female", G.TransgenderFemale],
      ["Intersex", G.Intersex],
      ["Non-Binary", G.NonBinary]
    ]);
  }
  function stringToGender(value, caseInsensitive, G = GENDER_ENUM) {
    if (!value) {
      return void 0;
    }
    const existing = Object.entries(G).find((e) => e[1] === value);
    if (existing) return existing[1];
    const map = stringGenderMap(G);
    const ret = map.get(value);
    if (ret || false) {
      return ret;
    }
    const asUpper = value.toUpperCase();
    const foundEntry = Array.from(map.entries()).find((e) => {
      return e[0].toUpperCase() === asUpper;
    });
    if (foundEntry) {
      return foundEntry[1];
    }
    return void 0;
  }
  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  function isUUID(input) {
    return UUID_PATTERN.test(input.trim());
  }
  function separateNamesAndStashIds(inputs) {
    const names2 = [];
    const stashIds = [];
    inputs.forEach((input) => {
      if (isUUID(input)) {
        stashIds.push(input);
      } else {
        names2.push(input);
      }
    });
    return { names: names2, stashIds };
  }
  function cleanAliases(currentName, aliases) {
    const ret = [];
    aliases.forEach((alias) => {
      if (alias.toLowerCase() !== currentName.toLowerCase() && !ret.find((r) => r.toLowerCase() === alias.toLowerCase())) {
        ret.push(alias);
      }
    });
    return ret;
  }
  function uniq$1(a) {
    const out = [];
    a.forEach((x) => {
      if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
  }
  function performerInput(performer, imageIndex, excluded, endpoint, now, G = GENDER_ENUM) {
    if (!performer.name) {
      throw new Error("performer name must set");
    }
    const images = performer.images ?? [];
    const performerData = {
      name: performer.name ?? "",
      disambiguation: performer.disambiguation ?? "",
      alias_list: performer.aliases?.split(",").map((a) => a.trim()) ?? void 0,
      gender: stringToGender(performer.gender ?? void 0, true, G),
      birthdate: performer.birthdate,
      ethnicity: performer.ethnicity,
      eye_color: performer.eye_color,
      country: performer.country,
      height_cm: Number.parseFloat(performer.height ?? "") ?? void 0,
      measurements: performer.measurements,
      fake_tits: performer.fake_tits,
      career_start: performer.career_start,
      career_end: performer.career_end,
      tattoos: performer.tattoos,
      piercings: performer.piercings,
      urls: performer.urls,
      image: images.length > imageIndex ? images[imageIndex] : void 0,
      details: performer.details,
      death_date: performer.death_date,
      hair_color: performer.hair_color,
      weight: Number.parseFloat(performer.weight ?? "") ?? void 0
    };
    if (Number.isNaN(performerData.weight ?? 0)) {
      performerData.weight = void 0;
    }
    if (Number.isNaN(performerData.height ?? 0)) {
      performerData.height = void 0;
    }
    if (performer.tags) {
      performerData.tag_ids = performer.tags.map((t) => t.stored_id).filter((t) => t);
    }
    const remoteSiteID = performer.remote_site_id;
    if (remoteSiteID && endpoint) {
      performerData.stash_ids = [
        {
          endpoint,
          stash_id: remoteSiteID,
          updated_at: now
        }
      ];
    }
    Object.keys(performerData).forEach((k) => {
      if (excluded[k] || !performerData[k]) {
        performerData[k] = void 0;
      }
      if (k == "alias_list" && excluded.aliases) {
        performerData.alias_list = void 0;
      }
    });
    return performerData;
  }
  async function performerMatchSave(performer, input, updatePerformer) {
    const stashIds = input.stash_ids;
    if (stashIds?.length) {
      input.stash_ids = mergeStashIDs(performer.stash_ids, stashIds);
    }
    if (input.alias_list) {
      input.alias_list = cleanAliases(performer.name, input.alias_list);
    }
    const updateData = {
      ...input,
      id: performer.id
    };
    const res = await updatePerformer(updateData);
    if (!res?.data?.performerUpdate)
      return {
        ok: false,
        message: `Failed to save performer "${performer.name}"`,
        details: res?.errors?.[0].message === "UNIQUE constraint failed: performers.name" ? "Name already exists" : res?.errors?.[0].message
      };
    return { ok: true };
  }
  async function performerRefreshSave(existing, input, updatePerformer) {
    const stashIds = input.stash_ids;
    if (stashIds?.length) {
      input.stash_ids = mergeStashIDs(existing.stash_ids, stashIds);
    }
    const updateData = {
      ...input,
      id: existing.id
    };
    const res = await updatePerformer(updateData);
    if (!res?.data?.performerUpdate)
      return {
        ok: false,
        message: "Failed to save performer",
        details: res?.errors?.[0]?.message === "UNIQUE constraint failed: performers.name" ? "Name already exists" : res?.errors?.[0]?.message ?? ""
      };
    return { ok: true };
  }
  function studioInputs(studio, excluded, parentExcludedIn, createParentStudio, parentHasStashIds, endpoint, now) {
    const sendParentStudio = !parentHasStashIds;
    const parentExcluded = { ...parentExcludedIn };
    if (!studio.name) {
      throw new Error("studio name must set");
    }
    const studioData = {
      name: studio.name,
      urls: studio.urls,
      image: studio.image,
      parent_id: studio.parent?.stored_id,
      details: studio.details,
      aliases: studio.aliases?.split(",").map((a) => a.trim()).filter((a) => a),
      tag_ids: studio.tags?.map((t) => t.stored_id).filter((id) => id)
    };
    const remoteSiteID = studio.remote_site_id;
    const timeNow = now;
    if (remoteSiteID && endpoint) {
      studioData.stash_ids = [
        {
          endpoint,
          stash_id: remoteSiteID,
          updated_at: timeNow
        }
      ];
    }
    excludeFields(studioData, excluded);
    let parentData = void 0;
    if (createParentStudio && sendParentStudio) {
      if (!studio.parent?.name) {
        throw new Error("parent studio name must set");
      }
      parentData = {
        name: studio.parent?.name,
        urls: studio.parent?.urls,
        image: studio.parent?.image,
        details: studio.parent?.details,
        aliases: studio.parent?.aliases?.split(",").map((a) => a.trim()).filter((a) => a),
        tag_ids: studio.parent?.tags?.map((t) => t.stored_id).filter((id) => id)
      };
      const parentRemoteSiteID = studio.parent?.remote_site_id;
      if (parentRemoteSiteID && endpoint) {
        parentData.stash_ids = [
          {
            endpoint,
            stash_id: parentRemoteSiteID,
            updated_at: timeNow
          }
        ];
      }
      parentExcluded.name = false;
      excludeFields(parentData, parentExcluded);
    }
    return { input: studioData, parent: parentData };
  }
  function studioCreateParentDefault(studio, excluded) {
    return !excluded.parent_id && !!studio.parent;
  }
  async function studioSave(studio, input, parentInput, deps) {
    let parentError;
    if (parentInput) {
      try {
        if (input.parent_id) {
          const parentUpdateData = {
            ...parentInput,
            id: input.parent_id
          };
          parentUpdateData.stash_ids = await deps.mergeStudioStashIDs(
            input.parent_id,
            parentInput.stash_ids ?? []
          );
          await deps.updateStudio(parentUpdateData);
        } else {
          const parentRes = await deps.createStudio({
            variables: { input: parentInput }
          });
          input.parent_id = parentRes?.data?.studioCreate?.id;
        }
      } catch (e) {
        parentError = `Failed to save studio "${parentInput.name}": ${deps.errorText(e)}`;
      }
    }
    const updateData = {
      ...input,
      id: studio.id
    };
    updateData.stash_ids = await deps.mergeStudioStashIDs(studio.id, input.stash_ids ?? []);
    const res = await deps.updateStudio(updateData);
    if (!res?.data?.studioUpdate) {
      const m = res?.errors?.[0]?.message ?? "";
      return {
        ok: false,
        parentError,
        message: `Failed to save studio "${studio.name}"`,
        details: m === "UNIQUE constraint failed: studios.name" ? "Name already exists" : m
      };
    }
    return { ok: true, parentError };
  }
  function tagInputs(tag, excluded, parentExcludedIn, createParentTag, existingParentId, endpoint, now) {
    const parentExcluded = { ...parentExcludedIn };
    const sendParentTag = !existingParentId;
    if (!tag.name) {
      throw new Error("tag name must be set");
    }
    const parentId = tag.parent?.stored_id ?? existingParentId;
    const tagData = {
      name: tag.name,
      description: tag.description ?? void 0,
      aliases: tag.alias_list?.filter((a) => a) ?? void 0,
      parent_ids: parentId ? [parentId] : void 0
    };
    const remoteSiteID = tag.remote_site_id;
    if (remoteSiteID && endpoint) {
      tagData.stash_ids = [
        {
          endpoint,
          stash_id: remoteSiteID,
          updated_at: now
        }
      ];
    }
    excludeFields(tagData, excluded);
    let parentData = void 0;
    if (createParentTag && sendParentTag && tag.parent && !tag.parent.stored_id) {
      parentData = {
        name: tag.parent.name,
        description: tag.parent.description ?? void 0
      };
      parentExcluded.name = false;
      excludeFields(parentData, parentExcluded);
    }
    return { input: tagData, parent: parentData };
  }
  function tagCreateParentDefault(tag, excluded) {
    return !excluded.parent_ids && !!tag.parent;
  }
  async function tagMatchSave(tag, input, parentInput, deps) {
    if (parentInput) {
      try {
        const parentRes = await deps.createTag({
          variables: { input: parentInput }
        });
        input.parent_ids = [parentRes?.data?.tagCreate?.id].filter(
          Boolean
        );
      } catch (e) {
        return {
          ok: false,
          message: `Failed to save tag "${parentInput.name}"`,
          details: deps.errorText(e)
        };
      }
    }
    const updateData = {
      ...input,
      id: tag.id
    };
    updateData.stash_ids = await deps.mergeTagStashIDs(tag.id, input.stash_ids ?? []);
    const res = await deps.updateTag(updateData);
    if (!res?.data?.tagUpdate) {
      const m = res?.errors?.[0]?.message ?? "";
      return {
        ok: false,
        message: `Failed to save tag "${input.name ?? tag.name}"`,
        details: m === "UNIQUE constraint failed: tags.name" ? "Name already exists" : m
      };
    }
    return { ok: true };
  }
  async function tagRefreshSave(existingTag, scrapedName, input, parentInput, deps) {
    const tagID = existingTag.id;
    let parentError;
    if (tagID) {
      if (parentInput) {
        try {
          if (input.parent_ids?.length) {
          } else {
            const parentRes = await deps.createTag({
              variables: { input: parentInput }
            });
            const parentID = parentRes?.data?.tagCreate?.id;
            if (parentID) {
              input.parent_ids = [parentID];
            }
          }
        } catch (e) {
          parentError = `Failed to save tag "${parentInput.name}": ${deps.errorText(e)}`;
        }
      }
      if (input.parent_ids) {
        input.parent_ids = uniq$1(existingTag.parents.map((p) => p.id).concat(input.parent_ids));
      }
      const updateData = {
        ...input,
        id: tagID
      };
      updateData.stash_ids = await deps.mergeTagStashIDs(tagID, input.stash_ids ?? []);
      const res = await deps.updateTag(updateData);
      if (!res?.data?.tagUpdate) {
        const m = res?.errors?.[0]?.message ?? "";
        return {
          ok: false,
          parentError,
          message: `Failed to save tag "${scrapedName ?? ""}"`,
          details: m === "UNIQUE constraint failed: tags.name" ? "Name already exists" : m
        };
      }
    }
    return { ok: true, parentError };
  }
  function splitBatch(text) {
    const inputs = text.split(",").map((n) => n.trim()).filter((n) => n.length > 0);
    return separateNamesAndStashIds(inputs);
  }
  function batchAddInput(kind, text, endpointIndex, excludedFields, createParent) {
    if (!text) return null;
    const { names: names2, stashIds } = splitBatch(text);
    if (!(names2.length > 0 || stashIds.length > 0)) return null;
    if (kind === "performer") {
      return {
        names: names2.length > 0 ? names2 : void 0,
        stash_ids: stashIds.length > 0 ? stashIds : void 0,
        endpoint: endpointIndex,
        refresh: false,
        createParent: false
      };
    }
    if (kind === "studio") {
      return {
        names: names2.length > 0 ? names2 : void 0,
        stash_ids: stashIds.length > 0 ? stashIds : void 0,
        endpoint: endpointIndex,
        refresh: false,
        exclude_fields: excludedFields ?? [],
        createParent
      };
    }
    return {
      names: names2.length > 0 ? names2 : void 0,
      stash_ids: stashIds.length > 0 ? stashIds : void 0,
      endpoint: endpointIndex,
      refresh: false,
      createParent,
      exclude_fields: excludedFields ?? []
    };
  }
  function batchUpdateInput(kind, ids, endpointIndex, refresh, excludedFields, createParent) {
    if (kind === "performer") {
      return {
        ids,
        endpoint: endpointIndex,
        refresh,
        exclude_fields: excludedFields ?? [],
        createParent: false
      };
    }
    if (kind === "studio") {
      return {
        ids,
        endpoint: endpointIndex,
        refresh,
        exclude_fields: excludedFields ?? [],
        createParent
      };
    }
    return {
      ids,
      endpoint: endpointIndex,
      refresh,
      createParent,
      exclude_fields: excludedFields ?? []
    };
  }
  function useUpdatePerformer(svc) {
    const [updatePerformer] = svc.usePerformerUpdateMutation({
      onError: (errors) => errors,
      errorPolicy: "all"
    });
    return useCallback(
      (input) => updatePerformer({
        variables: {
          input
        },
        update: (store, updatedPerformer) => {
          if (!updatedPerformer.data?.performerUpdate) return;
          updatedPerformer.data.performerUpdate.stash_ids.forEach((id) => {
            store.writeQuery({
              query: svc.FindPerformersDocument,
              variables: {
                performer_filter: {
                  stash_id_endpoint: {
                    stash_id: id.stash_id,
                    endpoint: id.endpoint,
                    modifier: svc.CriterionModifier.Equals
                  }
                }
              },
              data: {
                findPerformers: {
                  count: 1,
                  performers: [updatedPerformer.data.performerUpdate],
                  __typename: "FindPerformersResultType"
                }
              }
            });
          });
        }
      }),
      [updatePerformer, svc]
    );
  }
  function useUpdateStudio(svc) {
    const [updateStudio] = svc.useStudioUpdateMutation({
      onError: (errors) => errors,
      errorPolicy: "all"
    });
    return useCallback(
      (input) => updateStudio({
        variables: {
          input
        },
        update: (store, updatedStudio) => {
          if (!updatedStudio.data?.studioUpdate) return;
          if (updatedStudio.data?.studioUpdate?.parent_studio) {
            const ac = svc.getClient();
            svc.evictQueries(ac.cache, svc.studioMutationImpactedQueries);
          } else {
            updatedStudio.data.studioUpdate.stash_ids.forEach((id) => {
              store.writeQuery({
                query: svc.FindStudiosDocument,
                variables: {
                  studio_filter: {
                    stash_id_endpoint: {
                      stash_id: id.stash_id,
                      endpoint: id.endpoint,
                      modifier: svc.CriterionModifier.Equals
                    }
                  }
                },
                data: {
                  findStudios: {
                    count: 1,
                    studios: [updatedStudio.data.studioUpdate],
                    __typename: "FindStudiosResultType"
                  }
                }
              });
            });
          }
        }
      }),
      [updateStudio, svc]
    );
  }
  function useUpdateTag(svc) {
    const [updateTag] = svc.useTagUpdateMutation({
      onError: (errors) => errors,
      errorPolicy: "all"
    });
    return useCallback(
      (input) => updateTag({
        variables: {
          input
        },
        update: (store, updatedTag) => {
          if (!updatedTag.data?.tagUpdate) return;
          updatedTag.data.tagUpdate.stash_ids.forEach((id) => {
            store.writeQuery({
              query: svc.FindTagsDocument,
              variables: {
                tag_filter: {
                  stash_id_endpoint: {
                    stash_id: id.stash_id,
                    endpoint: id.endpoint,
                    modifier: svc.CriterionModifier.Equals
                  }
                }
              },
              data: {
                findTags: {
                  count: 1,
                  tags: [updatedTag.data.tagUpdate],
                  __typename: "FindTagsResultType"
                }
              }
            });
          });
        }
      }),
      [updateTag, svc]
    );
  }
  async function mergeEntityStashIDs(fetchExisting, id, newStashIDs) {
    const existing = await fetchExisting(id);
    if (existing) {
      return mergeStashIDs(existing, newStashIDs);
    }
    return newStashIDs;
  }
  function mergeStudioStashIDs(svc) {
    return (id, newStashIDs) => mergeEntityStashIDs(
      async (studioId) => (await svc.queryFindStudio(studioId))?.data?.findStudio?.stash_ids,
      id,
      newStashIDs
    );
  }
  function mergeTagStashIDs(svc) {
    return (id, newStashIDs) => mergeEntityStashIDs(
      async (tagId) => (await svc.queryFindTag(tagId))?.data?.findTag?.stash_ids,
      id,
      newStashIDs
    );
  }
  const INITIAL_CONFIG = {
    blacklist: ["\\sXXX\\s", "1080p", "720p", "2160p", "KTR", "RARBG", "\\scom\\s", "\\[", "\\]"],
    mode: "auto",
    setCoverImage: true,
    setTags: true,
    tagOperation: "merge",
    fingerprintQueue: {},
    excludedPerformerFields: ["name"],
    markSceneAsOrganizedOnSave: false,
    excludedStudioFields: ["name"],
    excludedTagFields: ["name"],
    createParentStudios: true,
    createParentTags: true
  };
  const NOT_SAVED = "Stash did not save the setting";
  function useTaggerConfig(svc) {
    const q = svc.useConfiguration();
    const [saveUISetting] = svc.useConfigureUISetting();
    const data = q.data;
    const config = data?.configuration?.ui?.taggerConfig ?? INITIAL_CONFIG;
    const boxes = useMemo(() => data?.configuration?.general?.stashBoxes ?? [], [data]);
    const setConfig = useCallback(
      async (c) => {
        try {
          const r = await saveUISetting({ variables: { key: "taggerConfig", value: c } });
          return r && r.errors && r.errors.length ? r.errors[0].message || NOT_SAVED : "";
        } catch (e) {
          return errorText(e) || NOT_SAVED;
        }
      },
      [saveUISetting]
    );
    return { loading: !data && !!q.loading, config, setConfig, boxes };
  }
  function pickEndpoint(boxes, config) {
    const saved = boxes.findIndex((s) => s.endpoint === config.selectedEndpoint);
    const index = saved === -1 && boxes.length ? 0 : saved;
    return { index, box: index >= 0 ? boxes[index] : null };
  }
  function boxBase(endpoint) {
    return endpoint.match(/(https?:\/\/.*?\/)graphql/)?.[1];
  }
  const DEFAULT_IMAGE = /[?&]default=true/;
  function str$1(v) {
    if (v === null || v === void 0) return "";
    return String(v).trim();
  }
  function list(v) {
    if (!Array.isArray(v)) return [];
    return v.map((x) => str$1(x)).filter(Boolean);
  }
  function norm(s) {
    return s.trim().toLowerCase().replace(/\s+/g, " ");
  }
  function rowStatus(r) {
    const a = r.yours.filter(Boolean);
    const b = r.theirs.filter(Boolean);
    if (!a.length && !b.length) return null;
    if (!b.length) return "yours";
    if (!a.length) return "new";
    if (r.shape === "image") return "differs";
    const na = a.map(norm).sort();
    const nb = b.map(norm).sort();
    if (r.shape === "list") {
      const same = na.length === nb.length && na.every((x, i) => x === nb[i]);
      return same ? "same" : "differs";
    }
    return na.join("\n") === nb.join("\n") ? "same" : "differs";
  }
  function year(d) {
    const m = /^(\d{4})/.exec(d);
    return m ? m[1] : "";
  }
  function ageFrom(birth, death) {
    const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth.trim());
    if (!b) return "";
    const endD = death && /^\d{4}-\d{2}-\d{2}$/.test(death.trim()) ? /* @__PURE__ */ new Date(death.trim() + "T00:00:00") : /* @__PURE__ */ new Date();
    const by = +b[1];
    const bm = +b[2];
    const bd = +b[3];
    let age = endD.getFullYear() - by;
    if (endD.getMonth() + 1 < bm || endD.getMonth() + 1 === bm && endD.getDate() < bd) age--;
    return age > 0 && age < 130 ? String(age) : "";
  }
  let displayNames;
  function countryName(code) {
    if (!code) return "";
    if (!/^[A-Za-z]{2}$/.test(code)) return code;
    if (displayNames === void 0) {
      try {
        const DN = Intl.DisplayNames;
        displayNames = DN ? new DN([navigator.language || "en"], { type: "region" }) : null;
      } catch {
        displayNames = null;
      }
    }
    try {
      return displayNames && displayNames.of(code.toUpperCase()) || code;
    } catch {
      return code;
    }
  }
  const GENDER_LABEL = {
    FEMALE: "Female",
    MALE: "Male",
    TRANSGENDER_FEMALE: "Transgender female",
    TRANSGENDER_MALE: "Transgender male",
    INTERSEX: "Intersex",
    NON_BINARY: "Non-binary"
  };
  function careerRange(s, e) {
    const a = year(s) || s;
    const b = year(e) || e;
    if (!a && !b) return "";
    return a && b ? a + " - " + b : a ? a + " -" : "- " + b;
  }
  function resultList(r, key) {
    const d = r && r.data;
    const v = d && d[key];
    return Array.isArray(v) ? v : [];
  }
  const PERFORMER_CONFIG = [
    ["name", "Name"],
    ["image", "Image"],
    ["disambiguation", "Disambiguation"],
    ["aliases", "Aliases"],
    ["gender", "Gender"],
    ["birthdate", "Birthdate"],
    ["death_date", "Death date"],
    ["country", "Country"],
    ["ethnicity", "Ethnicity"],
    ["hair_color", "Hair colour"],
    ["eye_color", "Eye colour"],
    ["height", "Height"],
    ["weight", "Weight"],
    ["penis_length", "Penis length"],
    ["circumcised", "Circumcised"],
    ["measurements", "Measurements"],
    ["fake_tits", "Fake tits"],
    ["tattoos", "Tattoos"],
    ["piercings", "Piercings"],
    ["career_start", "Career start"],
    ["career_end", "Career end"],
    ["urls", "URLs"],
    ["details", "Details"]
  ];
  const performerAdapter = {
    kind: "performer",
    noun: "performer",
    plural: "performers",
    path: "/performers/",
    configFields: PERFORMER_CONFIG,
    configKey: "excludedPerformerFields",
    configToKeys: (n) => n === "height" ? ["height", "height_cm"] : n === "aliases" ? ["aliases", "alias_list"] : [n],
    local: (raw) => {
      const img = str$1(raw.image_path);
      return {
        id: str$1(raw.id),
        name: str$1(raw.name),
        disambiguation: str$1(raw.disambiguation),
        image: img && !DEFAULT_IMAGE.test(img) ? img : null,
        stashIds: raw.stash_ids || [],
        raw
      };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxPerformerQuery(q, endpoint), "scrapeSinglePerformer"),
    candidate: (raw, local) => {
      const s = raw;
      const L = local.raw;
      const facts = [];
      const agreements = [];
      let score = 0;
      let conflicts = 0;
      const name = str$1(s.name);
      const aliases = str$1(s.aliases).split(",").map((a) => a.trim()).filter(Boolean);
      const nameMatch = norm(name) === norm(local.name);
      const aliasMatch = !nameMatch && (aliases.some((a) => norm(a) === norm(local.name)) || list(L.alias_list).some((a) => norm(a) === norm(name)));
      if (nameMatch) {
        score += 4;
        agreements.push("Name");
      } else if (aliasMatch) {
        score += 2;
        agreements.push("Alias");
      }
      const dis = str$1(s.disambiguation);
      if (dis && local.disambiguation && norm(dis) === norm(local.disambiguation)) {
        score += 2;
        agreements.push("Disambiguation");
      }
      const birth = str$1(s.birthdate);
      const age = ageFrom(birth, str$1(s.death_date));
      if (age) {
        const agrees = !!birth && birth === str$1(L.birthdate);
        facts.push({ key: "age", label: "Age", value: age, agrees });
        if (!agrees && birth && str$1(L.birthdate)) conflicts += 1;
        if (agrees) {
          score += 3;
          agreements.push("Birthdate");
        }
      }
      const h = Number.parseFloat(str$1(s.height));
      if (h > 0) {
        const mine = Number(L.height_cm) || 0;
        const agrees = mine > 0 && Math.abs(mine - h) <= 2;
        facts.push({ key: "height", label: "Height", value: Math.round(h) + "cm", agrees });
        if (!agrees && mine > 0) conflicts += 1;
        if (agrees) {
          score += 1;
          agreements.push("Height");
        }
      }
      const career = careerRange(str$1(s.career_start), str$1(s.career_end));
      if (career) {
        const agrees = !!year(str$1(s.career_start)) && year(str$1(s.career_start)) === year(str$1(L.career_start));
        facts.push({ key: "career", label: "Career", value: career, agrees });
        if (!agrees && year(str$1(s.career_start)) && year(str$1(L.career_start))) conflicts += 1;
        if (agrees) {
          score += 1;
          agreements.push("Career");
        }
      }
      const m = str$1(s.measurements);
      if (m) {
        const agrees = !!str$1(L.measurements) && norm(m) === norm(str$1(L.measurements));
        facts.push({ key: "measure", label: "Stats", value: m, agrees });
        if (!agrees && str$1(L.measurements)) conflicts += 1;
        if (agrees) {
          score += 1;
          agreements.push("Measurements");
        }
      }
      const c = str$1(s.country);
      if (c) {
        const agrees = !!str$1(L.country) && c.toUpperCase() === str$1(L.country).toUpperCase();
        facts.push({ key: "country", label: "Country", value: countryName(c), agrees });
        if (!agrees && str$1(L.country)) conflicts += 1;
        if (agrees) {
          score += 1;
          agreements.push("Country");
        }
      }
      return {
        raw,
        name,
        disambiguation: dis,
        images: (s.images || []).filter(Boolean),
        remoteId: str$1(s.remote_site_id),
        facts,
        agreements,
        score,
        conflicts,
        nameMatch
      };
    },
    rows: (local, cand, imageIndex) => {
      const s = cand.raw;
      const L = local.raw;
      const g = stringToGender(s.gender ?? void 0, true, GENDER_ENUM);
      const h = Number.parseFloat(str$1(s.height));
      const w = Number.parseFloat(str$1(s.weight));
      const theirAliases = cleanAliases(
        local.name,
        str$1(s.aliases).split(",").map((a) => a.trim()).filter(Boolean)
      );
      const tags = s.tags || [];
      const storedTags = tags.filter((t) => t.stored_id).map((t) => str$1(t.name));
      const loose = tags.length - storedTags.length;
      const T = (key, label, yours, theirs, shape = "text") => ({
        key,
        label,
        shape,
        excl: key === "height_cm" ? ["height_cm", "height"] : key === "alias_list" ? ["alias_list", "aliases"] : [key],
        yours: shape === "list" ? list(yours) : [str$1(yours)].filter(Boolean),
        theirs: shape === "list" ? list(theirs) : [str$1(theirs)].filter(Boolean),
        toggle: true
      });
      const rows = [
        {
          key: "image",
          label: "Image",
          shape: "image",
          excl: ["image"],
          yours: local.image ? [local.image] : [],
          theirs: cand.images.length > imageIndex ? [cand.images[imageIndex]] : [],
          toggle: true
        },
        T("name", "Name", L.name, s.name),
        T("disambiguation", "Disambiguation", L.disambiguation, s.disambiguation),
        T("alias_list", "Aliases", L.alias_list, theirAliases, "list"),
        T("gender", "Gender", GENDER_LABEL[str$1(L.gender)] || str$1(L.gender), g ? GENDER_LABEL[g] || g : ""),
        T("birthdate", "Birthdate", L.birthdate, s.birthdate),
        T("death_date", "Death date", L.death_date, s.death_date),
        T("country", "Country", countryName(str$1(L.country)), countryName(str$1(s.country))),
        T("ethnicity", "Ethnicity", L.ethnicity, s.ethnicity),
        T("hair_color", "Hair colour", L.hair_color, s.hair_color),
        T("eye_color", "Eye colour", L.eye_color, s.eye_color),
        T("height_cm", "Height", L.height_cm ? L.height_cm + " cm" : "", h > 0 ? h + " cm" : ""),
        T("weight", "Weight", L.weight ? L.weight + " kg" : "", w > 0 ? w + " kg" : ""),
        T("measurements", "Measurements", L.measurements, s.measurements),
        T("fake_tits", "Fake tits", L.fake_tits, s.fake_tits),
        T("career_start", "Career start", L.career_start, s.career_start),
        T("career_end", "Career end", L.career_end, s.career_end),
        T("tattoos", "Tattoos", L.tattoos, s.tattoos, "long"),
        T("piercings", "Piercings", L.piercings, s.piercings, "long"),
        T("urls", "URLs", L.urls, s.urls, "list"),
        T("details", "Details", L.details, s.details, "long")
      ];
      if (tags.length) {
        const yoursTags = (L.tags || []).map((t) => str$1(t.name));
        rows.push({
          key: "tag_ids",
          label: "Tags",
          shape: "list",
          excl: ["tag_ids"],
          yours: yoursTags,
          theirs: storedTags,
          toggle: true,
          note: loose ? loose + (loose === 1 ? " tag is" : " tags are") + " not in your library and will not be added" : void 0
        });
      }
      return rows;
    }
  };
  const STUDIO_CONFIG = [
    ["name", "Name"],
    ["image", "Image"],
    ["url", "URL"],
    ["parent_studio", "Parent studio"]
  ];
  const studioAdapter = {
    kind: "studio",
    noun: "studio",
    plural: "studios",
    path: "/studios/",
    configFields: STUDIO_CONFIG,
    configKey: "excludedStudioFields",
    configToKeys: (n) => n === "url" ? ["url", "urls"] : n === "parent_studio" ? ["parent_studio", "parent_id"] : [n],
    local: (raw) => {
      const img = str$1(raw.image_path);
      return {
        id: str$1(raw.id),
        name: str$1(raw.name),
        disambiguation: "",
        image: img && !DEFAULT_IMAGE.test(img) ? img : null,
        stashIds: raw.stash_ids || [],
        raw
      };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxStudioQuery(q, endpoint), "scrapeSingleStudio"),
    candidate: (raw, local) => {
      const s = raw;
      const L = local.raw;
      const facts = [];
      const agreements = [];
      let score = 0;
      const name = str$1(s.name);
      const nameMatch = norm(name) === norm(local.name);
      if (nameMatch) {
        score += 4;
        agreements.push("Name");
      } else if (list(L.aliases).some((a) => norm(a) === norm(name))) {
        score += 2;
        agreements.push("Alias");
      }
      const parent = str$1(s.parent?.name);
      if (parent) {
        const mine = str$1(L.parent_studio?.name);
        const agrees = !!mine && norm(mine) === norm(parent);
        facts.push({ key: "parent", label: "Part of", value: parent, agrees });
        if (agrees) {
          score += 2;
          agreements.push("Parent");
        }
      }
      const urls = s.urls || [];
      if (urls.length) {
        let host2 = "";
        try {
          host2 = new URL(urls[0]).hostname.replace(/^www\./, "");
        } catch {
          host2 = urls[0];
        }
        const mine = list(L.urls).map(norm);
        const agrees = urls.some((u) => mine.indexOf(norm(u)) !== -1);
        facts.push({ key: "url", label: "Site", value: host2, agrees });
        if (agrees) {
          score += 2;
          agreements.push("URL");
        }
      }
      return {
        raw,
        name,
        disambiguation: "",
        images: s.image ? [s.image] : [],
        remoteId: str$1(s.remote_site_id),
        facts,
        agreements,
        score,
        nameMatch
      };
    },
    rows: (local, cand) => {
      const s = cand.raw;
      const L = local.raw;
      const tags = s.tags || [];
      const stored = tags.filter((t) => t.stored_id).map((t) => str$1(t.name));
      const loose = tags.length - stored.length;
      const rows = [
        {
          key: "image",
          label: "Logo",
          shape: "image",
          excl: ["image"],
          yours: local.image ? [local.image] : [],
          theirs: cand.images,
          toggle: true
        },
        { key: "name", label: "Name", shape: "text", excl: ["name"], yours: [local.name], theirs: [str$1(s.name)], toggle: true },
        {
          key: "parent_id",
          label: "Parent studio",
          shape: "text",
          excl: ["parent_id"],
          yours: [str$1(L.parent_studio?.name)].filter(Boolean),
          theirs: [str$1(s.parent?.name)].filter(Boolean),
          toggle: true
        },
        { key: "urls", label: "URLs", shape: "list", excl: ["urls"], yours: list(L.urls), theirs: list(s.urls), toggle: true },
        {
          key: "aliases",
          label: "Aliases",
          shape: "list",
          excl: ["aliases"],
          yours: list(L.aliases),
          theirs: str$1(s.aliases).split(",").map((a) => a.trim()).filter(Boolean),
          toggle: true
        },
        {
          key: "details",
          label: "Details",
          shape: "long",
          excl: ["details"],
          yours: [str$1(L.details)].filter(Boolean),
          theirs: [str$1(s.details)].filter(Boolean),
          toggle: true
        }
      ];
      if (tags.length) {
        rows.push({
          key: "tag_ids",
          label: "Tags",
          shape: "list",
          excl: ["tag_ids"],
          yours: (L.tags || []).map((t) => str$1(t.name)),
          theirs: stored,
          toggle: true,
          note: loose ? loose + (loose === 1 ? " tag is" : " tags are") + " not in your library and will not be added" : void 0
        });
      }
      return rows;
    }
  };
  const TAG_CONFIG = [
    ["name", "Name"],
    ["description", "Description"],
    ["aliases", "Aliases"],
    ["parent_tags", "Parent tags"]
  ];
  const tagAdapter = {
    kind: "tag",
    noun: "tag",
    plural: "tags",
    path: "/tags/",
    configFields: TAG_CONFIG,
    configKey: "excludedTagFields",
    configToKeys: (n) => n === "parent_tags" ? ["parent_tags", "parent_ids"] : [n],
    local: (raw) => {
      const img = str$1(raw.image_path);
      return {
        id: str$1(raw.id),
        name: str$1(raw.name),
        disambiguation: "",
        image: img && !DEFAULT_IMAGE.test(img) ? img : null,
        stashIds: raw.stash_ids || [],
        raw
      };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxTagQuery(q, endpoint), "scrapeSingleTag"),
    candidate: (raw, local) => {
      const s = raw;
      const L = local.raw;
      const facts = [];
      const agreements = [];
      let score = 0;
      const name = str$1(s.name);
      const nameMatch = norm(name) === norm(local.name);
      if (nameMatch) {
        score += 4;
        agreements.push("Name");
      } else if (list(s.alias_list).some((a) => norm(a) === norm(local.name)) || list(L.aliases).some((a) => norm(a) === norm(name))) {
        score += 2;
        agreements.push("Alias");
      }
      const parent = str$1(s.parent?.name);
      if (parent) {
        const mine = (L.parents || []).map((p) => norm(str$1(p.name)));
        const agrees = mine.indexOf(norm(parent)) !== -1;
        facts.push({ key: "parent", label: "Under", value: parent, agrees });
        if (agrees) {
          score += 2;
          agreements.push("Parent");
        }
      }
      const n = list(s.alias_list).length;
      if (n) facts.push({ key: "aliases", label: "Aliases", value: String(n) });
      return {
        raw,
        name,
        disambiguation: str$1(s.description),
        images: [],
        remoteId: str$1(s.remote_site_id),
        facts,
        agreements,
        score,
        nameMatch
      };
    },
    rows: (local, cand) => {
      const s = cand.raw;
      const L = local.raw;
      return [
        { key: "name", label: "Name", shape: "text", excl: ["name"], yours: [local.name], theirs: [str$1(s.name)], toggle: true },
        {
          key: "description",
          label: "Description",
          shape: "long",
          excl: ["description"],
          yours: [str$1(L.description)].filter(Boolean),
          theirs: [str$1(s.description)].filter(Boolean),
          toggle: true
        },
        { key: "aliases", label: "Aliases", shape: "list", excl: ["aliases"], yours: list(L.aliases), theirs: list(s.alias_list), toggle: true },
        {
          key: "parent_ids",
          label: "Parent tag",
          shape: "list",
          excl: ["parent_ids"],
          yours: (L.parents || []).map((p) => str$1(p.name)),
          theirs: [str$1(s.parent?.name)].filter(Boolean),
          toggle: true
        }
      ];
    }
  };
  const ADAPTERS = {
    performer: performerAdapter,
    studio: studioAdapter,
    tag: tagAdapter
  };
  function rank(cands) {
    return cands.map((c, i) => ({ c, i })).sort((a, b) => b.c.score - a.c.score || a.i - b.i).map((x) => x.c);
  }
  function namePick(cands) {
    let hit = -1;
    for (let i = 0; i < cands.length; i++) {
      if (cands[i].nameMatch) {
        if (hit !== -1) return -1;
        hit = i;
      }
    }
    return hit >= 0 && (cands[hit].conflicts || 0) > 0 ? -1 : hit;
  }
  const host$1 = window;
  const ReactDOM = host$1.PluginApi && host$1.PluginApi.ReactDOM;
  if (!ReactDOM) {
    throw new Error("refract-tagger: PluginApi.ReactDOM is not available");
  }
  const D = ReactDOM;
  D.createPortal;
  D.flushSync;
  function useNarrow(query = "(max-width: 767.98px)") {
    const get = () => {
      try {
        return window.matchMedia(query).matches;
      } catch {
        return false;
      }
    };
    const [v, setV] = useState(get);
    useEffect(() => {
      let mq = null;
      try {
        mq = window.matchMedia(query);
      } catch {
        return void 0;
      }
      const f = () => setV(mq.matches);
      f();
      if (mq.addEventListener) mq.addEventListener("change", f);
      else mq.addListener(f);
      return () => {
        if (!mq) return;
        if (mq.removeEventListener) mq.removeEventListener("change", f);
        else mq.removeListener(f);
      };
    }, [query]);
    return v;
  }
  const Dialog = ({ title, onClose, children, actions, wide, busy }) => {
    const ref = useRef(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const busyRef = useRef(busy);
    busyRef.current = busy;
    useEffect(() => {
      const before = document.activeElement;
      const el = ref.current;
      if (el) {
        const first = el.querySelector("textarea, input, select, button.rtg-btn.is-primary, button");
        (first || el).focus({ preventScroll: true });
      }
      const key = (e) => {
        if (e.key === "Escape" && !busyRef.current) {
          e.stopPropagation();
          closeRef.current();
        }
      };
      window.addEventListener("keydown", key, true);
      return () => {
        window.removeEventListener("keydown", key, true);
        try {
          if (before && before.focus) before.focus({ preventScroll: true });
        } catch {
        }
      };
    }, []);
    return D.createPortal(
      /* @__PURE__ */ R.createElement("div", { className: "rtg-scrim", onMouseDown: (e) => e.target === e.currentTarget && !busy && onClose() }, /* @__PURE__ */ R.createElement(
        "div",
        {
          className: "rtg-dialog" + (wide ? " is-wide" : ""),
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title,
          ref,
          tabIndex: -1
        },
        /* @__PURE__ */ R.createElement("h2", { className: "rtg-dialog-title" }, title),
        /* @__PURE__ */ R.createElement("div", { className: "rtg-dialog-body" }, children),
        actions ? /* @__PURE__ */ R.createElement("div", { className: "rtg-dialog-actions" }, actions) : null
      )),
      document.body
    );
  };
  const Menu = ({ label, glyph, items, className }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
      if (!open) return void 0;
      const down = (e) => {
        if (ref.current && !ref.current.contains(e.target)) setOpen(false);
      };
      const key = (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
        }
      };
      document.addEventListener("mousedown", down);
      window.addEventListener("keydown", key, true);
      return () => {
        document.removeEventListener("mousedown", down);
        window.removeEventListener("keydown", key, true);
      };
    }, [open]);
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-menu " + (className || ""), ref }, /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "rtg-btn is-quiet",
        "aria-haspopup": "menu",
        "aria-expanded": open,
        onClick: () => setOpen(!open)
      },
      glyph,
      /* @__PURE__ */ R.createElement("span", { className: glyph ? "rtg-sr" : "" }, label)
    ), open ? /* @__PURE__ */ R.createElement("div", { className: "rtg-menu-pop", role: "menu" }, items.map((it) => /* @__PURE__ */ R.createElement(
      "button",
      {
        key: it.label,
        type: "button",
        role: "menuitem",
        className: "rtg-menu-item",
        disabled: it.disabled,
        onClick: () => {
          setOpen(false);
          it.onSelect();
        }
      },
      /* @__PURE__ */ R.createElement("span", null, it.label),
      it.hint ? /* @__PURE__ */ R.createElement("span", { className: "rtg-menu-hint" }, it.hint) : null
    ))) : null);
  };
  const MoreGlyph = () => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("circle", { cx: "3.5", cy: "8", r: "1.4", fill: "currentColor" }), /* @__PURE__ */ R.createElement("circle", { cx: "8", cy: "8", r: "1.4", fill: "currentColor" }), /* @__PURE__ */ R.createElement("circle", { cx: "12.5", cy: "8", r: "1.4", fill: "currentColor" }));
  const SearchGlyph = () => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("circle", { cx: "7", cy: "7", r: "4.6", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), /* @__PURE__ */ R.createElement("path", { d: "M10.4 10.4 14 14", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" }));
  const CheckGlyph = () => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("path", { d: "M3.5 8.5 6.5 11.5 12.5 4.5", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }));
  const LinkGlyph = () => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("path", { d: "M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }));
  const ArrowGlyph = ({ dir }) => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(
    "path",
    {
      d: dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ));
  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many);
  }
  function initials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  }
  function str(v) {
    if (v === null || v === void 0) return "";
    return String(v).trim();
  }
  function names(v) {
    if (!Array.isArray(v)) return [];
    return v.map((x) => typeof x === "string" ? x : str(x.name)).filter(Boolean);
  }
  function host(u) {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return u;
    }
  }
  const AGREE_KEY = {
    Birthdate: "age",
    Height: "height",
    Career: "career",
    Measurements: "measure",
    Country: "country",
    Parent: "parent",
    URL: "url"
  };
  function subjectFacts(kind, raw) {
    const out = [];
    const push = (key, label, value) => {
      if (value) out.push({ key, label, value });
    };
    if (kind === "performer") {
      push("age", "Age", ageFrom(str(raw.birthdate), str(raw.death_date)));
      const h = Number(raw.height_cm) || 0;
      push("height", "Height", h > 0 ? Math.round(h) + "cm" : "");
      push("career", "Career", careerRange(str(raw.career_start), str(raw.career_end)));
      push("measure", "Stats", str(raw.measurements));
      push("country", "Country", countryName(str(raw.country)));
    } else if (kind === "studio") {
      push("parent", "Part of", str(raw.parent_studio?.name));
      const urls = names(raw.urls);
      push("url", "Site", urls.length ? host(urls[0]) : str(raw.url) ? host(str(raw.url)) : "");
    } else if (kind === "tag") {
      push("parent", "Under", names(raw.parents).join(", "));
    }
    const n = Number(raw.scene_count);
    if (n > 0) push("scenes", "Scenes", String(n));
    return out;
  }
  function subjectAliases(kind, raw) {
    return kind === "performer" ? names(raw.alias_list) : names(raw.aliases);
  }
  const SubjectFacts = ({ kind, raw, cand }) => {
    const facts = subjectFacts(kind, raw);
    const aliases = subjectAliases(kind, raw);
    const lit = new Set((cand ? cand.agreements : []).map((a) => AGREE_KEY[a]).filter(Boolean));
    if (!facts.length && !aliases.length) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-known rtg-quiet" }, "Nothing filled in yet, so the name is all a search has to go on.");
    }
    const shown = aliases.slice(0, 3);
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-known" }, facts.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-facts" }, facts.map((f) => /* @__PURE__ */ R.createElement("span", { key: f.key, className: "rtg-fact" + (lit.has(f.key) ? " is-agree" : "") }, /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-label" }, f.label), /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-value" }, f.value)))) : null, shown.length ? /* @__PURE__ */ R.createElement("p", { className: "rtg-aka rtg-quiet" }, "Also ", shown.join(", "), aliases.length > shown.length ? " and " + (aliases.length - shown.length) + " more" : "") : null);
  };
  const EmptyPic = ({ kind }) => /* @__PURE__ */ R.createElement("svg", { className: "rtg-emptypic", viewBox: "0 0 24 24", "aria-hidden": "true" }, kind === "performer" ? /* @__PURE__ */ R.createElement("path", { d: "M12 12.2a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21c.6-4.1 3.7-6.6 7.5-6.6s6.9 2.5 7.5 6.6" }) : kind === "studio" ? /* @__PURE__ */ R.createElement("path", { d: "M4 9.5h16V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5ZM4 9.5 5.6 4.8l14 1.9-.6 2.8M9.2 5.3l-1 3.9M14.2 6l-1 3.5" }) : kind === "tag" ? /* @__PURE__ */ R.createElement("path", { d: "M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1 1 0 0 1 0 1.4l-7.4 7.4a1 1 0 0 1-1.4 0l-8.3-7.7ZM8.3 8.3h.01" }) : /* @__PURE__ */ R.createElement("path", { d: "M3.5 6.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-11ZM10 9.5v5l4-2.5-4-2.5Z" }));
  const standIns = /* @__PURE__ */ new Map();
  const ArtImg = ({ kind, src }) => {
    const [stand, setStand] = useState(() => standIns.get(src) === true);
    const onLoad = (e) => {
      if (kind !== "tag" && kind !== "studio") return;
      const known = standIns.get(src);
      if (known !== void 0) {
        if (known) setStand(true);
        return;
      }
      const im = e.currentTarget;
      if (im.naturalWidth !== 800 || im.naturalHeight !== 800 || !window.fetch) {
        standIns.set(src, false);
        return;
      }
      window.fetch(src, { credentials: "same-origin" }).then((r) => {
        const svg = /svg/i.test(r.headers && r.headers.get("content-type") || "");
        standIns.set(src, svg);
        if (svg) setStand(true);
      }).catch(() => standIns.set(src, false));
    };
    if (stand) return /* @__PURE__ */ R.createElement(EmptyPic, { kind });
    return /* @__PURE__ */ R.createElement("img", { src, alt: "", loading: "lazy", decoding: "async", onLoad });
  };
  const SaveAllDialog = ({ A, items, onClose, save }) => {
    const [off, setOff] = useState({});
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState({});
    const [finished, setFinished] = useState(false);
    const chosen = items.filter((x) => !off[x.local.id]);
    const ok = Object.values(done).filter((v) => v === true).length;
    const bad = Object.values(done).filter((v) => v === false).length;
    const run = async () => {
      setBusy(true);
      for (const x of chosen) {
        const r = await save(x.local);
        setDone((d) => ({ ...d, [x.local.id]: r }));
      }
      setBusy(false);
      setFinished(true);
    };
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: finished ? "Saved" : "Save " + plural(chosen.length, A.noun, A.plural),
        onClose,
        busy,
        wide: true,
        actions: finished ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: onClose }, "Done") : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: run, disabled: busy || !chosen.length }, busy ? "Saving " + (ok + bad + 1) + " of " + chosen.length : "Save " + chosen.length))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, finished ? plural(ok, A.noun + " saved", A.plural + " saved") + (bad ? ", " + bad + " not saved. The desk shows why on each one." : ".") : "Each is linked to the record shown and filled in with the fields its ledger has ticked. Untick any you have not checked."),
      /* @__PURE__ */ R.createElement("ul", { className: "rtg-savelist" }, items.map(({ local, st }) => {
        const c = st.results && st.picked !== void 0 ? st.results[st.picked] : void 0;
        const res = done[local.id];
        return /* @__PURE__ */ R.createElement("li", { key: local.id, className: "rtg-saverow" + (off[local.id] ? " is-off" : "") }, /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement(
          "input",
          {
            type: "checkbox",
            checked: !off[local.id],
            disabled: busy || finished,
            onChange: (e) => {
              const v = e.currentTarget.checked;
              setOff((o) => ({ ...o, [local.id]: !v }));
            }
          }
        ), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", { className: "rtg-saverow-text" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-saverow-name" }, local.name), /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " as " + (c ? c.name + (c.disambiguation && A.kind !== "tag" ? " (" + c.disambiguation + ")" : "") : "?")), st.byName ? /* @__PURE__ */ R.createElement("span", { className: "rtg-tag" }, "Picked by name") : null, c && c.agreements.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-saverow-why" }, "Same " + c.agreements.join(", ").toLowerCase()) : null)), res === true ? /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-same" }, "Saved") : null, res === false ? /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-bad" }, "Not saved") : null);
      }))
    );
  };
  const FieldsDialog = ({ A, config, setConfig, onClose }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [ex, setEx] = useState(() => (config[A.configKey] ?? []).slice());
    const parentKey = A.kind === "studio" ? "createParentStudios" : A.kind === "tag" ? "createParentTags" : null;
    const [parents, setParents] = useState(parentKey ? !!config[parentKey] : false);
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Fields to leave alone",
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-btn is-primary",
            disabled: busy,
            onClick: async () => {
              const next = { ...config, [A.configKey]: ex };
              if (parentKey) next[parentKey] = parents;
              setBusy(true);
              setErr("");
              const why = await setConfig(next);
              if (!why) {
                onClose();
                return;
              }
              setErr(why);
              setBusy(false);
            }
          },
          busy ? "Saving" : "Save"
        ))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Ticked fields start unticked in every ledger and are never changed by the batch update. This is Stash's own tagger setting, so its tagger follows it too."),
      /* @__PURE__ */ R.createElement("div", { className: "rtg-fieldgrid" }, A.configFields.map(([key, label]) => /* @__PURE__ */ R.createElement("label", { key, className: "rtg-tick" }, /* @__PURE__ */ R.createElement(
        "input",
        {
          type: "checkbox",
          checked: ex.indexOf(key) !== -1,
          onChange: (e) => {
            const on = e.currentTarget.checked;
            setEx((cur) => on ? cur.concat(key) : cur.filter((k) => k !== key));
          }
        }
      ), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, label)))),
      parentKey ? /* @__PURE__ */ R.createElement("label", { className: "rtg-tick rtg-sep" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: parents, onChange: (e) => setParents(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, "Batch jobs create missing parent ", A.plural)) : null,
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad", role: "alert" }, "Not saved: ", err) : null
    );
  };
  const BatchJobs = (props) => props.mode === "add" ? /* @__PURE__ */ R.createElement(BatchAdd, { ...props }) : /* @__PURE__ */ R.createElement(BatchUpdate, { ...props });
  const parentKeyOf = (A) => A.kind === "studio" ? "createParentStudios" : A.kind === "tag" ? "createParentTags" : null;
  async function sendJob(svc, A, input) {
    const fn = A.kind === "performer" ? svc.mutateStashBoxBatchPerformerTag : A.kind === "studio" ? svc.mutateStashBoxBatchStudioTag : svc.mutateStashBoxBatchTagTag;
    const key = A.kind === "performer" ? "stashBoxBatchPerformerTag" : A.kind === "studio" ? "stashBoxBatchStudioTag" : "stashBoxBatchTagTag";
    const r = await fn(input);
    const d = r && r.data;
    const id = d && d[key];
    return id ? String(id) : void 0;
  }
  const BatchAdd = ({ A, svc, box, epIndex, config, idle, onClose, onJob }) => {
    const ref = useRef(null);
    const pk = parentKeyOf(A);
    const [parents, setParents] = useState(pk ? !!config[pk] : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const go = async () => {
      const input = batchAddInput(A.kind, ref.current ? ref.current.value : "", epIndex, config[A.configKey], parents);
      if (!input) {
        onClose();
        return;
      }
      setBusy(true);
      try {
        const id = await sendJob(svc, A, input);
        if (id) onJob({ id, queued: true });
        onClose();
      } catch (e) {
        setErr(errorText(e));
        setBusy(false);
      }
    };
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Add " + A.plural + " from " + (box.name || "the stash-box"),
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: go, disabled: busy || !idle }, idle ? "Start" : "A job is already running"))
      },
      /* @__PURE__ */ R.createElement("label", { className: "rtg-field" }, /* @__PURE__ */ R.createElement("span", null, "Names or ", box.name || "stash-box", " ids, separated by commas"), /* @__PURE__ */ R.createElement("textarea", { ref, className: "rtg-input", rows: 5 })),
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Stash looks each one up and creates the ", A.plural, " it finds, as a background job."),
      pk ? /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: parents, onChange: (e) => setParents(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, "Create missing parent ", A.plural)) : null,
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null
    );
  };
  const BatchUpdate = ({
    A,
    svc,
    box,
    epIndex,
    config,
    pageIds,
    pageLinked,
    idle,
    onClose,
    onJob
  }) => {
    const [all, setAll] = useState(false);
    const [refresh, setRefresh] = useState(false);
    const pk = parentKeyOf(A);
    const [parents, setParents] = useState(pk ? !!config[pk] : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const vars = useMemo(() => {
      const f = {
        stash_id_endpoint: {
          endpoint: box.endpoint,
          modifier: refresh ? svc.CriterionModifier.NotNull : svc.CriterionModifier.IsNull
        }
      };
      const key = A.kind === "performer" ? "performer_filter" : A.kind === "studio" ? "studio_filter" : "tag_filter";
      return { variables: { [key]: f, filter: { per_page: 0 } } };
    }, [A, box, refresh, svc]);
    const useCount = A.kind === "performer" ? svc.useFindPerformersQuery : A.kind === "studio" ? svc.useFindStudiosQuery : svc.useFindTagsQuery;
    const q = useCount(vars);
    const qd = q.data;
    const libraryCount = qd ? (qd.findPerformers || qd.findStudios || qd.findTags || {}).count : void 0;
    const pageCount = refresh ? pageLinked : pageIds.length - pageLinked;
    const count = all ? libraryCount : pageCount;
    const go = async () => {
      setBusy(true);
      try {
        const input = batchUpdateInput(A.kind, all ? void 0 : pageIds, epIndex, refresh, config[A.configKey], parents);
        const id = await sendJob(svc, A, input);
        if (id) onJob({ id, queued: true });
        onClose();
      } catch (e) {
        setErr(errorText(e));
        setBusy(false);
      }
    };
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Update " + A.plural + " from " + (box.name || "the stash-box"),
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: go, disabled: busy || !idle || count === 0 }, !idle ? "A job is already running" : count === void 0 ? "Start" : "Update " + plural(count, A.noun, A.plural)))
      },
      /* @__PURE__ */ R.createElement("fieldset", { className: "rtg-radios" }, /* @__PURE__ */ R.createElement("legend", null, "Which ", A.plural), /* @__PURE__ */ R.createElement("label", { className: "rtg-radio" }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "rtg-scope", checked: !all, onChange: () => setAll(false) }), /* @__PURE__ */ R.createElement("span", null, "This page")), /* @__PURE__ */ R.createElement("label", { className: "rtg-radio" }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "rtg-scope", checked: all, onChange: () => setAll(true) }), /* @__PURE__ */ R.createElement("span", null, "Every ", A.noun, " in your library"))),
      /* @__PURE__ */ R.createElement("fieldset", { className: "rtg-radios" }, /* @__PURE__ */ R.createElement("legend", null, "Which of those"), /* @__PURE__ */ R.createElement("label", { className: "rtg-radio" }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "rtg-refresh", checked: !refresh, onChange: () => setRefresh(false) }), /* @__PURE__ */ R.createElement("span", null, "Not linked yet", /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-radio-help" }, "Stash looks each one up by name and links it to the record it finds."))), /* @__PURE__ */ R.createElement("label", { className: "rtg-radio" }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "rtg-refresh", checked: refresh, onChange: () => setRefresh(true) }), /* @__PURE__ */ R.createElement("span", null, "Already linked", /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-radio-help" }, "Stash fills their fields in again from ", box.name || "the stash-box", ".")))),
      pk ? /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: parents, onChange: (e) => setParents(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, "Create missing parent ", A.plural)) : null,
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, count === void 0 ? "Counting" : plural(count, A.noun, A.plural) + " will be processed", ", as a background job. Fields set to be left alone are not changed."),
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null
    );
  };
  const DRY_RUN_KEY$1 = "refract.tagger.dryRun";
  function dryRun$1() {
    try {
      return window.localStorage.getItem(DRY_RUN_KEY$1) === "1";
    } catch {
      return false;
    }
  }
  const EMPTY$1 = { imageIndex: 0 };
  function defaultExcluded(A, config) {
    const out = {};
    const names2 = config[A.configKey] ?? [];
    names2.forEach((n) => A.configToKeys(n).forEach((k) => out[k] = true));
    return out;
  }
  const GUARDED = ["parent_ids", "tag_ids"];
  function ledgerRows(A, local, cand, st) {
    const r = A.rows(local, cand, st.imageIndex);
    if (st.mode === "refresh" && A.kind === "tag") {
      const pr = r.find((x) => x.key === "parent_ids");
      if (pr) pr.theirs = Array.from(new Set(pr.yours.concat(pr.theirs)));
    }
    return r;
  }
  function guardedRow(r) {
    if (GUARDED.indexOf(r.key) === -1) return false;
    const theirs = r.theirs.map((x) => x.toLowerCase());
    return r.yours.some((v) => theirs.indexOf(v.toLowerCase()) === -1);
  }
  function effectiveExcluded(A, local, cand, st) {
    const ex = { ...st.excluded || {} };
    const touched = st.touched || {};
    ledgerRows(A, local, cand, st).forEach((r) => {
      if (guardedRow(r) && !r.excl.some((k) => touched[k])) r.excl.forEach((k) => ex[k] = true);
    });
    return ex;
  }
  function isLinked$1(local, endpoint) {
    return local.stashIds.some((s) => s.endpoint === endpoint);
  }
  function groupOf(local, st, endpoint) {
    if (st.saved || isLinked$1(local, endpoint) && st.mode !== "refresh") return "linked";
    if (st.picked !== void 0 && st.results && st.results[st.picked]) return "ready";
    if (st.results && st.results.length) return "candidates";
    return "needs";
  }
  const GROUP_LABEL$1 = {
    needs: "Needs a match",
    candidates: "Has candidates",
    ready: "Ready to save",
    linked: "Linked"
  };
  function stateLine$1(A, local, st, group) {
    if (st.saving) return "Saving";
    if (st.saveError) return "Not saved";
    if (st.searching) return "Searching";
    if (st.refreshing) return "Reading StashDB";
    if (group === "linked") return st.saved ? "Saved" : "Linked";
    if (group === "ready") return st.byName ? "Picked by name" : "Picked";
    if (st.error) return "StashDB did not answer";
    if (st.results && !st.results.length) return "No results";
    if (st.results) return plural(st.results.length, "candidate", "candidates");
    if (st.skipped) return "Skipped";
    return "Not searched";
  }
  async function studioParentHasStashIds(svc, scraped) {
    const id = scraped.parent?.stored_id;
    if (!id) return false;
    try {
      const r = await svc.queryFindStudio(id);
      const ids = r?.data?.findStudio?.stash_ids;
      return !!(ids && ids.length > 0);
    } catch {
      return false;
    }
  }
  async function tagExistingParentId(svc, scraped) {
    if (!scraped.parent || scraped.parent.stored_id) return void 0;
    try {
      const client = svc.getClient();
      const r = await client.query({
        query: svc.FindTagsDocument,
        variables: {
          tag_filter: {
            name: {
              value: scraped.parent?.name ?? "",
              modifier: svc.CriterionModifier.Equals
            }
          },
          filter: { per_page: 1 }
        }
      });
      return r?.data?.findTags?.tags?.[0]?.id;
    } catch {
      return void 0;
    }
  }
  async function saveOne(kind, local, st, deps) {
    const cand = st.results && st.picked !== void 0 ? st.results[st.picked] : void 0;
    if (!cand) return { ok: false, message: "Nothing picked" };
    const excluded = effectiveExcluded(ADAPTERS[kind], local, cand, st);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const refresh = st.mode === "refresh";
    try {
      if (kind === "performer") {
        const input2 = performerInput(cand.raw, st.imageIndex, excluded, deps.endpoint, now, deps.svc.GenderEnum);
        const raw = local.raw;
        return refresh ? await performerRefreshSave(raw, input2, deps.updatePerformer) : await performerMatchSave(raw, input2, deps.updatePerformer);
      }
      if (kind === "studio") {
        const scraped2 = cand.raw;
        const has = await studioParentHasStashIds(deps.svc, scraped2);
        const createParent2 = st.createParent ?? studioCreateParentDefault(scraped2, excluded);
        const { input: input2, parent: parent2 } = studioInputs(scraped2, excluded, excluded, createParent2, has, deps.endpoint, now);
        return await studioSave({ id: local.id, name: local.name }, input2, parent2, {
          updateStudio: deps.updateStudio,
          createStudio: deps.createStudio,
          mergeStudioStashIDs: mergeStudioStashIDs(deps.svc),
          errorText
        });
      }
      const scraped = cand.raw;
      const existingParentId = await tagExistingParentId(deps.svc, scraped);
      const createParent = tagCreateParentDefault(scraped, excluded);
      const { input, parent } = tagInputs(scraped, excluded, excluded, createParent, existingParentId, deps.endpoint, now);
      const tdeps = {
        updateTag: deps.updateTag,
        createTag: deps.createTag,
        mergeTagStashIDs: mergeTagStashIDs(deps.svc),
        errorText
      };
      if (refresh) {
        const parents = (local.raw.parents || []).map((p) => ({ id: p.id }));
        return await tagRefreshSave({ id: local.id, parents }, scraped.name, input, parent, tdeps);
      }
      return await tagMatchSave({ id: local.id, name: local.name }, input, parent, tdeps);
    } catch (e) {
      return { ok: false, message: "Not saved", details: errorText(e) };
    }
  }
  function useSaveDeps(svc, endpoint) {
    const updatePerformer = useUpdatePerformer(svc);
    const updateStudio = useUpdateStudio(svc);
    const updateTag = useUpdateTag(svc);
    const [createStudio] = svc.useStudioCreate();
    const [createTag] = svc.useTagCreate();
    return useMemo(() => {
      if (!dryRun$1()) {
        return {
          svc,
          endpoint,
          updatePerformer,
          updateStudio,
          updateTag,
          createStudio,
          createTag
        };
      }
      const log = (what, input) => {
        console.info("[refract-tagger] dry run, not sent: " + what, JSON.parse(JSON.stringify(input)));
      };
      return {
        svc,
        endpoint,
        updatePerformer: async (i) => (log("performerUpdate", i), { data: { performerUpdate: { id: i.id } } }),
        updateStudio: async (i) => (log("studioUpdate", i), { data: { studioUpdate: { id: i.id } } }),
        updateTag: async (i) => (log("tagUpdate", i), { data: { tagUpdate: { id: i.id } } }),
        createStudio: async (o) => (log("studioCreate", o.variables.input), { data: { studioCreate: { id: "dry-run" } } }),
        createTag: async (o) => (log("tagCreate", o.variables.input), { data: { tagCreate: { id: "dry-run" } } })
      };
    }, [svc, endpoint, updatePerformer, updateStudio, updateTag, createStudio, createTag]);
  }
  const Desk = ({ kind, items, svc }) => {
    const A = ADAPTERS[kind];
    const { loading, config, setConfig, boxes } = useTaggerConfig(svc);
    const { index: epIndex, box } = pickEndpoint(boxes, config);
    if (loading) {
      return /* @__PURE__ */ R.createElement("div", { className: "refract-tg" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "Reading the tagger's settings"));
    }
    if (!box) {
      return /* @__PURE__ */ R.createElement("div", { className: "refract-tg" }, /* @__PURE__ */ R.createElement("div", { className: "rtg-empty" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-empty-title" }, "Add a stash-box to match ", A.plural), /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "The tagger links your ", A.plural, " to a stash-box such as StashDB and fills them in from it."), /* @__PURE__ */ R.createElement("a", { className: "rtg-btn is-primary", href: "/settings?tab=metadata-providers#stash-boxes" }, "Open Metadata Providers")));
    }
    return /* @__PURE__ */ R.createElement(
      DeskBody,
      {
        key: box.endpoint,
        A,
        items,
        svc,
        box,
        epIndex,
        boxes,
        config,
        setConfig
      }
    );
  };
  const DeskBody = ({ A, items, svc, box, epIndex, boxes, config, setConfig }) => {
    const [cfgErr, setCfgErr] = useState("");
    const endpoint = box.endpoint;
    const narrow = useNarrow();
    const locals = useMemo(() => items.map(A.local), [items, A]);
    const [states, setStates] = useState({});
    const statesRef = useRef(states);
    statesRef.current = states;
    const deps = useSaveDeps(svc, endpoint);
    const [showLinked, setShowLinked] = useState(false);
    const [dialog, setDialog] = useState(null);
    const [sweep, setSweep] = useState(null);
    const sweepStop = useRef(false);
    const [job, setJob] = useState(null);
    const queryRef = useRef(null);
    const jobs = svc.useJobsSubscribe();
    useEffect(() => {
      const ev = jobs.data?.jobsSubscribe;
      if (!ev || !job || ev.job.id !== job.id) return;
      if (ev.type !== svc.JobStatusUpdateType.Remove) {
        setJob({ id: ev.job.id, progress: ev.job.progress, description: ev.job.description });
      } else {
        setJob(null);
        if (A.kind === "tag") return;
        const impacted = A.kind === "performer" ? svc.performerMutationImpactedQueries : svc.studioMutationImpactedQueries;
        try {
          svc.evictQueries(svc.getClient().cache, impacted);
        } catch (e) {
          warnOnce("could not refresh the lists after the batch job", e);
        }
      }
    }, [jobs.data]);
    const patch = useCallback((id, p) => {
      setStates((all) => {
        const cur = all[id] || EMPTY$1;
        const next = typeof p === "function" ? p(cur) : p;
        return { ...all, [id]: { ...cur, ...next } };
      });
    }, []);
    const stOf = (id) => states[id] || EMPTY$1;
    const grouped = useMemo(() => {
      const g = { needs: [], candidates: [], ready: [], linked: [] };
      locals.forEach((l) => g[groupOf(l, states[l.id] || EMPTY$1, endpoint)].push(l));
      return g;
    }, [locals, states, endpoint]);
    const [activeId, setActiveId] = useState(null);
    useEffect(() => {
      if (activeId && locals.some((l) => l.id === activeId)) return;
      const first = locals.find((l) => !isLinked$1(l, endpoint)) || locals[0];
      setActiveId(first ? first.id : null);
    }, [locals, activeId, endpoint]);
    const active = locals.find((l) => l.id === activeId) || null;
    const activeSt = active ? stOf(active.id) : EMPTY$1;
    const step = useCallback(
      (dir) => {
        if (!locals.length) return;
        const i = Math.max(0, locals.findIndex((l) => l.id === activeId));
        const n = (i + dir + locals.length) % locals.length;
        setActiveId(locals[n].id);
      },
      [locals, activeId]
    );
    const nextOpen = useCallback(
      (from) => {
        if (!locals.length) return;
        const i = locals.findIndex((l) => l.id === from);
        for (let k = 1; k <= locals.length; k++) {
          const l = locals[(i + k + locals.length) % locals.length];
          const s = statesRef.current[l.id] || EMPTY$1;
          if (groupOf(l, s, endpoint) !== "linked" && !s.skipped && l.id !== from) {
            setActiveId(l.id);
            return;
          }
        }
      },
      [locals, endpoint]
    );
    const doSearch = useCallback(
      async (local, q) => {
        const query = q.trim();
        if (!query) return;
        patch(local.id, { searching: true, error: void 0, query });
        try {
          const raw = await A.search(svc, query, endpoint);
          const cands = rank(raw.map((r) => A.candidate(r, local)));
          const auto = namePick(cands);
          patch(local.id, (cur) => ({
            searching: false,
            results: cands,
            picked: auto >= 0 ? auto : void 0,
            byName: auto >= 0,
            imageIndex: 0,
            mode: "match",
            excluded: cur.excluded || defaultExcluded(A, config),
            saveError: void 0
          }));
        } catch (e) {
          warnOnce("stash-box search failed", e);
          patch(local.id, { searching: false, error: errorText(e) || "No answer" });
        }
      },
      [A, svc, endpoint, patch, config]
    );
    const doRefresh = useCallback(
      async (local) => {
        const sid = local.stashIds.find((s) => s.endpoint === endpoint);
        if (!sid) return;
        patch(local.id, { refreshing: true, error: void 0 });
        try {
          const raw = await A.search(svc, sid.stash_id, endpoint);
          const first = raw[0];
          if (!first) {
            patch(local.id, { refreshing: false, error: "StashDB has no record with this id any more" });
            return;
          }
          const cand = A.candidate({ ...first, stored_id: local.id }, local);
          patch(local.id, (cur) => ({
            refreshing: false,
            results: [cand],
            picked: 0,
            byName: false,
            imageIndex: 0,
            mode: "refresh",
            saved: false,
            excluded: cur.excluded || defaultExcluded(A, config),
            saveError: void 0
          }));
        } catch (e) {
          patch(local.id, { refreshing: false, error: errorText(e) || "No answer" });
        }
      },
      [A, svc, endpoint, patch, config]
    );
    const searchAll = useCallback(async () => {
      const targets = locals.filter((l) => {
        const s = statesRef.current[l.id] || EMPTY$1;
        return !isLinked$1(l, endpoint) && !s.saved && !s.results && !s.searching;
      });
      if (!targets.length) return;
      sweepStop.current = false;
      let done = 0;
      setSweep({ done, total: targets.length });
      let next = 0;
      const worker = async () => {
        while (!sweepStop.current && next < targets.length) {
          const l = targets[next++];
          const s = statesRef.current[l.id] || EMPTY$1;
          await doSearch(l, s.query || l.name);
          done += 1;
          setSweep({ done, total: targets.length });
        }
      };
      await Promise.all([worker(), worker()]);
      setSweep(null);
    }, [locals, endpoint, doSearch]);
    const doSave = useCallback(
      async (local, advance) => {
        const st = statesRef.current[local.id] || EMPTY$1;
        if (st.saving || st.picked === void 0) return false;
        patch(local.id, { saving: true, saveError: void 0 });
        const out = await saveOne(A.kind, local, st, deps);
        if (out.ok) {
          patch(local.id, { saving: false, saved: true, mode: "match", saveError: out.parentError ? { message: out.parentError } : void 0 });
          if (advance) nextOpen(local.id);
          return true;
        }
        patch(local.id, { saving: false, saveError: { message: out.message, details: out.details } });
        return false;
      },
      [A, deps, patch, nextOpen]
    );
    const pick = useCallback(
      (local, i) => {
        const st = statesRef.current[local.id] || EMPTY$1;
        if (!st.results || !st.results[i]) return;
        if (st.picked === i) return;
        patch(local.id, { picked: i, byName: false, imageIndex: 0, saveError: void 0 });
      },
      [patch]
    );
    const skip = useCallback(
      (local) => {
        patch(local.id, { skipped: true });
        nextOpen(local.id);
      },
      [patch, nextOpen]
    );
    useEffect(() => {
      const onKey = (e) => {
        if (dialog) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
        if (typing) {
          if (e.key === "Escape" && t === queryRef.current) {
            t.blur();
            e.preventDefault();
          }
          return;
        }
        if (!active) return;
        let handled = true;
        const st = statesRef.current[active.id] || EMPTY$1;
        if (e.key === "j") step(1);
        else if (e.key === "k") step(-1);
        else if (e.key === "/") {
          const el = queryRef.current;
          if (el) {
            el.focus();
            el.select();
          }
        } else if (e.key === "s" || e.key === "S") skip(active);
        else if (e.key === "Enter") {
          if (st.picked !== void 0) doSave(active, true);
          else if (groupOf(active, st, endpoint) !== "linked") doSearch(active, st.query || active.name);
          else handled = false;
        } else if (/^[1-9]$/.test(e.key)) {
          pick(active, +e.key - 1);
        } else handled = false;
        if (handled) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      window.addEventListener("keydown", onKey, true);
      return () => window.removeEventListener("keydown", onKey, true);
    }, [active, dialog, step, skip, doSave, doSearch, pick, endpoint]);
    const total = locals.length;
    const linkedCount = grouped.linked.length;
    const readyCount = grouped.ready.length;
    const unsearched = locals.filter((l) => {
      const s = states[l.id] || EMPTY$1;
      return !isLinked$1(l, endpoint) && !s.saved && !s.results;
    }).length;
    const header = /* @__PURE__ */ R.createElement("header", { className: "rtg-head" }, /* @__PURE__ */ R.createElement("div", { className: "rtg-head-title" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-title" }, "Match ", A.plural, " to ", box.name || "your stash-box"), /* @__PURE__ */ R.createElement("div", { className: "rtg-progress", "aria-label": linkedCount + " of " + total + " linked on this page" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-progress-bar" }, /* @__PURE__ */ R.createElement("i", { style: { width: total ? 100 * linkedCount / total + "%" : "0%" } })), /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, linkedCount, " of ", total, " on this page linked"))), /* @__PURE__ */ R.createElement("div", { className: "rtg-head-actions" }, boxes.length > 1 ? /* @__PURE__ */ R.createElement("label", { className: "rtg-select" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Stash-box"), /* @__PURE__ */ R.createElement(
      "select",
      {
        value: box.endpoint,
        onChange: async (e) => {
          setCfgErr("");
          setCfgErr(await setConfig({ ...config, selectedEndpoint: e.currentTarget.value }));
        }
      },
      boxes.map((b, i) => /* @__PURE__ */ R.createElement("option", { key: b.endpoint, value: b.endpoint }, b.name || "Stash-Box #" + (i + 1)))
    )) : null, sweep ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: () => sweepStop.current = true }, "Searching ", sweep.done, " of ", sweep.total, ". Stop") : /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-ghost", disabled: !unsearched, onClick: searchAll }, /* @__PURE__ */ R.createElement(SearchGlyph, null), /* @__PURE__ */ R.createElement("span", null, narrow ? "Search all" : "Search all on this page")), readyCount ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-ready", onClick: () => setDialog("saveAll") }, "Save ", readyCount, " ready") : null, /* @__PURE__ */ R.createElement(
      Menu,
      {
        label: "More",
        glyph: /* @__PURE__ */ R.createElement(MoreGlyph, null),
        items: [
          { label: "Add " + A.plural + " from " + (box.name || "the stash-box"), hint: "Batch add", onSelect: () => setDialog("batchAdd") },
          { label: "Update " + A.plural + " from " + (box.name || "the stash-box"), hint: "Batch update", onSelect: () => setDialog("batchUpdate") },
          { label: "Fields to leave alone", onSelect: () => setDialog("fields") }
        ]
      }
    )), job ? /* @__PURE__ */ R.createElement(JobLine, { job }) : null, dryRun$1() ? /* @__PURE__ */ R.createElement("p", { className: "rtg-dry" }, "Dry run: saves are logged to the console and nothing is written.") : null);
    const queue = narrow ? /* @__PURE__ */ R.createElement("nav", { className: "rtg-strip", "aria-label": "This page's " + A.plural }, locals.map((l) => {
      const s = states[l.id] || EMPTY$1;
      const g = groupOf(l, s, endpoint);
      return /* @__PURE__ */ R.createElement(
        "button",
        {
          key: l.id,
          type: "button",
          className: "rtg-strip-item is-" + g + (l.id === activeId ? " is-active" : ""),
          "aria-current": l.id === activeId ? "true" : void 0,
          "aria-label": l.name + ", " + stateLine$1(A, l, s, g),
          onClick: () => setActiveId(l.id)
        },
        /* @__PURE__ */ R.createElement(Thumb, { A, name: l.name, src: l.image }),
        /* @__PURE__ */ R.createElement("i", { className: "rtg-dot", "aria-hidden": "true" })
      );
    })) : /* @__PURE__ */ R.createElement("nav", { className: "rtg-queue", "aria-label": "This page's " + A.plural }, ["ready", "candidates", "needs", "linked"].map((g) => {
      const list2 = grouped[g];
      if (!list2.length) return null;
      const folded = g === "linked" && !showLinked;
      return /* @__PURE__ */ R.createElement("section", { key: g, className: "rtg-qgroup is-" + g }, /* @__PURE__ */ R.createElement("h3", { className: "rtg-qhead" }, g === "linked" ? /* @__PURE__ */ R.createElement(
        "button",
        {
          type: "button",
          className: "rtg-qfold",
          "aria-expanded": !folded,
          onClick: () => setShowLinked(!showLinked)
        },
        /* @__PURE__ */ R.createElement("span", null, GROUP_LABEL$1[g]),
        /* @__PURE__ */ R.createElement("span", { className: "rtg-count" }, list2.length),
        /* @__PURE__ */ R.createElement("span", { className: "rtg-chev" + (folded ? "" : " is-open"), "aria-hidden": "true" })
      ) : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("span", null, GROUP_LABEL$1[g]), /* @__PURE__ */ R.createElement("span", { className: "rtg-count" }, list2.length))), folded ? null : /* @__PURE__ */ R.createElement("ul", { className: "rtg-qlist" }, list2.map((l) => {
        const s = states[l.id] || EMPTY$1;
        return /* @__PURE__ */ R.createElement("li", { key: l.id }, /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-qitem" + (l.id === activeId ? " is-active" : "") + (s.skipped && g !== "linked" ? " is-skipped" : ""),
            "aria-current": l.id === activeId ? "true" : void 0,
            onClick: () => setActiveId(l.id)
          },
          /* @__PURE__ */ R.createElement(Thumb, { A, name: l.name, src: l.image }),
          /* @__PURE__ */ R.createElement("span", { className: "rtg-qtext" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-qname" }, l.name, l.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " (", l.disambiguation, ")") : null), /* @__PURE__ */ R.createElement("span", { className: "rtg-qstate" + (s.saveError || s.error ? " is-bad" : "") }, stateLine$1(A, l, s, g)))
        ));
      })));
    }), /* @__PURE__ */ R.createElement("dl", { className: "rtg-keys rtg-quiet" }, /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "J"), " ", /* @__PURE__ */ R.createElement("kbd", null, "K")), /* @__PURE__ */ R.createElement("dd", null, "Next, previous"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "/")), /* @__PURE__ */ R.createElement("dd", null, "Search"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "1"), " to ", /* @__PURE__ */ R.createElement("kbd", null, "9")), /* @__PURE__ */ R.createElement("dd", null, "Pick a result"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "Enter")), /* @__PURE__ */ R.createElement("dd", null, "Search, or save the pick"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "S")), /* @__PURE__ */ R.createElement("dd", null, "Skip")));
    return /* @__PURE__ */ R.createElement("div", { className: "refract-tg is-" + A.kind + (narrow ? " is-narrow" : "") }, header, cfgErr ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad", role: "alert" }, "The stash-box choice was not saved: ", cfgErr) : null, !locals.length ? /* @__PURE__ */ R.createElement("div", { className: "rtg-empty" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-empty-title" }, "No ", A.plural, " on this page"), /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Change the filter, or add ", A.plural, " from ", box.name || "the stash-box", " with More.")) : /* @__PURE__ */ R.createElement("div", { className: "rtg-body" }, queue, active ? /* @__PURE__ */ R.createElement(
      Item,
      {
        key: active.id,
        svc,
        A,
        local: active,
        st: activeSt,
        box,
        narrow,
        queryRef,
        position: locals.findIndex((l) => l.id === active.id) + 1,
        total: locals.length,
        onQuery: (q) => patch(active.id, { query: q }),
        onSearch: (q) => doSearch(active, q),
        onRefresh: () => doRefresh(active),
        onPick: (i) => pick(active, i),
        onImage: (i) => patch(active.id, { imageIndex: i }),
        onToggle: (keys, on) => patch(active.id, (cur) => {
          const ex = { ...cur.excluded || defaultExcluded(A, config) };
          const touched = { ...cur.touched || {} };
          keys.forEach((k) => {
            if (on) delete ex[k];
            else ex[k] = true;
            touched[k] = true;
          });
          return { excluded: ex, touched };
        }),
        onCreateParent: (v) => patch(active.id, { createParent: v }),
        onSave: () => doSave(active, true),
        onSkip: () => skip(active),
        onStep: step,
        onCancelRefresh: () => patch(active.id, { mode: "match", results: void 0, picked: void 0 })
      }
    ) : null), dialog === "saveAll" ? /* @__PURE__ */ R.createElement(
      SaveAllDialog,
      {
        A,
        items: grouped.ready.map((l) => ({ local: l, st: states[l.id] || EMPTY$1 })),
        onClose: () => setDialog(null),
        save: (l) => doSave(l, false)
      }
    ) : null, dialog === "fields" ? /* @__PURE__ */ R.createElement(FieldsDialog, { A, config, setConfig, onClose: () => setDialog(null) }) : null, dialog === "batchAdd" || dialog === "batchUpdate" ? /* @__PURE__ */ R.createElement(
      BatchJobs,
      {
        A,
        svc,
        mode: dialog === "batchAdd" ? "add" : "update",
        box,
        epIndex,
        config,
        pageIds: locals.map((l) => l.id),
        pageLinked: locals.filter((l) => isLinked$1(l, endpoint)).length,
        idle: !job,
        onClose: () => setDialog(null),
        onJob: setJob
      }
    ) : null);
  };
  const JobLine = ({ job }) => {
    const pct = job.progress !== void 0 && job.progress !== null ? Math.round(job.progress * 100) : null;
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-job", role: "status" }, /* @__PURE__ */ R.createElement("span", null, job.queued ? "Batch job queued" : job.description || "Batch job running"), pct !== null ? /* @__PURE__ */ R.createElement("span", { className: "rtg-progress-bar is-job" }, /* @__PURE__ */ R.createElement("i", { style: { width: pct + "%" } })) : null, pct !== null ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, pct, "%") : null);
  };
  const Thumb = ({ A, src, big }) => /* @__PURE__ */ R.createElement("span", { className: "rtg-thumb is-" + A.kind + (big ? " is-big" : "") + (src ? "" : " is-empty"), "aria-hidden": "true" }, src ? /* @__PURE__ */ R.createElement(ArtImg, { kind: A.kind, src }) : /* @__PURE__ */ R.createElement(EmptyPic, { kind: A.kind }));
  const Item = (p) => {
    const { A, local, st, box, narrow } = p;
    const linked = local.stashIds.find((s) => s.endpoint === box.endpoint);
    const refresh = st.mode === "refresh";
    const group = groupOf(local, st, box.endpoint);
    const cand = st.results && st.picked !== void 0 ? st.results[st.picked] : void 0;
    const q = st.query ?? local.name;
    const base = boxBase(box.endpoint);
    const remoteLink = (id) => base ? base + A.plural + "/" + id : void 0;
    const itemRef = useRef(null);
    const barRef = useRef(null);
    const below = useRowsUnderBar(itemRef, barRef);
    useEffect(() => bringToTop(itemRef.current), []);
    return /* @__PURE__ */ R.createElement("section", { className: "rtg-item", "aria-label": local.name, ref: itemRef }, /* @__PURE__ */ R.createElement("div", { className: "rtg-subject" }, /* @__PURE__ */ R.createElement(Thumb, { A, name: local.name, src: local.image, big: true }), /* @__PURE__ */ R.createElement("div", { className: "rtg-subject-text" }, narrow ? /* @__PURE__ */ R.createElement("p", { className: "rtg-pos rtg-quiet" }, p.position, " of ", p.total) : null, /* @__PURE__ */ R.createElement("h3", { className: "rtg-name" }, /* @__PURE__ */ R.createElement("a", { href: A.path + local.id }, local.name), local.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-dis" }, " (", local.disambiguation, ")") : null), /* @__PURE__ */ R.createElement(SubjectFacts, { kind: A.kind, raw: local.raw, cand: group !== "linked" ? cand : void 0 }), linked && !st.saved ? /* @__PURE__ */ R.createElement("p", { className: "rtg-linked" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), /* @__PURE__ */ R.createElement("span", null, "Linked to ", box.name || "the stash-box"), remoteLink(linked.stash_id) ? /* @__PURE__ */ R.createElement("a", { className: "rtg-ext", href: remoteLink(linked.stash_id), target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Open on ", box.name), /* @__PURE__ */ R.createElement(LinkGlyph, null)) : null) : null, st.saved ? /* @__PURE__ */ R.createElement("p", { className: "rtg-linked is-saved" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), /* @__PURE__ */ R.createElement("span", null, "Saved", cand ? " from " + cand.name : "")) : null), narrow ? /* @__PURE__ */ R.createElement("div", { className: "rtg-steps" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-icon-btn", onClick: () => p.onStep(-1), "aria-label": "Previous" }, /* @__PURE__ */ R.createElement(ArrowGlyph, { dir: "left" })), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-icon-btn", onClick: () => p.onStep(1), "aria-label": "Next" }, /* @__PURE__ */ R.createElement(ArrowGlyph, { dir: "right" }))) : null), group === "linked" && !refresh ? /* @__PURE__ */ R.createElement("div", { className: "rtg-panel rtg-calm" }, /* @__PURE__ */ R.createElement("p", null, st.saved ? local.name + " is linked. The page's list shows the saved values." : local.name + " already has a " + (box.name || "stash-box") + " id. Check it for anything that has changed since."), /* @__PURE__ */ R.createElement("div", { className: "rtg-row-actions" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: p.onRefresh, disabled: st.refreshing }, st.refreshing ? "Reading " + (box.name || "the stash-box") : "Check for updates")), st.error ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, st.error) : null) : refresh ? /* @__PURE__ */ R.createElement("div", { className: "rtg-refresh-note" }, /* @__PURE__ */ R.createElement("span", null, "Updating from ", box.name || "the stash-box", ": the ledger shows what would change."), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: p.onCancelRefresh }, "Cancel")) : /* @__PURE__ */ R.createElement(
      "form",
      {
        className: "rtg-search",
        onSubmit: (e) => {
          e.preventDefault();
          p.onSearch(q);
        }
      },
      /* @__PURE__ */ R.createElement("label", { className: "rtg-sr", htmlFor: "rtg-q" }, "Search ", box.name),
      /* @__PURE__ */ R.createElement(
        "input",
        {
          id: "rtg-q",
          ref: p.queryRef,
          className: "rtg-input",
          value: q,
          onChange: (e) => p.onQuery(e.currentTarget.value),
          placeholder: "Name to search on " + (box.name || "the stash-box"),
          autoComplete: "off",
          spellCheck: false
        }
      ),
      /* @__PURE__ */ R.createElement("button", { type: "submit", className: "rtg-btn", disabled: st.searching || !q.trim() }, st.searching ? "Searching" : "Search")
    ), !refresh && group !== "linked" ? /* @__PURE__ */ R.createElement(Candidates, { p }) : null, cand && group !== "linked" ? /* @__PURE__ */ R.createElement(
      Ledger,
      {
        svc: p.svc,
        A,
        local,
        st,
        cand,
        narrow,
        boxName: box.name || "StashDB",
        remote: cand.remoteId ? remoteLink(cand.remoteId) : void 0,
        onImage: p.onImage,
        onToggle: p.onToggle,
        onCreateParent: p.onCreateParent
      }
    ) : null, st.saveError ? /* @__PURE__ */ R.createElement("div", { className: "rtg-bad rtg-panel", role: "alert" }, /* @__PURE__ */ R.createElement("strong", null, st.saveError.message || "Not saved"), st.saveError.details ? /* @__PURE__ */ R.createElement("div", null, st.saveError.details) : null) : null, group !== "linked" || refresh ? /* @__PURE__ */ R.createElement("div", { className: "rtg-actions", ref: barRef }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: p.onSkip }, "Skip"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary is-big", disabled: !cand || st.saving, onClick: p.onSave }, st.saving ? "Saving" : refresh ? "Save changes" : "Save"), narrow ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-next", onClick: () => p.onStep(1) }, "Next") : below ? /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "rtg-link rtg-hint",
        onClick: () => scrollToLastRow(itemRef.current)
      },
      plural(below, "more row", "more rows"),
      " under this bar"
    ) : /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-hint" }, cand ? "Enter saves" : "Pick a result to see what saving would change")) : narrow ? /* @__PURE__ */ R.createElement("div", { className: "rtg-actions" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: () => p.onStep(-1) }, "Previous"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: () => p.onStep(1) }, "Next")) : null);
  };
  function useRowsUnderBar(itemRef, barRef, key) {
    const [n, setN] = useState(0);
    useEffect(() => {
      let raf = 0;
      const measure = () => {
        raf = 0;
        const item = itemRef.current;
        const bar = barRef.current;
        if (!item || !bar) return setN(0);
        const top = bar.getBoundingClientRect().top;
        let c = 0;
        item.querySelectorAll(".rtg-ledger .rtg-row").forEach((r) => {
          if (r.getBoundingClientRect().bottom > top + 2) c++;
        });
        setN(c);
      };
      const later = () => {
        if (!raf) raf = requestAnimationFrame(measure);
      };
      later();
      window.addEventListener("scroll", later, { passive: true });
      window.addEventListener("resize", later);
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(later) : null;
      if (ro && itemRef.current) ro.observe(itemRef.current);
      return () => {
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener("scroll", later);
        window.removeEventListener("resize", later);
        if (ro) ro.disconnect();
      };
    }, [itemRef, barRef, key]);
    return n;
  }
  function bringToTop(el) {
    if (!el) return;
    const stuck = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (el.getBoundingClientRect().top < stuck) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    }
  }
  function scrollToLastRow(item) {
    const rows = item ? item.querySelectorAll(".rtg-ledger .rtg-row") : [];
    const last = rows[rows.length - 1];
    if (last) last.scrollIntoView({ block: "end", behavior: "smooth" });
  }
  const Candidates = ({ p }) => {
    const { A, st, local, box } = p;
    if (st.searching && !st.results) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "Searching ", box.name || "the stash-box", " for ", st.query || local.name);
    }
    if (st.error && !st.results) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-bad rtg-pad" }, box.name || "The stash-box", " did not answer (", st.error, "). Search again, or check the stash-box in Settings.");
    }
    if (!st.results) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "Not searched yet. Press ", /* @__PURE__ */ R.createElement("kbd", null, "Enter"), " to search ", box.name || "the stash-box", " for ", st.query || local.name, ".");
    }
    if (!st.results.length) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "No results for ", st.query || local.name, ". Try another spelling, an alias, or the ", box.name || "stash-box", " id.");
    }
    const agreeing = st.results.filter((c) => c.score > 0).length;
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-cands-wrap" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-cands-note" }, plural(st.results.length, "result", "results"), agreeing && agreeing < st.results.length ? ". The ones whose facts agree with yours come first." : "."), /* @__PURE__ */ R.createElement("ol", { className: "rtg-cands", role: "listbox", "aria-label": "Results" }, st.results.map((c, i) => {
      const on = st.picked === i;
      return /* @__PURE__ */ R.createElement("li", { key: c.remoteId || i, className: "rtg-cand" + (on ? " is-picked" : "") }, /* @__PURE__ */ R.createElement(
        "button",
        {
          type: "button",
          className: "rtg-cand-hit",
          role: "option",
          "aria-selected": on,
          onClick: () => p.onPick(i)
        },
        A.kind !== "tag" ? /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-img is-" + A.kind }, c.images[0] ? /* @__PURE__ */ R.createElement("img", { src: c.images[0], alt: "", loading: "lazy", decoding: "async" }) : /* @__PURE__ */ R.createElement(EmptyPic, { kind: A.kind })) : null,
        /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-body" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-name" }, c.name), c.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-dis" }, c.disambiguation) : null, c.facts.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-facts" }, c.facts.map((f) => /* @__PURE__ */ R.createElement("span", { key: f.key, className: "rtg-fact" + (f.agrees ? " is-agree" : "") }, /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-label" }, f.label), /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-value" }, f.value)))) : null, c.agreements.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-agrees" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), "Same " + c.agreements.join(", ").toLowerCase()) : null),
        i < 9 ? /* @__PURE__ */ R.createElement("kbd", { className: "rtg-key", "aria-hidden": "true" }, i + 1) : null,
        on ? /* @__PURE__ */ R.createElement("span", { className: "rtg-picked" }, st.byName ? "Picked by name" : "Picked") : null
      ));
    })));
  };
  const STATUS_WORD$1 = {
    same: "Same",
    new: "New",
    differs: "Changes",
    yours: "Kept"
  };
  const Ledger = ({ svc, A, local, st, cand, narrow, boxName, remote, onImage, onToggle, onCreateParent }) => {
    const [all, setAll] = useState(false);
    const refresh = st.mode === "refresh";
    const rows = useMemo(() => ledgerRows(A, local, cand, st), [A, local, cand, st]);
    const excluded = effectiveExcluded(A, local, cand, st);
    const withStatus = rows.map((r) => ({ r, s: rowStatus(r) })).filter((x) => x.s !== null);
    const isOn = (r) => !r.excl.some((k) => excluded[k]);
    const adds = withStatus.filter((x) => x.s === "new" && isOn(x.r)).length;
    const changes = withStatus.filter((x) => x.s === "differs" && isOn(x.r)).length;
    const shown = narrow && !all ? withStatus.filter((x) => x.s === "new" || x.s === "differs") : withStatus;
    const hidden = withStatus.length - shown.length;
    const lead = refresh ? "Updates " + local.name + " from " + boxName : "Links " + local.name + " to " + boxName + " as " + cand.name;
    const tail = adds || changes ? [adds ? plural(adds, "field added", "fields added") : "", changes ? plural(changes, "field changed", "fields changed") : ""].filter(Boolean).join(", ") : "nothing else changes";
    return /* @__PURE__ */ R.createElement("section", { className: "rtg-ledger", "aria-label": "What saving changes" }, /* @__PURE__ */ R.createElement("header", { className: "rtg-ledger-head" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-ledger-sum" }, lead, remote ? /* @__PURE__ */ R.createElement("a", { className: "rtg-ext", href: remote, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Open on ", boxName), /* @__PURE__ */ R.createElement(LinkGlyph, null)) : null, /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, ": ", tail, ".")), !narrow ? /* @__PURE__ */ R.createElement("div", { className: "rtg-ledger-cols", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("span", null), /* @__PURE__ */ R.createElement("span", null, "Yours"), /* @__PURE__ */ R.createElement("span", null, boxName)) : null), /* @__PURE__ */ R.createElement("ul", { className: "rtg-rows" }, shown.map(({ r, s }) => {
      const on = isOn(r);
      const canToggle = r.toggle && (s === "new" || s === "differs");
      return /* @__PURE__ */ R.createElement("li", { key: r.key, className: "rtg-row is-" + s + (on ? "" : " is-off") + " is-" + r.shape }, /* @__PURE__ */ R.createElement("div", { className: "rtg-row-field" }, canToggle ? /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: on, onChange: (e) => onToggle(r.excl, e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", { className: "rtg-row-label" }, r.label)) : /* @__PURE__ */ R.createElement("span", { className: "rtg-row-label is-plain" }, r.label), /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-" + s }, on || !canToggle ? STATUS_WORD$1[s] : "Left alone")), /* @__PURE__ */ R.createElement(Cell, { r, side: "yours", s, on, boxName }), r.shape === "image" && cand.images.length > 1 && A.kind === "performer" ? /* @__PURE__ */ R.createElement("div", { className: "rtg-cell is-theirs", "data-side": boxName }, /* @__PURE__ */ R.createElement("div", { className: "rtg-imgpick", role: "radiogroup", "aria-label": "Image to store" }, cand.images.map((src, i) => /* @__PURE__ */ R.createElement(
        "button",
        {
          key: src + i,
          type: "button",
          role: "radio",
          "aria-checked": st.imageIndex === i,
          className: "rtg-imgopt" + (st.imageIndex === i ? " is-on" : ""),
          onClick: () => onImage(i)
        },
        /* @__PURE__ */ R.createElement("img", { src, alt: "Image " + (i + 1) + " of " + cand.images.length, loading: "lazy" })
      )))) : /* @__PURE__ */ R.createElement(Cell, { r, side: "theirs", s, on, boxName }), guardedRow(r) ? /* @__PURE__ */ R.createElement("p", { className: "rtg-row-note rtg-quiet" }, boxName, "'s list replaces yours, so ", r.yours.filter((v) => r.theirs.map((x) => x.toLowerCase()).indexOf(v.toLowerCase()) === -1).join(", "), " would be removed. Left alone unless you tick it.") : null, r.note ? /* @__PURE__ */ R.createElement("p", { className: "rtg-row-note rtg-quiet" }, r.note) : null);
    })), /* @__PURE__ */ R.createElement(ParentNote, { svc, A, cand, st, local, boxName, onCreateParent }), narrow && (hidden > 0 || all) ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link rtg-allrows", onClick: () => setAll(!all) }, all ? "Show only what changes" : "Show all " + withStatus.length + " fields") : null);
  };
  const Cell = ({ r, side, s, on, boxName }) => {
    const vals = side === "yours" ? r.yours : r.theirs;
    const other = side === "yours" ? r.theirs : r.yours;
    const cls = "rtg-cell is-" + side;
    const label = side === "yours" ? "Yours" : boxName;
    if (!vals.length) {
      return /* @__PURE__ */ R.createElement("div", { "data-side": label, className: cls + " is-none" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, side === "yours" ? "Empty" : "Not on record"));
    }
    if (r.shape === "image") {
      return /* @__PURE__ */ R.createElement("div", { "data-side": label, className: cls }, /* @__PURE__ */ R.createElement("img", { className: "rtg-cell-img", src: vals[0], alt: "", loading: "lazy" }));
    }
    const writes = on && (s === "differs" || s === "new");
    if (r.shape === "list") {
      const otherN = other.map((x) => x.toLowerCase());
      return /* @__PURE__ */ R.createElement("div", { "data-side": label, className: cls }, /* @__PURE__ */ R.createElement("span", { className: "rtg-chips" }, vals.map((v, i) => {
        const unique = otherN.indexOf(v.toLowerCase()) === -1;
        const mark = writes && unique ? side === "yours" ? " is-gone" : " is-added" : "";
        return /* @__PURE__ */ R.createElement("span", { key: v + i, className: "rtg-chip" + mark }, v);
      })));
    }
    const gone = writes && side === "yours" && s === "differs";
    return /* @__PURE__ */ R.createElement("div", { "data-side": label, className: cls + (gone ? " is-gone" : "") + (writes && side === "theirs" ? " is-added" : "") }, /* @__PURE__ */ R.createElement("span", { className: r.shape === "long" ? "rtg-long" : "", title: r.shape === "long" ? vals[0] : void 0 }, vals[0]));
  };
  const ParentNote = ({ svc, A, cand, st, boxName, onCreateParent, local }) => {
    const excluded = effectiveExcluded(A, local, cand, st);
    const raw = cand.raw;
    const parent = raw.parent;
    const off = A.kind === "studio" ? excluded.parent_id : excluded.parent_ids;
    const [known, setKnown] = useState({ done: false });
    useEffect(() => {
      let live2 = true;
      setKnown({ done: false });
      if (!parent || off || A.kind === "performer") return void 0;
      if (A.kind === "studio") {
        studioParentHasStashIds(svc, raw).then((has) => live2 && setKnown({ has, done: true }));
      } else {
        tagExistingParentId(svc, raw).then((localId) => live2 && setKnown({ localId, done: true }));
      }
      return () => {
        live2 = false;
      };
    }, [cand, off]);
    if (!parent || off || A.kind === "performer" || !known.done) return null;
    const pname = parent.name || "";
    if (A.kind === "studio") {
      if (!parent.stored_id) {
        return /* @__PURE__ */ R.createElement("p", { className: "rtg-parent" }, "Creates the studio ", pname, " first and sets it as the parent", parent.remote_site_id ? ", linked to " + boxName : "", ".");
      }
      if (known.has) return /* @__PURE__ */ R.createElement("p", { className: "rtg-parent rtg-quiet" }, "Sets your studio ", pname, " as the parent. It is already linked.");
      const on = st.createParent ?? studioCreateParentDefault(raw, excluded);
      return /* @__PURE__ */ R.createElement("label", { className: "rtg-tick rtg-parent" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: on, onChange: (e) => onCreateParent(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, "Also link your studio ", pname, " to ", boxName, " and fill it in"));
    }
    if (parent.stored_id || known.localId) return /* @__PURE__ */ R.createElement("p", { className: "rtg-parent rtg-quiet" }, "Sets your tag ", pname, " as the parent.");
    return /* @__PURE__ */ R.createElement("p", { className: "rtg-parent" }, "Creates the tag ", pname, " first and sets it as the parent.", parent.remote_site_id ? "" : " " + boxName + " gives it no id, so it is created without a link.");
  };
  let current = null;
  const listeners = /* @__PURE__ */ new Set();
  function live() {
    if (current && current.path !== window.location.pathname) current = null;
    return current;
  }
  function handOff(pick) {
    current = pick ? { path: window.location.pathname, pick, picked: false } : null;
    listeners.forEach((l) => l());
  }
  function dropHandOff() {
    current = null;
  }
  function useHandOff() {
    const [, bump] = useState(0);
    useEffect(() => {
      const l = () => bump((n) => n + 1);
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    }, []);
    const c = live();
    return c ? c.pick : null;
  }
  const SCRAPER_VALUE = "scraper:";
  const STASH_SCRAPER_VALUE = "scraper:";
  const noScrapers = () => ({});
  function useSceneScrapers(ssvc) {
    const list2 = (ssvc.useListSceneScrapers || noScrapers)().data?.listScrapers;
    return useMemo(
      () => (list2 || []).filter((s) => (s.scene?.supported_scrapes || []).some((t) => t === "NAME" || t === "FRAGMENT")).map((s) => ({ id: s.id, name: s.name || s.id })),
      [list2]
    );
  }
  function stashSourceSelect(host2, pick) {
    const selects = Array.from(host2.querySelectorAll("select"));
    for (const select of selects) {
      const byValue = Array.from(select.options).find((o) => o.value === STASH_SCRAPER_VALUE + pick.id);
      if (byValue) return { select, value: byValue.value };
    }
    for (const select of selects) {
      const byName = Array.from(select.options).find((o) => (o.textContent || "").trim() === pick.name);
      if (byName) return { select, value: byName.value };
    }
    return null;
  }
  const SETTER = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
  const PICK_FOR_MS = 1e4;
  function stashBoxShown(host2) {
    const v = host2?.querySelector("select#scraper")?.value || "";
    return v.startsWith("stashbox:") ? v.slice("stashbox:".length) : null;
  }
  const StashTaggerHandoff = ({
    pick,
    onBack,
    children
  }) => {
    const host2 = useRef(null);
    const [missed, setMissed] = useState(false);
    useEffect(() => {
      let timer = 0;
      const until = Date.now() + PICK_FOR_MS;
      const done = () => {
        const c = live();
        if (c && c.pick === pick) c.picked = true;
      };
      const step = () => {
        if (live()?.picked) return;
        const found = host2.current ? stashSourceSelect(host2.current, pick) : null;
        if (found && !found.select.disabled) {
          if (found.select.value !== found.value) {
            if (SETTER) SETTER.call(found.select, found.value);
            else found.select.value = found.value;
            found.select.dispatchEvent(new Event("change", { bubbles: true }));
          }
          if (found.select.value === found.value) {
            done();
            return;
          }
        }
        if (Date.now() < until) timer = window.setTimeout(step, 100);
        else {
          done();
          setMissed(true);
        }
      };
      step();
      return () => window.clearTimeout(timer);
    }, [pick]);
    return /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("div", { className: "refract-tg is-handoff" }, /* @__PURE__ */ R.createElement("div", { className: "rtg-handoff" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, missed ? "Stash's own tagger, for matching with scrapers. Choose " + pick.name + " under Source." : "Stash's own tagger, for matching with scrapers."), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: () => onBack(stashBoxShown(host2.current)) }, "Back to Refract's tagger"))), /* @__PURE__ */ R.createElement("div", { ref: host2, className: "refract-tg-native" }, children));
  };
  const hexToBinary = (hex) => hex.split("").map((i) => parseInt(i, 16).toString(2).padStart(4, "0")).join("");
  const distance = (a, b) => {
    if (!b || a.length !== b.length) return 32;
    const aBinary = hexToBinary(a);
    const bBinary = hexToBinary(b);
    let counter = 0;
    for (let i = 0; i < aBinary.length; i++) {
      if (aBinary[i] !== bBinary[i]) counter++;
    }
    return counter;
  };
  function uniq(a) {
    const out = [];
    a.forEach((x) => {
      if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
  }
  const fileNameFromPath = (path) => {
    if (!!path === false) return "No File Name";
    return path.replace(/^.*[\\/]/, "");
  };
  function objectTitle(s) {
    if (s.title) {
      return s.title;
    }
    if (s.files && s.files.length > 0) {
      return fileNameFromPath(s.files[0].path);
    }
    return "";
  }
  function objectPath(s) {
    if (s.files && s.files.length > 0) {
      return s.files[0].path;
    }
    return "";
  }
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const ddmmyyRegex = /\.(\d\d)\.(\d\d)\.(\d\d)\./;
  const yyyymmddRegex = /(\d{4})[-.](\d{2})[-.](\d{2})/;
  const mmddyyRegex = /(\d{2})[-.](\d{2})[-.](\d{4})/;
  const ddMMyyRegex = new RegExp(`(\\d{1,2}).(${months.join("|")})\\.?.(\\d{4})`, "i");
  const MMddyyRegex = new RegExp(`(${months.join("|")})\\.?.(\\d{1,2}),?.(\\d{4})`, "i");
  const javcodeRegex = /([a-zA-Z|tT28|tT38]+-\d+[zZeE]?)/;
  const handleSpecialStrings = (input) => {
    let output = input;
    const ddmmyy = output.match(ddmmyyRegex);
    if (ddmmyy) {
      output = output.replace(ddmmyy[0], ` 20${ddmmyy[1]}-${ddmmyy[2]}-${ddmmyy[3]} `);
    }
    const mmddyy = output.match(mmddyyRegex);
    if (mmddyy) {
      output = output.replace(mmddyy[0], ` ${mmddyy[1]}-${mmddyy[2]}-${mmddyy[3]} `);
    }
    const ddMMyy = output.match(ddMMyyRegex);
    if (ddMMyy) {
      const month = (months.indexOf(ddMMyy[2].toLowerCase()) + 1).toString().padStart(2, "0");
      output = output.replace(ddMMyy[0], ` ${ddMMyy[3]}-${month}-${ddMMyy[1].padStart(2, "0")} `);
    }
    const MMddyy = output.match(MMddyyRegex);
    if (MMddyy) {
      const month = (months.indexOf(MMddyy[1].toLowerCase()) + 1).toString().padStart(2, "0");
      output = output.replace(MMddyy[0], ` ${MMddyy[3]}-${month}-${MMddyy[2].padStart(2, "0")} `);
    }
    const yyyymmdd = output.search(yyyymmddRegex);
    if (yyyymmdd !== -1)
      return output.slice(0, yyyymmdd).replace(/-/g, " ") + output.slice(yyyymmdd, yyyymmdd + 10).replace(/\./g, "-") + output.slice(yyyymmdd + 10).replace(/-/g, " ");
    const javcodeIndex = output.search(javcodeRegex);
    if (javcodeIndex !== -1) {
      const javcodeLength = output.match(javcodeRegex)[1].length;
      return output.slice(0, javcodeIndex).replace(/-/g, " ") + output.slice(javcodeIndex, javcodeIndex + javcodeLength) + output.slice(javcodeIndex + javcodeLength).replace(/-/g, " ");
    }
    return output.replace(/-/g, " ");
  };
  function prepareQueryString(scene, paths, filename, mode, blacklist) {
    const regexs = blacklist.map((b) => {
      try {
        return new RegExp(b, "gi");
      } catch {
        return null;
      }
    }).filter((r) => r !== null);
    if (mode === "auto" && scene.date && scene.studio || mode === "metadata") {
      let str2 = [
        scene.date,
        scene.studio?.name ?? "",
        (scene?.performers ?? []).map((p) => p.name).join(" "),
        scene?.title ? scene.title.replace(/[^a-zA-Z0-9 ]+/g, "") : ""
      ].filter((s2) => s2 !== "").join(" ");
      regexs.forEach((re) => {
        str2 = str2.replace(re, " ");
      });
      return str2;
    }
    let s = "";
    if (mode === "auto" || mode === "filename") {
      s = filename;
    } else if (mode === "path") {
      s = [...paths, filename].join(" ");
    } else if (mode === "dir" && paths.length) {
      s = paths[paths.length - 1];
    }
    regexs.forEach((re) => {
      s = s.replace(re, " ");
    });
    s = handleSpecialStrings(s);
    return s.replace(/\./g, " ").replace(/ +/g, " ");
  }
  const parsePath = (filePath) => {
    if (!filePath) {
      return {
        paths: [],
        file: "",
        ext: ""
      };
    }
    const path = filePath.toLowerCase();
    const normalizedPath = path.replace(/^[a-z]:|\\\\/, "").replace(/\\/g, "/");
    const pathComponents = normalizedPath.split("/").filter((component) => component.trim().length > 0);
    const fileName = pathComponents[pathComponents.length - 1];
    const ext = fileName.match(/\.[a-z0-9]*$/)?.[0] ?? "";
    const file = fileName.slice(0, ext.length * -1);
    const paths = (pathComponents.length >= 1 ? pathComponents.slice(0, pathComponents.length - 1) : []).filter(
      (p) => p !== ".." && p !== "."
    );
    return { paths, file, ext };
  };
  function defaultQuery(scene, config) {
    const { paths, file: basename } = parsePath(objectPath(scene));
    return prepareQueryString(scene, paths, basename, config.mode, config.blacklist);
  }
  function minDistance(hash, stashScene) {
    let ret = 9999;
    stashScene.files.forEach((cv) => {
      if (ret === 0) return;
      const stashHash = cv.fingerprints.find((fp) => fp.type === "phash");
      if (!stashHash) {
        return;
      }
      const d = distance(hash, stashHash.value);
      if (d < ret) {
        ret = d;
      }
    });
    return ret;
  }
  function calculatePhashComparisonScore(stashScene, scrapedScene) {
    const phashFingerprints = scrapedScene.fingerprints?.filter((f) => f.algorithm === "PHASH") ?? [];
    const filteredFingerprints = phashFingerprints.filter((f) => minDistance(f.hash, stashScene) <= 8);
    if (phashFingerprints.length == 0) return [0, 0];
    return [filteredFingerprints.length, filteredFingerprints.length / phashFingerprints.length];
  }
  function minDurationDiff(stashScene, duration) {
    let ret = 9999;
    stashScene.files.forEach((cv) => {
      if (ret === 0) return;
      const d = Math.abs(duration - cv.duration);
      if (d < ret) {
        ret = d;
      }
    });
    return ret;
  }
  function calculateDurationComparisonScore(stashScene, scrapedScene) {
    if (scrapedScene.fingerprints && scrapedScene.fingerprints.length > 0) {
      const durations = scrapedScene.fingerprints.map((f) => f.duration);
      const diffs = durations.map((d) => minDurationDiff(stashScene, d));
      const filteredDurations = diffs.filter((duration) => duration <= 5);
      const minDiff = Math.min(...diffs);
      return [filteredDurations.length, filteredDurations.length / durations.length, minDiff];
    }
    return [0, 0, 0];
  }
  function compareScenesForSort(stashScene, sceneA, sceneB) {
    if (!sceneA.fingerprints?.length && sceneB.fingerprints?.length) {
      return 1;
    }
    if (!sceneB.fingerprints?.length && sceneA.fingerprints?.length) {
      return -1;
    }
    const [nbPhashMatchSceneA, ratioPhashMatchSceneA] = calculatePhashComparisonScore(stashScene, sceneA);
    const [nbPhashMatchSceneB, ratioPhashMatchSceneB] = calculatePhashComparisonScore(stashScene, sceneB);
    if (nbPhashMatchSceneA != nbPhashMatchSceneB && nbPhashMatchSceneA === 0 || nbPhashMatchSceneB === 0) {
      return nbPhashMatchSceneB - nbPhashMatchSceneA;
    }
    if (ratioPhashMatchSceneA !== ratioPhashMatchSceneB) {
      return ratioPhashMatchSceneB - ratioPhashMatchSceneA;
    }
    const [nbDurationMatchSceneA, ratioDurationMatchSceneA, minDurationDiffSceneA] = calculateDurationComparisonScore(
      stashScene,
      sceneA
    );
    const [nbDurationMatchSceneB, ratioDurationMatchSceneB, minDurationDiffSceneB] = calculateDurationComparisonScore(
      stashScene,
      sceneB
    );
    if (nbDurationMatchSceneA != nbDurationMatchSceneB) {
      return nbDurationMatchSceneB - nbDurationMatchSceneA;
    }
    if (ratioDurationMatchSceneA != ratioDurationMatchSceneB) {
      return ratioDurationMatchSceneB - ratioDurationMatchSceneA;
    }
    return minDurationDiffSceneA - minDurationDiffSceneB;
  }
  function sortResults(target, results) {
    return results.slice().sort((a, b) => compareScenesForSort(target, a, b));
  }
  function matchPhashes(scenePhashes, fingerprints) {
    const phashes = fingerprints.filter((f) => f.algorithm === "PHASH");
    const matches = {};
    phashes.forEach((p) => {
      let bestMatch = -1;
      scenePhashes.forEach((fp) => {
        const d = distance(p.hash, fp.value);
        if (d <= 8 && (bestMatch === -1 || d < bestMatch)) {
          bestMatch = d;
        }
      });
      if (bestMatch !== -1) {
        matches[p.hash] = bestMatch;
      }
    });
    const entries = Object.entries(matches);
    entries.sort((a, b) => {
      return a[1] - b[1];
    });
    return entries;
  }
  function fingerprintStatus(scene, stashScene) {
    const checksumMatch = scene.fingerprints?.some(
      (f) => stashScene.files.some(
        (ff) => ff.fingerprints.some((fp) => fp.value === f.hash && (fp.type === "oshash" || fp.type === "md5"))
      )
    );
    const allPhashes = stashScene.files.reduce((pv, cv) => {
      return [...pv, ...cv.fingerprints.filter((f) => f.type === "phash")];
    }, []);
    const phashMatches = matchPhashes(allPhashes, scene.fingerprints ?? []);
    return { checksumMatch: !!checksumMatch, phashMatches };
  }
  function durationStatus(scene, stashDuration) {
    if (!stashDuration) return null;
    const durations = scene.fingerprints?.map((f) => f.duration).map((d) => Math.abs(d - stashDuration)) ?? [];
    if (!scene.duration && durations.length === 0) return null;
    const matchCount = durations.filter((duration) => duration <= 5).length;
    const matchPercentage = matchCount / durations.length * 100;
    if (matchCount > 0) return { kind: "matches", matchCount, durationsLength: durations.length, matchPercentage };
    else if (scene.duration && Math.abs(scene.duration - stashDuration) < 5) return { kind: "match" };
    let minDiff = Math.min(...durations);
    if (scene.duration) {
      minDiff = Math.min(minDiff, Math.abs(scene.duration - stashDuration));
    }
    return { kind: "off", number: Math.floor(minDiff) };
  }
  const GENDER_LIST = (G = GENDER_ENUM) => [
    G.Female,
    G.Male,
    G.TransgenderFemale,
    G.TransgenderMale,
    G.Intersex,
    G.NonBinary
  ];
  function filterPerformers(scene, config, G = GENDER_ENUM) {
    const performerGenders = config.performerGenders || GENDER_LIST(G);
    return scene.performers?.filter((p) => {
      const gender = p.gender ? stringToGender(p.gender, true, G) : void 0;
      return !gender || performerGenders.includes(gender);
    }) ?? [];
  }
  function initialTags(stashScene, scene, config) {
    const stashSceneTags = stashScene.tags.map((t) => t.id);
    if (!config.setTags) {
      return stashSceneTags;
    }
    const { tagOperation } = config;
    const newTags = scene.tags?.filter((t) => t.stored_id).map((t) => t.stored_id) ?? [];
    if (tagOperation === "overwrite") {
      return newTags;
    }
    if (tagOperation === "merge") {
      return uniq(stashSceneTags.concat(newTags));
    }
    throw new Error("unexpected tagOperation");
  }
  function initialPerformers(performers) {
    return performers.map((p) => p.stored_id ?? void 0);
  }
  function initialStudio(stashScene, scene) {
    return scene.studio?.stored_id ?? stashScene.studio?.id;
  }
  async function coverImageData(scene, excludedFields, config, fetchImpl, blobToBase64) {
    let imgData;
    if (!excludedFields.cover_image && config.setCoverImage) {
      const imgurl = scene.image;
      if (imgurl) {
        const img = await fetchImpl(imgurl, {
          mode: "cors",
          cache: "no-store"
        });
        if (img.status === 200) {
          const blob = await img.blob();
          if (blob.size > 1e4) imgData = await blobToBase64(blob);
        }
      }
    }
    return imgData;
  }
  function sceneSaveInput(stashScene, scene, excludedFields, imgData, performerIDs, studioID, tagIDs, endpoint, now) {
    const excludedFieldList = Object.keys(excludedFields).filter((f) => excludedFields[f]);
    function resolveField(field, stashField, remoteField) {
      const remoteFieldIsNull = remoteField === null || remoteField === void 0;
      if (excludedFieldList.includes(field) || remoteFieldIsNull) {
        return stashField;
      }
      return remoteField;
    }
    const filteredPerformerIDs = performerIDs.filter((id) => id !== void 0);
    const sceneCreateInput = {
      id: stashScene.id ?? "",
      title: resolveField("title", stashScene.title, scene.title),
      details: resolveField("details", stashScene.details, scene.details),
      date: resolveField("date", stashScene.date, scene.date),
      performer_ids: uniq(stashScene.performers.map((p) => p.id).concat(filteredPerformerIDs)),
      studio_id: studioID,
      cover_image: resolveField("cover_image", void 0, imgData),
      tag_ids: tagIDs,
      stash_ids: stashScene.stash_ids ?? [],
      code: resolveField("code", stashScene.code, scene.code),
      director: resolveField("director", stashScene.director, scene.director)
    };
    const includeUrl = !excludedFieldList.includes("url");
    if (includeUrl && scene.urls) {
      sceneCreateInput.urls = uniq(stashScene.urls.concat(scene.urls));
    } else {
      sceneCreateInput.urls = stashScene.urls;
    }
    const includeStashID = !excludedFieldList.includes("stash_ids");
    if (includeStashID && endpoint && scene.remote_site_id) {
      sceneCreateInput.stash_ids = [
        ...stashScene?.stash_ids.map((s) => {
          return {
            endpoint: s.endpoint,
            stash_id: s.stash_id,
            updated_at: s.updated_at
          };
        }).filter((s) => s.endpoint !== endpoint) ?? [],
        {
          endpoint,
          stash_id: scene.remote_site_id,
          updated_at: now
        }
      ];
    } else {
      delete sceneCreateInput.stash_ids;
    }
    return { input: sceneCreateInput, queueFingerprint: includeStashID };
  }
  function saveSceneInput(sceneCreateInput, config) {
    return {
      ...sceneCreateInput,
      // only set organized if it is enabled in the config
      organized: config?.markSceneAsOrganizedOnSave || void 0
    };
  }
  function queueFingerprint(config, endpoint, sceneId) {
    return {
      ...config,
      fingerprintQueue: {
        ...config.fingerprintQueue,
        [endpoint]: [...config.fingerprintQueue[endpoint] ?? [], sceneId]
      }
    };
  }
  function clearQueue(config, endpoint) {
    return {
      ...config,
      fingerprintQueue: {
        ...config.fingerprintQueue,
        [endpoint]: []
      }
    };
  }
  function tagCreateInput(t, endpoint, createInput) {
    const toCreate = { name: t.name };
    if (t.remote_site_id && endpoint) {
      toCreate.stash_ids = [
        {
          endpoint,
          stash_id: t.remote_site_id
        }
      ];
    }
    return toCreate;
  }
  function linkTagDialogInputs(tag, endpoint, createNew, name, existingTag, addAsAlias) {
    if (existingTag) {
      const updateInput = {
        id: existingTag.id,
        aliases: [...existingTag.aliases || [], tag.name],
        // add stash id if applicable
        stash_ids: endpoint && tag.remote_site_id ? [...existingTag.stash_ids || [], { endpoint, stash_id: tag.remote_site_id }] : void 0
      };
      return { update: updateInput };
    }
    return null;
  }
  function linkStashIds(target, remoteSiteId, endpoint, now) {
    const stashIDs = target.stash_ids.map((e) => {
      return {
        endpoint: e.endpoint,
        stash_id: e.stash_id,
        updated_at: e.updated_at
      };
    });
    stashIDs.push({
      stash_id: remoteSiteId,
      endpoint,
      updated_at: now
    });
    return stashIDs;
  }
  function mapResults(all, fn) {
    const out = { ...all };
    Object.keys(out).forEach((k) => {
      const list2 = all[k];
      if (!list2) return;
      out[k] = list2.map(fn);
    });
    return out;
  }
  function afterTagCreate(all, tag, tagID) {
    return mapResults(all, (r) => {
      if (!r.tags) {
        return r;
      }
      return {
        ...r,
        tags: r.tags.map((t) => {
          if (t.name === tag.name) {
            return {
              ...t,
              stored_id: tagID
            };
          }
          return t;
        })
      };
    });
  }
  function afterPerformerCreate(all, performer, performerID) {
    return mapResults(all, (r) => {
      if (!r.performers) {
        return r;
      }
      return {
        ...r,
        performers: r.performers.map((p) => {
          const matches = performer.remote_site_id ? p.remote_site_id === performer.remote_site_id : p.name === performer.name;
          if (matches) {
            return {
              ...p,
              stored_id: performerID
            };
          }
          return p;
        })
      };
    });
  }
  function afterPerformerLink(all, performer, performerID) {
    return mapResults(all, (r) => {
      if (!r.performers) {
        return r;
      }
      return {
        ...r,
        performers: r.performers.map((p) => {
          if (p.remote_site_id === performer.remote_site_id) {
            return {
              ...p,
              stored_id: performerID
            };
          }
          return p;
        })
      };
    });
  }
  function afterStudioCreate(all, studio, studioID) {
    return mapResults(all, (r) => {
      if (!r.studio) {
        return r;
      }
      let resultStudio = r.studio;
      if (resultStudio.name === studio.name) {
        resultStudio = {
          ...resultStudio,
          stored_id: studioID
        };
      }
      if (resultStudio.parent?.name === studio.name) {
        resultStudio = {
          ...resultStudio,
          parent: {
            ...resultStudio.parent,
            stored_id: studioID
          }
        };
      }
      return {
        ...r,
        studio: resultStudio
      };
    });
  }
  function afterStudioUpdate(all, input, endpoint, studioID) {
    const stashID = input.stash_ids?.find((e) => {
      return e.endpoint === endpoint;
    })?.stash_id;
    if (!stashID) return all;
    return mapResults(all, (r) => {
      if (!r.studio) {
        return r;
      }
      return {
        ...r,
        studio: r.remote_site_id === stashID ? {
          ...r.studio,
          stored_id: studioID
        } : r.studio
      };
    });
  }
  function afterStudioLink(all, studio, studioID) {
    return mapResults(all, (r) => {
      if (!r.studio) {
        return r;
      }
      return {
        ...r,
        studio: r.studio.remote_site_id === studio.remote_site_id ? {
          ...r.studio,
          stored_id: studioID
        } : r.studio
      };
    });
  }
  function afterTagUpdate(all, tag, updateInput) {
    const hasRemoteID = !!tag.remote_site_id;
    return mapResults(all, (r) => {
      if (!r.tags) {
        return r;
      }
      return {
        ...r,
        tags: r.tags.map((t) => {
          if (hasRemoteID && t.remote_site_id === tag.remote_site_id || !hasRemoteID && t.name === tag.name) {
            return {
              ...t,
              stored_id: updateInput.id
            };
          }
          return t;
        })
      };
    });
  }
  async function studioModalSequence(studio, toCreate, parentInput, deps) {
    if (toCreate) {
      if (parentInput && studio.parent) {
        if (toCreate.parent_id) {
          const parentUpdateData = {
            ...parentInput,
            id: toCreate.parent_id
          };
          await deps.updateStudio(parentUpdateData);
        } else {
          const parentID = await deps.createNewStudio(studio.parent, parentInput);
          toCreate.parent_id = parentID;
        }
      }
      return deps.createNewStudio(studio, toCreate);
    }
    return void 0;
  }
  function clock(sec) {
    if (!sec || !(sec > 0)) return "";
    const s = Math.round(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor(s % 3600 / 60);
    const r = s % 60;
    const mm = h ? String(m).padStart(2, "0") : String(m);
    return (h ? h + ":" : "") + mm + ":" + String(r).padStart(2, "0");
  }
  function evidenceOf(r, local) {
    const fp = fingerprintStatus(r, local);
    const file = local.files.length > 0 ? local.files[0] : void 0;
    const d = durationStatus(r, file?.duration);
    let lengthText = "";
    let length = null;
    if (d) {
      length = d.kind;
      if (d.kind === "matches") lengthText = d.matchCount + " of " + d.durationsLength + " within 5s";
      else if (d.kind === "match") lengthText = "Same";
      else lengthText = "Off by " + (d.number < 60 ? d.number + "s" : clock(d.number));
    }
    return {
      hash: fp.checksumMatch,
      phash: fp.phashMatches.length,
      phashBest: fp.phashMatches.length ? fp.phashMatches[0][1] : null,
      length,
      lengthText,
      printed: fp.checksumMatch || fp.phashMatches.length > 0 && (length === "matches" || length === "match")
    };
  }
  const Meter = ({ ev, compact }) => {
    const seg = (on, off, label, text) => /* @__PURE__ */ R.createElement("span", { className: "rtg-ev-seg" + (on ? " is-on" : "") + (off ? " is-off" : "") }, /* @__PURE__ */ R.createElement("i", { "aria-hidden": "true" }), /* @__PURE__ */ R.createElement("span", { className: "rtg-ev-label" }, label), !compact ? /* @__PURE__ */ R.createElement("span", { className: "rtg-ev-text" }, text) : null);
    const said = [
      ev.hash ? "file hash matches" : "",
      ev.phash ? plural(ev.phash, "perceptual hash", "perceptual hashes") + " match" : "",
      ev.lengthText ? "length " + ev.lengthText.toLowerCase() : ""
    ].filter(Boolean).join(", ");
    return /* @__PURE__ */ R.createElement("span", { className: "rtg-ev" + (compact ? " is-compact" : ""), role: "img", "aria-label": said ? "Evidence: " + said : "No fingerprint evidence" }, seg(ev.hash, false, "Hash", ev.hash ? "Same file" : "No match"), seg(ev.phash > 0, false, "pHash", ev.phash ? ev.phashBest === 0 ? "Exact" : ev.phash + " within " + ev.phashBest + " bits" : "No match"), seg(ev.length === "matches" || ev.length === "match", ev.length === "off", "Length", ev.lengthText || "Unknown"));
  };
  const entityCache = {};
  function readEntity(svc, kind, id, fresh) {
    const key = kind + ":" + id;
    if (!fresh && key in entityCache) return entityCache[key];
    const q = kind === "performer" ? svc.queryFindPerformer : kind === "studio" ? svc.queryFindStudio : svc.queryFindTag;
    const field = kind === "performer" ? "findPerformer" : kind === "studio" ? "findStudio" : "findTag";
    entityCache[key] = q(id).then((r) => r?.data?.[field] ?? null).catch(() => null);
    return entityCache[key];
  }
  function useEntity(svc, kind, id, bump) {
    const [e, setE] = useState(null);
    useEffect(() => {
      let live2 = true;
      setE(null);
      if (!id) return void 0;
      readEntity(svc, kind, id, bump > 0).then((v) => live2 && setE(v));
      return () => {
        live2 = false;
      };
    }, [svc, kind, id, bump]);
    return e;
  }
  const LocalPicker = ({ svc, kind, initial, onPick, onCancel }) => {
    const [q, setQ] = useState(initial);
    const [list2, setList] = useState(null);
    const [busy, setBusy] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
      ref.current?.focus();
    }, []);
    useEffect(() => {
      let live2 = true;
      const t = window.setTimeout(async () => {
        setBusy(true);
        try {
          const client = svc.getClient();
          const doc = kind === "performer" ? svc.FindPerformersDocument : kind === "studio" ? svc.FindStudiosDocument : svc.FindTagsDocument;
          const r = await client.query({
            query: doc,
            variables: { filter: { q: q.trim(), per_page: 8, sort: "name", direction: "ASC" } },
            fetchPolicy: "network-only"
          });
          const key = kind === "performer" ? "findPerformers" : kind === "studio" ? "findStudios" : "findTags";
          const plural2 = kind === "performer" ? "performers" : kind === "studio" ? "studios" : "tags";
          if (live2) setList((r.data || {})[key]?.[plural2] ?? []);
        } catch {
          if (live2) setList([]);
        } finally {
          if (live2) setBusy(false);
        }
      }, 200);
      return () => {
        live2 = false;
        window.clearTimeout(t);
      };
    }, [svc, kind, q]);
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-picker" }, /* @__PURE__ */ R.createElement(
      "input",
      {
        ref,
        className: "rtg-input",
        value: q,
        placeholder: "Find one of your " + kind + "s",
        onChange: (e) => setQ(e.currentTarget.value),
        onKeyDown: (e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onCancel();
          }
        },
        "aria-label": "Find one of your " + kind + "s"
      }
    ), /* @__PURE__ */ R.createElement("ul", { className: "rtg-picker-list", role: "listbox" }, list2 && !list2.length && !busy ? /* @__PURE__ */ R.createElement("li", { className: "rtg-quiet rtg-picker-none" }, "None of yours match.") : null, (list2 || []).map((e) => /* @__PURE__ */ R.createElement("li", { key: e.id }, /* @__PURE__ */ R.createElement("button", { type: "button", role: "option", "aria-selected": "false", className: "rtg-picker-item", onClick: () => onPick(e) }, kind !== "tag" ? /* @__PURE__ */ R.createElement("span", { className: "rtg-mini is-" + kind }, e.image_path ? /* @__PURE__ */ R.createElement("img", { src: e.image_path, alt: "", loading: "lazy" }) : initials(e.name)) : null, /* @__PURE__ */ R.createElement("span", null, e.name, e.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " (", e.disambiguation, ")") : null))))), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: onCancel }, "Cancel"));
  };
  const EntityRow = (p) => {
    const { svc, kind, scraped, chosen, endpoint, boxName } = p;
    const [picking, setPicking] = useState(false);
    const mine = useEntity(svc, kind, chosen, p.bump);
    const linked = !!mine && mine.stash_ids.some((s) => s.endpoint === endpoint && s.stash_id === scraped.remote_site_id);
    const stored = scraped.stored_id || void 0;
    const name = String(scraped.name || "");
    const dis = scraped.disambiguation;
    return /* @__PURE__ */ R.createElement("li", { className: "rtg-erow" + (chosen ? " is-set" : " is-skip") }, /* @__PURE__ */ R.createElement("div", { className: "rtg-erow-theirs" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-kind rtg-quiet" }, kind === "studio" ? "Studio" : "Performer"), /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-name" }, p.remoteLink ? /* @__PURE__ */ R.createElement("a", { href: p.remoteLink, target: "_blank", rel: "noopener noreferrer" }, name) : name, dis ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " (", dis, ")") : null)), /* @__PURE__ */ R.createElement("div", { className: "rtg-erow-yours" }, picking ? /* @__PURE__ */ R.createElement(
      LocalPicker,
      {
        svc,
        kind,
        initial: name,
        onPick: (e) => {
          setPicking(false);
          p.onChoose(e.id);
        },
        onCancel: () => setPicking(false)
      }
    ) : chosen ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-state" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), /* @__PURE__ */ R.createElement("span", null, mine ? /* @__PURE__ */ R.createElement("a", { href: "/" + kind + "s/" + mine.id, target: "_blank", rel: "noopener noreferrer" }, mine.name) : "Yours", mine && mine.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " (", mine.disambiguation, ")") : null, mine && !linked && endpoint && scraped.remote_site_id ? /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " ", chosen === stored ? ", matched by name" : ", not linked to " + boxName) : null)), /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-acts" }, mine && !linked && endpoint && scraped.remote_site_id ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-small", disabled: !!p.busy, onClick: p.onLink }, p.busy === "link" ? "Linking" : "Link to " + boxName) : null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: () => setPicking(true) }, "Change"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: () => p.onChoose(void 0) }, "Skip"))) : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-state rtg-quiet" }, stored ? "Skipped" : "Not in your library"), /* @__PURE__ */ R.createElement("span", { className: "rtg-erow-acts" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-small", disabled: !!p.busy, onClick: p.onCreate }, p.busy === "create" ? "Creating" : "Create"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-small", onClick: () => setPicking(true) }, "Choose one of yours"), stored ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: () => p.onChoose(stored) }, "Use the match") : null))));
  };
  const CreatePerformerDialog = ({ performer, boxName, onClose, onCreate }) => {
    const images = performer.images ?? [];
    const [img, setImg] = useState(0);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState();
    const facts = [
      ["Gender", performer.gender],
      ["Born", performer.birthdate],
      ["Country", performer.country],
      ["Height", performer.height ? performer.height + " cm" : ""],
      ["Measurements", performer.measurements],
      ["Career", [performer.career_start, performer.career_end].filter(Boolean).join(" to ")],
      ["Aliases", performer.aliases]
    ];
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Create " + (performer.name || "performer"),
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-btn is-primary",
            disabled: busy,
            onClick: async () => {
              setBusy(true);
              setErr(void 0);
              try {
                const id = await onCreate(img);
                if (id) onClose();
                else setErr("Stash did not create the performer.");
              } catch (e) {
                setErr(errorText(e));
              } finally {
                setBusy(false);
              }
            }
          },
          busy ? "Creating" : "Create performer"
        ))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Creates a performer from ", boxName, "'s record with every field it has, linked to it, and adds the performer to this scene's save."),
      images.length ? /* @__PURE__ */ R.createElement("div", { className: "rtg-imgpick", role: "radiogroup", "aria-label": "Picture to store" }, images.map((src, i) => /* @__PURE__ */ R.createElement(
        "button",
        {
          key: src + i,
          type: "button",
          role: "radio",
          "aria-checked": img === i,
          className: "rtg-imgopt" + (img === i ? " is-on" : ""),
          onClick: () => setImg(i)
        },
        /* @__PURE__ */ R.createElement("img", { src, alt: "Picture " + (i + 1) + " of " + images.length, loading: "lazy" })
      ))) : null,
      /* @__PURE__ */ R.createElement("dl", { className: "rtg-facts-list" }, facts.filter(([, v]) => v !== null && v !== void 0 && String(v).trim() !== "").map(([k, v]) => /* @__PURE__ */ R.createElement(R.Fragment, { key: k }, /* @__PURE__ */ R.createElement("dt", null, k), /* @__PURE__ */ R.createElement("dd", null, String(v))))),
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null
    );
  };
  const CreateStudioDialog = ({ svc, studio, boxName, onClose, onCreate }) => {
    const parent = studio.parent;
    const [createParent, setCreateParent] = useState(!!parent);
    const [parentHas, setParentHas] = useState(parent && parent.stored_id ? null : false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState();
    useEffect(() => {
      if (!parent || !parent.stored_id) return void 0;
      let live2 = true;
      readEntity(svc, "studio", String(parent.stored_id), true).then((e) => live2 && setParentHas(!!(e && e.stash_ids && e.stash_ids.length > 0)));
      return () => {
        live2 = false;
      };
    }, [svc, parent]);
    const pname = parent ? String(parent.name || "") : "";
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Create " + studio.name,
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-btn is-primary",
            disabled: busy || parentHas === null,
            onClick: async () => {
              setBusy(true);
              setErr(void 0);
              try {
                const id = await onCreate(createParent, !!parentHas);
                if (id) onClose();
                else setErr("Stash did not create the studio.");
              } catch (e) {
                setErr(errorText(e));
              } finally {
                setBusy(false);
              }
            }
          },
          busy ? "Creating" : "Create studio"
        ))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Creates the studio from ", boxName, "'s record with every field it has, linked to it, and sets it on this scene's save."),
      studio.image ? /* @__PURE__ */ R.createElement("img", { className: "rtg-studio-logo", src: String(studio.image), alt: "" }) : null,
      parent ? parentHas ? /* @__PURE__ */ R.createElement("p", null, "Its parent, your studio ", pname, ", is already linked, so it is set as the parent as it is.") : /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: createParent, onChange: (e) => setCreateParent(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, parent.stored_id ? "Also fill in your studio " + pname + " from " + boxName + " and set it as the parent" : "Also create its parent studio " + pname + " and set it as the parent")) : null,
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null
    );
  };
  const DRY_RUN_KEY = "refract.tagger.dryRun";
  function dryRun() {
    try {
      return window.localStorage.getItem(DRY_RUN_KEY) === "1";
    } catch {
      return false;
    }
  }
  function dryLog(what, input) {
    console.info("[refract-tagger] dry run, not sent: " + what, JSON.parse(JSON.stringify(input ?? null)));
  }
  const SCENE_BOX_KEY = "refract.tagger.sceneBox";
  const NO_SCRAPERS = [];
  function storedSceneBox() {
    try {
      return window.localStorage.getItem(SCENE_BOX_KEY);
    } catch {
      return null;
    }
  }
  function storeSceneBox(endpoint) {
    try {
      window.localStorage.setItem(SCENE_BOX_KEY, endpoint);
    } catch {
    }
  }
  const GROUP_LABEL = {
    matched: "Ready to save",
    candidates: "Has results",
    needs: "Needs a match",
    linked: "Linked"
  };
  const EMPTY = { choices: {} };
  const NO_CHOICE = { excluded: {}, performers: {} };
  function isLinked(l, endpoint) {
    return l.stash_ids.some((s) => s.endpoint === endpoint);
  }
  function resolve(local, r, choice, config, G) {
    const performers = filterPerformers(r, config, G);
    const start = initialPerformers(performers);
    const performerIDs = start.map((id, i) => i in choice.performers ? choice.performers[i] ?? void 0 : id);
    const studioID = choice.studio ? choice.studio.id : initialStudio(local, r);
    let tagIDs;
    try {
      tagIDs = choice.tags ?? initialTags(local, r, config);
    } catch {
      tagIDs = local.tags.map((t) => t.id);
    }
    return { r, choice, performers, performerIDs, studioID, tagIDs };
  }
  const SceneDesk = ({
    items,
    svc,
    ssvc,
    onUseScraper
  }) => {
    const { loading, config, setConfig, boxes } = useTaggerConfig(svc);
    const listed = useSceneScrapers(ssvc);
    const scrapers = onUseScraper ? listed : NO_SCRAPERS;
    const [chosen, setChosen] = useState(storedSceneBox);
    const chooseBox = useCallback((endpoint) => {
      storeSceneBox(endpoint);
      setChosen(endpoint);
    }, []);
    const { box } = pickEndpoint(boxes, chosen && boxes.some((b) => b.endpoint === chosen) ? { ...config, selectedEndpoint: chosen } : config);
    if (loading) {
      return /* @__PURE__ */ R.createElement("div", { className: "refract-tg is-scene" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "Reading the tagger's settings"));
    }
    if (!box) {
      return /* @__PURE__ */ R.createElement("div", { className: "refract-tg is-scene" }, /* @__PURE__ */ R.createElement("div", { className: "rtg-empty" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-empty-title" }, "Add a stash-box to match scenes"), /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "The tagger matches your scenes to a stash-box such as StashDB by their fingerprints and fills them in from it."), /* @__PURE__ */ R.createElement("a", { className: "rtg-btn is-primary", href: "/settings?tab=metadata-providers#stash-boxes" }, "Open Metadata Providers"), scrapers.length && onUseScraper ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Or match with one of your scene scrapers, in Stash's own tagger."), /* @__PURE__ */ R.createElement("label", { className: "rtg-select" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Scraper"), /* @__PURE__ */ R.createElement(
        "select",
        {
          value: "",
          onChange: (e) => {
            const s = scrapers.find((x) => SCRAPER_VALUE + x.id === e.currentTarget.value);
            if (s) onUseScraper(s);
          }
        },
        /* @__PURE__ */ R.createElement("option", { value: "", disabled: true }, "Choose a scraper"),
        scrapers.map((s) => /* @__PURE__ */ R.createElement("option", { key: s.id, value: SCRAPER_VALUE + s.id }, s.name))
      ))) : null));
    }
    return /* @__PURE__ */ R.createElement(
      SceneDeskBody,
      {
        key: box.endpoint,
        items,
        ssvc,
        box,
        boxes,
        onChooseBox: chooseBox,
        scrapers,
        onUseScraper,
        config,
        setConfig
      }
    );
  };
  const SceneDeskBody = ({ items, ssvc, box, boxes, onChooseBox, scrapers, onUseScraper, config, setConfig }) => {
    const [cfgErr, setCfgErr] = useState("");
    const itemRef = useRef(null);
    const barRef = useRef(null);
    const endpoint = box.endpoint;
    const boxName = box.name || "StashDB";
    const narrow = useNarrow();
    const G = ssvc.GenderEnum;
    const locals = useMemo(() => items, [items]);
    const [states, setStates] = useState({});
    const statesRef = useRef(states);
    statesRef.current = states;
    const [results, setResults] = useState({});
    const resultsRef = useRef(results);
    resultsRef.current = results;
    const [bump, setBump] = useState(0);
    const [busyEntity, setBusyEntity] = useState(null);
    const [entityError, setEntityError] = useState(null);
    const [dialog, setDialog] = useState(null);
    const [sweep, setSweep] = useState(null);
    const sweepStop = useRef(false);
    const [showLinked, setShowLinked] = useState(false);
    const [showRemoved, setShowRemoved] = useState(false);
    const queryRef = useRef(null);
    const configRef = useRef(config);
    useEffect(() => {
      configRef.current = config;
    }, [config]);
    const writeConfig = useCallback(
      async (c) => {
        configRef.current = c;
        if (dryRun()) {
          dryLog("configureUISetting taggerConfig", c);
          return "";
        }
        const why = await setConfig(c);
        setCfgErr(why);
        return why;
      },
      [setConfig]
    );
    const [updateScene] = ssvc.useSceneUpdate();
    const [createPerformer] = ssvc.usePerformerCreate();
    const [updatePerformer] = ssvc.usePerformerUpdate();
    const [createStudio] = ssvc.useStudioCreate();
    const [updateStudio] = ssvc.useStudioUpdate();
    const [createTag] = ssvc.useTagCreate();
    const [updateTag] = ssvc.useTagUpdate();
    const [submitFingerprints] = ssvc.useSubmitStashBoxFingerprintsMutation();
    const send = useCallback(async (what, fn, input, fake) => {
      if (dryRun()) {
        dryLog(what, input);
        return fake;
      }
      const r = await fn({ variables: { input } });
      return r?.data ?? void 0;
    }, []);
    const patch = useCallback((id, p) => {
      setStates((all) => {
        const cur = all[id] || EMPTY;
        const next = typeof p === "function" ? p(cur) : p;
        return { ...all, [id]: { ...cur, ...next } };
      });
    }, []);
    const setChoice = useCallback(
      (id, idx, f) => patch(id, (cur) => ({ choices: { ...cur.choices, [idx]: f(cur.choices[idx] || NO_CHOICE) } })),
      [patch]
    );
    const groupOf2 = useCallback(
      (l, st2) => {
        if (st2.saved) return "linked";
        const res2 = results[l.id];
        if (st2.picked !== void 0 && res2 && res2[st2.picked]) return "matched";
        if (res2 && res2.length) return "candidates";
        if (isLinked(l, endpoint)) return "linked";
        return "needs";
      },
      [results, endpoint]
    );
    const visible = useMemo(() => locals.filter((l) => !(states[l.id] || EMPTY).removed || showRemoved), [locals, states, showRemoved]);
    const removedCount = locals.filter((l) => (states[l.id] || EMPTY).removed).length;
    const grouped = useMemo(() => {
      const g = { matched: [], candidates: [], needs: [], linked: [] };
      visible.forEach((l) => g[groupOf2(l, states[l.id] || EMPTY)].push(l));
      return g;
    }, [visible, states, groupOf2]);
    const [activeId, setActiveId] = useState(null);
    useEffect(() => {
      if (activeId && visible.some((l) => l.id === activeId)) return;
      const first = visible.find((l) => !isLinked(l, endpoint)) || visible[0];
      setActiveId(first ? first.id : null);
    }, [visible, activeId, endpoint]);
    const active = visible.find((l) => l.id === activeId) || null;
    const activeKey = active ? active.id : "";
    const below = useRowsUnderBar(itemRef, barRef, activeKey);
    useEffect(() => bringToTop(itemRef.current), [activeKey]);
    const step = useCallback(
      (dir) => {
        if (!visible.length) return;
        const i = Math.max(0, visible.findIndex((l) => l.id === activeId));
        setActiveId(visible[(i + dir + visible.length) % visible.length].id);
      },
      [visible, activeId]
    );
    const nextOpen = useCallback(
      (from) => {
        const i = visible.findIndex((l) => l.id === from);
        for (let k = 1; k <= visible.length; k++) {
          const l = visible[(i + k + visible.length) % visible.length];
          const s = statesRef.current[l.id] || EMPTY;
          if (!s.saved && !s.skipped && !isLinked(l, endpoint) && l.id !== from) {
            setActiveId(l.id);
            return;
          }
        }
      },
      [visible, endpoint]
    );
    const land = useCallback(
      (l, list22, error) => {
        const sorted = list22 ? sortResults(l, list22) : void 0;
        const first = sorted && sorted[0];
        const printed = !!first && evidenceOf(first, l).printed;
        setResults((all) => ({ ...all, [l.id]: sorted }));
        patch(l.id, {
          searching: void 0,
          searched: true,
          error,
          picked: printed ? 0 : void 0,
          pickedBy: printed ? "fingerprint" : void 0,
          choices: {},
          saved: false,
          saveError: void 0
        });
      },
      [patch]
    );
    const source = useMemo(() => ({ stash_box_endpoint: endpoint }), [endpoint]);
    const doQuery = useCallback(
      async (l, q) => {
        const query = q.trim();
        if (!query) return;
        patch(l.id, { searching: "query", error: void 0, query });
        try {
          const r = await ssvc.queryScrapeSceneQuery(source, query);
          if (r.error) return land(l, void 0, r.error.message);
          if (r.errors && r.errors.length) return land(l, void 0, String(r.errors.map((e) => e.message)));
          land(l, r.data?.scrapeSingleScene || []);
        } catch (e) {
          land(l, void 0, errorText(e) || "No answer");
        }
      },
      [ssvc, source, patch, land]
    );
    const doPrint = useCallback(
      async (l) => {
        patch(l.id, { searching: "fingerprint", error: void 0 });
        try {
          const r = await ssvc.queryScrapeScene(source, l.id);
          if (r.error) return land(l, void 0, r.error.message);
          if (r.errors && r.errors.length) return land(l, void 0, String(r.errors.map((e) => e.message)));
          land(l, r.data?.scrapeSingleScene || []);
        } catch (e) {
          land(l, void 0, errorText(e) || "No answer");
        }
      },
      [ssvc, source, patch, land]
    );
    const searchAll = useCallback(async () => {
      const targets = visible.filter((l) => {
        const s = statesRef.current[l.id] || EMPTY;
        return !isLinked(l, endpoint) && !s.saved && !s.searched && !s.searching;
      });
      if (!targets.length) return;
      sweepStop.current = false;
      setSweep({ done: 0, total: targets.length, what: "fingerprints" });
      targets.forEach((l) => patch(l.id, { searching: "fingerprint" }));
      const empty = [];
      try {
        const r = await ssvc.stashBoxSceneBatchQuery(
          targets.map((l) => l.id),
          endpoint
        );
        const lists = r.data?.scrapeMultiScenes || [];
        if (r.error || !lists.length) {
          targets.forEach((l) => land(l, void 0, r.error ? r.error.message : "No answer"));
          setSweep(null);
          return;
        }
        targets.forEach((l, i) => {
          const list22 = lists[i] || [];
          if (list22.length) land(l, list22);
          else {
            patch(l.id, { searching: void 0 });
            empty.push(l);
          }
        });
      } catch (e) {
        targets.forEach((l) => land(l, void 0, errorText(e) || "No answer"));
        setSweep(null);
        return;
      }
      if (!empty.length || sweepStop.current) {
        setSweep(null);
        return;
      }
      let done = 0;
      let next = 0;
      setSweep({ done, total: empty.length, what: "titles" });
      const worker = async () => {
        while (!sweepStop.current && next < empty.length) {
          const l = empty[next++];
          const s = statesRef.current[l.id] || EMPTY;
          await doQuery(l, s.query || defaultQuery(l, configRef.current));
          done += 1;
          setSweep({ done, total: empty.length, what: "titles" });
        }
      };
      await Promise.all([worker(), worker()]);
      setSweep(null);
    }, [visible, endpoint, ssvc, patch, land, doQuery]);
    const entityBusy = (key) => busyEntity && busyEntity.startsWith(key) ? busyEntity.slice(key.length + 1) : void 0;
    const createPerformerFor = useCallback(
      async (l, p, idx, imageIndex) => {
        const input = performerInput(p, imageIndex, {}, endpoint, (/* @__PURE__ */ new Date()).toISOString(), G);
        const data = await send("performerCreate", createPerformer, input, { performerCreate: { id: "dry-run-performer" } });
        const id = data?.performerCreate?.id;
        if (id === void 0) return void 0;
        setResults((all) => afterPerformerCreate(all, p, id));
        patch(l.id, (cur) => {
          const st2 = cur.picked;
          if (st2 === void 0) return {};
          const c = cur.choices[st2] || NO_CHOICE;
          if (!(idx in c.performers)) return {};
          const performers = { ...c.performers };
          delete performers[idx];
          return { choices: { ...cur.choices, [st2]: { ...c, performers } } };
        });
        return id;
      },
      [endpoint, G, send, createPerformer, patch]
    );
    const linkPerformer = useCallback(
      async (p, performerID) => {
        if (!p.remote_site_id || !endpoint) return;
        setBusyEntity("p:" + p.remote_site_id + ":link");
        setEntityError(null);
        try {
          const target = await readEntity(ssvc, "performer", performerID, true);
          if (target) {
            const stash_ids = linkStashIds(target, String(p.remote_site_id), endpoint, (/* @__PURE__ */ new Date()).toISOString());
            await send("performerUpdate", updatePerformer, { id: performerID, stash_ids }, { performerUpdate: { id: performerID } });
            setResults((all) => afterPerformerLink(all, p, performerID));
            setBump((b) => b + 1);
          }
        } catch (e) {
          setEntityError(errorText(e));
        } finally {
          setBusyEntity(null);
        }
      },
      [endpoint, ssvc, send, updatePerformer]
    );
    const createNewStudio = useCallback(
      async (studio, input) => {
        const data = await send("studioCreate", createStudio, input, { studioCreate: { id: "dry-run-studio-" + studio.name } });
        const id = data?.studioCreate?.id;
        if (id === void 0) return void 0;
        setResults((all) => afterStudioCreate(all, studio, id));
        return id;
      },
      [send, createStudio]
    );
    const createStudioFor = useCallback(
      async (l, studio, createParent, parentHas) => {
        const { input, parent } = studioInputs(studio, {}, {}, createParent, parentHas, endpoint, (/* @__PURE__ */ new Date()).toISOString());
        const id = await studioModalSequence(studio, input, parent, {
          /* context.tsx updateExistingStudio: sends the input as given. */
          updateStudio: async (u) => {
            const data = await send("studioUpdate", updateStudio, u, { studioUpdate: { id: u.id } });
            const sid = data?.studioUpdate?.id;
            setResults((all) => afterStudioUpdate(all, u, endpoint, sid));
          },
          createNewStudio
        });
        if (id !== void 0) {
          patch(l.id, (cur) => {
            const st2 = cur.picked;
            if (st2 === void 0) return {};
            const c = cur.choices[st2] || NO_CHOICE;
            return { choices: { ...cur.choices, [st2]: { ...c, studio: void 0 } } };
          });
        }
        return id;
      },
      [endpoint, send, updateStudio, createNewStudio, patch]
    );
    const linkStudio = useCallback(
      async (s, studioID) => {
        if (!s.remote_site_id || !endpoint) return;
        setBusyEntity("s:" + s.remote_site_id + ":link");
        setEntityError(null);
        try {
          const target = await readEntity(ssvc, "studio", studioID, true);
          if (target) {
            const stash_ids = linkStashIds(target, String(s.remote_site_id), endpoint, (/* @__PURE__ */ new Date()).toISOString());
            await send("studioUpdate", updateStudio, { id: studioID, stash_ids }, { studioUpdate: { id: studioID } });
            setResults((all) => afterStudioLink(all, s, studioID));
            setBump((b) => b + 1);
          }
        } catch (e) {
          setEntityError(errorText(e));
        } finally {
          setBusyEntity(null);
        }
      },
      [endpoint, ssvc, send, updateStudio]
    );
    const createTagFor = useCallback(
      async (l, idx, t, tagIDs) => {
        const input = tagCreateInput(t, endpoint);
        const data = await send("tagCreate", createTag, input, { tagCreate: { id: "dry-run-tag-" + t.name } });
        const id = data?.tagCreate?.id;
        if (id === void 0) return;
        setResults((all) => afterTagCreate(all, t, id));
        setChoice(l.id, idx, (c) => ({ ...c, tags: [...tagIDs, id] }));
      },
      [endpoint, send, createTag, setChoice]
    );
    const linkTagFor = useCallback(
      async (l, idx, t, existingId, tagIDs) => {
        const existing = await readEntity(ssvc, "tag", existingId, true);
        if (!existing) return;
        const out = linkTagDialogInputs(t, endpoint, false, t.name, { id: existing.id, aliases: existing.aliases, stash_ids: existing.stash_ids });
        if (!out || !out.update) return;
        await send("tagUpdate", updateTag, out.update, { tagUpdate: { id: existing.id } });
        setResults((all) => afterTagUpdate(all, t, { id: existing.id }));
        const next = tagIDs.indexOf(existing.id) === -1 ? [...tagIDs, existing.id] : tagIDs;
        setChoice(l.id, idx, (c) => ({ ...c, tags: next }));
      },
      [ssvc, endpoint, send, updateTag, setChoice]
    );
    const doSave = useCallback(
      async (l, advance) => {
        const st2 = statesRef.current[l.id] || EMPTY;
        const list22 = resultsRef.current[l.id];
        if (st2.saving || st2.picked === void 0 || !list22 || !list22[st2.picked]) return false;
        const cfg = configRef.current;
        const res2 = resolve(l, list22[st2.picked], st2.choices[st2.picked] || NO_CHOICE, cfg, G);
        patch(l.id, { saving: true, saveError: void 0 });
        try {
          const img = await coverImageData(res2.r, res2.choice.excluded, cfg, fetch, blobToDataUrl);
          const { input, queueFingerprint: queue2 } = sceneSaveInput(
            l,
            res2.r,
            res2.choice.excluded,
            img,
            res2.performerIDs,
            res2.studioID,
            res2.tagIDs,
            endpoint,
            (/* @__PURE__ */ new Date()).toISOString()
          );
          await send("sceneUpdate", updateScene, saveSceneInput(input, cfg), { sceneUpdate: { id: input.id } });
          if (queue2 && endpoint) writeConfig(queueFingerprint(configRef.current, endpoint, input.id));
          setResults((all) => ({ ...all, [l.id]: void 0 }));
          patch(l.id, { saving: false, saved: true, picked: void 0 });
          if (advance) nextOpen(l.id);
          return true;
        } catch (e) {
          patch(l.id, { saving: false, saveError: errorText(e) || "Stash did not save the scene." });
          return false;
        }
      },
      [G, patch, endpoint, send, updateScene, writeConfig, nextOpen]
    );
    const pending = config.fingerprintQueue && config.fingerprintQueue[endpoint] || [];
    const doSubmit = useCallback(async () => {
      const ids = (configRef.current.fingerprintQueue || {})[endpoint] || [];
      const input = { stash_box_endpoint: endpoint, scene_ids: ids };
      if (dryRun()) dryLog("submitStashBoxFingerprints", input);
      else await submitFingerprints({ variables: { input } });
      writeConfig(clearQueue(configRef.current, endpoint));
    }, [endpoint, submitFingerprints, writeConfig]);
    const pick = useCallback(
      (l, i) => {
        const list22 = resultsRef.current[l.id];
        if (!list22 || !list22[i]) return;
        patch(l.id, { picked: i, pickedBy: "hand", saveError: void 0 });
      },
      [patch]
    );
    const skip = useCallback(
      (l) => {
        patch(l.id, { skipped: true });
        nextOpen(l.id);
      },
      [patch, nextOpen]
    );
    const remove = useCallback(
      (l) => {
        patch(l.id, { removed: true });
        nextOpen(l.id);
      },
      [patch, nextOpen]
    );
    useEffect(() => {
      const onKey = (e) => {
        if (dialog) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
        if (typing) {
          if (e.key === "Escape" && t === queryRef.current) {
            t.blur();
            e.preventDefault();
          }
          return;
        }
        if (!active) return;
        const st2 = statesRef.current[active.id] || EMPTY;
        let handled = true;
        if (e.key === "j") step(1);
        else if (e.key === "k") step(-1);
        else if (e.key === "/") {
          const el = queryRef.current;
          if (el) {
            el.focus();
            el.select();
          }
        } else if (e.key === "s" || e.key === "S") skip(active);
        else if (e.key === "f" || e.key === "F") doPrint(active);
        else if (e.key === "Enter") {
          if (st2.picked !== void 0) doSave(active, true);
          else doQuery(active, st2.query ?? defaultQuery(active, configRef.current));
        } else if (/^[1-9]$/.test(e.key)) pick(active, +e.key - 1);
        else handled = false;
        if (handled) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      window.addEventListener("keydown", onKey, true);
      return () => window.removeEventListener("keydown", onKey, true);
    }, [active, dialog, step, skip, doPrint, doSave, doQuery, pick]);
    const total = visible.length;
    const linkedCount = grouped.linked.length;
    const ready = grouped.matched;
    const unsearched = visible.filter((l) => {
      const s = states[l.id] || EMPTY;
      return !isLinked(l, endpoint) && !s.saved && !s.searched;
    }).length;
    const boxOptions = boxes.map((b, i) => /* @__PURE__ */ R.createElement("option", { key: b.endpoint, value: b.endpoint }, b.name || "Stash-Box #" + (i + 1)));
    const pickSource = (value) => {
      if (value.startsWith(SCRAPER_VALUE)) {
        const s = scrapers.find((x) => SCRAPER_VALUE + x.id === value);
        if (s && onUseScraper) onUseScraper(s);
        return;
      }
      onChooseBox(value);
    };
    const header = /* @__PURE__ */ R.createElement("header", { className: "rtg-head" }, /* @__PURE__ */ R.createElement("div", { className: "rtg-head-title" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-title" }, "Match scenes to ", boxName), /* @__PURE__ */ R.createElement("div", { className: "rtg-progress", "aria-label": linkedCount + " of " + total + " linked on this page" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-progress-bar" }, /* @__PURE__ */ R.createElement("i", { style: { width: total ? 100 * linkedCount / total + "%" : "0%" } })), /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, linkedCount, " of ", total, " on this page linked"))), /* @__PURE__ */ R.createElement("div", { className: "rtg-head-actions" }, boxes.length > 1 || scrapers.length ? /* @__PURE__ */ R.createElement("label", { className: "rtg-select" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Match with"), /* @__PURE__ */ R.createElement("select", { value: endpoint, onChange: (e) => pickSource(e.currentTarget.value) }, scrapers.length ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("optgroup", { label: "Stash-boxes" }, boxOptions), /* @__PURE__ */ R.createElement("optgroup", { label: "Scrapers, in Stash's tagger" }, scrapers.map((s) => /* @__PURE__ */ R.createElement("option", { key: s.id, value: SCRAPER_VALUE + s.id }, s.name)))) : boxOptions)) : null, pending.length ? /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "rtg-chip-btn",
        "aria-label": plural(pending.length, "fingerprint", "fingerprints") + " to send",
        onClick: () => setDialog({ kind: "submit" })
      },
      narrow ? pending.length + " to send" : plural(pending.length, "fingerprint", "fingerprints") + " to send"
    ) : null, sweep ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: () => sweepStop.current = true }, sweep.what === "fingerprints" ? "Matching fingerprints" : "Searching " + sweep.done + " of " + sweep.total, ". Stop") : /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-ghost", disabled: !unsearched, onClick: searchAll }, /* @__PURE__ */ R.createElement(SearchGlyph, null), /* @__PURE__ */ R.createElement("span", null, narrow ? "Search all" : "Search all on this page")), ready.length ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-ready", onClick: () => setDialog({ kind: "saveAll" }) }, "Save ", ready.length, " ready") : null, /* @__PURE__ */ R.createElement(
      Menu,
      {
        label: "More",
        glyph: /* @__PURE__ */ R.createElement(MoreGlyph, null),
        items: [
          { label: "Tagger settings", hint: "Query, tags, cover", onSelect: () => setDialog({ kind: "settings" }) },
          {
            label: showRemoved ? "Hide removed scenes" : "Show " + plural(removedCount, "removed scene", "removed scenes"),
            disabled: !removedCount,
            onSelect: () => setShowRemoved(!showRemoved)
          }
        ]
      }
    )), dryRun() ? /* @__PURE__ */ R.createElement("p", { className: "rtg-dry" }, "Dry run: saves are logged to the console and nothing is written.") : null);
    const queue = narrow ? /* @__PURE__ */ R.createElement("nav", { className: "rtg-strip is-scenes", "aria-label": "This page's scenes" }, visible.map((l) => {
      const s = states[l.id] || EMPTY;
      const g = groupOf2(l, s);
      return /* @__PURE__ */ R.createElement(
        "button",
        {
          key: l.id,
          type: "button",
          className: "rtg-strip-item is-" + g + (l.id === activeId ? " is-active" : ""),
          "aria-current": l.id === activeId ? "true" : void 0,
          "aria-label": objectTitle(l) + ", " + stateLine(l, s, g, results[l.id]),
          onClick: () => setActiveId(l.id)
        },
        /* @__PURE__ */ R.createElement(Shot, { l }),
        /* @__PURE__ */ R.createElement("i", { className: "rtg-dot", "aria-hidden": "true" })
      );
    })) : /* @__PURE__ */ R.createElement("nav", { className: "rtg-queue", "aria-label": "This page's scenes" }, ["matched", "candidates", "needs", "linked"].map((g) => {
      const list22 = grouped[g];
      if (!list22.length) return null;
      const folded = g === "linked" && !showLinked;
      return /* @__PURE__ */ R.createElement("section", { key: g, className: "rtg-qgroup is-" + (g === "matched" ? "ready" : g) }, /* @__PURE__ */ R.createElement("h3", { className: "rtg-qhead" }, g === "linked" ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-qfold", "aria-expanded": !folded, onClick: () => setShowLinked(!showLinked) }, /* @__PURE__ */ R.createElement("span", null, GROUP_LABEL[g]), /* @__PURE__ */ R.createElement("span", { className: "rtg-count" }, list22.length), /* @__PURE__ */ R.createElement("span", { className: "rtg-chev" + (folded ? "" : " is-open"), "aria-hidden": "true" })) : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("span", null, GROUP_LABEL[g]), /* @__PURE__ */ R.createElement("span", { className: "rtg-count" }, list22.length))), folded ? null : /* @__PURE__ */ R.createElement("ul", { className: "rtg-qlist" }, list22.map((l) => {
        const s = states[l.id] || EMPTY;
        return /* @__PURE__ */ R.createElement("li", { key: l.id }, /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-qitem is-scene" + (l.id === activeId ? " is-active" : "") + (s.skipped && g !== "linked" ? " is-skipped" : ""),
            "aria-current": l.id === activeId ? "true" : void 0,
            onClick: () => setActiveId(l.id)
          },
          /* @__PURE__ */ R.createElement(Shot, { l }),
          /* @__PURE__ */ R.createElement("span", { className: "rtg-qtext" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-qname" }, objectTitle(l)), /* @__PURE__ */ R.createElement("span", { className: "rtg-qstate" + (s.saveError || s.error ? " is-bad" : "") }, stateLine(l, s, g, results[l.id])))
        ));
      })));
    }), /* @__PURE__ */ R.createElement("dl", { className: "rtg-keys rtg-quiet" }, /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "J"), " ", /* @__PURE__ */ R.createElement("kbd", null, "K")), /* @__PURE__ */ R.createElement("dd", null, "Next, previous"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "F")), /* @__PURE__ */ R.createElement("dd", null, "Match by fingerprint"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "/")), /* @__PURE__ */ R.createElement("dd", null, "Search by title"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "1"), " to ", /* @__PURE__ */ R.createElement("kbd", null, "9")), /* @__PURE__ */ R.createElement("dd", null, "Pick a result"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "Enter")), /* @__PURE__ */ R.createElement("dd", null, "Search, or save the pick"), /* @__PURE__ */ R.createElement("dt", null, /* @__PURE__ */ R.createElement("kbd", null, "S")), /* @__PURE__ */ R.createElement("dd", null, "Skip")));
    const st = active ? states[active.id] || EMPTY : EMPTY;
    const list2 = active ? results[active.id] : void 0;
    const picked = active && list2 && st.picked !== void 0 ? list2[st.picked] : void 0;
    const res = active && picked ? resolve(active, picked, st.choices[st.picked] || NO_CHOICE, config, G) : null;
    return /* @__PURE__ */ R.createElement("div", { className: "refract-tg is-scene" + (narrow ? " is-narrow" : "") }, header, cfgErr ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad", role: "alert" }, "A tagger setting was not saved: ", cfgErr) : null, !visible.length ? /* @__PURE__ */ R.createElement("div", { className: "rtg-empty" }, /* @__PURE__ */ R.createElement("h2", { className: "rtg-empty-title" }, "No scenes on this page"), /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, removedCount ? "Every scene here was removed from the view. Show them again from More." : "Change the filter to bring scenes here.")) : /* @__PURE__ */ R.createElement("div", { className: "rtg-body" }, queue, active ? /* @__PURE__ */ R.createElement("section", { className: "rtg-item", "aria-label": objectTitle(active), key: active.id, ref: itemRef }, /* @__PURE__ */ R.createElement(Subject, { l: active, st, narrow, box, position: visible.indexOf(active) + 1, total: visible.length, onStep: step }), /* @__PURE__ */ R.createElement(
      "form",
      {
        className: "rtg-search is-scene",
        onSubmit: (e) => {
          e.preventDefault();
          doQuery(active, st.query ?? defaultQuery(active, config));
        }
      },
      /* @__PURE__ */ R.createElement("label", { className: "rtg-sr", htmlFor: "rtg-sq" }, "Search ", boxName, " by title"),
      /* @__PURE__ */ R.createElement(
        "input",
        {
          id: "rtg-sq",
          ref: queryRef,
          className: "rtg-input",
          value: st.query ?? defaultQuery(active, config),
          onChange: (e) => patch(active.id, { query: e.currentTarget.value }),
          placeholder: "Title, studio or date to search " + boxName,
          autoComplete: "off",
          spellCheck: false
        }
      ),
      /* @__PURE__ */ R.createElement("button", { type: "submit", className: "rtg-btn", disabled: !!st.searching }, st.searching === "query" ? "Searching" : "Search"),
      /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-print", disabled: !!st.searching, onClick: () => doPrint(active) }, st.searching === "fingerprint" ? "Matching" : narrow ? "Fingerprint" : "Match by fingerprint")
    ), /* @__PURE__ */ R.createElement(Results, { l: active, st, list: list2, boxName, onPick: (i) => pick(active, i) }), res ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement(
      SceneLedger,
      {
        l: active,
        res,
        config,
        narrow,
        boxName,
        remote: picked && picked.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "scenes/" + picked.remote_site_id : void 0,
        onToggle: (key, on) => setChoice(active.id, st.picked, (c) => ({ ...c, excluded: { ...c.excluded, [key]: !on } }))
      }
    ), /* @__PURE__ */ R.createElement("section", { className: "rtg-entities", "aria-label": "Studio and performers" }, /* @__PURE__ */ R.createElement("ul", { className: "rtg-erows" }, res.r.studio ? /* @__PURE__ */ R.createElement(
      EntityRow,
      {
        svc: ssvc,
        kind: "studio",
        scraped: res.r.studio,
        chosen: res.studioID,
        endpoint,
        boxName,
        remoteLink: res.r.studio.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "studios/" + res.r.studio.remote_site_id : void 0,
        bump,
        busy: entityBusy("s:" + res.r.studio.remote_site_id),
        onChoose: (id) => setChoice(active.id, st.picked, (c) => ({ ...c, studio: { id } })),
        onCreate: () => setDialog({ kind: "studio", s: res.r.studio }),
        onLink: () => res.studioID && linkStudio(res.r.studio, res.studioID)
      }
    ) : null, res.performers.map((p, i) => /* @__PURE__ */ R.createElement(
      EntityRow,
      {
        key: (p.remote_site_id || p.name || "") + i,
        svc: ssvc,
        kind: "performer",
        scraped: p,
        chosen: res.performerIDs[i],
        endpoint,
        boxName,
        remoteLink: p.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "performers/" + p.remote_site_id : void 0,
        bump,
        busy: entityBusy("p:" + p.remote_site_id),
        onChoose: (id) => setChoice(active.id, st.picked, (c) => ({ ...c, performers: { ...c.performers, [i]: id ?? null } })),
        onCreate: () => setDialog({ kind: "performer", p, idx: i }),
        onLink: () => res.performerIDs[i] && linkPerformer(p, res.performerIDs[i])
      }
    ))), active.performers.length ? /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-entities-note" }, "Keeps " + active.performers.map((p) => p.name).join(", ") + ": the tagger adds performers and never removes them.") : null, entityError ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, entityError) : null), /* @__PURE__ */ R.createElement(
      TagsPanel,
      {
        svc: ssvc,
        l: active,
        res,
        config,
        boxName,
        onRemove: (id) => setChoice(active.id, st.picked, (c) => ({ ...c, tags: res.tagIDs.filter((x) => x !== id) })),
        onCreate: (t) => createTagFor(active, st.picked, t, res.tagIDs),
        onLink: (t, id) => linkTagFor(active, st.picked, t, id, res.tagIDs)
      }
    )) : null, st.saveError ? /* @__PURE__ */ R.createElement("div", { className: "rtg-bad rtg-panel", role: "alert" }, /* @__PURE__ */ R.createElement("strong", null, "Not saved"), /* @__PURE__ */ R.createElement("div", null, st.saveError)) : null, /* @__PURE__ */ R.createElement("div", { className: "rtg-actions", ref: barRef }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: () => skip(active) }, "Skip"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary is-big", disabled: !res || !!st.saving, onClick: () => doSave(active, true) }, st.saving ? "Saving" : "Save"), narrow ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-next", onClick: () => step(1) }, "Next") : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link rtg-remove", onClick: () => remove(active) }, "Remove from view"), below ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link rtg-hint", onClick: () => scrollToLastRow(itemRef.current) }, plural(below, "more row", "more rows"), " under this bar") : /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet rtg-hint" }, res ? "Enter saves" : "Pick a result to see what saving would change")))) : null), dialog && dialog.kind === "performer" && active ? /* @__PURE__ */ R.createElement(
      CreatePerformerDialog,
      {
        performer: dialog.p,
        boxName,
        onClose: () => setDialog(null),
        onCreate: (img) => createPerformerFor(active, dialog.p, dialog.idx, img)
      }
    ) : null, dialog && dialog.kind === "studio" && active ? /* @__PURE__ */ R.createElement(
      CreateStudioDialog,
      {
        svc: ssvc,
        studio: dialog.s,
        boxName,
        onClose: () => setDialog(null),
        onCreate: (cp, has) => createStudioFor(active, dialog.s, cp, has)
      }
    ) : null, dialog && dialog.kind === "saveAll" ? /* @__PURE__ */ R.createElement(
      SaveReadyDialog,
      {
        items: ready.map((l) => {
          const s = states[l.id] || EMPTY;
          const r = (results[l.id] || [])[s.picked];
          return { l, r, by: s.pickedBy, ev: r ? evidenceOf(r, l) : null };
        }),
        onClose: () => setDialog(null),
        save: (l) => doSave(l, false)
      }
    ) : null, dialog && dialog.kind === "submit" ? /* @__PURE__ */ R.createElement(SubmitDialog, { count: pending.length, boxName, onClose: () => setDialog(null), submit: doSubmit }) : null, dialog && dialog.kind === "settings" ? /* @__PURE__ */ R.createElement(SettingsDialog, { config, G, onClose: () => setDialog(null), save: writeConfig }) : null);
  };
  function stateLine(l, s, g, list2) {
    if (s.saving) return "Saving";
    if (s.saveError) return "Not saved";
    if (s.searching) return s.searching === "fingerprint" ? "Matching fingerprints" : "Searching";
    if (s.saved) return "Saved";
    if (s.removed) return "Removed from view";
    if (g === "matched") return s.pickedBy === "fingerprint" ? "Picked by fingerprint" : "Picked";
    if (s.error) return "StashDB did not answer";
    if (list2 && list2.length) return plural(list2.length, "result", "results");
    if (s.searched) return "No results";
    if (g === "linked") return "Linked";
    if (s.skipped) return "Skipped";
    return "Not searched";
  }
  const Shot = ({ l, big }) => {
    const src = l.paths && l.paths.screenshot;
    return /* @__PURE__ */ R.createElement("span", { className: "rtg-shot" + (big ? " is-big" : ""), "aria-hidden": "true" }, src ? /* @__PURE__ */ R.createElement("img", { src, alt: "", loading: "lazy", decoding: "async" }) : /* @__PURE__ */ R.createElement(EmptyPic, { kind: "scene" }));
  };
  const Subject = ({ l, st, narrow, box, position, total, onStep }) => {
    const file = l.files[0];
    const linked = l.stash_ids.find((s) => s.endpoint === box.endpoint);
    const base = boxBase(box.endpoint);
    const fileName = file ? file.path.replace(/^.*[\\/]/, "") : "";
    const title = objectTitle(l);
    const facts = [
      ["Length", file && file.duration ? clock(file.duration) : ""],
      ["Size", file && file.height ? file.height + "p" : ""],
      ["Studio", l.studio ? l.studio.name : ""],
      ["Date", l.date || ""],
      ["Performers", l.performers.length ? String(l.performers.length) : ""],
      ["Tags", l.tags.length ? String(l.tags.length) : ""]
    ].filter((f) => !!f[1]);
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-subject is-scene" }, /* @__PURE__ */ R.createElement("a", { className: "rtg-shot-link", href: "/scenes/" + l.id, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ R.createElement(Shot, { l, big: true }), /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Open the scene")), /* @__PURE__ */ R.createElement("div", { className: "rtg-subject-text" }, narrow ? /* @__PURE__ */ R.createElement("p", { className: "rtg-pos rtg-quiet" }, position, " of ", total) : null, /* @__PURE__ */ R.createElement("h3", { className: "rtg-name" }, /* @__PURE__ */ R.createElement("a", { href: "/scenes/" + l.id }, title)), fileName && fileName !== title ? /* @__PURE__ */ R.createElement("p", { className: "rtg-file rtg-quiet" }, fileName) : null, facts.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-facts" }, facts.map(([k, v]) => /* @__PURE__ */ R.createElement("span", { key: k, className: "rtg-fact" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-label" }, k), /* @__PURE__ */ R.createElement("span", { className: "rtg-fact-value" }, v)))) : null, linked && !st.saved ? /* @__PURE__ */ R.createElement("p", { className: "rtg-linked" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), /* @__PURE__ */ R.createElement("span", null, "Linked to ", box.name || "the stash-box"), base ? /* @__PURE__ */ R.createElement("a", { className: "rtg-ext", href: base + "scenes/" + linked.stash_id, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Open on ", box.name), /* @__PURE__ */ R.createElement(LinkGlyph, null)) : null) : null, st.saved ? /* @__PURE__ */ R.createElement("p", { className: "rtg-linked is-saved" }, /* @__PURE__ */ R.createElement(CheckGlyph, null), /* @__PURE__ */ R.createElement("span", null, "Saved")) : null), narrow ? /* @__PURE__ */ R.createElement("div", { className: "rtg-steps" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-icon-btn", onClick: () => onStep(-1), "aria-label": "Previous" }, /* @__PURE__ */ R.createElement(ArrowGlyph, { dir: "left" })), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-icon-btn", onClick: () => onStep(1), "aria-label": "Next" }, /* @__PURE__ */ R.createElement(ArrowGlyph, { dir: "right" }))) : null);
  };
  const Results = ({ l, st, list: list2, boxName, onPick }) => {
    if (st.searching && !list2) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, st.searching === "fingerprint" ? "Looking for this file's fingerprints on " + boxName : "Searching " + boxName);
    }
    if (st.error && !list2) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-bad rtg-pad" }, boxName, " did not answer (", st.error, "). Try again, or check the stash-box in Settings.");
    }
    if (!list2) {
      if (st.saved) return null;
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, "Not searched yet. Press ", /* @__PURE__ */ R.createElement("kbd", null, "F"), " to look this file's fingerprints up on ", boxName, ", or ", /* @__PURE__ */ R.createElement("kbd", null, "Enter"), " to search by the title above.");
    }
    if (!list2.length) {
      return /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-pad" }, boxName, " has nothing for this ", st.query !== void 0 ? "search" : "file", ". Try the title, the studio and date, or a performer's name.");
    }
    return /* @__PURE__ */ R.createElement("div", { className: "rtg-cands-wrap" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet rtg-cands-note" }, plural(list2.length, "result", "results"), list2.length > 1 ? ", the closest fingerprints first." : "."), /* @__PURE__ */ R.createElement("ol", { className: "rtg-cands is-scenes", role: "listbox", "aria-label": "Results" }, list2.map((r, i) => {
      const on = st.picked === i;
      const ev = evidenceOf(r, l);
      const where = [r.studio ? r.studio.name : "", r.date || ""].filter(Boolean).join(", ");
      const who = (r.performers || []).map((p) => p.name).filter(Boolean);
      return /* @__PURE__ */ R.createElement("li", { key: (r.remote_site_id || "") + i, className: "rtg-cand is-scene" + (on ? " is-picked" : "") }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-cand-hit", role: "option", "aria-selected": on, onClick: () => onPick(i) }, /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-img is-scene" }, r.image ? /* @__PURE__ */ R.createElement("img", { src: r.image, alt: "", loading: "lazy", decoding: "async" }) : null), /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-body" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-name" }, r.title || "Untitled"), where ? /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-dis" }, where) : null, who.length ? /* @__PURE__ */ R.createElement("span", { className: "rtg-cand-who" }, who.join(", ")) : null, /* @__PURE__ */ R.createElement(Meter, { ev })), i < 9 ? /* @__PURE__ */ R.createElement("kbd", { className: "rtg-key", "aria-hidden": "true" }, i + 1) : null, on ? /* @__PURE__ */ R.createElement("span", { className: "rtg-picked" }, st.pickedBy === "fingerprint" ? "Picked by fingerprint" : "Picked") : null));
    })));
  };
  const STATUS_WORD = { same: "Same", new: "New", differs: "Changes", yours: "Kept" };
  const SceneLedger = ({ l, res, config, narrow, boxName, remote, onToggle }) => {
    const [all, setAll] = useState(false);
    const r = res.r;
    const ex = res.choice.excluded;
    const t = (v) => v === null || v === void 0 || v === "" ? [] : [String(v)];
    const urlsTheirs = Array.from(new Set((l.urls || []).concat(r.urls || [])));
    const rows = [
      { key: "title", label: "Title", shape: "text", excl: ["title"], yours: t(l.title), theirs: t(r.title), toggle: true },
      { key: "date", label: "Date", shape: "text", excl: ["date"], yours: t(l.date), theirs: t(r.date), toggle: true },
      { key: "code", label: "Studio code", shape: "text", excl: ["code"], yours: t(l.code), theirs: t(r.code), toggle: true },
      { key: "director", label: "Director", shape: "text", excl: ["director"], yours: t(l.director), theirs: t(r.director), toggle: true },
      { key: "url", label: "Links", shape: "list", excl: ["url"], yours: l.urls || [], theirs: r.urls ? urlsTheirs : [], toggle: true },
      { key: "details", label: "Details", shape: "long", excl: ["details"], yours: t(l.details), theirs: t(r.details), toggle: true },
      {
        key: "cover_image",
        label: "Cover",
        shape: "image",
        excl: ["cover_image"],
        yours: l.paths && l.paths.screenshot ? [l.paths.screenshot] : [],
        theirs: t(r.image),
        toggle: config.setCoverImage,
        lock: config.setCoverImage ? void 0 : "The tagger's settings leave covers alone."
      },
      {
        key: "stash_ids",
        label: boxName + " link",
        shape: "text",
        excl: ["stash_ids"],
        yours: t((l.stash_ids.find((s) => s.endpoint && r.remote_site_id && s.stash_id === r.remote_site_id) || {}).stash_id),
        theirs: t(r.remote_site_id),
        toggle: true
      }
    ];
    const withStatus = rows.map((x) => ({ r: x, s: rowStatus(x) })).filter((x) => x.s !== null);
    const isOn = (x) => !x.lock && !x.excl.some((k) => ex[k]);
    const writes = withStatus.filter((x) => (x.s === "new" || x.s === "differs") && isOn(x.r)).length;
    const shown = narrow && !all ? withStatus.filter((x) => x.s === "new" || x.s === "differs") : withStatus;
    const hidden = withStatus.length - shown.length;
    return /* @__PURE__ */ R.createElement("section", { className: "rtg-ledger", "aria-label": "What saving changes" }, /* @__PURE__ */ R.createElement("header", { className: "rtg-ledger-head" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-ledger-sum" }, "Links this scene to " + boxName + "'s " + (r.title ? r.title : "record"), remote ? /* @__PURE__ */ R.createElement("a", { className: "rtg-ext", href: remote, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-sr" }, "Open on ", boxName), /* @__PURE__ */ R.createElement(LinkGlyph, null)) : null, /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, ": ", writes ? plural(writes, "field written", "fields written") : "no field changes", ".")), !narrow ? /* @__PURE__ */ R.createElement("div", { className: "rtg-ledger-cols", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("span", null), /* @__PURE__ */ R.createElement("span", null, "Yours"), /* @__PURE__ */ R.createElement("span", null, boxName)) : null), /* @__PURE__ */ R.createElement("ul", { className: "rtg-rows" }, shown.map(({ r: row, s }) => {
      const on = isOn(row);
      const canToggle = row.toggle && !row.lock && (s === "new" || s === "differs");
      return /* @__PURE__ */ R.createElement("li", { key: row.key, className: "rtg-row is-" + s + (on ? "" : " is-off") + " is-" + row.shape }, /* @__PURE__ */ R.createElement("div", { className: "rtg-row-field" }, canToggle ? /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: on, onChange: (e) => onToggle(row.key, e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", { className: "rtg-row-label" }, row.label)) : /* @__PURE__ */ R.createElement("span", { className: "rtg-row-label is-plain" }, row.label), /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-" + s }, row.lock ? "Left alone" : on || !canToggle ? STATUS_WORD[s] : "Left alone")), /* @__PURE__ */ R.createElement(Cell, { r: row, side: "yours", s, on: on && row.key !== "url", boxName }), /* @__PURE__ */ R.createElement(Cell, { r: row, side: "theirs", s, on, boxName }), row.lock ? /* @__PURE__ */ R.createElement("p", { className: "rtg-row-note rtg-quiet" }, row.lock) : null, row.key === "url" && on && s === "differs" ? /* @__PURE__ */ R.createElement("p", { className: "rtg-row-note rtg-quiet" }, "Yours stay; the record's are added.") : null);
    })), narrow && (hidden > 0 || all) ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link rtg-allrows", onClick: () => setAll(!all) }, all ? "Show only what changes" : "Show all " + withStatus.length + " fields") : null);
  };
  const TagsPanel = ({ svc, l, res, config, boxName, onRemove, onCreate, onLink }) => {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(null);
    const [linking, setLinking] = useState(null);
    const [err, setErr] = useState(null);
    if (!config.setTags) {
      return /* @__PURE__ */ R.createElement("section", { className: "rtg-tags" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "Tags are left alone: the tagger's settings do not set them."));
    }
    const mine = new Set(l.tags.map((t) => t.id));
    const names2 = {};
    l.tags.forEach((t) => names2[t.id] = t.name);
    (res.r.tags || []).forEach((t) => {
      if (t.stored_id) names2[t.stored_id] = t.name;
    });
    const after = new Set(res.tagIDs);
    const added = res.tagIDs.filter((id) => !mine.has(id));
    const kept = res.tagIDs.filter((id) => mine.has(id));
    const dropped = l.tags.filter((t) => !after.has(t.id));
    const missing = (res.r.tags || []).filter((t) => !t.stored_id);
    const run = async (key, f) => {
      setBusy(key);
      setErr(null);
      try {
        await f();
      } catch (e) {
        setErr(errorText(e));
      } finally {
        setBusy(null);
      }
    };
    const line = [
      added.length ? "+" + added.length + " new" : "",
      kept.length ? kept.length + " already on the scene" : "",
      dropped.length ? dropped.length + " removed" : "",
      missing.length ? missing.length + " not in your library" : ""
    ].filter(Boolean).join(", ");
    return /* @__PURE__ */ R.createElement("section", { className: "rtg-tags", "aria-label": "Tags" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-tags-head", "aria-expanded": open, onClick: () => setOpen(!open) }, /* @__PURE__ */ R.createElement("span", { className: "rtg-row-label" }, "Tags"), /* @__PURE__ */ R.createElement("span", { className: "rtg-tags-line" }, line || "No tags"), /* @__PURE__ */ R.createElement("span", { className: "rtg-chev" + (open ? " is-open" : ""), "aria-hidden": "true" })), config.tagOperation === "overwrite" && dropped.length ? /* @__PURE__ */ R.createElement("p", { className: "rtg-row-note rtg-bad" }, "The tagger is set to replace tags, so ", dropped.map((t) => t.name).join(", "), " would come off this scene.") : null, open ? /* @__PURE__ */ R.createElement("div", { className: "rtg-tags-body" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-chips" }, res.tagIDs.map((id) => /* @__PURE__ */ R.createElement("span", { key: id, className: "rtg-chip" + (mine.has(id) ? "" : " is-added") }, names2[id] || "Tag " + id, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-chip-x", "aria-label": "Leave " + (names2[id] || id) + " off", onClick: () => onRemove(id) }, /* @__PURE__ */ R.createElement("span", { "aria-hidden": "true" }, "x")))), dropped.map((t) => /* @__PURE__ */ R.createElement("span", { key: t.id, className: "rtg-chip is-gone" }, t.name))), missing.length ? /* @__PURE__ */ R.createElement("div", { className: "rtg-missing" }, /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, boxName, " has ", plural(missing.length, "tag", "tags"), " your library lacks. Create one, or link it to one of yours."), /* @__PURE__ */ R.createElement("ul", { className: "rtg-missing-list" }, missing.map((t) => /* @__PURE__ */ R.createElement("li", { key: t.name }, /* @__PURE__ */ R.createElement("span", null, t.name), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-small", disabled: !!busy, onClick: () => run("c:" + t.name, () => onCreate(t)) }, busy === "c:" + t.name ? "Creating" : "Create"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-link", onClick: () => setLinking(t) }, "Link to one of yours")))), missing.length > 1 ? /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "rtg-btn is-small",
        disabled: !!busy,
        onClick: () => run("all", async () => {
          for (const t of missing) await onCreate(t);
        })
      },
      busy === "all" ? "Creating" : "Create all " + missing.length
    ) : null, linking ? /* @__PURE__ */ R.createElement("div", { className: "rtg-linking" }, /* @__PURE__ */ R.createElement("p", null, "Link ", linking.name, " to one of your tags: it becomes an alias of yours", linking.remote_site_id ? " and yours is linked to " + boxName : "", "."), /* @__PURE__ */ R.createElement(
      LocalPicker,
      {
        svc,
        kind: "tag",
        initial: linking.name,
        onPick: (e) => {
          const t = linking;
          setLinking(null);
          run("l:" + t.name, () => onLink(t, e.id));
        },
        onCancel: () => setLinking(null)
      }
    )) : null) : null, err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null) : null);
  };
  const SaveReadyDialog = ({ items, onClose, save }) => {
    const [off, setOff] = useState({});
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState({});
    const [finished, setFinished] = useState(false);
    const chosen = items.filter((x) => !off[x.l.id]);
    const ok = Object.values(done).filter((v) => v === true).length;
    const bad = Object.values(done).filter((v) => v === false).length;
    const run = async () => {
      setBusy(true);
      for (const x of chosen) {
        const r = await save(x.l);
        setDone((d) => ({ ...d, [x.l.id]: r }));
      }
      setBusy(false);
      setFinished(true);
    };
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: finished ? "Saved" : "Save " + plural(chosen.length, "scene", "scenes"),
        onClose,
        busy,
        wide: true,
        actions: finished ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: onClose }, "Done") : /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn is-primary", onClick: run, disabled: busy || !chosen.length }, busy ? "Saving " + (ok + bad + 1) + " of " + chosen.length : "Save " + chosen.length))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, finished ? plural(ok, "scene saved", "scenes saved") + (bad ? ", " + bad + " not saved. The desk shows why on each one." : ".") : "A scene is picked by fingerprint when the record has the same file hash, or a perceptual hash within 8 bits of the file's (Stash's own threshold) and a length within 5 seconds. Each saves exactly what its ledger shows. Untick any you have not checked."),
      /* @__PURE__ */ R.createElement("ul", { className: "rtg-savelist" }, items.map(({ l, r, by, ev }) => {
        const res = done[l.id];
        return /* @__PURE__ */ R.createElement("li", { key: l.id, className: "rtg-saverow" + (off[l.id] ? " is-off" : "") }, /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement(
          "input",
          {
            type: "checkbox",
            checked: !off[l.id],
            disabled: busy || finished,
            onChange: (e) => {
              const v = e.currentTarget.checked;
              setOff((o) => ({ ...o, [l.id]: !v }));
            }
          }
        ), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", { className: "rtg-saverow-text has-meter" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-saverow-line" }, /* @__PURE__ */ R.createElement("span", { className: "rtg-saverow-name" }, objectTitle(l)), /* @__PURE__ */ R.createElement("span", { className: "rtg-quiet" }, " as " + (r ? r.title || "an untitled record" : "?")), /* @__PURE__ */ R.createElement("span", { className: "rtg-tag" }, by === "fingerprint" ? "Picked by fingerprint" : "Picked by hand")), ev ? /* @__PURE__ */ R.createElement(Meter, { ev, compact: true }) : /* @__PURE__ */ R.createElement("span", null))), res === true ? /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-same" }, "Saved") : null, res === false ? /* @__PURE__ */ R.createElement("span", { className: "rtg-status is-bad" }, "Not saved") : null);
      }))
    );
  };
  const SubmitDialog = ({ count, boxName, onClose, submit }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState(null);
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Send " + plural(count, "fingerprint", "fingerprints"),
        onClose,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Not now"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-btn is-primary",
            disabled: busy,
            onClick: async () => {
              setBusy(true);
              setErr(null);
              try {
                await submit();
                onClose();
              } catch (e) {
                setErr(errorText(e));
              } finally {
                setBusy(false);
              }
            }
          },
          busy ? "Sending" : "Send to " + boxName
        ))
      },
      /* @__PURE__ */ R.createElement("p", null, "Sends the fingerprints of the ", plural(count, "scene", "scenes"), " you saved to ", boxName, ", with the record each was linked to. Others with the same files then find these records by fingerprint."),
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad" }, err) : null
    );
  };
  const SettingsDialog = ({ config, G, onClose, save }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [c, setC] = useState({ ...config });
    const [black, setBlack] = useState((config.blacklist || []).join("\n"));
    const genders = [
      [G.Female, "Female"],
      [G.Male, "Male"],
      [G.TransgenderFemale, "Transgender female"],
      [G.TransgenderMale, "Transgender male"],
      [G.Intersex, "Intersex"],
      [G.NonBinary, "Non-binary"]
    ];
    const allG = genders.map((g) => g[0]);
    const chosen = c.performerGenders || allG;
    const tick = (on, label, set) => /* @__PURE__ */ R.createElement("label", { className: "rtg-tick" }, /* @__PURE__ */ R.createElement("input", { type: "checkbox", checked: on, onChange: (e) => set(e.currentTarget.checked) }), /* @__PURE__ */ R.createElement("span", { className: "rtg-tick-box", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement(CheckGlyph, null)), /* @__PURE__ */ R.createElement("span", null, label));
    return /* @__PURE__ */ R.createElement(
      Dialog,
      {
        title: "Tagger settings",
        onClose,
        wide: true,
        busy,
        actions: /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "rtg-btn", onClick: onClose, disabled: busy }, "Cancel"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "rtg-btn is-primary",
            disabled: busy,
            onClick: async () => {
              setBusy(true);
              setErr("");
              const why = await save({
                ...c,
                blacklist: black.split("\n").map((x) => x.trim()).filter(Boolean)
              });
              if (!why) {
                onClose();
                return;
              }
              setErr(why);
              setBusy(false);
            }
          },
          busy ? "Saving" : "Save settings"
        ))
      },
      /* @__PURE__ */ R.createElement("p", { className: "rtg-quiet" }, "These are Stash's own scene tagger settings; its tagger reads the same ones."),
      /* @__PURE__ */ R.createElement("div", { className: "rtg-fieldgrid" }, /* @__PURE__ */ R.createElement("label", { className: "rtg-field" }, /* @__PURE__ */ R.createElement("span", null, "Search by"), /* @__PURE__ */ R.createElement("select", { value: c.mode, onChange: (e) => setC({ ...c, mode: e.currentTarget.value }) }, /* @__PURE__ */ R.createElement("option", { value: "auto" }, "Date and studio when the scene has them, else the file name"), /* @__PURE__ */ R.createElement("option", { value: "filename" }, "File name"), /* @__PURE__ */ R.createElement("option", { value: "dir" }, "Folder name"), /* @__PURE__ */ R.createElement("option", { value: "path" }, "Whole path"), /* @__PURE__ */ R.createElement("option", { value: "metadata" }, "Date, studio, performers and title"))), /* @__PURE__ */ R.createElement("label", { className: "rtg-field" }, /* @__PURE__ */ R.createElement("span", null, "Tags"), /* @__PURE__ */ R.createElement("select", { value: c.tagOperation, onChange: (e) => setC({ ...c, tagOperation: e.currentTarget.value }) }, /* @__PURE__ */ R.createElement("option", { value: "merge" }, "Add the record's tags to yours"), /* @__PURE__ */ R.createElement("option", { value: "overwrite" }, "Replace yours with the record's")))),
      tick(c.setTags, "Set tags", (v) => setC({ ...c, setTags: v })),
      tick(c.setCoverImage, "Set the cover from the record", (v) => setC({ ...c, setCoverImage: v })),
      tick(!!c.markSceneAsOrganizedOnSave, "Mark scenes organized when saved", (v) => setC({ ...c, markSceneAsOrganizedOnSave: v })),
      /* @__PURE__ */ R.createElement("fieldset", { className: "rtg-genders" }, /* @__PURE__ */ R.createElement("legend", null, "Performers to match"), genders.map(
        ([v, label]) => tick(
          chosen.includes(v),
          label,
          (on) => setC({ ...c, performerGenders: on ? Array.from(new Set(chosen.concat([v]))) : chosen.filter((x) => x !== v) })
        )
      )),
      /* @__PURE__ */ R.createElement("label", { className: "rtg-field" }, /* @__PURE__ */ R.createElement("span", null, "Words left out of the search, one pattern per line"), /* @__PURE__ */ R.createElement("textarea", { className: "rtg-input", rows: 5, value: black, onChange: (e) => setBlack(e.currentTarget.value), spellCheck: false })),
      err ? /* @__PURE__ */ R.createElement("p", { className: "rtg-bad", role: "alert" }, "Not saved: ", err) : null
    );
  };
  function blobToDataUrl(b) {
    return new Promise((resolve2, reject) => {
      const r = new FileReader();
      r.onload = () => resolve2(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(b);
    });
  }
  const TAGGER = 3;
  const POINTS = [
    { point: "PerformerList", kind: "performer", items: "performers" },
    { point: "StudioList", kind: "studio", items: "studios" },
    { point: "TagList", kind: "tag", items: "tags" },
    { point: "SceneList", kind: "scene", items: "scenes" }
  ];
  const OWNED_BODY_CLASS = "refract-owned-tagger";
  const NativeList = ({ next, args }) => /* @__PURE__ */ R.createElement(R.Fragment, null, next(...args));
  const TaggerHost = ({
    kind,
    items,
    next,
    args,
    onUseScraper
  }) => {
    const [tripped, setTripped] = useState(false);
    const svc = services();
    useEffect(() => {
      if (tripped) return void 0;
      announceOnce(kind + " tagger drawn by Refract");
      document.body.classList.add(OWNED_BODY_CLASS);
      return () => document.body.classList.remove(OWNED_BODY_CLASS);
    }, [kind, tripped]);
    if (!svc || tripped) return /* @__PURE__ */ R.createElement(NativeList, { next, args });
    return /* @__PURE__ */ R.createElement(RefractErrorBoundary, { fallback: /* @__PURE__ */ R.createElement(NativeList, { next, args }), onTrip: () => setTripped(true) }, kind === "scene" ? /* @__PURE__ */ R.createElement(SceneDesk, { items, svc, ssvc: sceneServices(), onUseScraper }) : /* @__PURE__ */ R.createElement(Desk, { kind, items, svc }));
  };
  const toStashTagger = (s) => handOff(s);
  const SceneDoor = ({ native, items, next, args }) => {
    const scraper = useHandOff();
    if (scraper) {
      return /* @__PURE__ */ R.createElement(
        StashTaggerHandoff,
        {
          pick: scraper,
          onBack: (box) => {
            if (box) storeSceneBox(box);
            handOff(null);
          }
        },
        native
      );
    }
    return /* @__PURE__ */ R.createElement(TaggerHost, { kind: "scene", items, next, args, onUseScraper: toStashTagger });
  };
  let registered = false;
  let watching = false;
  function register() {
    if (registered) return;
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
      window.setTimeout(register, 100);
      return;
    }
    if (!ownTaggerEnabled()) {
      if (!watching && api.Event && typeof api.Event.addEventListener === "function") {
        watching = true;
        api.Event.addEventListener("stash:location", () => {
          if (!registered && ownTaggerEnabled()) register();
        });
      }
      return;
    }
    registered = true;
    const patch = api.patch;
    POINTS.forEach(({ point, kind, items }) => {
      try {
        patch.instead(point, markLink(function(...args) {
          const next = args.pop();
          const props = args[0] || {};
          const filter = props.filter;
          if (!filter || filter.displayMode !== TAGGER || !ownTaggerEnabled()) {
            if (kind === "scene") dropHandOff();
            return next.apply(this, args);
          }
          if (!services()) {
            warnOnce("Stash's tagger stays: this Stash lacks " + missingServices().join(", "));
            return next.apply(this, args);
          }
          const list2 = props[items];
          if (kind === "scene") {
            const native = next.apply(this, args);
            const ssvc = sceneServices();
            if (!ssvc) {
              warnOnce("Stash's scene tagger stays: this Stash lacks " + missingSceneServices().join(", "));
              return native;
            }
            return /* @__PURE__ */ R.createElement(
              SceneDoor,
              {
                key: "refract-tagger-scene",
                native,
                items: Array.isArray(list2) ? list2 : [],
                next,
                args
              }
            );
          }
          return /* @__PURE__ */ R.createElement(
            TaggerHost,
            {
              key: "refract-tagger-" + kind,
              kind,
              items: Array.isArray(list2) ? list2 : [],
              next,
              args
            }
          );
        }));
      } catch (e) {
        warnOnce("could not patch " + point + "; Stash's tagger stays", e);
        return;
      }
      if (typeof patch.after === "function") {
        try {
          patch.after(point, keepLinkPlace);
        } catch (e) {
          warnOnce("could not keep " + point + "'s place behind another plugin", e);
        }
      }
    });
  }
  register();
  exports.OWNED_BODY_CLASS = OWNED_BODY_CLASS;
  Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
  return exports;
}({});
