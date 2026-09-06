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
  R.useLayoutEffect;
  R.useMemo;
  const useCallback = R.useCallback;
  R.useRef;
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
    return /* @__PURE__ */ R.createElement(RefractErrorBoundary, { fallback, onTrip: () => setHandedBack(true) }, /* @__PURE__ */ R.createElement(PerformerView, { performer, tabKey, onEdit: startEdit }));
  };
  const PerformerView = ({ performer, tabKey, onEdit }) => {
    var _a;
    return /* @__PURE__ */ R.createElement("div", { id: "performer-page", className: "refract-pr refract-pr-scaffold" }, /* @__PURE__ */ R.createElement("div", { className: "refract-pr-marker" }, /* @__PURE__ */ R.createElement("span", { className: "refract-pr-marker-flag" }, "Refract owns this page"), /* @__PURE__ */ R.createElement("span", { className: "refract-pr-marker-name" }, performer.name), /* @__PURE__ */ R.createElement("span", { className: "refract-pr-marker-meta" }, "id ", performer.id, " · tab ", tabKey || "default", " ·", " ", (_a = performer.scene_count) != null ? _a : 0, " scenes"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-secondary", onClick: onEdit }, "Edit")));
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
