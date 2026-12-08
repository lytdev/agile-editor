/**
* @agilehub/agile-editor 1.10.1
* @license Apache-2.0
* @author undefined undefined
* @see undefined
**/
import "./agile-editor.css";
import { a as e, n as t } from "./i18n-BbnUBRDC.js";
import { createBlock as n, createElementBlock as r, createElementVNode as i, createVNode as a, defineComponent as o, guardReactiveProps as s, markRaw as c, normalizeProps as l, onMounted as u, openBlock as d, ref as f, renderSlot as p, resolveDynamicComponent as m, shallowRef as h, toDisplayString as g, unref as _, withCtx as v } from "vue";
//#region src/extensions/smart-sheet/viewer.vue?vue&type=script&setup=true&lang.ts
var y = { class: "agile-smart-sheet-viewer" }, b = {
	key: 0,
	class: "agile-smart-sheet-viewer-state"
}, x = {
	key: 1,
	class: "agile-smart-sheet-viewer-state is-error",
	role: "alert"
}, S = {
	key: 3,
	class: "agile-smart-sheet-viewer-state is-error",
	role: "alert"
}, C = /* @__PURE__ */ o({
	__name: "viewer",
	props: {
		src: {},
		fileName: { default: "" },
		editable: {
			type: Boolean,
			default: !0
		},
		recalc: {
			type: Boolean,
			default: !0
		}
	},
	emits: [
		"ready",
		"error",
		"cell-change",
		"dirty-change"
	],
	setup(o, { expose: C, emit: w }) {
		let T = w, E = h(null), D = f(null), O = f(!0), k = f(""), A = async () => {
			O.value = !0, k.value = "";
			try {
				let [e] = await Promise.all([import("ooxml-excel-editor"), Promise.resolve({          })]);
				E.value = c(e.ExcelViewer);
			} catch (e) {
				k.value = e instanceof Error ? e.message : t("insert.smartSheet.loadFailed"), T("error", k.value);
			} finally {
				O.value = !1;
			}
		}, j = (e) => {
			T("ready", e);
		}, M = (e) => {
			let n = e instanceof Error ? e.message : String(e || t("insert.smartSheet.loadFailed"));
			T("error", n);
		};
		return u(A), C({
			getViewer: () => D.value,
			isDirty: () => {
				var e, t;
				return !!((e = D.value) != null && (t = e.isDirty) != null && t.call(e));
			}
		}), (c, u) => {
			let f = e;
			return d(), r("div", y, [_(O) ? (d(), r("div", b, [a(f, {
				name: "loading",
				class: "loading-icon"
			}), i("span", null, g(_(t)("insert.smartSheet.loading")), 1)])) : _(k) ? (d(), r("div", x, [a(f, { name: "image-failed" }), i("span", null, g(_(k)), 1)])) : E.value ? (d(), n(m(E.value), {
				key: 2,
				ref_key: "viewerRef",
				ref: D,
				src: o.src,
				"file-name": o.fileName,
				editable: o.editable,
				recalc: o.recalc,
				"export-progress": !0,
				style: { height: "100%" },
				onRendered: j,
				onError: M,
				onCellChange: u[0] || (u[0] = (e) => T("cell-change", e)),
				onDirtyChange: u[1] || (u[1] = (e) => T("dirty-change", !!(e != null && e.dirty)))
			}, {
				header: v((e) => [p(c.$slots, "header", l(s(e)))]),
				_: 3
			}, 40, [
				"src",
				"file-name",
				"editable",
				"recalc"
			])) : (d(), r("div", S, [a(f, { name: "image-failed" }), i("span", null, g(_(t)("insert.smartSheet.loadFailed")), 1)]))]);
		};
	}
});
//#endregion
export { C as default };
