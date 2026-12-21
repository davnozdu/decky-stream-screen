const manifest = {"name":"Stream Screen"};
const API_VERSION = 3;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaTv (props) {
  return GenIcon({"attr":{"viewBox":"0 0 640 512"},"child":[{"tag":"path","attr":{"d":"M592 0H48A48 48 0 0 0 0 48v320a48 48 0 0 0 48 48h240v32H112a16 16 0 0 0-16 16v32a16 16 0 0 0 16 16h416a16 16 0 0 0 16-16v-32a16 16 0 0 0-16-16H352v-32h240a48 48 0 0 0 48-48V48a48 48 0 0 0-48-48zm-16 352H64V64h512z"},"child":[]}]})(props);
}

const getState = callable("get_state");
const setSetting = callable("set_setting");
const wakeScreen = callable("wake_screen");
const darkenScreen = callable("darken_screen");
function status(state) {
    if (!state.streaming)
        return "Стрима нет — экран работает как обычно";
    const who = state.client ? ` на «${state.client}»` : "";
    if (!state.settings.enabled)
        return `Идёт стрим${who}, автоматика выключена`;
    return `Идёт стрим${who}` + (state.slept ? ", экран выключен" : state.dark ? ", подсветка убавлена" : ", экран включён");
}
function Content() {
    const [state, setState] = SP_REACT.useState(null);
    SP_REACT.useEffect(() => {
        let alive = true;
        const refresh = () => getState().then(s => alive && setState(s)).catch(() => { });
        refresh();
        const timer = setInterval(refresh, 2000);
        return () => { alive = false; clearInterval(timer); };
    }, []);
    if (!state)
        return SP_JSX.jsx(DFL.PanelSection, { children: SP_JSX.jsx(DFL.PanelSectionRow, { children: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026" }) });
    const set = (key, value) => setSetting(key, value).then(setState);
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(DFL.PanelSection, { title: "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { children: status(state) }) }), state.boosted && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { children: "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u043E\u0449\u043D\u043E\u0441\u0442\u044C APU (\u043D\u0430 \u0437\u0430\u0440\u044F\u0434\u043A\u0435)" }) }), state.streaming && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => (state.dark ? wakeScreen() : darkenScreen()).then(setState), children: state.dark ? "Включить экран" : "Выключить экран" }) })), state.error && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { opacity: 0.6, fontSize: "0.8em" }, children: state.error }) })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "\u0413\u0430\u0441\u0438\u0442\u044C \u044D\u043A\u0440\u0430\u043D \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u0441\u0442\u0440\u0438\u043C\u0430", description: "Steam Link, Remote Play: \u044D\u043A\u0440\u0430\u043D \u0432\u044B\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u043A \u043F\u0440\u0438\u0441\u0442\u0430\u0432\u043A\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u043A\u043B\u0438\u0435\u043D\u0442, \u0438 \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435", checked: state.settings.enabled, onChange: v => set("enabled", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "\u0412\u044B\u043A\u043B\u044E\u0447\u0430\u0442\u044C \u044D\u043A\u0440\u0430\u043D \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E", description: "\u041F\u0430\u043D\u0435\u043B\u044C \u043E\u0442\u043A\u043B\u044E\u0447\u0430\u0435\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 gamescope. \u0415\u0441\u043B\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u2014 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430", checked: state.settings.panel_off, onChange: v => set("panel_off", v) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u043F\u0435\u0440\u0435\u0434 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435\u043C, \u0441", value: state.settings.delay, min: 0, max: 30, step: 1, showValue: true, onChange: v => set("delay", v) }) }), state.can_boost && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "\u041F\u043E\u043B\u043D\u0430\u044F \u043C\u043E\u0449\u043D\u043E\u0441\u0442\u044C \u043D\u0430 \u0437\u0430\u0440\u044F\u0434\u043A\u0435", description: "\u041F\u043E\u043A\u0430 \u0438\u0434\u0451\u0442 \u0441\u0442\u0440\u0438\u043C \u0438 \u043F\u0440\u0438\u0441\u0442\u0430\u0432\u043A\u0430 \u043D\u0430 \u0437\u0430\u0440\u044F\u0434\u043A\u0435, \u043B\u0438\u043C\u0438\u0442 \u043C\u043E\u0449\u043D\u043E\u0441\u0442\u0438 APU \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0435\u0442\u0441\u044F \u0434\u043E \u0437\u0430\u0432\u043E\u0434\u0441\u043A\u043E\u0433\u043E; \u043F\u043E\u0441\u043B\u0435 \u0441\u0442\u0440\u0438\u043C\u0430 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442\u0441\u044F \u043F\u0440\u0435\u0436\u043D\u0438\u0439", checked: state.settings.full_power, onChange: v => set("full_power", v) }) }))] })] }));
}
var index = definePlugin(() => ({
    name: "Stream Screen",
    titleView: SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: "Stream Screen" }),
    content: SP_JSX.jsx(Content, {}),
    icon: SP_JSX.jsx(FaTv, {}),
}));

export { index as default };
//# sourceMappingURL=index.js.map
