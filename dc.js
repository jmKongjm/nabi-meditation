/* 작은 화면 그리기 도구: 템플릿의 {{ 값 }}, sc-if, sc-for 를 그려 준다 */
(function () {
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(o) {
      if (typeof o === 'function') o = o(this.state);
      this.state = Object.assign({}, this.state, o);
      if (this.__mounted && !this.__queued) { this.__queued = true; Promise.resolve().then(() => { this.__queued = false; this.__render(); }); }
    }
  }
  window.DCLogic = DCLogic;
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g, ONE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  const EV = { onclick: 'click', onchange: 'input', onfocus: 'focus', onkeydown: 'keydown', onpointerdown: 'pointerdown' };
  function get(scope, path) {
    if (path === 'true') return true; if (path === 'false') return false; if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    let v = scope; for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; } return v;
  }
  const text = (s, scope) => s.replace(HOLE, (m, p) => { const v = get(scope, p); return v == null || v === false ? '' : v; });
  function build(t, scope, out, refs) {
    if (t.nodeType === 3) { out.push(document.createTextNode(text(t.data, scope))); return; }
    if (t.nodeType !== 1) return;
    const tag = t.localName;
    if (tag === 'sc-if') { const m = ONE.exec(t.getAttribute('value') || ''); if (m ? get(scope, m[1]) : t.getAttribute('value')) for (const c of t.childNodes) build(c, scope, out, refs); return; }
    if (tag === 'sc-for') { const m = ONE.exec(t.getAttribute('list') || ''), as = t.getAttribute('as'); for (const item of (m && get(scope, m[1])) || []) { const s = Object.create(scope); s[as] = item; for (const c of t.childNodes) build(c, s, out, refs); } return; }
    const el = document.createElementNS(t.namespaceURI, tag); el.__a = {}; el.__h = {};
    for (const a of t.attributes) {
      const n = a.name; if (n.startsWith('hint-')) continue;
      const m = ONE.exec(a.value), v = m ? get(scope, m[1]) : text(a.value, scope);
      if (n === 'ref') { if (typeof v === 'function') refs.push([v, el]); continue; }
      if (EV[n]) { if (typeof v === 'function') el.__h[EV[n]] = v; continue; }
      if (v == null || v === false) { if (/^aria-/.test(n) && v === false) el.__a[n] = 'false'; continue; }
      el.__a[n] = v === true ? (/^aria-/.test(n) ? 'true' : '') : String(v);
    }
    for (const k in el.__a) el.setAttribute(k, el.__a[k]);
    if ('value' in el.__a && (tag === 'textarea' || tag === 'input')) el.value = el.__a.value;
    hook(el);
    const kids = []; for (const c of t.childNodes) build(c, scope, kids, refs); for (const k of kids) el.appendChild(k);
    out.push(el);
  }
  function hook(el) { el.__on = el.__on || {}; for (const e in el.__h) if (!el.__on[e]) { el.__on[e] = true; el.addEventListener(e, (ev) => { const h = el.__h[e]; if (h) h(ev); }); } }
  function morph(parent, next, refs) {
    const old = Array.from(parent.childNodes);
    next.forEach((n, i) => {
      const o = old[i];
      if (!o) { parent.appendChild(n); return; }
      if (o.nodeType !== n.nodeType || (n.nodeType === 1 && (o.localName !== n.localName || !o.__a))) { parent.replaceChild(n, o); return; }
      if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
      for (const k in o.__a) if (!(k in n.__a)) o.removeAttribute(k);
      for (const k in n.__a) if (o.__a[k] !== n.__a[k]) o.setAttribute(k, n.__a[k]);
      if ('value' in n.__a && 'value' in o && o.value !== n.__a.value) o.value = n.__a.value;
      o.__a = n.__a; o.__h = n.__h; hook(o);
      for (const r of refs) if (r[1] === n) r[1] = o;
      morph(o, Array.from(n.childNodes), refs);
    });
    for (let i = old.length - 1; i >= next.length; i--) parent.removeChild(old[i]);
  }
  window.DCStart = function (Component, props) {
    const tpl = document.getElementById('dc-tpl').content, root = document.getElementById('dc-root');
    const c = new Component(props); let last = new Map();
    c.__render = () => {
      const out = [], refs = []; for (const n of tpl.childNodes) build(n, c.renderVals(), out, refs);
      morph(root, out, refs);
      const now = new Map(); for (const [f, el] of refs) now.set(f, el);
      for (const [f] of last) if (!now.has(f)) f(null);
      for (const [f, el] of now) if (last.get(f) !== el) f(el);
      last = now;
    };
    c.__render(); c.__mounted = true;
    if (c.componentDidMount) c.componentDidMount();
  };
})();
