// Refining solver by the creator of the original refinement calculator, with the per-stat minimum fix.
// Used by refine-calculator.html. Always call it with model: "game".
function createSolver() {
  "use strict";
  const t = 10,
    e = {
      2: 250,
      3: 500,
      4: 750,
      5: 1e3,
      6: 1250,
      7: 1500,
      8: 1750,
      9: 2e3,
      10: 3e3,
    },
    n = () =>
      "undefined" != typeof performance && performance.now
        ? performance.now()
        : Date.now(),
    o = Math.fround;
  function l(t) {
    let e = 0;
    for (let n = 0; n < t.length; n++) e += t[n];
    return e;
  }
  function s(t, e) {
    for (let n = 0; n < t.length; n++) if (t[n] < e[n]) return !1;
    return !0;
  }
  function r(t, e) {
    for (let n = 0; n < t.length; n++) if (t[n] > e[n]) return !1;
    return !0;
  }
  function a(t) {
    return (e, n, o) => e.map((e, l) => t(e, n[l], o[l]));
  }
  const c = {
    exact: {
      label: "Exact fractions, round down",
      group: "per stat",
      sep: !0,
      desc: "floor(base + max(2, material × rate)) with the rate as an exact fraction. PORE default.",
      fn: a((t, e, n) =>
        Math.floor((t * n.den + Math.max(n.min * n.den, e * n.num)) / n.den),
      ),
    },
    v1f64: {
      label: "Legacy expression, 64-bit float",
      group: "per stat",
      desc: "base × rate × (1 − (base − material) / base) in double precision, exactly as PORE v1 computed it.",
      fn: a((t, e, n) =>
        Math.floor(t + Math.max(2, t * n.f64 * (1 - (t - e) / t))),
      ),
    },
    v1f32: {
      label: "Legacy expression, 32-bit float",
      group: "per stat",
      desc: "The same expression in single precision, the way a game engine would evaluate it. Lands 1 short on some high-stat boundaries.",
      fn: a((t, e, n) => {
        const l = o(o(t - e) / t),
          s = o(o(t * o(n.f64)) * o(1 - l));
        return Math.floor(o(t + Math.max(2, s)));
      }),
    },
    dec64: {
      label: "Wiki percentages, 64-bit float",
      group: "per stat",
      desc: "material × 0.167 (etc.), using the rounded percentages printed on the wiki.",
      fn: a((t, e, n) => Math.floor(t + Math.max(2, e * n.dec))),
    },
    dec32: {
      label: "Wiki percentages, 32-bit float",
      group: "per stat",
      desc: "The same in single precision.",
      fn: a((t, e, n) => Math.floor(o(t + Math.max(2, o(e * o(n.dec)))))),
    },
    main64: {
      label: "Main-stat penalty, 64-bit float",
      group: "item level",
      desc: "One penalty ratio from the first stat (1 − (base − material) / base) applied to every stat. Explains ±1 quirks on multi-stat items.",
      fn: (t, e, n) => {
        const o = 1 - (t[0] - e[0]) / t[0];
        return t.map((t, e) => Math.floor(t + Math.max(2, t * n[e].f64 * o)));
      },
    },
    main32: {
      label: "Main-stat penalty, 32-bit float",
      group: "item level",
      desc: "The same in single precision.",
      fn: (t, e, n) => {
        const l = o(1 - o(o(t[0] - e[0]) / t[0]));
        return t.map((t, e) =>
          Math.floor(o(t + Math.max(2, o(o(t * o(n[e].f64)) * l)))),
        );
      },
    },
    round: {
      label: "Round to nearest",
      group: "per stat",
      sep: !0,
      desc: "base + max(2, round(material × rate)).",
      fn: a(
        (t, e, n) => t + Math.max(2, Math.floor((e * n.num) / n.den + 0.5)),
      ),
    },
    ceil: {
      label: "Round up",
      group: "per stat",
      sep: !0,
      desc: "base + max(2, ceil(material × rate)).",
      fn: a(
        (t, e, n) => t + Math.max(2, Math.ceil((e * n.num) / n.den - 1e-9)),
      ),
    },
    min1: {
      label: "Exact, minimum gain +1",
      group: "per stat",
      sep: !0,
      desc: "Like the default but the guaranteed gain is +1 instead of +2.",
      fn: a((t, e, n) =>
        Math.floor((t * n.den + Math.max(1 * n.den, e * n.num)) / n.den),
      ),
    },
  };
  c.game = {
    label: "Game",
    group: "item level",
    settle: !0,
    desc: "The game's own rule, confirmed on in-game previews.",
    fn: c.exact.fn,
  };
  const i = ["exact", "v1f64", "v1f32", "dec64", "dec32", "main64", "main32"];
  function u(t) {
    return {
      num: t.num,
      den: t.den,
      f64: null != t.f64 ? t.f64 : t.num / t.den,
      dec: null != t.dec ? t.dec : t.num / t.den,
      min: null != t.min ? t.min : 2,
    };
  }
  function f(t, e, n, o) {
    return t + ":" + e.join(",") + "|" + n + ":" + o.join(",");
  }
  function p(t, e, n) {
    const o = c[t] || c.exact;
    let l = null;
    if (e && e.length) {
      l = new Map();
      for (const t of e)
        t &&
          t.base &&
          t.mat &&
          t.actual &&
          t.actual.length === n &&
          l.set(f(t.baseL, t.base, t.matL, t.mat), t.actual.map(Number));
    }
    const s = l
      ? new Set(
          e
            .filter((t) => t && t.mat)
            .map((t) => t.matL + "|" + t.mat.join(",")),
        )
      : null;
    return {
      model: o.fn,
      name: o.fn === c.exact.fn ? "exact" : t,
      overrides: l,
      ovMat: s,
      hits: 0,
      sep: !!o.sep,
      ovList: l ? e : null,
      margin: !!o.margin,
      ubExact: !!o.ubExact,
      settle: !!o.settle,
      chain: null,
      lo: null,
      memo: new Map(),
      ids: new Map(),
      tag: ++m,
    };
  }
  c.robust = {
    label: "Safe: lowest of all plausible variants",
    group: "safe",
    margin: !0,
    ubExact: !0,
    desc: "Plans with, per stat, the lowest result any plausible variant predicts, and 1 less per stat when neither item is perfect, so a refine can never come up short. Costs a few more items.",
    fn: (t, e, n) => {
      let o = null;
      for (const l of i) {
        const s = c[l].fn(t, e, n);
        o = o ? o.map((t, e) => Math.min(t, s[e])) : s;
      }
      return o;
    },
  };
  let m = 0;
  function h(t, e, n) {
    if (e._pt === t.tag && e._pl === n) return e._pi;
    const o = n + ":" + e.join(",");
    let l = t.ids.get(o);
    return (
      void 0 === l && ((l = t.ids.size), t.ids.set(o, l)),
      (e._pt = t.tag),
      (e._pl = n),
      (e._pi = l),
      l
    );
  }
  function b(t, e, n, o, l, s) {
    let r = -1;
    if (o && o.memo && null != l && null != s) {
      r = 4194304 * h(o, t, l) + h(o, e, s);
      const n = o.memo.get(r);
      if (n) return (n.hit && o.hits++, n.s.slice());
      o.memo.size > 3e6 &&
        (o.memo.clear(), o.ids.clear(), (o.tag = ++m), (r = -1));
    }
    let a = null,
      i = !1;
    if (o && o.overrides) {
      const n = o.overrides.get(f(l, t, s, e));
      n && (o.hits++, (a = n.slice()), (i = !0));
    }
    if (
      !a &&
      ((a = (o ? o.model : c.exact.fn)(t, e, n)),
      o &&
        o.settle &&
        o.chain &&
        o.lo &&
        null != l &&
        null != s &&
        (a = (function (t, e, n) {
          const o = n.chain[e],
            l = n.lo[e];
          if (!o || !l) return t;
          const s = d(t, e, n);
          return t.map((t, e) =>
            o[e] > l[e]
              ? Math.floor(l[e] + ((o[e] - l[e]) * (s - 1)) / 99 + 0.5)
              : o[e],
          );
        })(a, Math.max(l, s) + 1, o)),
      o && o.margin && o.chain)
    ) {
      const n = o.chain[l],
        r = o.chain[s],
        c = (t, e) => !!e && t.every((t, n) => t === e[n]);
      if (!c(t, n) && !c(e, r))
        for (let e = 0; e < a.length; e++) a[e] = Math.max(t[e], a[e] - 1);
    }
    return (r >= 0 && o.memo.set(r, { s: a.slice(), hit: i }), a);
  }
  function d(t, e, n) {
    const o = n.chain[e],
      l = n.lo[e];
    if (!o || !l) return 100;
    let s = 0,
      r = 0;
    for (let e = 0; e < t.length; e++)
      o[e] > l[e] && ((s += (t[e] - l[e]) / (o[e] - l[e])), r++);
    return r
      ? Math.max(1, Math.min(100, Math.floor((s / r) * 99 + 0.5) + 1))
      : 100;
  }
  let g = 0;
  function v(t, e, n, o, l) {
    return (
      !(o && o.settle && o.chain && o.lo) || 100 === d(o.model(t, e, l), n, o)
    );
  }
  function k(e, n, o, l) {
    const s = n.map(u),
      r = [null, e.slice()];
    for (let e = 2; e <= (o || t); e++)
      r[e] = b(r[e - 1], r[e - 1], s, l, e - 1, e - 1);
    if (
      l &&
      (l.margin || l.settle) &&
      (!l.chain || l.chain.length < r.length)
    ) {
      l.chain = r;
      const t = [null, e.slice()];
      for (let n = 2; n < r.length; n++)
        t[n] = t[n - 1].map(
          (t, n) =>
            t + Math.max(s[n].min, Math.floor((e[n] * s[n].num) / s[n].den)),
        );
      l.lo = t;
    }
    return r;
  }
  function w(t, e) {
    for (let n = 0; n < t.length; n++) {
      const o = e[n];
      if (null != o && t[n] < o) return !1;
    }
    return !0;
  }
  function M(t, e, n, o, s, r, a, c) {
    return {
      L: t,
      p: e,
      s: n,
      u: o,
      k: s,
      b: r,
      m: a,
      j: c,
      t: l(n),
      um: -1,
      w: 0,
    };
  }
  let y = 0,
    L = 1 / 0,
    x = !1,
    j = 0;
  function q(t) {
    if (((y += t), y > L)) throw new A("too much work");
  }
  class A extends Error {}
  function E(t, e, n, o) {
    const l = t.length,
      s = [];
    let r = 1;
    const a = x ? 8388608 : 2097152;
    for (let t = 0; t < l; t++)
      if ((s.push(r), (r *= o[t] + 1), r > a)) return null;
    const c = t.map(() => -1),
      i = t.map(() => 0);
    for (let e = 1; e < n.length; e++) {
      const o = n[e],
        l = n[e - 1];
      ((c[o] = l), (i[o] = Math.pow(2, t[o].level - t[l].level)));
    }
    const u = (t) => {
      let e = 0;
      for (let n = 0; n < l; n++) e += t[n] * s[n];
      return e;
    };
    let f = new Int32Array(1024);
    const p = new Int32Array(l);
    return {
      K: r,
      idx: u,
      up: function (t, e) {
        let n = 0,
          r = 0;
        for (f[n++] = u(e); n; ) {
          const e = f[--n];
          if (!(t[e >>> 5] & (1 << (31 & e)))) {
            if (((t[e >>> 5] |= 1 << (31 & e)), r++, n + 2 * l >= f.length)) {
              const t = new Int32Array(2 * f.length);
              (t.set(f), (f = t));
            }
            for (let t = 0, n = e; t < l; t++) {
              const e = o[t] + 1,
                l = n % e;
              ((p[t] = l), (n = (n - l) / e));
            }
            for (let r = 0; r < l; r++) {
              const l = p[r];
              if (l < o[r]) {
                const o = e + s[r];
                t[o >>> 5] & (1 << (31 & o)) || (f[n++] = o);
              }
              const a = c[r];
              if (a >= 0 && l > 0 && p[a] + i[r] <= o[a]) {
                const o = e - s[r] + i[r] * s[a];
                t[o >>> 5] & (1 << (31 & o)) || (f[n++] = o);
              }
            }
          }
        }
        return r;
      },
      has: (t, e) => !!(t[e >>> 5] & (1 << (31 & e))),
      words: (r + 31) >>> 5,
    };
  }
  function N(t, e) {
    const n = t.map(
        (t) => !!e[t.level] && t.stats.every((n, o) => n === e[t.level][o]),
      ),
      o = t
        .map((t, e) => e)
        .filter((t) => n[t])
        .sort((e, n) => t[e].level - t[n].level);
    function l(e, l) {
      for (let t = 0; t < e.length; t++) if (!n[t] && e[t] < l[t]) return !1;
      let s = 0,
        r = 0;
      for (let n = 0; n < o.length; n++) {
        const a = o[n],
          c = t[a].level;
        if (r) for (let t = r; t < c && s; t++) s = Math.floor(s / 2);
        const i = e[a] + s;
        if (i < l[a]) return !1;
        ((s = i - l[a]), (r = c));
      }
      return !0;
    }
    const s = t.map((t) => t.qty),
      r = s.slice();
    {
      let e = 0,
        n = 0;
      for (const l of o) {
        const o = t[l].level;
        if (n) for (let t = n; t < o && e; t++) e = Math.floor(e / 2);
        ((r[l] = s[l] + e), (e = r[l]), (n = o));
      }
    }
    const a = t.map((t) => Math.pow(2, t.level - 1));
    return {
      perfect: n,
      order: o,
      cap: r,
      map: E(t, 0, o, r),
      fits: (t) => l(s, t),
      leq: (t, e) => l(e, t),
      weight: (e) => {
        let n = 0,
          o = 0;
        for (let l = 0; l < e.length; l++)
          ((n += e[l] * a[l]), (o += e[l] * a[l] * t[l].level));
        return n - o / 1e6;
      },
    };
  }
  function F(t, e, n, o, a, i, u, f, p) {
    const m = t.length,
      h = o.length > 0 && !f;
    (null == p && (p = 1 / 0),
      (y = 0),
      (L = j || (o.length && !x ? 2e7 : 1 / 0)));
    let d = 0;
    const E = h ? o.map(() => 0) : null;
    let F = 2;
    const I = k(t, e, n, a);
    for (let t = 1; t <= n; t++) for (const e of I[t]) F = Math.max(F, e + 2);
    for (const t of o) for (const e of t.stats) F = Math.max(F, e + 2);
    if (a && a.overrides)
      for (const t of a.overrides.values())
        for (const e of t) F = Math.max(F, e + 2);
    const S = N(o, I),
      z = S.cap;
    let _ = 1;
    for (const t of z) _ *= t + 1;
    const O = Math.pow(F, m) * _ >= 9e15,
      C = (t) =>
        (function (t, e, n) {
          const o = n ? n.leq : r,
            a = n ? n.weight : l,
            c = e && n ? n.map : null,
            i = n ? 1 + (n.cap.length >> 1) : 1;
          let u = 0;
          if (e) for (const e of t) e.w = a(e.u);
          t.sort((t, n) => t.p - n.p || n.t - t.t || (e ? t.w - n.w : 0));
          const f = new Map(),
            p = [],
            m = [];
          t: for (let n = 0; n < t.length; n++) {
            const l = t[n];
            let r = -1;
            for (let t = 0; t < p.length; t++) {
              const n = p[t];
              if ((8191 & ++u || q(8192), n.t < l.t)) break;
              if (!s(n.s, l.s)) continue;
              if (!e) continue t;
              if (n.bits) {
                if ((r < 0 && (r = c.idx(l.u)), c.has(n.bits, r))) continue t;
                continue;
              }
              const a = n.k;
              for (let t = 0; t < a.length; t++)
                if ((8191 & ++u || q(8192), o(a[t].u, l.u))) continue t;
            }
            const a = l.s.join(",");
            let h = f.get(a);
            if (!h) {
              ((h = { s: l.s, t: l.t, k: [], bits: null }), f.set(a, h));
              let t = 0,
                e = p.length;
              for (; t < e; ) {
                const n = (t + e) >> 1;
                p[n].t >= h.t ? (t = n + 1) : (e = n);
              }
              p.splice(t, 0, h);
            }
            if ((h.k.push(l), c))
              if (h.bits) q(c.up(h.bits, l.u) * i);
              else if (h.k.length >= 24) {
                ((h.bits = new Uint32Array(c.words)), q(c.words));
                for (const t of h.k) q(c.up(h.bits, t.u) * i);
              }
            m.push(l);
          }
          return m;
        })(t, h, S),
      U = [];
    for (let t = 0; t <= n; t++) U.push([]);
    (U[1].push(M(1, 1, t.slice(), E, 0, null, null, -1)),
      o.forEach((t, e) => {
        if (t.level < 2 || t.level > n || t.qty <= 0) return;
        const o = h ? E.slice() : null;
        (o && (o[e] = 1),
          U[t.level].push(
            M(
              t.level,
              Array.isArray(f) ? f[e] : 0,
              t.stats.slice(),
              o,
              1,
              null,
              null,
              e,
            ),
          ));
      }));
    const G = !(!a || !a.sep),
      R = t.map(() => 0),
      T = (t) => a.model(R, t, e),
      P = G && a.ovMat && a.ovMat.size ? a.ovMat : null,
      D = (t) => {
        if (!G) return t;
        const e = t.map((t) => {
          const e = T(t.s);
          return {
            p: t.p,
            s: e,
            u: t.u,
            t: l(e),
            y: t,
            ov: !!P && P.has(t.L + "|" + t.s.join(",")),
          };
        });
        return P
          ? C(e.filter((t) => !t.ov))
              .concat(e.filter((t) => t.ov))
              .sort((t, e) => t.p - e.p)
          : C(e);
      };
    let K = C(U[1].slice()),
      W = D(K);
    const H = [0, U[1].length],
      V = !(!u || !u.length || i !== n),
      X = G ? T : a && a.ubExact ? (t) => c.exact.fn(R, t, e) : null;
    let B = null,
      J = null,
      Q = null;
    if (V && X) {
      const e = (t, e) => {
          const n = (e) => {
            const n = R.slice();
            return ((n[t] = e), X(n)[t]);
          };
          if (!(e > n(0))) return -1 / 0;
          let o = 0,
            l = 1;
          for (; n(l) < e; ) if (((l *= 2), l > 1e9)) return 1 / 0;
          for (; l - o > 1; ) {
            const t = Math.floor((o + l) / 2);
            n(t) >= e ? (l = t) : (o = t);
          }
          return l;
        },
        n = [null, t.slice()],
        l = [null, t.slice()];
      for (let t = 2; t < i; t++) {
        const e = X(l[t - 1]);
        n[t] = n[t - 1].map((t, n) => t + e[n]);
        for (const e of o)
          if (e.level === t)
            for (let o = 0; o < m; o++) n[t][o] = Math.max(n[t][o], e.stats[o]);
        l[t] = l[t - 1].map((e, o) => Math.max(e, n[t][o]));
      }
      ((J = n), (Q = []));
      for (let t = 1; t < i; t++) Q[t] = X(l[t]);
      ((B = []),
        (B[i] = t.map((t, e) => {
          let n = 1 / 0;
          for (const t of u) n = Math.min(n, null == t[e] ? -1 / 0 : t[e]);
          return n;
        })));
      for (let o = i - 1; o >= 1; o--) {
        const s = X(l[o]);
        B[o] = t.map((t, l) => {
          const r = B[o + 1][l] - s[l];
          let a = 1 / 0;
          for (let t = o; t < i; t++)
            a = Math.min(a, e(l, B[t + 1][l] - n[t][l]));
          return Math.min(r, a);
        });
      }
    }
    let Y = n;
    for (let t = 2; t <= n; t++) {
      const o = U[t - 1];
      if (V && t === i) {
        let n = null;
        if (G) {
          const t = new Map();
          for (const e of W) {
            const n = e.ov ? "ov" + t.size : e.s.join(",");
            let o = t.get(n);
            (o ||
              ((o = { g: e.ov ? e.s.map(() => 1 / 0) : e.s, list: [] }),
              t.set(n, o)),
              o.list.push(e));
          }
          n = Array.from(t.values());
        }
        const l = h ? new Array(z.length) : null,
          s = h && z.length <= 30,
          r = (t) => {
            if (t.um < 0) {
              let e = 0;
              for (let n = 0; n < z.length && n < 30; n++)
                t.u[n] > 0 && (e |= 1 << n);
              t.um = e;
            }
            return t.um;
          },
          c = (t) => {
            let e = 0;
            for (let n = 0; n < z.length && n < 30; n++)
              t.u[n] >= z[n] && (e |= 1 << n);
            return e;
          },
          i = (n, o, s, r, c) => {
            let i,
              u = null;
            if (h) {
              for (let t = 0; t < z.length; t++) {
                const e = n.u[t] + s.u[t];
                if (e > z[t]) return null;
                l[t] = e;
              }
              if (!S.fits(l)) return null;
              u = l.slice();
            }
            if (G && !o.ov) {
              i = new Array(m);
              for (let t = 0; t < m; t++) i[t] = n.s[t] + o.s[t];
            } else i = b(n.s, s.s, e, a, n.L, s.L);
            if (!w(i, r)) return null;
            if (g === t && !v(n.s, s.s, t, a, e)) return null;
            const f = M(t, n.p + s.p, i, u, 2, n, s, -1);
            return (g === t && (f.shine = !0), f);
          };
        for (const e of u) {
          let l = p,
            a = null;
          for (const n of U[t]) n.p < l && w(n.s, e) && ((l = n.p), (a = n));
          const u = new Map();
          for (let t = 0; t < o.length; t++) {
            const f = o[t];
            if (f.p >= l) break;
            const p = s ? c(f) : 0;
            if (n) {
              const t = f.s.join(",");
              let o = u.get(t);
              o ||
                ((o = n.filter((t) => {
                  for (let n = 0; n < m; n++) {
                    const o = e[n];
                    if (null != o && f.s[n] + t.g[n] < o) return !1;
                  }
                  return !0;
                })),
                u.set(t, o));
              for (const t of o) {
                const n = t.list;
                for (let t = 0; t < n.length; t++) {
                  const o = n[t];
                  if (f.p + o.p >= l) break;
                  if ((8191 & ++d || q(8192), p && r(o.y) & p)) continue;
                  const s = i(f, o, o.y, e, l);
                  if (s) {
                    ((l = s.p), (a = s));
                    break;
                  }
                }
              }
            } else
              for (let t = 0; t < W.length; t++) {
                const n = W[t];
                if (f.p + n.p >= l) break;
                if ((8191 & ++d || q(8192), p && r(n) & p)) continue;
                const o = i(f, null, n, e, l);
                if (o) {
                  ((l = o.p), (a = o));
                  break;
                }
              }
          }
          a && U[t].indexOf(a) < 0 && U[t].push(a);
        }
        (H.push(U[t].length), (Y = t));
        break;
      }
      const l = o.length * W.length;
      if (!x && (l > 3e6 || (h && y + l > 2 * L))) {
        if (i && t > i) {
          Y = t - 1;
          break;
        }
        throw new A("too many candidates");
      }
      const s = B ? B[t] : null;
      let r = o,
        c = W;
      s &&
        ((r = o.filter((e) => {
          for (let n = 0; n < m; n++)
            if (e.s[n] + Q[t - 1][n] < s[n]) return !1;
          return !0;
        })),
        (c = W.filter((e) => {
          const n = G ? e.s : X(e.s);
          for (let e = 0; e < m; e++) if (J[t - 1][e] + n[e] < s[e]) return !1;
          return !0;
        })));
      const f = new Map(),
        k = new Array(m),
        j = h ? new Array(z.length) : null,
        E = c.length,
        N = h ? z.length : 0,
        I = h && N <= 30,
        R = new Float64Array(E),
        T = new Float64Array(E * m),
        P = h ? new Int32Array(E * N) : null,
        Z = new Int32Array(E),
        $ = new Uint8Array(E),
        tt = new Array(E);
      for (let t = 0; t < E; t++) {
        const e = G ? c[t] : null,
          n = G ? e.y : c[t],
          o = G && !e.ov ? e.s : n.s;
        ((tt[t] = n), (R[t] = n.p), ($[t] = G && !e.ov ? 1 : 0));
        for (let e = 0; e < m; e++) T[t * m + e] = o[e];
        if (h) {
          let e = 0;
          for (let o = 0; o < N; o++)
            ((P[t * N + o] = n.u[o]), n.u[o] > 0 && o < 30 && (e |= 1 << o));
          Z[t] = e;
        }
      }
      const et = [];
      if (I) {
        const t = new Map();
        for (let e = 0; e < E; e++) {
          let n = t.get(Z[e]);
          (n || ((n = { m: Z[e], ids: [] }), t.set(Z[e], n), et.push(n)),
            n.ids.push(e));
        }
      } else et.push({ m: 0, ids: Array.from({ length: E }, (t, e) => e) });
      for (let n = 0; n < r.length; n++) {
        const o = r[n],
          l = o.p,
          c = o.s,
          i = o.u;
        if (l >= p) break;
        let u = 0;
        if (I) for (let t = 0; t < N; t++) i[t] >= z[t] && (u |= 1 << t);
        for (let n = 0; n < et.length; n++) {
          if (et[n].m & u) continue;
          const r = et[n].ids;
          for (let n = 0; n < r.length; n++) {
            const u = r[n],
              g = l + R[u];
            if (g >= p) break;
            8191 & ++d || q(8192);
            let v = k;
            if ($[u]) {
              const t = u * m;
              for (let e = 0; e < m; e++) k[e] = c[e] + T[t + e];
            } else v = b(c, tt[u].s, e, a, o.L, tt[u].L);
            if (s) {
              let t = !0;
              for (let e = 0; e < m; e++)
                if (v[e] < s[e]) {
                  t = !1;
                  break;
                }
              if (!t) continue;
            }
            let w = 0;
            if (h) {
              let t = !0,
                e = 1;
              const n = u * N;
              for (let o = 0; o < N; o++) {
                const l = i[o] + P[n + o];
                if (l > z[o]) {
                  t = !1;
                  break;
                }
                ((j[o] = l), (w += l * e), (e *= z[o] + 1));
              }
              if (!t || !S.fits(j)) continue;
            }
            let y = 0,
              L = O;
            for (let t = m - 1; t >= 0; t--)
              (v[t] >= F && (L = !0), (y = y * F + v[t]));
            y = L ? v.join(",") + "|" + w : y * _ + w;
            const x = f.get(y);
            (void 0 === x || x.p > g) &&
              f.set(
                y,
                M(t, g, v.slice(), j ? j.slice() : null, 2, o, tt[u], -1),
              );
          }
        }
      }
      const nt = U[t].concat(Array.from(f.values()));
      ((U[t] = C(nt)),
        H.push(U[t].length),
        t < n && ((K = C(K.concat(U[t]))), (W = D(K))));
    }
    return { F: U, sizes: H, chain: I, top: Y };
  }
  function I(t, e) {
    let n = null;
    for (let o = 0; o < t.length; o++) {
      const l = t[o];
      w(l.s, e) &&
        ((g && l.L === g && 2 === l.k && !l.shine) ||
          ((!n || l.p < n.p || (l.p === n.p && l.t > n.t)) && (n = l)));
    }
    return n;
  }
  function S(t, e) {
    const n = {
      L: t.L,
      p: t.p,
      s: t.s,
      k: t.k,
      j: t.j,
      b: null,
      m: null,
      dead: !1,
    };
    return (
      2 === t.k && ((n.b = S(t.b, t.b.L)), (n.m = S(t.m, t.b.L))),
      (n.baseLevel = e),
      n
    );
  }
  function z(t, e, n, o, l) {
    const s = N(e, n);
    if (s.order.length < 2) return;
    const r = new Map();
    !(function t(e) {
      (1 === e.k &&
        s.perfect[e.j] &&
        (r.has(e.j) || r.set(e.j, []), r.get(e.j).push(e)),
        2 === e.k && (t(e.b), t(e.m)));
    })(t);
    let a = [],
      c = 0;
    for (const t of s.order) {
      const n = e[t].level;
      for (let t = c; c && t < n; t++) {
        const e = [];
        for (let n = 0; n + 1 < a.length; n += 2) {
          const s = a[n],
            r = a[n + 1];
          ((s.baseLevel = t),
            (r.baseLevel = t),
            e.push({
              L: t + 1,
              p: 0,
              s: b(s.s, r.s, o, l, t, t),
              k: 2,
              j: -1,
              b: s,
              m: r,
              dead: !1,
            }));
        }
        a = e;
      }
      const s = r.get(t) || [],
        i = [];
      for (let o = 0; o < e[t].qty; o++)
        i.push({
          L: n,
          p: 0,
          s: e[t].stats.slice(),
          k: 1,
          j: t,
          b: null,
          m: null,
          dead: !1,
        });
      const u = i.concat(a);
      (s.forEach((t, e) => {
        const n = u[e];
        n &&
          2 === n.k &&
          ((t.k = 2), (t.j = -1), (t.b = n.b), (t.m = n.m), (t.s = n.s));
      }),
        (a = u.slice(s.length)),
        (c = n));
    }
  }
  function _(t, e, n, o, l, r, a) {
    const c = [];
    (!(function t(e, n) {
      ((e.role = n), c.push(e), 2 === e.k && (t(e.b, "base"), t(e.m, "mat")));
    })(t, "root"),
      c.sort((t, e) => e.p - t.p));
    const i = e.map((t, e) => e).sort((t, n) => e[n].level - e[t].level);
    let u = 0;
    for (const f of i) {
      const i = e[f];
      for (; n[f] > 0; ) {
        let e = null;
        for (const t of c)
          if (
            !(t.dead || t.noSub || 2 !== t.k || t.p <= 0) &&
            s(i.stats, t.s) &&
            !(
              ("mat" === t.role ? i.level > t.baseLevel : i.level !== t.L) ||
              (a && a[f] > t.p)
            )
          ) {
            e = t;
            break;
          }
        if (!e) break;
        const p = { k: e.k, j: e.j, p: e.p, b: e.b, m: e.m, s: e.s };
        ((e.k = 1),
          (e.j = f),
          (e.p = 0),
          (e.b = null),
          (e.m = null),
          (e.s = i.stats.slice()));
        const m = new Map();
        if (
          ((function t(e) {
            2 === e.k &&
              (t(e.b),
              t(e.m),
              m.set(e, e.s),
              (e.s = b(e.b.s, e.m.s, o, l, e.b.L, e.m.L)));
          })(t),
          !r || w(t.s, r))
        )
          ((function t(e) {
            ((e.dead = !0), 2 === e.k && (t(e.b), t(e.m)));
          })(p.b ? { k: 2, b: p.b, m: p.m } : { k: 0 }),
            (u += p.p),
            (e.dead = !1),
            n[f]--);
        else {
          for (const [t, e] of m) t.s = e;
          (Object.assign(e, p), (e.noSub = !0));
        }
      }
    }
    return (
      (function t(e) {
        2 === e.k &&
          (t(e.b),
          t(e.m),
          (e.p = e.b.p + e.m.p),
          (e.s = b(e.b.s, e.m.s, o, l, e.b.L, e.m.L)));
      })(t),
      u
    );
  }
  function O(t) {
    const e = [],
      n = new Map(),
      o = (function t(o) {
        let l = -1,
          s = -1;
        2 === o.k && ((l = t(o.b)), (s = t(o.m)));
        const r =
          o.k +
          ":" +
          o.L +
          ":" +
          o.s.join(",") +
          ":" +
          (1 === o.k ? o.j : "") +
          ":" +
          l +
          ":" +
          s;
        if (n.has(r)) return n.get(r);
        const a = e.length;
        return (
          e.push({
            id: a,
            L: o.L,
            p: o.p,
            s: o.s.slice(),
            k: o.k,
            j: o.j,
            b: l,
            m: s,
          }),
          n.set(r, a),
          a
        );
      })(t);
    return { nodes: e, root: o };
  }
  function C(t, n) {
    const o = t.nodes,
      s = new Array(o.length).fill(0);
    s[t.root] = 1;
    for (let e = t.root; e >= 0; e--) {
      const t = o[e];
      s[e] && 2 === t.k && ((s[t.b] += s[e]), (s[t.m] += s[e]));
    }
    const r = [],
      a = new Array(n || 0).fill(0);
    let c = 0,
      i = 0,
      u = 0;
    const f = {};
    o.forEach((t, n) => {
      const l = s[n];
      if (l)
        if (0 === t.k) c += l;
        else if (1 === t.k) a[t.j] = (a[t.j] || 0) + l;
        else {
          (r.push({
            id: n,
            L: t.L,
            count: l,
            result: t,
            base: o[t.b],
            mat: o[t.m],
          }),
            (i += l),
            (u += l * e[t.L]));
          const s = f[t.L] || (f[t.L] = { count: 0, gold: 0 });
          ((s.count += l), (s.gold += l * e[t.L]));
        }
    });
    const p = new Map();
    for (const t of r) {
      const e =
          t.L +
          "|" +
          t.result.s.join(",") +
          "|" +
          t.base.L +
          ":" +
          t.base.s.join(",") +
          "|" +
          t.mat.L +
          ":" +
          t.mat.s.join(","),
        n = (1 === t.base.k ? t.count : 0) + (1 === t.mat.k ? t.count : 0),
        o = p.get(e);
      if (!o) {
        ((t.ids = [t.id]), (t.ownedIn = n), p.set(e, t));
        continue;
      }
      const l = 1 === t.base.k || 1 === t.mat.k;
      ((1 === o.base.k || 1 === o.mat.k) &&
        !l &&
        ((o.id = t.id),
        (o.result = t.result),
        (o.base = t.base),
        (o.mat = t.mat)),
        o.ids.push(t.id),
        (o.count += t.count),
        (o.ownedIn += n));
    }
    const m = Array.from(p.values());
    m.sort(
      (t, e) => t.L - e.L || l(e.result.s) - l(t.result.s) || e.count - t.count,
    );
    for (const e of t.split || []) {
      let t = 0;
      for (const [n] of e) ((t += a[n] || 0), (a[n] = 0));
      for (const [n, o] of e) {
        const e = Math.min(o, t);
        ((a[n] = e), (t -= e));
      }
    }
    return {
      steps: m,
      p1: c,
      ownedUse: a,
      refines: i,
      gold: u,
      byLevel: f,
      count: s,
    };
  }
  return {
    solve: function (e) {
      ((x = !!e.exhaustive),
        (g = e.shine ? Math.min(t, Math.max(2, 0 | e.level)) : 0));
      try {
        return (function (e) {
          const o = n(),
            s = e.base.map(Number),
            r = (e.rates || e.mults).map(u),
            a = Math.min(t, Math.max(2, 0 | e.level)),
            i = Math.min(t, Math.max(a, 0 | e.maxLevel || t)),
            f = (e.owned || [])
              .map((t, e) => ({ o: t, i: e }))
              .filter(
                (e) => e.o && e.o.qty > 0 && e.o.level >= 2 && e.o.level <= t,
              ),
            m = [],
            h = new Map(),
            d = [];
          for (const t of f) {
            const e = (0 | t.o.level) + ":" + t.o.stats.map(Number).join(",");
            let n = h.get(e);
            (null == n &&
              ((n = m.length),
              h.set(e, n),
              m.push({
                level: 0 | t.o.level,
                stats: t.o.stats.map(Number),
                qty: 0,
              }),
              d.push([])),
              (m[n].qty += 0 | t.o.qty),
              d[n].push(t.i));
          }
          const v = (e.target || s.map(() => null)).map((t) =>
              null == t ? null : Number(t),
            ),
            M = p(e.model || "exact", e.overrides || [], s.length);
          !(function (t, e) {
            if (t.ubExact && t.overrides)
              for (const n of t.ovList)
                if (
                  n &&
                  n.base &&
                  n.mat &&
                  n.actual &&
                  n.actual.some(
                    (t, o) =>
                      Number(t) >
                      c.exact.fn(n.base.map(Number), n.mat.map(Number), e)[o],
                  )
                ) {
                  t.ubExact = !1;
                  break;
                }
            if (t.sep && t.overrides)
              for (const n of t.ovList) {
                if (!(n && n.base && n.mat && n.actual)) continue;
                const o = t.model(n.base.map(Number), n.mat.map(Number), e);
                if (n.actual.some((t, e) => Number(t) > o[e]))
                  return void (t.sep = !1);
              }
          })(M, r);
          const q = M.sep ? 512 : 64,
            E = m
              .map((t, e) => e)
              .sort(
                (t, e) =>
                  m[e].level - m[t].level || l(m[e].stats) - l(m[t].stats),
              );
          function U(t, e) {
            const n = m.map(() => 0);
            let o = 1,
              l = !0;
            if (e) {
              for (const e of E) {
                const l = Math.floor(t / o) - 1;
                ((n[e] = Math.max(0, Math.min(m[e].qty, l))), (o *= n[e] + 1));
              }
              return { caps: n, k: o };
            }
            for (; l; ) {
              l = !1;
              for (const e of E) {
                if (n[e] >= m[e].qty) continue;
                const s = (o / (n[e] + 1)) * (n[e] + 2);
                s > t || (n[e]++, (o = s), (l = !0));
              }
            }
            return { caps: n, k: o };
          }
          const G = k(s, r, i, M),
            R = [v, G[a]];
          let T = null,
            P = null,
            D = 1,
            K = m,
            W = null,
            H = "exact",
            V = null;
          for (const t of m) D *= t.qty + 1;
          function X(t, e) {
            const n = S(t, t.L);
            z(n, e, G, r, M);
            let o = 0;
            if (e !== m) {
              const t = (function (t, e) {
                return C(t, e).ownedUse;
              })(O(n), m.length);
              o = _(
                n,
                m,
                m.map((e, n) => e.qty - t[n]),
                r,
                M,
                v,
              );
            }
            return { tree: n, sub: o, cost: n.p };
          }
          function B(t, e) {
            for (;;) {
              const n = U(t, e),
                o = m.map((t, e) => ({
                  level: t.level,
                  stats: t.stats,
                  qty: n.caps[e],
                }));
              try {
                const t = F(s, r, a, o, M, a, R),
                  e = I(t.F[a], v);
                return { res: t, pick: e, rows: o, built: e ? X(e, o) : null };
              } catch (e) {
                if (!(e instanceof A)) throw e;
                if (n.k <= 1) {
                  const t = F(s, r, a, [], M, a, R),
                    e = I(t.F[a], v),
                    n = m.map((t) => ({
                      level: t.level,
                      stats: t.stats,
                      qty: 0,
                    }));
                  return {
                    res: t,
                    pick: e,
                    rows: n,
                    built: e ? X(e, n) : null,
                  };
                }
                t = Math.max(1, Math.floor(n.k / 4));
              }
            }
          }
          const J = (t) => {
            ((T = t.res), (P = t.pick), (K = t.rows), (V = t.built));
          };
          let Q = null;
          if (m.length && U(q).k < D)
            try {
              const t = m.map((t) => 1e-7 * Math.pow(2, t.level - 1)),
                e = F(s, r, a, m, M, a, R, t),
                n = I(e.F[a], v);
              if (n) {
                const t = S(n, n.L),
                  o = m.map(() => 0);
                (!(function t(e) {
                  1 === e.k ? o[e.j]++ : 2 === e.k && (t(e.b), t(e.m));
                })(t),
                  N(m, G).fits(o)
                    ? (z(t, m, G, r, M),
                      (function t(e) {
                        2 === e.k
                          ? (t(e.b), t(e.m), (e.p = e.b.p + e.m.p))
                          : 1 === e.k && (e.p = 0);
                      })(t),
                      (T = e),
                      (P = n),
                      (K = m),
                      (V = { tree: t, sub: 0, cost: t.p }))
                    : (Q = o));
              }
            } catch (t) {
              if (!(t instanceof A)) throw t;
            }
          let Y = null;
          if (!V && m.length && U(q).k < D) {
            Y = B(q);
            const t = B(q, !0);
            if (
              (t.built && (!Y.built || t.built.cost < Y.built.cost) && (Y = t),
              Q)
            ) {
              const t = (function (t) {
                const e = m.map((e, n) => ({
                  level: e.level,
                  stats: e.stats,
                  qty: t[n],
                }));
                try {
                  const t = F(s, r, a, e, M, a, R),
                    n = I(t.F[a], v);
                  return {
                    res: t,
                    pick: n,
                    rows: e,
                    built: n ? X(n, e) : null,
                  };
                } catch (t) {
                  if (!(t instanceof A)) throw t;
                  return null;
                }
              })(m.map((t, e) => Math.min(t.qty, Q[e])));
              t &&
                t.built &&
                (!Y.built || t.built.cost < Y.built.cost) &&
                (Y = t);
            }
          }
          if (e.hint && m.length && !g) {
            const t = (function (t) {
              if (!t || !Array.isArray(t.nodes) || null == t.root) return null;
              const e = t.nodes,
                o = (t) => {
                  const n = e[t];
                  if (!n) throw new Error("hint");
                  if (0 === n.k)
                    return {
                      L: 1,
                      p: 1,
                      s: s.slice(),
                      k: 0,
                      j: -1,
                      b: null,
                      m: null,
                      dead: !1,
                    };
                  if (1 === n.k) {
                    const t = h.get(
                      (0 | n.L) + ":" + n.s.map(Number).join(","),
                    );
                    if (null == t) throw new Error("hint");
                    return {
                      L: n.L,
                      p: 0,
                      s: m[t].stats.slice(),
                      k: 1,
                      j: t,
                      b: null,
                      m: null,
                      dead: !1,
                    };
                  }
                  return {
                    L: n.L,
                    p: 0,
                    s: null,
                    k: 2,
                    j: -1,
                    b: o(n.b),
                    m: o(n.m),
                    dead: !1,
                    want: n.s.map(Number),
                  };
                };
              let l;
              try {
                l = o(t.root);
              } catch (t) {
                return null;
              }
              if (l.L !== a) return null;
              const c = m.length,
                i = (t) => {
                  if (0 !== t.k) {
                    if (1 === t.k)
                      return (
                        (t.u = new Array(c).fill(0)),
                        void (t.u[t.j] = 1)
                      );
                    (i(t.b),
                      i(t.m),
                      (t.s = b(t.b.s, t.m.s, r, M, t.b.L, t.m.L)),
                      (t.p = t.b.p + t.m.p),
                      (t.u = t.b.u.map((e, n) => e + t.m.u[n])));
                  } else t.u = new Array(c).fill(0);
                },
                u = () => w(l.s, v) && l.u.every((t, e) => t <= m[e].qty);
              if ((i(l), u())) return { tree: l, sub: 0, cost: l.p };
              if (!M.sep) return null;
              const f = n() + (x ? 3e3 : 400),
                p = s.map(() => 0),
                d = (t) => M.model(p, t, r),
                g = (t, e) => {
                  const n = (e) => {
                    const n = p.slice();
                    return ((n[t] = e), d(n)[t]);
                  };
                  if (!(e > n(0))) return 0;
                  let o = 0,
                    l = 1;
                  for (; n(l) < e; ) if (((l *= 2), l > 1e9)) return 1 / 0;
                  for (; l - o > 1; ) {
                    const t = Math.floor((o + l) / 2);
                    n(t) >= e ? (l = t) : (o = t);
                  }
                  return l;
                },
                k = (t) =>
                  t.key ||
                  (t.key =
                    2 === t.k
                      ? "2:" + t.L + ":" + k(t.b) + "|" + k(t.m)
                      : t.k + ":" + t.L + ":" + t.j);
              for (let t = 0; t < 6; t++) {
                const t = [];
                (function e(n, o, l, s) {
                  if (
                    ((n.req = o),
                    t.push({ nd: n, parent: l, side: s }),
                    2 !== n.k)
                  )
                    return;
                  const r = d(n.m.s);
                  (e(
                    n.b,
                    o.map((t, e) => (null == t ? null : t - r[e])),
                    n,
                    "b",
                  ),
                    e(
                      n.m,
                      o.map((t, e) => (null == t ? null : g(e, t - n.b.s[e]))),
                      n,
                      "m",
                    ));
                })(l, v.slice(), null, null);
                const e = t.filter((t) => !w(t.nd.s, t.nd.req)),
                  o = new Map();
                for (const e of t) {
                  const t = e.nd;
                  if (2 !== t.k || !t.want || w(t.s, t.want)) continue;
                  const n = (t) => 2 !== t.k || !t.want || w(t.s, t.want);
                  if (!n(t.b) || !n(t.m)) continue;
                  const l = k(t);
                  let s = o.get(l);
                  (s ||
                    ((s = { L: t.L, req: t.want.slice(), at: [] }),
                    o.set(l, s)),
                    s.at.push({ nd: t, parent: e.parent }));
                }
                const a = new Map();
                for (const e of t) e.parent && a.set(e.nd, e.parent);
                for (const t of Array.from(o.values()))
                  for (const e of t.at) {
                    let t = e.parent;
                    for (; t && t !== l; ) {
                      const e = a.get(t),
                        n = "up:" + k(t);
                      let l = o.get(n);
                      (l ||
                        ((l = { L: t.L, req: t.want.slice(), at: [] }),
                        o.set(n, l)),
                        l.at.some((e) => e.nd === t) ||
                          l.at.push({ nd: t, parent: e }),
                        (t = e));
                    }
                  }
                const p = new Map(),
                  h = (t, e, n) => {
                    const o = k(t) + "@" + (n ? k(n) : "root");
                    let l = p.get(o);
                    (l
                      ? (l.req = l.req.map((t, n) =>
                          null == t
                            ? e[n]
                            : null == e[n]
                              ? t
                              : Math.max(t, e[n]),
                        ))
                      : ((l = { L: t.L, req: e.slice(), at: [] }), p.set(o, l)),
                      l.at.push({ nd: t, parent: n }));
                  };
                for (const t of e)
                  if ((h(t.nd, t.nd.req, t.parent), t.parent)) {
                    const e = t.parent,
                      n = e.req;
                    if ("b" === t.side)
                      h(
                        e.m,
                        n.map((e, n) =>
                          null == e ? null : g(n, e - t.nd.s[n]),
                        ),
                        e,
                      );
                    else {
                      const o = d(t.nd.s);
                      h(
                        e.b,
                        n.map((t, e) => (null == t ? null : t - o[e])),
                        e,
                      );
                    }
                  }
                let b = null;
                for (const t of Array.from(o.values()).concat(
                  Array.from(p.values()),
                )) {
                  if (n() > f) break;
                  const e = t.at.length,
                    o = l.u.slice();
                  for (const e of t.at)
                    for (let t = 0; t < c; t++) o[t] -= e.nd.u[t];
                  const a = m.map((t, n) => ({
                    level: t.level,
                    stats: t.stats,
                    qty: Math.max(0, Math.floor((t.qty - o[n]) / e)),
                  }));
                  let i = null,
                    u = null;
                  const p = y,
                    h = L;
                  j = 5e6;
                  try {
                    ((i = F(s, r, t.L, a, M, t.L, [t.req, t.req])),
                      (u = I(i.F[t.L], t.req)));
                  } catch (t) {
                    if (!(t instanceof A)) throw t;
                  } finally {
                    ((j = 0), (y = p), (L = h));
                  }
                  if (!u) continue;
                  const d =
                    l.p + e * u.p - t.at.reduce((t, e) => t + e.nd.p, 0);
                  (!b || d < b.cost) && (b = { c: t, pk: u, sub: a, cost: d });
                }
                if (!b || (n() > f && !b)) return null;
                for (const t of b.c.at) {
                  const e = S(b.pk, b.pk.L);
                  (z(e, b.sub, G, r, M),
                    t.parent
                      ? t.parent.b === t.nd
                        ? (t.parent.b = e)
                        : (t.parent.m = e)
                      : (l = e));
                }
                if (
                  ((function t(e) {
                    ((e.key = null), 2 === e.k && (t(e.b), t(e.m)));
                  })(l),
                  i(l),
                  u())
                )
                  return { tree: l, sub: 0, cost: l.p };
                if (n() > f) return null;
              }
              return null;
            })(e.hint);
            t &&
              (!Y || !Y.built || t.cost < Y.built.cost) &&
              (Y = {
                res: Y ? Y.res : F(s, r, a, [], M, a, R),
                pick: { L: a, p: t.cost, s: t.tree.s },
                rows: m,
                built: t,
              });
          }
          const Z = Y && Y.built ? Y.built.cost : 1 / 0;
          if (V);
          else if (Y && 0 === Z) (J(Y), (H = "proven"));
          else if (e.quick && !x && Y && Y.built && D > 2e4)
            (J(Y), (H = "capped"));
          else
            try {
              const t = F(s, r, a, m, M, a, R, !1, Z),
                e = I(t.F[a], v);
              e
                ? ((T = t), (P = e), (K = m))
                : Y
                  ? J(Y)
                  : ((T = t), (P = null));
            } catch (t) {
              if (!(t instanceof A)) throw t;
              if (((H = "capped"), Y || (Y = B(512)), J(Y), P)) {
                const t = V.cost;
                if (0 === t) H = "proven";
                else {
                  try {
                    const e = I(F(s, r, a, m, M, a, [v], !0).F[a], v);
                    e && e.p >= t && (H = "proven");
                  } catch (t) {
                    if (!(t instanceof A)) throw t;
                  }
                  if ("proven" !== H && t < Z)
                    try {
                      const e = F(s, r, a, m, M, a, R, !1, t),
                        n = I(e.F[a], v);
                      n
                        ? ((T = e), (P = n), (K = m), (V = null), (H = "exact"))
                        : (H = "exact");
                    } catch (t) {
                      if (!(t instanceof A)) throw t;
                    }
                }
              }
            }
          if (((W = T), i > a))
            try {
              W = F(s, r, i, m, M, i, [G[i]]);
            } catch (t) {
              if (!(t instanceof A)) throw t;
            }
          const $ = G;
          let tt = null,
            et = 0,
            nt = null;
          if (P) {
            if ((V || (V = X(P, K)), m.length && !1 !== e.saveStock)) {
              const t = m.map((t) => {
                  try {
                    const e = F(s, r, t.level, [], M, t.level, [
                        t.stats,
                        G[t.level],
                      ]),
                      n =
                        I(e.F[t.level], t.stats) || I(e.F[t.level], G[t.level]);
                    return n ? n.p : Math.pow(2, t.level - 1);
                  } catch (e) {
                    return Math.pow(2, t.level - 1);
                  }
                }),
                e = (e) => {
                  let n = 0;
                  return (
                    (function e(o) {
                      0 === o.k
                        ? (n += 1)
                        : 1 === o.k
                          ? (n += t[o.j])
                          : (e(o.b), e(o.m));
                    })(e),
                    n
                  );
                };
              let n = null;
              try {
                const e = I(F(s, r, a, [], M, a, R).F[a], v);
                if (e) {
                  const o = S(e, e.L);
                  (z(
                    o,
                    m.map((t) => ({ level: t.level, stats: t.stats, qty: 0 })),
                    G,
                    r,
                    M,
                  ),
                    (n = {
                      tree: o,
                      sub: _(
                        o,
                        m,
                        m.map((t) => t.qty),
                        r,
                        M,
                        v,
                        t,
                      ),
                      cost: o.p,
                    }));
                }
              } catch (t) {
                if (!(t instanceof A)) throw t;
              }
              const o = e(V.tree),
                l = n ? e(n.tree) : 1 / 0;
              l < o || (l === o && n.cost < V.cost)
                ? ((V = n), (nt = l))
                : (nt = o);
            }
            ((et = V.sub), (tt = O(V.tree)));
            for (const t of tt.nodes) 1 === t.k && (t.j = d[t.j][0]);
            tt.split = d
              .filter((t) => t.length > 1)
              .map((t) => t.map((t) => [t, 0 | e.owned[t].qty]));
          }
          const ot = [];
          for (let e = 2; e <= t; e++) {
            const t =
              (e <= W.top ? I(W.F[e], $[e]) : null) ||
              (Y && e <= Y.res.top ? I(Y.res.F[e], $[e]) : null);
            ot.push({
              level: e,
              cost: t ? t.p : null,
              standard: Math.pow(2, e - 1),
            });
          }
          return {
            ok: !!P,
            mode: H,
            approximate: "capped" === H,
            K: D,
            substituted: et,
            sizes: T.sizes,
            ladder: ot,
            chain: $,
            plan: tt,
            cost: tt ? tt.nodes[tt.root].p : null,
            worth: nt,
            standard: Math.pow(2, a - 1),
            overrideHits: M.hits,
            model: M.name,
            ms: Math.round(n() - o),
          };
        })(e);
      } finally {
        ((x = !1), (g = 0));
      }
    },
    cheapest: function (e, n, o, l, s) {
      const r = o || t,
        a = p(l || "exact", [], e.length),
        c = n.map(u),
        i = k(e, c, r, a)[r];
      g = s ? r : 0;
      try {
        const t = I(F(e, c, r, [], a, r, [i]).F[r], i);
        return t ? t.p : null;
      } finally {
        g = 0;
      }
    },
    analyze: C,
    predict: function (t, e, n, o, l) {
      const s = c[t] || c.exact,
        r = o.map(u);
      if (s.settle && l && l.base && l.baseL && l.matL) {
        const o = p(t, [], e.length);
        return (
          k(l.base.map(Number), r, Math.max(l.baseL, l.matL) + 1, o),
          b(e.map(Number), n.map(Number), r, o, l.baseL, l.matL)
        );
      }
      return s.fn(e.map(Number), n.map(Number), r);
    },
    perfectChain: k,
    makeCtx: p,
    combine: (t, e, n, o, l, s) => b(t, e, n.map(u), o, l, s),
    shines: (t, e, n, o, l) => v(t, e, l, o, n.map(u)),
    standardGold: function (t) {
      let n = 0;
      for (let o = 2; o <= t; o++) n += Math.pow(2, t - o) * e[o];
      return n;
    },
    models: Object.keys(c).map((t) => ({
      key: t,
      label: c[t].label,
      desc: c[t].desc,
      group: c[t].group,
    })),
    GOLD: e,
    SUCCESS: { 2: 100, 3: 60, 4: 30, 5: 15, 6: 8, 7: 4, 8: 2, 9: 1, 10: 0.5 },
    MAX_LEVEL: t,
    MIN_GAIN: 2,
  };
}
