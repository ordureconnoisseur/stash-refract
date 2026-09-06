(function() {
  "use strict";
  const host = window;
  const React = host.PluginApi && host.PluginApi.React;
  if (!React) {
    throw new Error("refract-pages: PluginApi.React is not available");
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
  const useLayoutEffect = R.useLayoutEffect;
  R.useMemo;
  const useCallback = R.useCallback;
  const useRef = R.useRef;
  R.useContext;
  R.useReducer;
  R.isValidElement;
  R.Children;
  function pluginApi() {
    return window.PluginApi;
  }
  function stashComponent(name) {
    const api = pluginApi();
    const reg = api && api.components;
    if (!reg) return void 0;
    return reg[name];
  }
  function haveComponents(names) {
    for (const n of names) {
      if (!stashComponent(n)) return false;
    }
    return true;
  }
  function mousetrap() {
    const api = pluginApi();
    return api && api.libraries && api.libraries.Mousetrap || void 0;
  }
  const announced = {};
  function announceOnce(what) {
    if (announced[what]) return;
    announced[what] = true;
    try {
      console.info("[refract-pages] " + what);
    } catch (e) {
    }
  }
  function warnOnce(what, err) {
    if (announced["warn:" + what]) return;
    announced["warn:" + what] = true;
    try {
      console.warn("[refract-pages] " + what, err);
    } catch (e) {
    }
  }
  function stashService() {
    const api = pluginApi();
    return api && api.utils && api.utils.StashService || {};
  }
  const performerUpdateHook = stashService().usePerformerUpdate;
  const noopTuple = [
    () => Promise.reject(new Error("refract-pages: mutation unavailable")),
    void 0
  ];
  const performerDestroyHook = stashService().usePerformerDestroy;
  const canUpdatePerformer = !!performerUpdateHook;
  const canDestroyPerformer = !!performerDestroyHook;
  function usePerformerUpdate() {
    if (!performerUpdateHook) return noopTuple;
    return performerUpdateHook();
  }
  function usePerformerDestroy() {
    if (!performerDestroyHook) {
      return noopTuple;
    }
    return performerDestroyHook();
  }
  const routerLibrary = (() => {
    const api = pluginApi();
    return api && api.libraries && api.libraries.ReactRouterDOM;
  })();
  const useRouterHistory = routerLibrary && routerLibrary.useHistory;
  function useHistory() {
    if (useRouterHistory) return useRouterHistory();
    return {
      push: (to) => {
        window.location.href = to;
      },
      replace: (to) => {
        window.location.replace(to);
      }
    };
  }
  const ActionBar = ({ performer, onEdit, onHandOver }) => {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const svc = stashService();
    const AlertModal = stashComponent("AlertModal");
    const autoTag = useCallback(() => {
      const fn = svc.mutateMetadataAutoTag;
      if (!fn) return;
      setBusy(true);
      fn({ performers: [performer.id] }).catch((e) => warnOnce("could not start auto tagging", e)).then(() => setBusy(false));
    }, [svc, performer.id]);
    const [destroyPerformer] = usePerformerDestroy();
    const history = useHistory();
    const confirmDelete = useCallback(() => {
      setConfirming(false);
      if (!canDestroyPerformer) return;
      destroyPerformer({ variables: { id: performer.id } }).then(() => history.push("/performers")).catch((e) => warnOnce("could not delete performer", e));
    }, [destroyPerformer, history, performer.id]);
    return /* @__PURE__ */ R.createElement("div", { className: "refract-pr-action-row" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-primary refract-pr-edit", onClick: onEdit }, "Edit"), /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "btn btn-secondary",
        onClick: autoTag,
        disabled: busy || !svc.mutateMetadataAutoTag || !!performer.ignore_auto_tag,
        title: performer.ignore_auto_tag ? "Auto tagging is switched off for this performer" : void 0
      },
      "Auto tag"
    ), /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-secondary", onClick: onHandOver }, "More actions"), /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "btn refract-pr-delete",
        onClick: () => setConfirming(true),
        disabled: !canDestroyPerformer
      },
      "Delete"
    ), AlertModal ? /* @__PURE__ */ R.createElement(
      AlertModal,
      {
        show: confirming,
        text: "Delete " + performer.name + "?",
        confirmVariant: "danger",
        confirmButtonText: "Delete",
        onConfirm: confirmDelete,
        onCancel: () => setConfirming(false)
      }
    ) : null);
  };
  const AliasChips = ({ aliases }) => {
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const listRef = useRef(null);
    useLayoutEffect(() => {
      const el = listRef.current;
      if (!el) return void 0;
      const measure = () => {
        setClipped(el.scrollHeight - el.clientHeight > 1);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return void 0;
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }, [aliases, open]);
    if (!aliases.length) return null;
    return /* @__PURE__ */ R.createElement("div", { className: "refract-pr-alias" + (open ? " is-open" : "") }, /* @__PURE__ */ R.createElement("div", { className: "refract-pr-alias-list", ref: listRef }, aliases.map((a) => /* @__PURE__ */ R.createElement("span", { className: "refract-pr-alias-chip", key: a }, a))), (clipped || open) && /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "refract-pr-alias-more",
        onClick: () => setOpen(!open)
      },
      open ? "fewer" : "all " + aliases.length
    ));
  };
  const HeartIcon = () => /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 512 512", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ R.createElement("path", { d: "M225.8 468.2l-2.5-2.3L48.1 303.2C17.4 274.7 0 234.7 0 192.8l0-3.3c0-70.4 50-130.8 119.2-144 39.1-7.4 79.4 .9 109.4 22.8c12.2 8.9 19.4 18.2 27.4 28.5 8-10.3 15.3-19.6 27.4-28.5 30-21.9 70.3-30.2 109.4-22.8C462 53.5 512 113.9 512 184.3l0 3.5c0 41.9-17.4 81.9-48.1 110.4L289.6 466c-.8 .8-1.7 1.5-2.5 2.3-9.5 8.8-22 13.7-35 13.7s-25.5-4.9-35-13.7z" }));
  const FavouriteButton = ({ id, favourite }) => {
    const [updatePerformer] = usePerformerUpdate();
    const toggle = useCallback(() => {
      if (!canUpdatePerformer) return;
      updatePerformer({ variables: { input: { id, favorite: !favourite } } }).catch(
        (e) => warnOnce("could not set favourite", e)
      );
    }, [id, favourite, updatePerformer]);
    return /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "refract-pr-icon-btn refract-pr-favourite" + (favourite ? " is-on" : ""),
        onClick: toggle,
        disabled: !canUpdatePerformer,
        "aria-pressed": favourite,
        title: favourite ? "Remove from favourites" : "Add to favourites"
      },
      /* @__PURE__ */ R.createElement(HeartIcon, null)
    );
  };
  const PageCard = ({ performer }) => {
    const slotRef = useRef(null);
    const [width, setWidth] = useState(void 0);
    useEffect(() => {
      const el = slotRef.current;
      if (!el) return void 0;
      const measure = () => {
        const w = Math.round(el.getBoundingClientRect().width);
        if (w > 0) setWidth((prev) => prev === w ? prev : w);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return void 0;
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);
    const Card = stashComponent(
      "PerformerCard"
    );
    return /* @__PURE__ */ R.createElement("div", { className: "refract-pr-card", ref: slotRef }, Card ? /* @__PURE__ */ R.createElement(Card, { performer, cardWidth: width }) : null);
  };
  const Band = ({ performer, actions, children }) => {
    const ExternalLinkButtons = stashComponent("ExternalLinkButtons");
    const shot = performer.image_path;
    const aliases = (performer.alias_list || []).filter(Boolean);
    return /* @__PURE__ */ R.createElement("div", { className: "refract-pr-band" }, /* @__PURE__ */ R.createElement(
      "div",
      {
        className: "refract-pr-fill",
        "data-shot": shot ? "1" : void 0,
        style: shot ? {
          "--refract-pr-shot": 'url("' + shot + '")'
        } : void 0,
        "aria-hidden": "true"
      },
      /* @__PURE__ */ R.createElement("div", { className: "refract-pr-blur" }),
      /* @__PURE__ */ R.createElement("div", { className: "refract-pr-veil" })
    ), /* @__PURE__ */ R.createElement(PageCard, { performer }), /* @__PURE__ */ R.createElement("div", { className: "refract-pr-head" }, /* @__PURE__ */ R.createElement("h2", { className: "refract-pr-title" }, /* @__PURE__ */ R.createElement("span", { className: "refract-pr-name" }, performer.name), performer.disambiguation ? /* @__PURE__ */ R.createElement("span", { className: "refract-pr-disambiguation" }, performer.disambiguation) : null, /* @__PURE__ */ R.createElement("span", { className: "refract-pr-name-icons" }, /* @__PURE__ */ R.createElement(
      FavouriteButton,
      {
        id: performer.id,
        favourite: !!performer.favorite
      }
    ), ExternalLinkButtons ? /* @__PURE__ */ R.createElement(ExternalLinkButtons, { urls: performer.urls || void 0 }) : null)), actions ? /* @__PURE__ */ R.createElement("div", { className: "refract-pr-actions" }, actions) : null, /* @__PURE__ */ R.createElement(AliasChips, { aliases }), children));
  };
  class RefractErrorBoundary extends R.Component {
    constructor(props) {
      super(props);
      this.state = { tripped: false };
    }
    static getDerivedStateFromError() {
      return { tripped: true };
    }
    componentDidCatch(error) {
      warnOnce("owned page threw, handing back to Stash's page", error);
      if (this.props.onTrip) {
        try {
          this.props.onTrip();
        } catch (e) {
        }
      }
    }
    render() {
      if (this.state.tripped) return this.props.fallback;
      return this.props.children;
    }
  }
  const OWN_PERFORMER_PAGE_KEY = "refract.ownPerformerPage";
  function readSetting(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  function settingIsOn(key) {
    return readSetting(key) === "1";
  }
  function ownPerformerPageEnabled() {
    return settingIsOn(OWN_PERFORMER_PAGE_KEY);
  }
  const REQUIRED_COMPONENTS = [
    "PerformerCard",
    "RatingSystem",
    "CustomFields",
    "TagLink",
    "TabTitleCounter",
    "ExternalLinkButtons",
    "PerformerScenesPanel",
    "PerformerGalleriesPanel",
    "PerformerImagesPanel",
    "PerformerGroupsPanel",
    "PerformerAppearsWithPanel"
  ];
  const OWNED_BODY_CLASS = "refract-owned-performer";
  function setBodyClass(on) {
    try {
      if (!document.body) return;
      document.body.classList.toggle(OWNED_BODY_CLASS, on);
    } catch (e) {
    }
  }
  const PerformerRoute = (props) => {
    const { performer, tabKey, next: Next } = props;
    const [mode, setMode] = useState("view");
    const [handedBack, setHandedBack] = useState(false);
    const enabled = ownPerformerPageEnabled();
    const capable = haveComponents(REQUIRED_COMPONENTS);
    const owning = enabled && capable && !handedBack && mode === "view";
    useEffect(() => {
      if (!owning) return void 0;
      announceOnce("owns /performers/" + performer.id);
      setBodyClass(true);
      return () => setBodyClass(false);
    }, [owning, performer.id]);
    useEffect(() => {
      if (mode !== "edit") return;
      const mt = mousetrap();
      if (!mt) return;
      try {
        mt.trigger("e");
      } catch (e) {
      }
    }, [mode]);
    const startEdit = useCallback(() => setMode("edit"), []);
    const handOver = useCallback(() => setMode("stash"), []);
    useEffect(() => {
      if (!owning) return void 0;
      const mt = mousetrap();
      if (!mt) return void 0;
      mt.bind("e", startEdit);
      return () => {
        try {
          mt.unbind("e");
        } catch (e) {
        }
      };
    }, [owning, startEdit]);
    const fallback = /* @__PURE__ */ R.createElement(Next, { performer, tabKey });
    if (!owning) return fallback;
    return /* @__PURE__ */ R.createElement(RefractErrorBoundary, { fallback, onTrip: () => setHandedBack(true) }, /* @__PURE__ */ R.createElement(
      PerformerView,
      {
        performer,
        tabKey,
        onEdit: startEdit,
        onHandOver: handOver
      }
    ));
  };
  const PerformerView = ({ performer, onEdit, onHandOver }) => {
    useEffect(() => {
      const was = document.title;
      document.title = performer.name;
      return () => {
        document.title = was;
      };
    }, [performer.name]);
    return /* @__PURE__ */ R.createElement("div", { id: "performer-page", className: "refract-pr" }, /* @__PURE__ */ R.createElement(
      Band,
      {
        performer,
        actions: /* @__PURE__ */ R.createElement(
          ActionBar,
          {
            performer,
            onEdit,
            onHandOver
          }
        )
      }
    ));
  };
  function register() {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
      window.setTimeout(register, 100);
      return;
    }
    try {
      api.patch.instead("PerformerPage", function(...args) {
        const next = args.pop();
        const props = args[0];
        if (!props || !props.performer) {
          return R.createElement(next, props);
        }
        return R.createElement(PerformerRoute, {
          performer: props.performer,
          tabKey: props.tabKey,
          next
        });
      });
    } catch (e) {
      warnOnce("could not patch PerformerPage", e);
    }
  }
  register();
})();
