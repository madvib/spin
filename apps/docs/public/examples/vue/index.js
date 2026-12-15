// ../../node_modules/.bun/@vue+shared@3.5.13/node_modules/@vue/shared/dist/shared.esm-bundler.js
/**
* @vue/shared v3.5.13
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
/*! #__NO_SIDE_EFFECTS__ */
// @__NO_SIDE_EFFECTS__
function makeMap(str) {
	const map = /* @__PURE__ */ Object.create(null);
	for (const key of str.split(",")) map[key] = 1;
	return (val) => val in map;
}
var EMPTY_OBJ = {};
var EMPTY_ARR = [];
var NOOP = () => {};
var NO = () => false;
var isOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && (key.charCodeAt(2) > 122 || key.charCodeAt(2) < 97);
var isModelListener = (key) => key.startsWith("onUpdate:");
var extend = Object.assign;
var remove = (arr, el) => {
	const i = arr.indexOf(el);
	if (i > -1) arr.splice(i, 1);
};
var hasOwnProperty$1 = Object.prototype.hasOwnProperty;
var hasOwn = (val, key) => hasOwnProperty$1.call(val, key);
var isArray = Array.isArray;
var isMap = (val) => toTypeString(val) === "[object Map]";
var isSet = (val) => toTypeString(val) === "[object Set]";
var isFunction = (val) => typeof val === "function";
var isString = (val) => typeof val === "string";
var isSymbol = (val) => typeof val === "symbol";
var isObject = (val) => val !== null && typeof val === "object";
var isPromise = (val) => {
	return (isObject(val) || isFunction(val)) && isFunction(val.then) && isFunction(val.catch);
};
var objectToString = Object.prototype.toString;
var toTypeString = (value) => objectToString.call(value);
var toRawType = (value) => {
	return toTypeString(value).slice(8, -1);
};
var isPlainObject = (val) => toTypeString(val) === "[object Object]";
var isIntegerKey = (key) => isString(key) && key !== "NaN" && key[0] !== "-" && "" + parseInt(key, 10) === key;
var isReservedProp = /* @__PURE__ */ makeMap(",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted");
var cacheStringFunction = (fn) => {
	const cache = /* @__PURE__ */ Object.create(null);
	return (str) => {
		return cache[str] || (cache[str] = fn(str));
	};
};
var camelizeRE = /-(\w)/g;
var camelize = cacheStringFunction((str) => {
	return str.replace(camelizeRE, (_, c) => c ? c.toUpperCase() : "");
});
var hyphenateRE = /\B([A-Z])/g;
var hyphenate = cacheStringFunction((str) => str.replace(hyphenateRE, "-$1").toLowerCase());
var capitalize = cacheStringFunction((str) => {
	return str.charAt(0).toUpperCase() + str.slice(1);
});
var toHandlerKey = cacheStringFunction((str) => {
	return str ? `on${capitalize(str)}` : ``;
});
var hasChanged = (value, oldValue) => !Object.is(value, oldValue);
var invokeArrayFns = (fns, ...arg) => {
	for (let i = 0; i < fns.length; i++) fns[i](...arg);
};
var def = (obj, key, value, writable = false) => {
	Object.defineProperty(obj, key, {
		configurable: true,
		enumerable: false,
		writable,
		value
	});
};
var looseToNumber = (val) => {
	const n = parseFloat(val);
	return isNaN(n) ? val : n;
};
var _globalThis;
var getGlobalThis = () => {
	return _globalThis || (_globalThis = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
};
function normalizeStyle(value) {
	if (isArray(value)) {
		const res = {};
		for (let i = 0; i < value.length; i++) {
			const item = value[i];
			const normalized = isString(item) ? parseStringStyle(item) : normalizeStyle(item);
			if (normalized) for (const key in normalized) res[key] = normalized[key];
		}
		return res;
	} else if (isString(value) || isObject(value)) return value;
}
var listDelimiterRE = /;(?![^(]*\))/g;
var propertyDelimiterRE = /:([^]+)/;
var styleCommentRE = /\/\*[^]*?\*\//g;
function parseStringStyle(cssText) {
	const ret = {};
	cssText.replace(styleCommentRE, "").split(listDelimiterRE).forEach((item) => {
		if (item) {
			const tmp = item.split(propertyDelimiterRE);
			tmp.length > 1 && (ret[tmp[0].trim()] = tmp[1].trim());
		}
	});
	return ret;
}
function normalizeClass(value) {
	let res = "";
	if (isString(value)) res = value;
	else if (isArray(value)) for (let i = 0; i < value.length; i++) {
		const normalized = normalizeClass(value[i]);
		if (normalized) res += normalized + " ";
	}
	else if (isObject(value)) {
		for (const name in value) if (value[name]) res += name + " ";
	}
	return res.trim();
}
var specialBooleanAttrs = `itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly`;
var isSpecialBooleanAttr = /* @__PURE__ */ makeMap(specialBooleanAttrs);
specialBooleanAttrs + "";
function includeBooleanAttr(value) {
	return !!value || value === "";
}
var isRef$1 = (val) => {
	return !!(val && val["__v_isRef"] === true);
};
var toDisplayString = (val) => {
	return isString(val) ? val : val == null ? "" : isArray(val) || isObject(val) && (val.toString === objectToString || !isFunction(val.toString)) ? isRef$1(val) ? toDisplayString(val.value) : JSON.stringify(val, replacer, 2) : String(val);
};
var replacer = (_key, val) => {
	if (isRef$1(val)) return replacer(_key, val.value);
	else if (isMap(val)) return { [`Map(${val.size})`]: [...val.entries()].reduce((entries, [key, val2], i) => {
		entries[stringifySymbol(key, i) + " =>"] = val2;
		return entries;
	}, {}) };
	else if (isSet(val)) return { [`Set(${val.size})`]: [...val.values()].map((v) => stringifySymbol(v)) };
	else if (isSymbol(val)) return stringifySymbol(val);
	else if (isObject(val) && !isArray(val) && !isPlainObject(val)) return String(val);
	return val;
};
var stringifySymbol = (v, i = "") => {
	var _a;
	return isSymbol(v) ? `Symbol(${(_a = v.description) != null ? _a : i})` : v;
};
// ../../node_modules/.bun/@vue+reactivity@3.5.13/node_modules/@vue/reactivity/dist/reactivity.esm-bundler.js
/**
* @vue/reactivity v3.5.13
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
var activeEffectScope;
var EffectScope = class {
	constructor(detached = false) {
		this.detached = detached;
		/**
		* @internal
		*/
		this._active = true;
		/**
		* @internal
		*/
		this.effects = [];
		/**
		* @internal
		*/
		this.cleanups = [];
		this._isPaused = false;
		this.parent = activeEffectScope;
		if (!detached && activeEffectScope) this.index = (activeEffectScope.scopes || (activeEffectScope.scopes = [])).push(this) - 1;
	}
	get active() {
		return this._active;
	}
	pause() {
		if (this._active) {
			this._isPaused = true;
			let i, l;
			if (this.scopes) for (i = 0, l = this.scopes.length; i < l; i++) this.scopes[i].pause();
			for (i = 0, l = this.effects.length; i < l; i++) this.effects[i].pause();
		}
	}
	/**
	* Resumes the effect scope, including all child scopes and effects.
	*/
	resume() {
		if (this._active) {
			if (this._isPaused) {
				this._isPaused = false;
				let i, l;
				if (this.scopes) for (i = 0, l = this.scopes.length; i < l; i++) this.scopes[i].resume();
				for (i = 0, l = this.effects.length; i < l; i++) this.effects[i].resume();
			}
		}
	}
	run(fn) {
		if (this._active) {
			const currentEffectScope = activeEffectScope;
			try {
				activeEffectScope = this;
				return fn();
			} finally {
				activeEffectScope = currentEffectScope;
			}
		}
	}
	/**
	* This should only be called on non-detached scopes
	* @internal
	*/
	on() {
		activeEffectScope = this;
	}
	/**
	* This should only be called on non-detached scopes
	* @internal
	*/
	off() {
		activeEffectScope = this.parent;
	}
	stop(fromParent) {
		if (this._active) {
			this._active = false;
			let i, l;
			for (i = 0, l = this.effects.length; i < l; i++) this.effects[i].stop();
			this.effects.length = 0;
			for (i = 0, l = this.cleanups.length; i < l; i++) this.cleanups[i]();
			this.cleanups.length = 0;
			if (this.scopes) {
				for (i = 0, l = this.scopes.length; i < l; i++) this.scopes[i].stop(true);
				this.scopes.length = 0;
			}
			if (!this.detached && this.parent && !fromParent) {
				const last = this.parent.scopes.pop();
				if (last && last !== this) {
					this.parent.scopes[this.index] = last;
					last.index = this.index;
				}
			}
			this.parent = void 0;
		}
	}
};
function getCurrentScope() {
	return activeEffectScope;
}
var activeSub;
var pausedQueueEffects = /* @__PURE__ */ new WeakSet();
var ReactiveEffect = class {
	constructor(fn) {
		this.fn = fn;
		/**
		* @internal
		*/
		this.deps = void 0;
		/**
		* @internal
		*/
		this.depsTail = void 0;
		/**
		* @internal
		*/
		this.flags = 5;
		/**
		* @internal
		*/
		this.next = void 0;
		/**
		* @internal
		*/
		this.cleanup = void 0;
		this.scheduler = void 0;
		if (activeEffectScope && activeEffectScope.active) activeEffectScope.effects.push(this);
	}
	pause() {
		this.flags |= 64;
	}
	resume() {
		if (this.flags & 64) {
			this.flags &= -65;
			if (pausedQueueEffects.has(this)) {
				pausedQueueEffects.delete(this);
				this.trigger();
			}
		}
	}
	/**
	* @internal
	*/
	notify() {
		if (this.flags & 2 && !(this.flags & 32)) return;
		if (!(this.flags & 8)) batch(this);
	}
	run() {
		if (!(this.flags & 1)) return this.fn();
		this.flags |= 2;
		cleanupEffect(this);
		prepareDeps(this);
		const prevEffect = activeSub;
		const prevShouldTrack = shouldTrack;
		activeSub = this;
		shouldTrack = true;
		try {
			return this.fn();
		} finally {
			cleanupDeps(this);
			activeSub = prevEffect;
			shouldTrack = prevShouldTrack;
			this.flags &= -3;
		}
	}
	stop() {
		if (this.flags & 1) {
			for (let link = this.deps; link; link = link.nextDep) removeSub(link);
			this.deps = this.depsTail = void 0;
			cleanupEffect(this);
			this.onStop && this.onStop();
			this.flags &= -2;
		}
	}
	trigger() {
		if (this.flags & 64) pausedQueueEffects.add(this);
		else if (this.scheduler) this.scheduler();
		else this.runIfDirty();
	}
	/**
	* @internal
	*/
	runIfDirty() {
		if (isDirty(this)) this.run();
	}
	get dirty() {
		return isDirty(this);
	}
};
var batchDepth = 0;
var batchedSub;
var batchedComputed;
function batch(sub, isComputed = false) {
	sub.flags |= 8;
	if (isComputed) {
		sub.next = batchedComputed;
		batchedComputed = sub;
		return;
	}
	sub.next = batchedSub;
	batchedSub = sub;
}
function startBatch() {
	batchDepth++;
}
function endBatch() {
	if (--batchDepth > 0) return;
	if (batchedComputed) {
		let e = batchedComputed;
		batchedComputed = void 0;
		while (e) {
			const next = e.next;
			e.next = void 0;
			e.flags &= -9;
			e = next;
		}
	}
	let error;
	while (batchedSub) {
		let e = batchedSub;
		batchedSub = void 0;
		while (e) {
			const next = e.next;
			e.next = void 0;
			e.flags &= -9;
			if (e.flags & 1) try {
				e.trigger();
			} catch (err) {
				if (!error) error = err;
			}
			e = next;
		}
	}
	if (error) throw error;
}
function prepareDeps(sub) {
	for (let link = sub.deps; link; link = link.nextDep) {
		link.version = -1;
		link.prevActiveLink = link.dep.activeLink;
		link.dep.activeLink = link;
	}
}
function cleanupDeps(sub) {
	let head;
	let tail = sub.depsTail;
	let link = tail;
	while (link) {
		const prev = link.prevDep;
		if (link.version === -1) {
			if (link === tail) tail = prev;
			removeSub(link);
			removeDep(link);
		} else head = link;
		link.dep.activeLink = link.prevActiveLink;
		link.prevActiveLink = void 0;
		link = prev;
	}
	sub.deps = head;
	sub.depsTail = tail;
}
function isDirty(sub) {
	for (let link = sub.deps; link; link = link.nextDep) if (link.dep.version !== link.version || link.dep.computed && (refreshComputed(link.dep.computed) || link.dep.version !== link.version)) return true;
	if (sub._dirty) return true;
	return false;
}
function refreshComputed(computed) {
	if (computed.flags & 4 && !(computed.flags & 16)) return;
	computed.flags &= -17;
	if (computed.globalVersion === globalVersion) return;
	computed.globalVersion = globalVersion;
	const dep = computed.dep;
	computed.flags |= 2;
	if (dep.version > 0 && !computed.isSSR && computed.deps && !isDirty(computed)) {
		computed.flags &= -3;
		return;
	}
	const prevSub = activeSub;
	const prevShouldTrack = shouldTrack;
	activeSub = computed;
	shouldTrack = true;
	try {
		prepareDeps(computed);
		const value = computed.fn(computed._value);
		if (dep.version === 0 || hasChanged(value, computed._value)) {
			computed._value = value;
			dep.version++;
		}
	} catch (err) {
		dep.version++;
		throw err;
	} finally {
		activeSub = prevSub;
		shouldTrack = prevShouldTrack;
		cleanupDeps(computed);
		computed.flags &= -3;
	}
}
function removeSub(link, soft = false) {
	const { dep, prevSub, nextSub } = link;
	if (prevSub) {
		prevSub.nextSub = nextSub;
		link.prevSub = void 0;
	}
	if (nextSub) {
		nextSub.prevSub = prevSub;
		link.nextSub = void 0;
	}
	if (dep.subs === link) {
		dep.subs = prevSub;
		if (!prevSub && dep.computed) {
			dep.computed.flags &= -5;
			for (let l = dep.computed.deps; l; l = l.nextDep) removeSub(l, true);
		}
	}
	if (!soft && !--dep.sc && dep.map) dep.map.delete(dep.key);
}
function removeDep(link) {
	const { prevDep, nextDep } = link;
	if (prevDep) {
		prevDep.nextDep = nextDep;
		link.prevDep = void 0;
	}
	if (nextDep) {
		nextDep.prevDep = prevDep;
		link.nextDep = void 0;
	}
}
var shouldTrack = true;
var trackStack = [];
function pauseTracking() {
	trackStack.push(shouldTrack);
	shouldTrack = false;
}
function resetTracking() {
	const last = trackStack.pop();
	shouldTrack = last === void 0 ? true : last;
}
function cleanupEffect(e) {
	const { cleanup } = e;
	e.cleanup = void 0;
	if (cleanup) {
		const prevSub = activeSub;
		activeSub = void 0;
		try {
			cleanup();
		} finally {
			activeSub = prevSub;
		}
	}
}
var globalVersion = 0;
var Link = class {
	constructor(sub, dep) {
		this.sub = sub;
		this.dep = dep;
		this.version = dep.version;
		this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
	}
};
var Dep = class {
	constructor(computed) {
		this.computed = computed;
		this.version = 0;
		/**
		* Link between this dep and the current active effect
		*/
		this.activeLink = void 0;
		/**
		* Doubly linked list representing the subscribing effects (tail)
		*/
		this.subs = void 0;
		/**
		* For object property deps cleanup
		*/
		this.map = void 0;
		this.key = void 0;
		/**
		* Subscriber counter
		*/
		this.sc = 0;
	}
	track(debugInfo) {
		if (!activeSub || !shouldTrack || activeSub === this.computed) return;
		let link = this.activeLink;
		if (link === void 0 || link.sub !== activeSub) {
			link = this.activeLink = new Link(activeSub, this);
			if (!activeSub.deps) activeSub.deps = activeSub.depsTail = link;
			else {
				link.prevDep = activeSub.depsTail;
				activeSub.depsTail.nextDep = link;
				activeSub.depsTail = link;
			}
			addSub(link);
		} else if (link.version === -1) {
			link.version = this.version;
			if (link.nextDep) {
				const next = link.nextDep;
				next.prevDep = link.prevDep;
				if (link.prevDep) link.prevDep.nextDep = next;
				link.prevDep = activeSub.depsTail;
				link.nextDep = void 0;
				activeSub.depsTail.nextDep = link;
				activeSub.depsTail = link;
				if (activeSub.deps === link) activeSub.deps = next;
			}
		}
		return link;
	}
	trigger(debugInfo) {
		this.version++;
		globalVersion++;
		this.notify(debugInfo);
	}
	notify(debugInfo) {
		startBatch();
		try {
			for (let link = this.subs; link; link = link.prevSub) if (link.sub.notify()) link.sub.dep.notify();
		} finally {
			endBatch();
		}
	}
};
function addSub(link) {
	link.dep.sc++;
	if (link.sub.flags & 4) {
		const computed = link.dep.computed;
		if (computed && !link.dep.subs) {
			computed.flags |= 20;
			for (let l = computed.deps; l; l = l.nextDep) addSub(l);
		}
		const currentTail = link.dep.subs;
		if (currentTail !== link) {
			link.prevSub = currentTail;
			if (currentTail) currentTail.nextSub = link;
		}
		link.dep.subs = link;
	}
}
var targetMap = /* @__PURE__ */ new WeakMap();
var ITERATE_KEY = Symbol("");
var MAP_KEY_ITERATE_KEY = Symbol("");
var ARRAY_ITERATE_KEY = Symbol("");
function track(target, type, key) {
	if (shouldTrack && activeSub) {
		let depsMap = targetMap.get(target);
		if (!depsMap) targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
		let dep = depsMap.get(key);
		if (!dep) {
			depsMap.set(key, dep = new Dep());
			dep.map = depsMap;
			dep.key = key;
		}
		dep.track();
	}
}
function trigger(target, type, key, newValue, oldValue, oldTarget) {
	const depsMap = targetMap.get(target);
	if (!depsMap) {
		globalVersion++;
		return;
	}
	const run = (dep) => {
		if (dep) dep.trigger();
	};
	startBatch();
	if (type === "clear") depsMap.forEach(run);
	else {
		const targetIsArray = isArray(target);
		const isArrayIndex = targetIsArray && isIntegerKey(key);
		if (targetIsArray && key === "length") {
			const newLength = Number(newValue);
			depsMap.forEach((dep, key2) => {
				if (key2 === "length" || key2 === ARRAY_ITERATE_KEY || !isSymbol(key2) && key2 >= newLength) run(dep);
			});
		} else {
			if (key !== void 0 || depsMap.has(void 0)) run(depsMap.get(key));
			if (isArrayIndex) run(depsMap.get(ARRAY_ITERATE_KEY));
			switch (type) {
				case "add":
					if (!targetIsArray) {
						run(depsMap.get(ITERATE_KEY));
						if (isMap(target)) run(depsMap.get(MAP_KEY_ITERATE_KEY));
					} else if (isArrayIndex) run(depsMap.get("length"));
					break;
				case "delete":
					if (!targetIsArray) {
						run(depsMap.get(ITERATE_KEY));
						if (isMap(target)) run(depsMap.get(MAP_KEY_ITERATE_KEY));
					}
					break;
				case "set": if (isMap(target)) run(depsMap.get(ITERATE_KEY));
			}
		}
	}
	endBatch();
}
function reactiveReadArray(array) {
	const raw = toRaw(array);
	if (raw === array) return raw;
	track(raw, "iterate", ARRAY_ITERATE_KEY);
	return isShallow(array) ? raw : raw.map(toReactive);
}
function shallowReadArray(arr) {
	track(arr = toRaw(arr), "iterate", ARRAY_ITERATE_KEY);
	return arr;
}
var arrayInstrumentations = {
	__proto__: null,
	[Symbol.iterator]() {
		return iterator(this, Symbol.iterator, toReactive);
	},
	concat(...args) {
		return reactiveReadArray(this).concat(...args.map((x) => isArray(x) ? reactiveReadArray(x) : x));
	},
	entries() {
		return iterator(this, "entries", (value) => {
			value[1] = toReactive(value[1]);
			return value;
		});
	},
	every(fn, thisArg) {
		return apply(this, "every", fn, thisArg, void 0, arguments);
	},
	filter(fn, thisArg) {
		return apply(this, "filter", fn, thisArg, (v) => v.map(toReactive), arguments);
	},
	find(fn, thisArg) {
		return apply(this, "find", fn, thisArg, toReactive, arguments);
	},
	findIndex(fn, thisArg) {
		return apply(this, "findIndex", fn, thisArg, void 0, arguments);
	},
	findLast(fn, thisArg) {
		return apply(this, "findLast", fn, thisArg, toReactive, arguments);
	},
	findLastIndex(fn, thisArg) {
		return apply(this, "findLastIndex", fn, thisArg, void 0, arguments);
	},
	forEach(fn, thisArg) {
		return apply(this, "forEach", fn, thisArg, void 0, arguments);
	},
	includes(...args) {
		return searchProxy(this, "includes", args);
	},
	indexOf(...args) {
		return searchProxy(this, "indexOf", args);
	},
	join(separator) {
		return reactiveReadArray(this).join(separator);
	},
	lastIndexOf(...args) {
		return searchProxy(this, "lastIndexOf", args);
	},
	map(fn, thisArg) {
		return apply(this, "map", fn, thisArg, void 0, arguments);
	},
	pop() {
		return noTracking(this, "pop");
	},
	push(...args) {
		return noTracking(this, "push", args);
	},
	reduce(fn, ...args) {
		return reduce(this, "reduce", fn, args);
	},
	reduceRight(fn, ...args) {
		return reduce(this, "reduceRight", fn, args);
	},
	shift() {
		return noTracking(this, "shift");
	},
	some(fn, thisArg) {
		return apply(this, "some", fn, thisArg, void 0, arguments);
	},
	splice(...args) {
		return noTracking(this, "splice", args);
	},
	toReversed() {
		return reactiveReadArray(this).toReversed();
	},
	toSorted(comparer) {
		return reactiveReadArray(this).toSorted(comparer);
	},
	toSpliced(...args) {
		return reactiveReadArray(this).toSpliced(...args);
	},
	unshift(...args) {
		return noTracking(this, "unshift", args);
	},
	values() {
		return iterator(this, "values", toReactive);
	}
};
function iterator(self, method, wrapValue) {
	const arr = shallowReadArray(self);
	const iter = arr[method]();
	if (arr !== self && !isShallow(self)) {
		iter._next = iter.next;
		iter.next = () => {
			const result = iter._next();
			if (result.value) result.value = wrapValue(result.value);
			return result;
		};
	}
	return iter;
}
var arrayProto = Array.prototype;
function apply(self, method, fn, thisArg, wrappedRetFn, args) {
	const arr = shallowReadArray(self);
	const needsWrap = arr !== self && !isShallow(self);
	const methodFn = arr[method];
	if (methodFn !== arrayProto[method]) {
		const result2 = methodFn.apply(self, args);
		return needsWrap ? toReactive(result2) : result2;
	}
	let wrappedFn = fn;
	if (arr !== self) {
		if (needsWrap) wrappedFn = function(item, index) {
			return fn.call(this, toReactive(item), index, self);
		};
		else if (fn.length > 2) wrappedFn = function(item, index) {
			return fn.call(this, item, index, self);
		};
	}
	const result = methodFn.call(arr, wrappedFn, thisArg);
	return needsWrap && wrappedRetFn ? wrappedRetFn(result) : result;
}
function reduce(self, method, fn, args) {
	const arr = shallowReadArray(self);
	let wrappedFn = fn;
	if (arr !== self) {
		if (!isShallow(self)) wrappedFn = function(acc, item, index) {
			return fn.call(this, acc, toReactive(item), index, self);
		};
		else if (fn.length > 3) wrappedFn = function(acc, item, index) {
			return fn.call(this, acc, item, index, self);
		};
	}
	return arr[method](wrappedFn, ...args);
}
function searchProxy(self, method, args) {
	const arr = toRaw(self);
	track(arr, "iterate", ARRAY_ITERATE_KEY);
	const res = arr[method](...args);
	if ((res === -1 || res === false) && isProxy(args[0])) {
		args[0] = toRaw(args[0]);
		return arr[method](...args);
	}
	return res;
}
function noTracking(self, method, args = []) {
	pauseTracking();
	startBatch();
	const res = toRaw(self)[method].apply(self, args);
	endBatch();
	resetTracking();
	return res;
}
var isNonTrackableKeys = /* @__PURE__ */ makeMap(`__proto__,__v_isRef,__isVue`);
var builtInSymbols = new Set(/* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((key) => key !== "arguments" && key !== "caller").map((key) => Symbol[key]).filter(isSymbol));
function hasOwnProperty(key) {
	if (!isSymbol(key)) key = String(key);
	const obj = toRaw(this);
	track(obj, "has", key);
	return obj.hasOwnProperty(key);
}
var BaseReactiveHandler = class {
	constructor(_isReadonly = false, _isShallow = false) {
		this._isReadonly = _isReadonly;
		this._isShallow = _isShallow;
	}
	get(target, key, receiver) {
		if (key === "__v_skip") return target["__v_skip"];
		const isReadonly2 = this._isReadonly, isShallow2 = this._isShallow;
		if (key === "__v_isReactive") return !isReadonly2;
		else if (key === "__v_isReadonly") return isReadonly2;
		else if (key === "__v_isShallow") return isShallow2;
		else if (key === "__v_raw") {
			if (receiver === (isReadonly2 ? isShallow2 ? shallowReadonlyMap : readonlyMap : isShallow2 ? shallowReactiveMap : reactiveMap).get(target) || Object.getPrototypeOf(target) === Object.getPrototypeOf(receiver)) return target;
			return;
		}
		const targetIsArray = isArray(target);
		if (!isReadonly2) {
			let fn;
			if (targetIsArray && (fn = arrayInstrumentations[key])) return fn;
			if (key === "hasOwnProperty") return hasOwnProperty;
		}
		const res = Reflect.get(target, key, isRef(target) ? target : receiver);
		if (isSymbol(key) ? builtInSymbols.has(key) : isNonTrackableKeys(key)) return res;
		if (!isReadonly2) track(target, "get", key);
		if (isShallow2) return res;
		if (isRef(res)) return targetIsArray && isIntegerKey(key) ? res : res.value;
		if (isObject(res)) return isReadonly2 ? readonly(res) : reactive(res);
		return res;
	}
};
var MutableReactiveHandler = class extends BaseReactiveHandler {
	constructor(isShallow2 = false) {
		super(false, isShallow2);
	}
	set(target, key, value, receiver) {
		let oldValue = target[key];
		if (!this._isShallow) {
			const isOldValueReadonly = isReadonly(oldValue);
			if (!isShallow(value) && !isReadonly(value)) {
				oldValue = toRaw(oldValue);
				value = toRaw(value);
			}
			if (!isArray(target) && isRef(oldValue) && !isRef(value)) {
				if (isOldValueReadonly) return false;
				else {
					oldValue.value = value;
					return true;
				}
			}
		}
		const hadKey = isArray(target) && isIntegerKey(key) ? Number(key) < target.length : hasOwn(target, key);
		const result = Reflect.set(target, key, value, isRef(target) ? target : receiver);
		if (target === toRaw(receiver)) {
			if (!hadKey) trigger(target, "add", key, value);
			else if (hasChanged(value, oldValue)) trigger(target, "set", key, value, oldValue);
		}
		return result;
	}
	deleteProperty(target, key) {
		const hadKey = hasOwn(target, key);
		const oldValue = target[key];
		const result = Reflect.deleteProperty(target, key);
		if (result && hadKey) trigger(target, "delete", key, void 0, oldValue);
		return result;
	}
	has(target, key) {
		const result = Reflect.has(target, key);
		if (!isSymbol(key) || !builtInSymbols.has(key)) track(target, "has", key);
		return result;
	}
	ownKeys(target) {
		track(target, "iterate", isArray(target) ? "length" : ITERATE_KEY);
		return Reflect.ownKeys(target);
	}
};
var ReadonlyReactiveHandler = class extends BaseReactiveHandler {
	constructor(isShallow2 = false) {
		super(true, isShallow2);
	}
	set(target, key) {
		return true;
	}
	deleteProperty(target, key) {
		return true;
	}
};
var mutableHandlers = /* @__PURE__ */ new MutableReactiveHandler();
var readonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler();
var shallowReactiveHandlers = /* @__PURE__ */ new MutableReactiveHandler(true);
var toShallow = (value) => value;
var getProto = (v) => Reflect.getPrototypeOf(v);
function createIterableMethod(method, isReadonly2, isShallow2) {
	return function(...args) {
		const target = this["__v_raw"];
		const rawTarget = toRaw(target);
		const targetIsMap = isMap(rawTarget);
		const isPair = method === "entries" || method === Symbol.iterator && targetIsMap;
		const isKeyOnly = method === "keys" && targetIsMap;
		const innerIterator = target[method](...args);
		const wrap = isShallow2 ? toShallow : isReadonly2 ? toReadonly : toReactive;
		!isReadonly2 && track(rawTarget, "iterate", isKeyOnly ? MAP_KEY_ITERATE_KEY : ITERATE_KEY);
		return {
			next() {
				const { value, done } = innerIterator.next();
				return done ? {
					value,
					done
				} : {
					value: isPair ? [wrap(value[0]), wrap(value[1])] : wrap(value),
					done
				};
			},
			[Symbol.iterator]() {
				return this;
			}
		};
	};
}
function createReadonlyMethod(type) {
	return function(...args) {
		return type === "delete" ? false : type === "clear" ? void 0 : this;
	};
}
function createInstrumentations(readonly, shallow) {
	const instrumentations = {
		get(key) {
			const target = this["__v_raw"];
			const rawTarget = toRaw(target);
			const rawKey = toRaw(key);
			if (!readonly) {
				if (hasChanged(key, rawKey)) track(rawTarget, "get", key);
				track(rawTarget, "get", rawKey);
			}
			const { has } = getProto(rawTarget);
			const wrap = shallow ? toShallow : readonly ? toReadonly : toReactive;
			if (has.call(rawTarget, key)) return wrap(target.get(key));
			else if (has.call(rawTarget, rawKey)) return wrap(target.get(rawKey));
			else if (target !== rawTarget) target.get(key);
		},
		get size() {
			const target = this["__v_raw"];
			!readonly && track(toRaw(target), "iterate", ITERATE_KEY);
			return Reflect.get(target, "size", target);
		},
		has(key) {
			const target = this["__v_raw"];
			const rawTarget = toRaw(target);
			const rawKey = toRaw(key);
			if (!readonly) {
				if (hasChanged(key, rawKey)) track(rawTarget, "has", key);
				track(rawTarget, "has", rawKey);
			}
			return key === rawKey ? target.has(key) : target.has(key) || target.has(rawKey);
		},
		forEach(callback, thisArg) {
			const observed = this;
			const target = observed["__v_raw"];
			const rawTarget = toRaw(target);
			const wrap = shallow ? toShallow : readonly ? toReadonly : toReactive;
			!readonly && track(rawTarget, "iterate", ITERATE_KEY);
			return target.forEach((value, key) => {
				return callback.call(thisArg, wrap(value), wrap(key), observed);
			});
		}
	};
	extend(instrumentations, readonly ? {
		add: createReadonlyMethod("add"),
		set: createReadonlyMethod("set"),
		delete: createReadonlyMethod("delete"),
		clear: createReadonlyMethod("clear")
	} : {
		add(value) {
			if (!shallow && !isShallow(value) && !isReadonly(value)) value = toRaw(value);
			const target = toRaw(this);
			if (!getProto(target).has.call(target, value)) {
				target.add(value);
				trigger(target, "add", value, value);
			}
			return this;
		},
		set(key, value) {
			if (!shallow && !isShallow(value) && !isReadonly(value)) value = toRaw(value);
			const target = toRaw(this);
			const { has, get } = getProto(target);
			let hadKey = has.call(target, key);
			if (!hadKey) {
				key = toRaw(key);
				hadKey = has.call(target, key);
			}
			const oldValue = get.call(target, key);
			target.set(key, value);
			if (!hadKey) trigger(target, "add", key, value);
			else if (hasChanged(value, oldValue)) trigger(target, "set", key, value, oldValue);
			return this;
		},
		delete(key) {
			const target = toRaw(this);
			const { has, get } = getProto(target);
			let hadKey = has.call(target, key);
			if (!hadKey) {
				key = toRaw(key);
				hadKey = has.call(target, key);
			}
			const oldValue = get ? get.call(target, key) : void 0;
			const result = target.delete(key);
			if (hadKey) trigger(target, "delete", key, void 0, oldValue);
			return result;
		},
		clear() {
			const target = toRaw(this);
			const hadItems = target.size !== 0;
			const oldTarget = void 0;
			const result = target.clear();
			if (hadItems) trigger(target, "clear", void 0, void 0, oldTarget);
			return result;
		}
	});
	[
		"keys",
		"values",
		"entries",
		Symbol.iterator
	].forEach((method) => {
		instrumentations[method] = createIterableMethod(method, readonly, shallow);
	});
	return instrumentations;
}
function createInstrumentationGetter(isReadonly2, shallow) {
	const instrumentations = createInstrumentations(isReadonly2, shallow);
	return (target, key, receiver) => {
		if (key === "__v_isReactive") return !isReadonly2;
		else if (key === "__v_isReadonly") return isReadonly2;
		else if (key === "__v_raw") return target;
		return Reflect.get(hasOwn(instrumentations, key) && key in target ? instrumentations : target, key, receiver);
	};
}
var mutableCollectionHandlers = { get: /* @__PURE__ */ createInstrumentationGetter(false, false) };
var shallowCollectionHandlers = { get: /* @__PURE__ */ createInstrumentationGetter(false, true) };
var readonlyCollectionHandlers = { get: /* @__PURE__ */ createInstrumentationGetter(true, false) };
var reactiveMap = /* @__PURE__ */ new WeakMap();
var shallowReactiveMap = /* @__PURE__ */ new WeakMap();
var readonlyMap = /* @__PURE__ */ new WeakMap();
var shallowReadonlyMap = /* @__PURE__ */ new WeakMap();
function targetTypeMap(rawType) {
	switch (rawType) {
		case "Object":
		case "Array": return 1;
		case "Map":
		case "Set":
		case "WeakMap":
		case "WeakSet": return 2;
		default: return 0;
	}
}
function getTargetType(value) {
	return value["__v_skip"] || !Object.isExtensible(value) ? 0 : targetTypeMap(toRawType(value));
}
function reactive(target) {
	if (isReadonly(target)) return target;
	return createReactiveObject(target, false, mutableHandlers, mutableCollectionHandlers, reactiveMap);
}
function shallowReactive(target) {
	return createReactiveObject(target, false, shallowReactiveHandlers, shallowCollectionHandlers, shallowReactiveMap);
}
function readonly(target) {
	return createReactiveObject(target, true, readonlyHandlers, readonlyCollectionHandlers, readonlyMap);
}
function createReactiveObject(target, isReadonly2, baseHandlers, collectionHandlers, proxyMap) {
	if (!isObject(target)) return target;
	if (target["__v_raw"] && !(isReadonly2 && target["__v_isReactive"])) return target;
	const existingProxy = proxyMap.get(target);
	if (existingProxy) return existingProxy;
	const targetType = getTargetType(target);
	if (targetType === 0) return target;
	const proxy = new Proxy(target, targetType === 2 ? collectionHandlers : baseHandlers);
	proxyMap.set(target, proxy);
	return proxy;
}
function isReactive(value) {
	if (isReadonly(value)) return isReactive(value["__v_raw"]);
	return !!(value && value["__v_isReactive"]);
}
function isReadonly(value) {
	return !!(value && value["__v_isReadonly"]);
}
function isShallow(value) {
	return !!(value && value["__v_isShallow"]);
}
function isProxy(value) {
	return value ? !!value["__v_raw"] : false;
}
function toRaw(observed) {
	const raw = observed && observed["__v_raw"];
	return raw ? toRaw(raw) : observed;
}
function markRaw(value) {
	if (!hasOwn(value, "__v_skip") && Object.isExtensible(value)) def(value, "__v_skip", true);
	return value;
}
var toReactive = (value) => isObject(value) ? reactive(value) : value;
var toReadonly = (value) => isObject(value) ? readonly(value) : value;
function isRef(r) {
	return r ? r["__v_isRef"] === true : false;
}
function ref(value) {
	return createRef(value, false);
}
function createRef(rawValue, shallow) {
	if (isRef(rawValue)) return rawValue;
	return new RefImpl(rawValue, shallow);
}
var RefImpl = class {
	constructor(value, isShallow2) {
		this.dep = new Dep();
		this["__v_isRef"] = true;
		this["__v_isShallow"] = false;
		this._rawValue = isShallow2 ? value : toRaw(value);
		this._value = isShallow2 ? value : toReactive(value);
		this["__v_isShallow"] = isShallow2;
	}
	get value() {
		this.dep.track();
		return this._value;
	}
	set value(newValue) {
		const oldValue = this._rawValue;
		const useDirectValue = this["__v_isShallow"] || isShallow(newValue) || isReadonly(newValue);
		newValue = useDirectValue ? newValue : toRaw(newValue);
		if (hasChanged(newValue, oldValue)) {
			this._rawValue = newValue;
			this._value = useDirectValue ? newValue : toReactive(newValue);
			this.dep.trigger();
		}
	}
};
function unref(ref2) {
	return isRef(ref2) ? ref2.value : ref2;
}
var shallowUnwrapHandlers = {
	get: (target, key, receiver) => key === "__v_raw" ? target : unref(Reflect.get(target, key, receiver)),
	set: (target, key, value, receiver) => {
		const oldValue = target[key];
		if (isRef(oldValue) && !isRef(value)) {
			oldValue.value = value;
			return true;
		} else return Reflect.set(target, key, value, receiver);
	}
};
function proxyRefs(objectWithRefs) {
	return isReactive(objectWithRefs) ? objectWithRefs : new Proxy(objectWithRefs, shallowUnwrapHandlers);
}
var ComputedRefImpl = class {
	constructor(fn, setter, isSSR) {
		this.fn = fn;
		this.setter = setter;
		/**
		* @internal
		*/
		this._value = void 0;
		/**
		* @internal
		*/
		this.dep = new Dep(this);
		/**
		* @internal
		*/
		this.__v_isRef = true;
		/**
		* @internal
		*/
		this.deps = void 0;
		/**
		* @internal
		*/
		this.depsTail = void 0;
		/**
		* @internal
		*/
		this.flags = 16;
		/**
		* @internal
		*/
		this.globalVersion = globalVersion - 1;
		/**
		* @internal
		*/
		this.next = void 0;
		this.effect = this;
		this["__v_isReadonly"] = !setter;
		this.isSSR = isSSR;
	}
	/**
	* @internal
	*/
	notify() {
		this.flags |= 16;
		if (!(this.flags & 8) && activeSub !== this) {
			batch(this, true);
			return true;
		}
	}
	get value() {
		const link = this.dep.track();
		refreshComputed(this);
		if (link) link.version = this.dep.version;
		return this._value;
	}
	set value(newValue) {
		if (this.setter) this.setter(newValue);
	}
};
function computed$1(getterOrOptions, debugOptions, isSSR = false) {
	let getter;
	let setter;
	if (isFunction(getterOrOptions)) getter = getterOrOptions;
	else {
		getter = getterOrOptions.get;
		setter = getterOrOptions.set;
	}
	return new ComputedRefImpl(getter, setter, isSSR);
}
var INITIAL_WATCHER_VALUE = {};
var cleanupMap = /* @__PURE__ */ new WeakMap();
var activeWatcher = void 0;
function onWatcherCleanup(cleanupFn, failSilently = false, owner = activeWatcher) {
	if (owner) {
		let cleanups = cleanupMap.get(owner);
		if (!cleanups) cleanupMap.set(owner, cleanups = []);
		cleanups.push(cleanupFn);
	}
}
function watch$1(source, cb, options = EMPTY_OBJ) {
	const { immediate, deep, once, scheduler, augmentJob, call } = options;
	const reactiveGetter = (source2) => {
		if (deep) return source2;
		if (isShallow(source2) || deep === false || deep === 0) return traverse(source2, 1);
		return traverse(source2);
	};
	let effect;
	let getter;
	let cleanup;
	let boundCleanup;
	let forceTrigger = false;
	let isMultiSource = false;
	if (isRef(source)) {
		getter = () => source.value;
		forceTrigger = isShallow(source);
	} else if (isReactive(source)) {
		getter = () => reactiveGetter(source);
		forceTrigger = true;
	} else if (isArray(source)) {
		isMultiSource = true;
		forceTrigger = source.some((s) => isReactive(s) || isShallow(s));
		getter = () => source.map((s) => {
			if (isRef(s)) return s.value;
			else if (isReactive(s)) return reactiveGetter(s);
			else if (isFunction(s)) return call ? call(s, 2) : s();
		});
	} else if (isFunction(source)) {
		if (cb) getter = call ? () => call(source, 2) : source;
		else getter = () => {
			if (cleanup) {
				pauseTracking();
				try {
					cleanup();
				} finally {
					resetTracking();
				}
			}
			const currentEffect = activeWatcher;
			activeWatcher = effect;
			try {
				return call ? call(source, 3, [boundCleanup]) : source(boundCleanup);
			} finally {
				activeWatcher = currentEffect;
			}
		};
	} else getter = NOOP;
	if (cb && deep) {
		const baseGetter = getter;
		const depth = deep === true ? 1e400 : deep;
		getter = () => traverse(baseGetter(), depth);
	}
	const scope = getCurrentScope();
	const watchHandle = () => {
		effect.stop();
		if (scope && scope.active) remove(scope.effects, effect);
	};
	if (once && cb) {
		const _cb = cb;
		cb = (...args) => {
			_cb(...args);
			watchHandle();
		};
	}
	let oldValue = isMultiSource ? new Array(source.length).fill(INITIAL_WATCHER_VALUE) : INITIAL_WATCHER_VALUE;
	const job = (immediateFirstRun) => {
		if (!(effect.flags & 1) || !effect.dirty && !immediateFirstRun) return;
		if (cb) {
			const newValue = effect.run();
			if (deep || forceTrigger || (isMultiSource ? newValue.some((v, i) => hasChanged(v, oldValue[i])) : hasChanged(newValue, oldValue))) {
				if (cleanup) cleanup();
				const currentWatcher = activeWatcher;
				activeWatcher = effect;
				try {
					const args = [
						newValue,
						oldValue === INITIAL_WATCHER_VALUE ? void 0 : isMultiSource && oldValue[0] === INITIAL_WATCHER_VALUE ? [] : oldValue,
						boundCleanup
					];
					call ? call(cb, 3, args) : cb(...args);
					oldValue = newValue;
				} finally {
					activeWatcher = currentWatcher;
				}
			}
		} else effect.run();
	};
	if (augmentJob) augmentJob(job);
	effect = new ReactiveEffect(getter);
	effect.scheduler = scheduler ? () => scheduler(job, false) : job;
	boundCleanup = (fn) => onWatcherCleanup(fn, false, effect);
	cleanup = effect.onStop = () => {
		const cleanups = cleanupMap.get(effect);
		if (cleanups) {
			if (call) call(cleanups, 4);
			else for (const cleanup2 of cleanups) cleanup2();
			cleanupMap.delete(effect);
		}
	};
	if (cb) {
		if (immediate) job(true);
		else oldValue = effect.run();
	} else if (scheduler) scheduler(job.bind(null, true), true);
	else effect.run();
	watchHandle.pause = effect.pause.bind(effect);
	watchHandle.resume = effect.resume.bind(effect);
	watchHandle.stop = watchHandle;
	return watchHandle;
}
function traverse(value, depth = 1e400, seen) {
	if (depth <= 0 || !isObject(value) || value["__v_skip"]) return value;
	seen = seen || /* @__PURE__ */ new Set();
	if (seen.has(value)) return value;
	seen.add(value);
	depth--;
	if (isRef(value)) traverse(value.value, depth, seen);
	else if (isArray(value)) for (let i = 0; i < value.length; i++) traverse(value[i], depth, seen);
	else if (isSet(value) || isMap(value)) value.forEach((v) => {
		traverse(v, depth, seen);
	});
	else if (isPlainObject(value)) {
		for (const key in value) traverse(value[key], depth, seen);
		for (const key of Object.getOwnPropertySymbols(value)) if (Object.prototype.propertyIsEnumerable.call(value, key)) traverse(value[key], depth, seen);
	}
	return value;
}
// ../../node_modules/.bun/@vue+runtime-core@3.5.13/node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js
/**
* @vue/runtime-core v3.5.13
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function callWithErrorHandling(fn, instance, type, args) {
	try {
		return args ? fn(...args) : fn();
	} catch (err) {
		handleError(err, instance, type);
	}
}
function callWithAsyncErrorHandling(fn, instance, type, args) {
	if (isFunction(fn)) {
		const res = callWithErrorHandling(fn, instance, type, args);
		if (res && isPromise(res)) res.catch((err) => {
			handleError(err, instance, type);
		});
		return res;
	}
	if (isArray(fn)) {
		const values = [];
		for (let i = 0; i < fn.length; i++) values.push(callWithAsyncErrorHandling(fn[i], instance, type, args));
		return values;
	}
}
function handleError(err, instance, type, throwInDev = true) {
	const contextVNode = instance ? instance.vnode : null;
	const { errorHandler, throwUnhandledErrorInProduction } = instance && instance.appContext.config || EMPTY_OBJ;
	if (instance) {
		let cur = instance.parent;
		const exposedInstance = instance.proxy;
		const errorInfo = `https://vuejs.org/error-reference/#runtime-${type}`;
		while (cur) {
			const errorCapturedHooks = cur.ec;
			if (errorCapturedHooks) {
				for (let i = 0; i < errorCapturedHooks.length; i++) if (errorCapturedHooks[i](err, exposedInstance, errorInfo) === false) return;
			}
			cur = cur.parent;
		}
		if (errorHandler) {
			pauseTracking();
			callWithErrorHandling(errorHandler, null, 10, [
				err,
				exposedInstance,
				errorInfo
			]);
			resetTracking();
			return;
		}
	}
	logError(err, type, contextVNode, throwInDev, throwUnhandledErrorInProduction);
}
function logError(err, type, contextVNode, throwInDev = true, throwInProd = false) {
	if (throwInProd) throw err;
	else console.error(err);
}
var queue = [];
var flushIndex = -1;
var pendingPostFlushCbs = [];
var activePostFlushCbs = null;
var postFlushIndex = 0;
var resolvedPromise = /* @__PURE__ */ Promise.resolve();
var currentFlushPromise = null;
function nextTick(fn) {
	const p = currentFlushPromise || resolvedPromise;
	return fn ? p.then(this ? fn.bind(this) : fn) : p;
}
function findInsertionIndex(id) {
	let start = flushIndex + 1;
	let end = queue.length;
	while (start < end) {
		const middle = start + end >>> 1;
		const middleJob = queue[middle];
		const middleJobId = getId(middleJob);
		if (middleJobId < id || middleJobId === id && middleJob.flags & 2) start = middle + 1;
		else end = middle;
	}
	return start;
}
function queueJob(job) {
	if (!(job.flags & 1)) {
		const jobId = getId(job);
		const lastJob = queue[queue.length - 1];
		if (!lastJob || !(job.flags & 2) && jobId >= getId(lastJob)) queue.push(job);
		else queue.splice(findInsertionIndex(jobId), 0, job);
		job.flags |= 1;
		queueFlush();
	}
}
function queueFlush() {
	if (!currentFlushPromise) currentFlushPromise = resolvedPromise.then(flushJobs);
}
function queuePostFlushCb(cb) {
	if (!isArray(cb)) {
		if (activePostFlushCbs && cb.id === -1) activePostFlushCbs.splice(postFlushIndex + 1, 0, cb);
		else if (!(cb.flags & 1)) {
			pendingPostFlushCbs.push(cb);
			cb.flags |= 1;
		}
	} else pendingPostFlushCbs.push(...cb);
	queueFlush();
}
function flushPreFlushCbs(instance, seen, i = flushIndex + 1) {
	for (; i < queue.length; i++) {
		const cb = queue[i];
		if (cb && cb.flags & 2) {
			if (instance && cb.id !== instance.uid) continue;
			queue.splice(i, 1);
			i--;
			if (cb.flags & 4) cb.flags &= -2;
			cb();
			if (!(cb.flags & 4)) cb.flags &= -2;
		}
	}
}
function flushPostFlushCbs(seen) {
	if (pendingPostFlushCbs.length) {
		const deduped = [...new Set(pendingPostFlushCbs)].sort((a, b) => getId(a) - getId(b));
		pendingPostFlushCbs.length = 0;
		if (activePostFlushCbs) {
			activePostFlushCbs.push(...deduped);
			return;
		}
		activePostFlushCbs = deduped;
		for (postFlushIndex = 0; postFlushIndex < activePostFlushCbs.length; postFlushIndex++) {
			const cb = activePostFlushCbs[postFlushIndex];
			if (cb.flags & 4) cb.flags &= -2;
			if (!(cb.flags & 8)) cb();
			cb.flags &= -2;
		}
		activePostFlushCbs = null;
		postFlushIndex = 0;
	}
}
var getId = (job) => job.id == null ? job.flags & 2 ? -1 : 1e400 : job.id;
function flushJobs(seen) {
	try {
		for (flushIndex = 0; flushIndex < queue.length; flushIndex++) {
			const job = queue[flushIndex];
			if (job && !(job.flags & 8)) {
				if (job.flags & 4) job.flags &= -2;
				callWithErrorHandling(job, job.i, job.i ? 15 : 14);
				if (!(job.flags & 4)) job.flags &= -2;
			}
		}
	} finally {
		for (; flushIndex < queue.length; flushIndex++) {
			const job = queue[flushIndex];
			if (job) job.flags &= -2;
		}
		flushIndex = -1;
		queue.length = 0;
		flushPostFlushCbs(seen);
		currentFlushPromise = null;
		if (queue.length || pendingPostFlushCbs.length) flushJobs(seen);
	}
}
/*! #__NO_SIDE_EFFECTS__ */
var currentRenderingInstance = null;
var currentScopeId = null;
function setCurrentRenderingInstance(instance) {
	const prev = currentRenderingInstance;
	currentRenderingInstance = instance;
	currentScopeId = instance && instance.type.__scopeId || null;
	return prev;
}
function withCtx(fn, ctx = currentRenderingInstance, isNonScopedSlot) {
	if (!ctx) return fn;
	if (fn._n) return fn;
	const renderFnWithContext = (...args) => {
		if (renderFnWithContext._d) setBlockTracking(-1);
		const prevInstance = setCurrentRenderingInstance(ctx);
		let res;
		try {
			res = fn(...args);
		} finally {
			setCurrentRenderingInstance(prevInstance);
			if (renderFnWithContext._d) setBlockTracking(1);
		}
		return res;
	};
	renderFnWithContext._n = true;
	renderFnWithContext._c = true;
	renderFnWithContext._d = true;
	return renderFnWithContext;
}
function invokeDirectiveHook(vnode, prevVNode, instance, name) {
	const bindings = vnode.dirs;
	const oldBindings = prevVNode && prevVNode.dirs;
	for (let i = 0; i < bindings.length; i++) {
		const binding = bindings[i];
		if (oldBindings) binding.oldValue = oldBindings[i].value;
		let hook = binding.dir[name];
		if (hook) {
			pauseTracking();
			callWithAsyncErrorHandling(hook, instance, 8, [
				vnode.el,
				binding,
				vnode,
				prevVNode
			]);
			resetTracking();
		}
	}
}
var TeleportEndKey = Symbol("_vte");
var isTeleport = (type) => type.__isTeleport;
function setTransitionHooks(vnode, hooks) {
	if (vnode.shapeFlag & 6 && vnode.component) {
		vnode.transition = hooks;
		setTransitionHooks(vnode.component.subTree, hooks);
	} else if (vnode.shapeFlag & 128) {
		vnode.ssContent.transition = hooks.clone(vnode.ssContent);
		vnode.ssFallback.transition = hooks.clone(vnode.ssFallback);
	} else vnode.transition = hooks;
}
/*! #__NO_SIDE_EFFECTS__ */
function markAsyncBoundary(instance) {
	instance.ids = [
		instance.ids[0] + instance.ids[2]++ + "-",
		0,
		0
	];
}
function setRef(rawRef, oldRawRef, parentSuspense, vnode, isUnmount = false) {
	if (isArray(rawRef)) {
		rawRef.forEach((r, i) => setRef(r, oldRawRef && (isArray(oldRawRef) ? oldRawRef[i] : oldRawRef), parentSuspense, vnode, isUnmount));
		return;
	}
	if (isAsyncWrapper(vnode) && !isUnmount) {
		if (vnode.shapeFlag & 512 && vnode.type.__asyncResolved && vnode.component.subTree.component) setRef(rawRef, oldRawRef, parentSuspense, vnode.component.subTree);
		return;
	}
	const refValue = vnode.shapeFlag & 4 ? getComponentPublicInstance(vnode.component) : vnode.el;
	const value = isUnmount ? null : refValue;
	const { i: owner, r: ref } = rawRef;
	const oldRef = oldRawRef && oldRawRef.r;
	const refs = owner.refs === EMPTY_OBJ ? owner.refs = {} : owner.refs;
	const setupState = owner.setupState;
	const rawSetupState = toRaw(setupState);
	const canSetSetupRef = setupState === EMPTY_OBJ ? () => false : (key) => {
		return hasOwn(rawSetupState, key);
	};
	if (oldRef != null && oldRef !== ref) {
		if (isString(oldRef)) {
			refs[oldRef] = null;
			if (canSetSetupRef(oldRef)) setupState[oldRef] = null;
		} else if (isRef(oldRef)) oldRef.value = null;
	}
	if (isFunction(ref)) callWithErrorHandling(ref, owner, 12, [value, refs]);
	else {
		const _isString = isString(ref);
		const _isRef = isRef(ref);
		if (_isString || _isRef) {
			const doSet = () => {
				if (rawRef.f) {
					const existing = _isString ? canSetSetupRef(ref) ? setupState[ref] : refs[ref] : ref.value;
					if (isUnmount) isArray(existing) && remove(existing, refValue);
					else if (!isArray(existing)) {
						if (_isString) {
							refs[ref] = [refValue];
							if (canSetSetupRef(ref)) setupState[ref] = refs[ref];
						} else {
							ref.value = [refValue];
							if (rawRef.k) refs[rawRef.k] = ref.value;
						}
					} else if (!existing.includes(refValue)) existing.push(refValue);
				} else if (_isString) {
					refs[ref] = value;
					if (canSetSetupRef(ref)) setupState[ref] = value;
				} else if (_isRef) {
					ref.value = value;
					if (rawRef.k) refs[rawRef.k] = value;
				}
			};
			if (value) {
				doSet.id = -1;
				queuePostRenderEffect(doSet, parentSuspense);
			} else doSet();
		}
	}
}
getGlobalThis().requestIdleCallback;
getGlobalThis().cancelIdleCallback;
var isAsyncWrapper = (i) => !!i.type.__asyncLoader;
/*! #__NO_SIDE_EFFECTS__ */
var isKeepAlive = (vnode) => vnode.type.__isKeepAlive;
function onActivated(hook, target) {
	registerKeepAliveHook(hook, "a", target);
}
function onDeactivated(hook, target) {
	registerKeepAliveHook(hook, "da", target);
}
function registerKeepAliveHook(hook, type, target = currentInstance) {
	const wrappedHook = hook.__wdc || (hook.__wdc = () => {
		let current = target;
		while (current) {
			if (current.isDeactivated) return;
			current = current.parent;
		}
		return hook();
	});
	injectHook(type, wrappedHook, target);
	if (target) {
		let current = target.parent;
		while (current && current.parent) {
			if (isKeepAlive(current.parent.vnode)) injectToKeepAliveRoot(wrappedHook, type, target, current);
			current = current.parent;
		}
	}
}
function injectToKeepAliveRoot(hook, type, target, keepAliveRoot) {
	const injected = injectHook(type, hook, keepAliveRoot, true);
	onUnmounted(() => {
		remove(keepAliveRoot[type], injected);
	}, target);
}
function injectHook(type, hook, target = currentInstance, prepend = false) {
	if (target) {
		const hooks = target[type] || (target[type] = []);
		const wrappedHook = hook.__weh || (hook.__weh = (...args) => {
			pauseTracking();
			const reset = setCurrentInstance(target);
			const res = callWithAsyncErrorHandling(hook, target, type, args);
			reset();
			resetTracking();
			return res;
		});
		if (prepend) hooks.unshift(wrappedHook);
		else hooks.push(wrappedHook);
		return wrappedHook;
	}
}
var createHook = (lifecycle) => (hook, target = currentInstance) => {
	if (!isInSSRComponentSetup || lifecycle === "sp") injectHook(lifecycle, (...args) => hook(...args), target);
};
var onBeforeMount = createHook("bm");
var onMounted = createHook("m");
var onBeforeUpdate = createHook("bu");
var onUpdated = createHook("u");
var onBeforeUnmount = createHook("bum");
var onUnmounted = createHook("um");
var onServerPrefetch = createHook("sp");
var onRenderTriggered = createHook("rtg");
var onRenderTracked = createHook("rtc");
function onErrorCaptured(hook, target = currentInstance) {
	injectHook("ec", hook, target);
}
var NULL_DYNAMIC_COMPONENT = Symbol.for("v-ndc");
function renderList(source, renderItem, cache, index) {
	let ret;
	const cached = cache && cache[index];
	const sourceIsArray = isArray(source);
	if (sourceIsArray || isString(source)) {
		const sourceIsReactiveArray = sourceIsArray && isReactive(source);
		let needsWrap = false;
		if (sourceIsReactiveArray) {
			needsWrap = !isShallow(source);
			source = shallowReadArray(source);
		}
		ret = new Array(source.length);
		for (let i = 0, l = source.length; i < l; i++) ret[i] = renderItem(needsWrap ? toReactive(source[i]) : source[i], i, void 0, cached && cached[i]);
	} else if (typeof source === "number") {
		ret = new Array(source);
		for (let i = 0; i < source; i++) ret[i] = renderItem(i + 1, i, void 0, cached && cached[i]);
	} else if (isObject(source)) {
		if (source[Symbol.iterator]) ret = Array.from(source, (item, i) => renderItem(item, i, void 0, cached && cached[i]));
		else {
			const keys = Object.keys(source);
			ret = new Array(keys.length);
			for (let i = 0, l = keys.length; i < l; i++) {
				const key = keys[i];
				ret[i] = renderItem(source[key], key, i, cached && cached[i]);
			}
		}
	} else ret = [];
	if (cache) cache[index] = ret;
	return ret;
}
var getPublicInstance = (i) => {
	if (!i) return null;
	if (isStatefulComponent(i)) return getComponentPublicInstance(i);
	return getPublicInstance(i.parent);
};
var publicPropertiesMap = /* @__PURE__ */ extend(/* @__PURE__ */ Object.create(null), {
	$: (i) => i,
	$el: (i) => i.vnode.el,
	$data: (i) => i.data,
	$props: (i) => i.props,
	$attrs: (i) => i.attrs,
	$slots: (i) => i.slots,
	$refs: (i) => i.refs,
	$parent: (i) => getPublicInstance(i.parent),
	$root: (i) => getPublicInstance(i.root),
	$host: (i) => i.ce,
	$emit: (i) => i.emit,
	$options: (i) => resolveMergedOptions(i),
	$forceUpdate: (i) => i.f || (i.f = () => {
		queueJob(i.update);
	}),
	$nextTick: (i) => i.n || (i.n = nextTick.bind(i.proxy)),
	$watch: (i) => instanceWatch.bind(i)
});
var hasSetupBinding = (state, key) => state !== EMPTY_OBJ && !state.__isScriptSetup && hasOwn(state, key);
var PublicInstanceProxyHandlers = {
	get({ _: instance }, key) {
		if (key === "__v_skip") return true;
		const { ctx, setupState, data, props, accessCache, type, appContext } = instance;
		let normalizedProps;
		if (key[0] !== "$") {
			const n = accessCache[key];
			if (n !== void 0) switch (n) {
				case 1: return setupState[key];
				case 2: return data[key];
				case 4: return ctx[key];
				case 3: return props[key];
			}
			else if (hasSetupBinding(setupState, key)) {
				accessCache[key] = 1;
				return setupState[key];
			} else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
				accessCache[key] = 2;
				return data[key];
			} else if ((normalizedProps = instance.propsOptions[0]) && hasOwn(normalizedProps, key)) {
				accessCache[key] = 3;
				return props[key];
			} else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
				accessCache[key] = 4;
				return ctx[key];
			} else if (shouldCacheAccess) accessCache[key] = 0;
		}
		const publicGetter = publicPropertiesMap[key];
		let cssModule, globalProperties;
		if (publicGetter) {
			if (key === "$attrs") track(instance.attrs, "get", "");
			return publicGetter(instance);
		} else if ((cssModule = type.__cssModules) && (cssModule = cssModule[key])) return cssModule;
		else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
			accessCache[key] = 4;
			return ctx[key];
		} else if (globalProperties = appContext.config.globalProperties, hasOwn(globalProperties, key)) return globalProperties[key];
	},
	set({ _: instance }, key, value) {
		const { data, setupState, ctx } = instance;
		if (hasSetupBinding(setupState, key)) {
			setupState[key] = value;
			return true;
		} else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
			data[key] = value;
			return true;
		} else if (hasOwn(instance.props, key)) return false;
		if (key[0] === "$" && key.slice(1) in instance) return false;
		else ctx[key] = value;
		return true;
	},
	has({ _: { data, setupState, accessCache, ctx, appContext, propsOptions } }, key) {
		let normalizedProps;
		return !!accessCache[key] || data !== EMPTY_OBJ && hasOwn(data, key) || hasSetupBinding(setupState, key) || (normalizedProps = propsOptions[0]) && hasOwn(normalizedProps, key) || hasOwn(ctx, key) || hasOwn(publicPropertiesMap, key) || hasOwn(appContext.config.globalProperties, key);
	},
	defineProperty(target, key, descriptor) {
		if (descriptor.get != null) target._.accessCache[key] = 0;
		else if (hasOwn(descriptor, "value")) this.set(target, key, descriptor.value, null);
		return Reflect.defineProperty(target, key, descriptor);
	}
};
function normalizePropsOrEmits(props) {
	return isArray(props) ? props.reduce((normalized, p) => (normalized[p] = null, normalized), {}) : props;
}
var shouldCacheAccess = true;
function applyOptions(instance) {
	const options = resolveMergedOptions(instance);
	const publicThis = instance.proxy;
	const ctx = instance.ctx;
	shouldCacheAccess = false;
	if (options.beforeCreate) callHook(options.beforeCreate, instance, "bc");
	const { data: dataOptions, computed: computedOptions, methods, watch: watchOptions, provide: provideOptions, inject: injectOptions, created, beforeMount, mounted, beforeUpdate, updated, activated, deactivated, beforeDestroy, beforeUnmount, destroyed, unmounted, render, renderTracked, renderTriggered, errorCaptured, serverPrefetch, expose, inheritAttrs, components, directives, filters } = options;
	const checkDuplicateProperties = null;
	if (injectOptions) resolveInjections(injectOptions, ctx, checkDuplicateProperties);
	if (methods) for (const key in methods) {
		const methodHandler = methods[key];
		if (isFunction(methodHandler)) ctx[key] = methodHandler.bind(publicThis);
	}
	if (dataOptions) {
		const data = dataOptions.call(publicThis, publicThis);
		if (!isObject(data)) {} else instance.data = reactive(data);
	}
	shouldCacheAccess = true;
	if (computedOptions) for (const key in computedOptions) {
		const opt = computedOptions[key];
		const c = computed({
			get: isFunction(opt) ? opt.bind(publicThis, publicThis) : isFunction(opt.get) ? opt.get.bind(publicThis, publicThis) : NOOP,
			set: !isFunction(opt) && isFunction(opt.set) ? opt.set.bind(publicThis) : NOOP
		});
		Object.defineProperty(ctx, key, {
			enumerable: true,
			configurable: true,
			get: () => c.value,
			set: (v) => c.value = v
		});
	}
	if (watchOptions) for (const key in watchOptions) createWatcher(watchOptions[key], ctx, publicThis, key);
	if (provideOptions) {
		const provides = isFunction(provideOptions) ? provideOptions.call(publicThis) : provideOptions;
		Reflect.ownKeys(provides).forEach((key) => {
			provide(key, provides[key]);
		});
	}
	if (created) callHook(created, instance, "c");
	function registerLifecycleHook(register, hook) {
		if (isArray(hook)) hook.forEach((_hook) => register(_hook.bind(publicThis)));
		else if (hook) register(hook.bind(publicThis));
	}
	registerLifecycleHook(onBeforeMount, beforeMount);
	registerLifecycleHook(onMounted, mounted);
	registerLifecycleHook(onBeforeUpdate, beforeUpdate);
	registerLifecycleHook(onUpdated, updated);
	registerLifecycleHook(onActivated, activated);
	registerLifecycleHook(onDeactivated, deactivated);
	registerLifecycleHook(onErrorCaptured, errorCaptured);
	registerLifecycleHook(onRenderTracked, renderTracked);
	registerLifecycleHook(onRenderTriggered, renderTriggered);
	registerLifecycleHook(onBeforeUnmount, beforeUnmount);
	registerLifecycleHook(onUnmounted, unmounted);
	registerLifecycleHook(onServerPrefetch, serverPrefetch);
	if (isArray(expose)) {
		if (expose.length) {
			const exposed = instance.exposed || (instance.exposed = {});
			expose.forEach((key) => {
				Object.defineProperty(exposed, key, {
					get: () => publicThis[key],
					set: (val) => publicThis[key] = val
				});
			});
		} else if (!instance.exposed) instance.exposed = {};
	}
	if (render && instance.render === NOOP) instance.render = render;
	if (inheritAttrs != null) instance.inheritAttrs = inheritAttrs;
	if (components) instance.components = components;
	if (directives) instance.directives = directives;
	if (serverPrefetch) markAsyncBoundary(instance);
}
function resolveInjections(injectOptions, ctx, checkDuplicateProperties = NOOP) {
	if (isArray(injectOptions)) injectOptions = normalizeInject(injectOptions);
	for (const key in injectOptions) {
		const opt = injectOptions[key];
		let injected;
		if (isObject(opt)) {
			if ("default" in opt) injected = inject(opt.from || key, opt.default, true);
			else injected = inject(opt.from || key);
		} else injected = inject(opt);
		if (isRef(injected)) Object.defineProperty(ctx, key, {
			enumerable: true,
			configurable: true,
			get: () => injected.value,
			set: (v) => injected.value = v
		});
		else ctx[key] = injected;
	}
}
function callHook(hook, instance, type) {
	callWithAsyncErrorHandling(isArray(hook) ? hook.map((h) => h.bind(instance.proxy)) : hook.bind(instance.proxy), instance, type);
}
function createWatcher(raw, ctx, publicThis, key) {
	let getter = key.includes(".") ? createPathGetter(publicThis, key) : () => publicThis[key];
	if (isString(raw)) {
		const handler = ctx[raw];
		if (isFunction(handler)) watch(getter, handler);
	} else if (isFunction(raw)) watch(getter, raw.bind(publicThis));
	else if (isObject(raw)) {
		if (isArray(raw)) raw.forEach((r) => createWatcher(r, ctx, publicThis, key));
		else {
			const handler = isFunction(raw.handler) ? raw.handler.bind(publicThis) : ctx[raw.handler];
			if (isFunction(handler)) watch(getter, handler, raw);
		}
	}
}
function resolveMergedOptions(instance) {
	const base = instance.type;
	const { mixins, extends: extendsOptions } = base;
	const { mixins: globalMixins, optionsCache: cache, config: { optionMergeStrategies } } = instance.appContext;
	const cached = cache.get(base);
	let resolved;
	if (cached) resolved = cached;
	else if (!globalMixins.length && !mixins && !extendsOptions) resolved = base;
	else {
		resolved = {};
		if (globalMixins.length) globalMixins.forEach((m) => mergeOptions(resolved, m, optionMergeStrategies, true));
		mergeOptions(resolved, base, optionMergeStrategies);
	}
	if (isObject(base)) cache.set(base, resolved);
	return resolved;
}
function mergeOptions(to, from, strats, asMixin = false) {
	const { mixins, extends: extendsOptions } = from;
	if (extendsOptions) mergeOptions(to, extendsOptions, strats, true);
	if (mixins) mixins.forEach((m) => mergeOptions(to, m, strats, true));
	for (const key in from) if (asMixin && key === "expose") {} else {
		const strat = internalOptionMergeStrats[key] || strats && strats[key];
		to[key] = strat ? strat(to[key], from[key]) : from[key];
	}
	return to;
}
var internalOptionMergeStrats = {
	data: mergeDataFn,
	props: mergeEmitsOrPropsOptions,
	emits: mergeEmitsOrPropsOptions,
	methods: mergeObjectOptions,
	computed: mergeObjectOptions,
	beforeCreate: mergeAsArray,
	created: mergeAsArray,
	beforeMount: mergeAsArray,
	mounted: mergeAsArray,
	beforeUpdate: mergeAsArray,
	updated: mergeAsArray,
	beforeDestroy: mergeAsArray,
	beforeUnmount: mergeAsArray,
	destroyed: mergeAsArray,
	unmounted: mergeAsArray,
	activated: mergeAsArray,
	deactivated: mergeAsArray,
	errorCaptured: mergeAsArray,
	serverPrefetch: mergeAsArray,
	components: mergeObjectOptions,
	directives: mergeObjectOptions,
	watch: mergeWatchOptions,
	provide: mergeDataFn,
	inject: mergeInject
};
function mergeDataFn(to, from) {
	if (!from) return to;
	if (!to) return from;
	return function mergedDataFn() {
		return extend(isFunction(to) ? to.call(this, this) : to, isFunction(from) ? from.call(this, this) : from);
	};
}
function mergeInject(to, from) {
	return mergeObjectOptions(normalizeInject(to), normalizeInject(from));
}
function normalizeInject(raw) {
	if (isArray(raw)) {
		const res = {};
		for (let i = 0; i < raw.length; i++) res[raw[i]] = raw[i];
		return res;
	}
	return raw;
}
function mergeAsArray(to, from) {
	return to ? [...new Set([].concat(to, from))] : from;
}
function mergeObjectOptions(to, from) {
	return to ? extend(/* @__PURE__ */ Object.create(null), to, from) : from;
}
function mergeEmitsOrPropsOptions(to, from) {
	if (to) {
		if (isArray(to) && isArray(from)) return [.../* @__PURE__ */ new Set([...to, ...from])];
		return extend(/* @__PURE__ */ Object.create(null), normalizePropsOrEmits(to), normalizePropsOrEmits(from != null ? from : {}));
	} else return from;
}
function mergeWatchOptions(to, from) {
	if (!to) return from;
	if (!from) return to;
	const merged = extend(/* @__PURE__ */ Object.create(null), to);
	for (const key in from) merged[key] = mergeAsArray(to[key], from[key]);
	return merged;
}
function createAppContext() {
	return {
		app: null,
		config: {
			isNativeTag: NO,
			performance: false,
			globalProperties: {},
			optionMergeStrategies: {},
			errorHandler: void 0,
			warnHandler: void 0,
			compilerOptions: {}
		},
		mixins: [],
		components: {},
		directives: {},
		provides: /* @__PURE__ */ Object.create(null),
		optionsCache: /* @__PURE__ */ new WeakMap(),
		propsCache: /* @__PURE__ */ new WeakMap(),
		emitsCache: /* @__PURE__ */ new WeakMap()
	};
}
var uid$1 = 0;
function createAppAPI(render, hydrate) {
	return function createApp(rootComponent, rootProps = null) {
		if (!isFunction(rootComponent)) rootComponent = extend({}, rootComponent);
		if (rootProps != null && !isObject(rootProps)) rootProps = null;
		const context = createAppContext();
		const installedPlugins = /* @__PURE__ */ new WeakSet();
		const pluginCleanupFns = [];
		let isMounted = false;
		const app = context.app = {
			_uid: uid$1++,
			_component: rootComponent,
			_props: rootProps,
			_container: null,
			_context: context,
			_instance: null,
			version,
			get config() {
				return context.config;
			},
			set config(v) {},
			use(plugin, ...options) {
				if (installedPlugins.has(plugin)) {} else if (plugin && isFunction(plugin.install)) {
					installedPlugins.add(plugin);
					plugin.install(app, ...options);
				} else if (isFunction(plugin)) {
					installedPlugins.add(plugin);
					plugin(app, ...options);
				}
				return app;
			},
			mixin(mixin) {
				if (!context.mixins.includes(mixin)) context.mixins.push(mixin);
				return app;
			},
			component(name, component) {
				if (!component) return context.components[name];
				context.components[name] = component;
				return app;
			},
			directive(name, directive) {
				if (!directive) return context.directives[name];
				context.directives[name] = directive;
				return app;
			},
			mount(rootContainer, isHydrate, namespace) {
				if (!isMounted) {
					const vnode = app._ceVNode || createVNode(rootComponent, rootProps);
					vnode.appContext = context;
					if (namespace === true) namespace = "svg";
					else if (namespace === false) namespace = void 0;
					if (isHydrate && hydrate) hydrate(vnode, rootContainer);
					else render(vnode, rootContainer, namespace);
					isMounted = true;
					app._container = rootContainer;
					rootContainer.__vue_app__ = app;
					return getComponentPublicInstance(vnode.component);
				}
			},
			onUnmount(cleanupFn) {
				pluginCleanupFns.push(cleanupFn);
			},
			unmount() {
				if (isMounted) {
					callWithAsyncErrorHandling(pluginCleanupFns, app._instance, 16);
					render(null, app._container);
					delete app._container.__vue_app__;
				}
			},
			provide(key, value) {
				context.provides[key] = value;
				return app;
			},
			runWithContext(fn) {
				const lastApp = currentApp;
				currentApp = app;
				try {
					return fn();
				} finally {
					currentApp = lastApp;
				}
			}
		};
		return app;
	};
}
var currentApp = null;
function provide(key, value) {
	if (!currentInstance) {} else {
		let provides = currentInstance.provides;
		const parentProvides = currentInstance.parent && currentInstance.parent.provides;
		if (parentProvides === provides) provides = currentInstance.provides = Object.create(parentProvides);
		provides[key] = value;
	}
}
function inject(key, defaultValue, treatDefaultAsFactory = false) {
	const instance = currentInstance || currentRenderingInstance;
	if (instance || currentApp) {
		const provides = currentApp ? currentApp._context.provides : instance ? instance.parent == null ? instance.vnode.appContext && instance.vnode.appContext.provides : instance.parent.provides : void 0;
		if (provides && key in provides) return provides[key];
		else if (arguments.length > 1) return treatDefaultAsFactory && isFunction(defaultValue) ? defaultValue.call(instance && instance.proxy) : defaultValue;
	}
}
var internalObjectProto = {};
var createInternalObject = () => Object.create(internalObjectProto);
var isInternalObject = (obj) => Object.getPrototypeOf(obj) === internalObjectProto;
function initProps(instance, rawProps, isStateful, isSSR = false) {
	const props = {};
	const attrs = createInternalObject();
	instance.propsDefaults = /* @__PURE__ */ Object.create(null);
	setFullProps(instance, rawProps, props, attrs);
	for (const key in instance.propsOptions[0]) if (!(key in props)) props[key] = void 0;
	if (isStateful) instance.props = isSSR ? props : shallowReactive(props);
	else if (!instance.type.props) instance.props = attrs;
	else instance.props = props;
	instance.attrs = attrs;
}
function updateProps(instance, rawProps, rawPrevProps, optimized) {
	const { props, attrs, vnode: { patchFlag } } = instance;
	const rawCurrentProps = toRaw(props);
	const [options] = instance.propsOptions;
	let hasAttrsChanged = false;
	if ((optimized || patchFlag > 0) && !(patchFlag & 16)) {
		if (patchFlag & 8) {
			const propsToUpdate = instance.vnode.dynamicProps;
			for (let i = 0; i < propsToUpdate.length; i++) {
				let key = propsToUpdate[i];
				if (isEmitListener(instance.emitsOptions, key)) continue;
				const value = rawProps[key];
				if (options) {
					if (hasOwn(attrs, key)) {
						if (value !== attrs[key]) {
							attrs[key] = value;
							hasAttrsChanged = true;
						}
					} else {
						const camelizedKey = camelize(key);
						props[camelizedKey] = resolvePropValue(options, rawCurrentProps, camelizedKey, value, instance, false);
					}
				} else if (value !== attrs[key]) {
					attrs[key] = value;
					hasAttrsChanged = true;
				}
			}
		}
	} else {
		if (setFullProps(instance, rawProps, props, attrs)) hasAttrsChanged = true;
		let kebabKey;
		for (const key in rawCurrentProps) if (!rawProps || !hasOwn(rawProps, key) && ((kebabKey = hyphenate(key)) === key || !hasOwn(rawProps, kebabKey))) {
			if (options) {
				if (rawPrevProps && (rawPrevProps[key] !== void 0 || rawPrevProps[kebabKey] !== void 0)) props[key] = resolvePropValue(options, rawCurrentProps, key, void 0, instance, true);
			} else delete props[key];
		}
		if (attrs !== rawCurrentProps) {
			for (const key in attrs) if (!rawProps || !hasOwn(rawProps, key) && true) {
				delete attrs[key];
				hasAttrsChanged = true;
			}
		}
	}
	if (hasAttrsChanged) trigger(instance.attrs, "set", "");
}
function setFullProps(instance, rawProps, props, attrs) {
	const [options, needCastKeys] = instance.propsOptions;
	let hasAttrsChanged = false;
	let rawCastValues;
	if (rawProps) for (let key in rawProps) {
		if (isReservedProp(key)) continue;
		const value = rawProps[key];
		let camelKey;
		if (options && hasOwn(options, camelKey = camelize(key))) {
			if (!needCastKeys || !needCastKeys.includes(camelKey)) props[camelKey] = value;
			else (rawCastValues || (rawCastValues = {}))[camelKey] = value;
		} else if (!isEmitListener(instance.emitsOptions, key)) {
			if (!(key in attrs) || value !== attrs[key]) {
				attrs[key] = value;
				hasAttrsChanged = true;
			}
		}
	}
	if (needCastKeys) {
		const rawCurrentProps = toRaw(props);
		const castValues = rawCastValues || EMPTY_OBJ;
		for (let i = 0; i < needCastKeys.length; i++) {
			const key = needCastKeys[i];
			props[key] = resolvePropValue(options, rawCurrentProps, key, castValues[key], instance, !hasOwn(castValues, key));
		}
	}
	return hasAttrsChanged;
}
function resolvePropValue(options, props, key, value, instance, isAbsent) {
	const opt = options[key];
	if (opt != null) {
		const hasDefault = hasOwn(opt, "default");
		if (hasDefault && value === void 0) {
			const defaultValue = opt.default;
			if (opt.type !== Function && !opt.skipFactory && isFunction(defaultValue)) {
				const { propsDefaults } = instance;
				if (key in propsDefaults) value = propsDefaults[key];
				else {
					const reset = setCurrentInstance(instance);
					value = propsDefaults[key] = defaultValue.call(null, props);
					reset();
				}
			} else value = defaultValue;
			if (instance.ce) instance.ce._setProp(key, value);
		}
		if (opt[0]) {
			if (isAbsent && !hasDefault) value = false;
			else if (opt[1] && (value === "" || value === hyphenate(key))) value = true;
		}
	}
	return value;
}
var mixinPropsCache = /* @__PURE__ */ new WeakMap();
function normalizePropsOptions(comp, appContext, asMixin = false) {
	const cache = asMixin ? mixinPropsCache : appContext.propsCache;
	const cached = cache.get(comp);
	if (cached) return cached;
	const raw = comp.props;
	const normalized = {};
	const needCastKeys = [];
	let hasExtends = false;
	if (!isFunction(comp)) {
		const extendProps = (raw2) => {
			hasExtends = true;
			const [props, keys] = normalizePropsOptions(raw2, appContext, true);
			extend(normalized, props);
			if (keys) needCastKeys.push(...keys);
		};
		if (!asMixin && appContext.mixins.length) appContext.mixins.forEach(extendProps);
		if (comp.extends) extendProps(comp.extends);
		if (comp.mixins) comp.mixins.forEach(extendProps);
	}
	if (!raw && !hasExtends) {
		if (isObject(comp)) cache.set(comp, EMPTY_ARR);
		return EMPTY_ARR;
	}
	if (isArray(raw)) for (let i = 0; i < raw.length; i++) {
		const normalizedKey = camelize(raw[i]);
		if (validatePropName(normalizedKey)) normalized[normalizedKey] = EMPTY_OBJ;
	}
	else if (raw) for (const key in raw) {
		const normalizedKey = camelize(key);
		if (validatePropName(normalizedKey)) {
			const opt = raw[key];
			const prop = normalized[normalizedKey] = isArray(opt) || isFunction(opt) ? { type: opt } : extend({}, opt);
			const propType = prop.type;
			let shouldCast = false;
			let shouldCastTrue = true;
			if (isArray(propType)) for (let index = 0; index < propType.length; ++index) {
				const type = propType[index];
				const typeName = isFunction(type) && type.name;
				if (typeName === "Boolean") {
					shouldCast = true;
					break;
				} else if (typeName === "String") shouldCastTrue = false;
			}
			else shouldCast = isFunction(propType) && propType.name === "Boolean";
			prop[0] = shouldCast;
			prop[1] = shouldCastTrue;
			if (shouldCast || hasOwn(prop, "default")) needCastKeys.push(normalizedKey);
		}
	}
	const res = [normalized, needCastKeys];
	if (isObject(comp)) cache.set(comp, res);
	return res;
}
function validatePropName(key) {
	if (key[0] !== "$" && !isReservedProp(key)) return true;
	return false;
}
var isInternalKey = (key) => key[0] === "_" || key === "$stable";
var normalizeSlotValue = (value) => isArray(value) ? value.map(normalizeVNode) : [normalizeVNode(value)];
var normalizeSlot = (key, rawSlot, ctx) => {
	if (rawSlot._n) return rawSlot;
	const normalized = withCtx((...args) => {
		return normalizeSlotValue(rawSlot(...args));
	}, ctx);
	normalized._c = false;
	return normalized;
};
var normalizeObjectSlots = (rawSlots, slots, instance) => {
	const ctx = rawSlots._ctx;
	for (const key in rawSlots) {
		if (isInternalKey(key)) continue;
		const value = rawSlots[key];
		if (isFunction(value)) slots[key] = normalizeSlot(key, value, ctx);
		else if (value != null) {
			const normalized = normalizeSlotValue(value);
			slots[key] = () => normalized;
		}
	}
};
var normalizeVNodeSlots = (instance, children) => {
	const normalized = normalizeSlotValue(children);
	instance.slots.default = () => normalized;
};
var assignSlots = (slots, children, optimized) => {
	for (const key in children) if (optimized || key !== "_") slots[key] = children[key];
};
var initSlots = (instance, children, optimized) => {
	const slots = instance.slots = createInternalObject();
	if (instance.vnode.shapeFlag & 32) {
		const type = children._;
		if (type) {
			assignSlots(slots, children, optimized);
			if (optimized) def(slots, "_", type, true);
		} else normalizeObjectSlots(children, slots);
	} else if (children) normalizeVNodeSlots(instance, children);
};
var updateSlots = (instance, children, optimized) => {
	const { vnode, slots } = instance;
	let needDeletionCheck = true;
	let deletionComparisonTarget = EMPTY_OBJ;
	if (vnode.shapeFlag & 32) {
		const type = children._;
		if (type) {
			if (optimized && type === 1) needDeletionCheck = false;
			else assignSlots(slots, children, optimized);
		} else {
			needDeletionCheck = !children.$stable;
			normalizeObjectSlots(children, slots);
		}
		deletionComparisonTarget = children;
	} else if (children) {
		normalizeVNodeSlots(instance, children);
		deletionComparisonTarget = { default: 1 };
	}
	if (needDeletionCheck) {
		for (const key in slots) if (!isInternalKey(key) && deletionComparisonTarget[key] == null) delete slots[key];
	}
};
var queuePostRenderEffect = queueEffectWithSuspense;
function createRenderer(options) {
	return baseCreateRenderer(options);
}
function baseCreateRenderer(options, createHydrationFns) {
	const target = getGlobalThis();
	target.__VUE__ = true;
	const { insert: hostInsert, remove: hostRemove, patchProp: hostPatchProp, createElement: hostCreateElement, createText: hostCreateText, createComment: hostCreateComment, setText: hostSetText, setElementText: hostSetElementText, parentNode: hostParentNode, nextSibling: hostNextSibling, setScopeId: hostSetScopeId = NOOP, insertStaticContent: hostInsertStaticContent } = options;
	const patch = (n1, n2, container, anchor = null, parentComponent = null, parentSuspense = null, namespace = void 0, slotScopeIds = null, optimized = !!n2.dynamicChildren) => {
		if (n1 === n2) return;
		if (n1 && !isSameVNodeType(n1, n2)) {
			anchor = getNextHostNode(n1);
			unmount(n1, parentComponent, parentSuspense, true);
			n1 = null;
		}
		if (n2.patchFlag === -2) {
			optimized = false;
			n2.dynamicChildren = null;
		}
		const { type, ref, shapeFlag } = n2;
		switch (type) {
			case Text:
				processText(n1, n2, container, anchor);
				break;
			case Comment:
				processCommentNode(n1, n2, container, anchor);
				break;
			case Static:
				if (n1 == null) mountStaticNode(n2, container, anchor, namespace);
				break;
			case Fragment:
				processFragment(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
				break;
			default: if (shapeFlag & 1) processElement(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
			else if (shapeFlag & 6) processComponent(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
			else if (shapeFlag & 64) type.process(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, internals);
			else if (shapeFlag & 128) type.process(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, internals);
		}
		if (ref != null && parentComponent) setRef(ref, n1 && n1.ref, parentSuspense, n2 || n1, !n2);
	};
	const processText = (n1, n2, container, anchor) => {
		if (n1 == null) hostInsert(n2.el = hostCreateText(n2.children), container, anchor);
		else {
			const el = n2.el = n1.el;
			if (n2.children !== n1.children) hostSetText(el, n2.children);
		}
	};
	const processCommentNode = (n1, n2, container, anchor) => {
		if (n1 == null) hostInsert(n2.el = hostCreateComment(n2.children || ""), container, anchor);
		else n2.el = n1.el;
	};
	const mountStaticNode = (n2, container, anchor, namespace) => {
		[n2.el, n2.anchor] = hostInsertStaticContent(n2.children, container, anchor, namespace, n2.el, n2.anchor);
	};
	const moveStaticNode = ({ el, anchor }, container, nextSibling) => {
		let next;
		while (el && el !== anchor) {
			next = hostNextSibling(el);
			hostInsert(el, container, nextSibling);
			el = next;
		}
		hostInsert(anchor, container, nextSibling);
	};
	const removeStaticNode = ({ el, anchor }) => {
		let next;
		while (el && el !== anchor) {
			next = hostNextSibling(el);
			hostRemove(el);
			el = next;
		}
		hostRemove(anchor);
	};
	const processElement = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		if (n2.type === "svg") namespace = "svg";
		else if (n2.type === "math") namespace = "mathml";
		if (n1 == null) mountElement(n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
		else patchElement(n1, n2, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
	};
	const mountElement = (vnode, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		let el;
		let vnodeHook;
		const { props, shapeFlag, transition, dirs } = vnode;
		el = vnode.el = hostCreateElement(vnode.type, namespace, props && props.is, props);
		if (shapeFlag & 8) hostSetElementText(el, vnode.children);
		else if (shapeFlag & 16) mountChildren(vnode.children, el, null, parentComponent, parentSuspense, resolveChildrenNamespace(vnode, namespace), slotScopeIds, optimized);
		if (dirs) invokeDirectiveHook(vnode, null, parentComponent, "created");
		setScopeId(el, vnode, vnode.scopeId, slotScopeIds, parentComponent);
		if (props) {
			for (const key in props) if (key !== "value" && !isReservedProp(key)) hostPatchProp(el, key, null, props[key], namespace, parentComponent);
			if ("value" in props) hostPatchProp(el, "value", null, props.value, namespace);
			if (vnodeHook = props.onVnodeBeforeMount) invokeVNodeHook(vnodeHook, parentComponent, vnode);
		}
		if (dirs) invokeDirectiveHook(vnode, null, parentComponent, "beforeMount");
		const needCallTransitionHooks = needTransition(parentSuspense, transition);
		if (needCallTransitionHooks) transition.beforeEnter(el);
		hostInsert(el, container, anchor);
		if ((vnodeHook = props && props.onVnodeMounted) || needCallTransitionHooks || dirs) queuePostRenderEffect(() => {
			vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
			needCallTransitionHooks && transition.enter(el);
			dirs && invokeDirectiveHook(vnode, null, parentComponent, "mounted");
		}, parentSuspense);
	};
	const setScopeId = (el, vnode, scopeId, slotScopeIds, parentComponent) => {
		if (scopeId) hostSetScopeId(el, scopeId);
		if (slotScopeIds) for (let i = 0; i < slotScopeIds.length; i++) hostSetScopeId(el, slotScopeIds[i]);
		if (parentComponent) {
			let subTree = parentComponent.subTree;
			if (vnode === subTree || isSuspense(subTree.type) && (subTree.ssContent === vnode || subTree.ssFallback === vnode)) {
				const parentVNode = parentComponent.vnode;
				setScopeId(el, parentVNode, parentVNode.scopeId, parentVNode.slotScopeIds, parentComponent.parent);
			}
		}
	};
	const mountChildren = (children, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, start = 0) => {
		for (let i = start; i < children.length; i++) {
			const child = children[i] = optimized ? cloneIfMounted(children[i]) : normalizeVNode(children[i]);
			patch(null, child, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
		}
	};
	const patchElement = (n1, n2, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		const el = n2.el = n1.el;
		let { patchFlag, dynamicChildren, dirs } = n2;
		patchFlag |= n1.patchFlag & 16;
		const oldProps = n1.props || EMPTY_OBJ;
		const newProps = n2.props || EMPTY_OBJ;
		let vnodeHook;
		parentComponent && toggleRecurse(parentComponent, false);
		if (vnodeHook = newProps.onVnodeBeforeUpdate) invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
		if (dirs) invokeDirectiveHook(n2, n1, parentComponent, "beforeUpdate");
		parentComponent && toggleRecurse(parentComponent, true);
		if (oldProps.innerHTML && newProps.innerHTML == null || oldProps.textContent && newProps.textContent == null) hostSetElementText(el, "");
		if (dynamicChildren) patchBlockChildren(n1.dynamicChildren, dynamicChildren, el, parentComponent, parentSuspense, resolveChildrenNamespace(n2, namespace), slotScopeIds);
		else if (!optimized) patchChildren(n1, n2, el, null, parentComponent, parentSuspense, resolveChildrenNamespace(n2, namespace), slotScopeIds, false);
		if (patchFlag > 0) {
			if (patchFlag & 16) patchProps(el, oldProps, newProps, parentComponent, namespace);
			else {
				if (patchFlag & 2) {
					if (oldProps.class !== newProps.class) hostPatchProp(el, "class", null, newProps.class, namespace);
				}
				if (patchFlag & 4) hostPatchProp(el, "style", oldProps.style, newProps.style, namespace);
				if (patchFlag & 8) {
					const propsToUpdate = n2.dynamicProps;
					for (let i = 0; i < propsToUpdate.length; i++) {
						const key = propsToUpdate[i];
						const prev = oldProps[key];
						const next = newProps[key];
						if (next !== prev || key === "value") hostPatchProp(el, key, prev, next, namespace, parentComponent);
					}
				}
			}
			if (patchFlag & 1) {
				if (n1.children !== n2.children) hostSetElementText(el, n2.children);
			}
		} else if (!optimized && dynamicChildren == null) patchProps(el, oldProps, newProps, parentComponent, namespace);
		if ((vnodeHook = newProps.onVnodeUpdated) || dirs) queuePostRenderEffect(() => {
			vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
			dirs && invokeDirectiveHook(n2, n1, parentComponent, "updated");
		}, parentSuspense);
	};
	const patchBlockChildren = (oldChildren, newChildren, fallbackContainer, parentComponent, parentSuspense, namespace, slotScopeIds) => {
		for (let i = 0; i < newChildren.length; i++) {
			const oldVNode = oldChildren[i];
			const newVNode = newChildren[i];
			const container = oldVNode.el && (oldVNode.type === Fragment || !isSameVNodeType(oldVNode, newVNode) || oldVNode.shapeFlag & 70) ? hostParentNode(oldVNode.el) : fallbackContainer;
			patch(oldVNode, newVNode, container, null, parentComponent, parentSuspense, namespace, slotScopeIds, true);
		}
	};
	const patchProps = (el, oldProps, newProps, parentComponent, namespace) => {
		if (oldProps !== newProps) {
			if (oldProps !== EMPTY_OBJ) {
				for (const key in oldProps) if (!isReservedProp(key) && !(key in newProps)) hostPatchProp(el, key, oldProps[key], null, namespace, parentComponent);
			}
			for (const key in newProps) {
				if (isReservedProp(key)) continue;
				const next = newProps[key];
				const prev = oldProps[key];
				if (next !== prev && key !== "value") hostPatchProp(el, key, prev, next, namespace, parentComponent);
			}
			if ("value" in newProps) hostPatchProp(el, "value", oldProps.value, newProps.value, namespace);
		}
	};
	const processFragment = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		const fragmentStartAnchor = n2.el = n1 ? n1.el : hostCreateText("");
		const fragmentEndAnchor = n2.anchor = n1 ? n1.anchor : hostCreateText("");
		let { patchFlag, dynamicChildren, slotScopeIds: fragmentSlotScopeIds } = n2;
		if (fragmentSlotScopeIds) slotScopeIds = slotScopeIds ? slotScopeIds.concat(fragmentSlotScopeIds) : fragmentSlotScopeIds;
		if (n1 == null) {
			hostInsert(fragmentStartAnchor, container, anchor);
			hostInsert(fragmentEndAnchor, container, anchor);
			mountChildren(n2.children || [], container, fragmentEndAnchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
		} else if (patchFlag > 0 && patchFlag & 64 && dynamicChildren && n1.dynamicChildren) {
			patchBlockChildren(n1.dynamicChildren, dynamicChildren, container, parentComponent, parentSuspense, namespace, slotScopeIds);
			if (n2.key != null || parentComponent && n2 === parentComponent.subTree) traverseStaticChildren(n1, n2, true);
		} else patchChildren(n1, n2, container, fragmentEndAnchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
	};
	const processComponent = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		n2.slotScopeIds = slotScopeIds;
		if (n1 == null) {
			if (n2.shapeFlag & 512) parentComponent.ctx.activate(n2, container, anchor, namespace, optimized);
			else mountComponent(n2, container, anchor, parentComponent, parentSuspense, namespace, optimized);
		} else updateComponent(n1, n2, optimized);
	};
	const mountComponent = (initialVNode, container, anchor, parentComponent, parentSuspense, namespace, optimized) => {
		const instance = initialVNode.component = createComponentInstance(initialVNode, parentComponent, parentSuspense);
		if (isKeepAlive(initialVNode)) instance.ctx.renderer = internals;
		setupComponent(instance, false, optimized);
		if (instance.asyncDep) {
			parentSuspense && parentSuspense.registerDep(instance, setupRenderEffect, optimized);
			if (!initialVNode.el) {
				const placeholder = instance.subTree = createVNode(Comment);
				processCommentNode(null, placeholder, container, anchor);
			}
		} else setupRenderEffect(instance, initialVNode, container, anchor, parentSuspense, namespace, optimized);
	};
	const updateComponent = (n1, n2, optimized) => {
		const instance = n2.component = n1.component;
		if (shouldUpdateComponent(n1, n2, optimized)) {
			if (instance.asyncDep && !instance.asyncResolved) {
				updateComponentPreRender(instance, n2, optimized);
				return;
			} else {
				instance.next = n2;
				instance.update();
			}
		} else {
			n2.el = n1.el;
			instance.vnode = n2;
		}
	};
	const setupRenderEffect = (instance, initialVNode, container, anchor, parentSuspense, namespace, optimized) => {
		const componentUpdateFn = () => {
			if (!instance.isMounted) {
				let vnodeHook;
				const { el, props } = initialVNode;
				const { bm, m, parent, root, type } = instance;
				const isAsyncWrapperVNode = isAsyncWrapper(initialVNode);
				toggleRecurse(instance, false);
				if (bm) invokeArrayFns(bm);
				if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeBeforeMount)) invokeVNodeHook(vnodeHook, parent, initialVNode);
				toggleRecurse(instance, true);
				if (el && hydrateNode) {
					const hydrateSubTree = () => {
						instance.subTree = renderComponentRoot(instance);
						hydrateNode(el, instance.subTree, instance, parentSuspense, null);
					};
					if (isAsyncWrapperVNode && type.__asyncHydrate) type.__asyncHydrate(el, instance, hydrateSubTree);
					else hydrateSubTree();
				} else {
					if (root.ce) root.ce._injectChildStyle(type);
					const subTree = instance.subTree = renderComponentRoot(instance);
					patch(null, subTree, container, anchor, instance, parentSuspense, namespace);
					initialVNode.el = subTree.el;
				}
				if (m) queuePostRenderEffect(m, parentSuspense);
				if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeMounted)) {
					const scopedInitialVNode = initialVNode;
					queuePostRenderEffect(() => invokeVNodeHook(vnodeHook, parent, scopedInitialVNode), parentSuspense);
				}
				if (initialVNode.shapeFlag & 256 || parent && isAsyncWrapper(parent.vnode) && parent.vnode.shapeFlag & 256) instance.a && queuePostRenderEffect(instance.a, parentSuspense);
				instance.isMounted = true;
				initialVNode = container = anchor = null;
			} else {
				let { next, bu, u, parent, vnode } = instance;
				{
					const nonHydratedAsyncRoot = locateNonHydratedAsyncRoot(instance);
					if (nonHydratedAsyncRoot) {
						if (next) {
							next.el = vnode.el;
							updateComponentPreRender(instance, next, optimized);
						}
						nonHydratedAsyncRoot.asyncDep.then(() => {
							if (!instance.isUnmounted) componentUpdateFn();
						});
						return;
					}
				}
				let originNext = next;
				let vnodeHook;
				toggleRecurse(instance, false);
				if (next) {
					next.el = vnode.el;
					updateComponentPreRender(instance, next, optimized);
				} else next = vnode;
				if (bu) invokeArrayFns(bu);
				if (vnodeHook = next.props && next.props.onVnodeBeforeUpdate) invokeVNodeHook(vnodeHook, parent, next, vnode);
				toggleRecurse(instance, true);
				const nextTree = renderComponentRoot(instance);
				const prevTree = instance.subTree;
				instance.subTree = nextTree;
				patch(prevTree, nextTree, hostParentNode(prevTree.el), getNextHostNode(prevTree), instance, parentSuspense, namespace);
				next.el = nextTree.el;
				if (originNext === null) updateHOCHostEl(instance, nextTree.el);
				if (u) queuePostRenderEffect(u, parentSuspense);
				if (vnodeHook = next.props && next.props.onVnodeUpdated) queuePostRenderEffect(() => invokeVNodeHook(vnodeHook, parent, next, vnode), parentSuspense);
			}
		};
		instance.scope.on();
		const effect = instance.effect = new ReactiveEffect(componentUpdateFn);
		instance.scope.off();
		const update = instance.update = effect.run.bind(effect);
		const job = instance.job = effect.runIfDirty.bind(effect);
		job.i = instance;
		job.id = instance.uid;
		effect.scheduler = () => queueJob(job);
		toggleRecurse(instance, true);
		update();
	};
	const updateComponentPreRender = (instance, nextVNode, optimized) => {
		nextVNode.component = instance;
		const prevProps = instance.vnode.props;
		instance.vnode = nextVNode;
		instance.next = null;
		updateProps(instance, nextVNode.props, prevProps, optimized);
		updateSlots(instance, nextVNode.children, optimized);
		pauseTracking();
		flushPreFlushCbs(instance);
		resetTracking();
	};
	const patchChildren = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized = false) => {
		const c1 = n1 && n1.children;
		const prevShapeFlag = n1 ? n1.shapeFlag : 0;
		const c2 = n2.children;
		const { patchFlag, shapeFlag } = n2;
		if (patchFlag > 0) {
			if (patchFlag & 128) {
				patchKeyedChildren(c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
				return;
			} else if (patchFlag & 256) {
				patchUnkeyedChildren(c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
				return;
			}
		}
		if (shapeFlag & 8) {
			if (prevShapeFlag & 16) unmountChildren(c1, parentComponent, parentSuspense);
			if (c2 !== c1) hostSetElementText(container, c2);
		} else if (prevShapeFlag & 16) {
			if (shapeFlag & 16) patchKeyedChildren(c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
			else unmountChildren(c1, parentComponent, parentSuspense, true);
		} else {
			if (prevShapeFlag & 8) hostSetElementText(container, "");
			if (shapeFlag & 16) mountChildren(c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
		}
	};
	const patchUnkeyedChildren = (c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		c1 = c1 || EMPTY_ARR;
		c2 = c2 || EMPTY_ARR;
		const oldLength = c1.length;
		const newLength = c2.length;
		const commonLength = Math.min(oldLength, newLength);
		let i = 0;
		for (; i < commonLength; i++) {
			const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
			patch(c1[i], nextChild, container, null, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
		}
		if (oldLength > newLength) unmountChildren(c1, parentComponent, parentSuspense, true, false, commonLength);
		else mountChildren(c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, commonLength);
	};
	const patchKeyedChildren = (c1, c2, container, parentAnchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
		let i = 0;
		const l2 = c2.length;
		let e1 = c1.length - 1;
		let e2 = l2 - 1;
		while (i <= e1 && i <= e2) {
			const n1 = c1[i];
			const n2 = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
			if (isSameVNodeType(n1, n2)) patch(n1, n2, container, null, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
			else break;
			i++;
		}
		while (i <= e1 && i <= e2) {
			const n1 = c1[e1];
			const n2 = c2[e2] = optimized ? cloneIfMounted(c2[e2]) : normalizeVNode(c2[e2]);
			if (isSameVNodeType(n1, n2)) patch(n1, n2, container, null, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
			else break;
			e1--;
			e2--;
		}
		if (i > e1) {
			if (i <= e2) {
				const nextPos = e2 + 1;
				const anchor = nextPos < l2 ? c2[nextPos].el : parentAnchor;
				while (i <= e2) {
					patch(null, c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]), container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
					i++;
				}
			}
		} else if (i > e2) while (i <= e1) {
			unmount(c1[i], parentComponent, parentSuspense, true);
			i++;
		}
		else {
			const s1 = i;
			const s2 = i;
			const keyToNewIndexMap = /* @__PURE__ */ new Map();
			for (i = s2; i <= e2; i++) {
				const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
				if (nextChild.key != null) keyToNewIndexMap.set(nextChild.key, i);
			}
			let j;
			let patched = 0;
			const toBePatched = e2 - s2 + 1;
			let moved = false;
			let maxNewIndexSoFar = 0;
			const newIndexToOldIndexMap = new Array(toBePatched);
			for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0;
			for (i = s1; i <= e1; i++) {
				const prevChild = c1[i];
				if (patched >= toBePatched) {
					unmount(prevChild, parentComponent, parentSuspense, true);
					continue;
				}
				let newIndex;
				if (prevChild.key != null) newIndex = keyToNewIndexMap.get(prevChild.key);
				else for (j = s2; j <= e2; j++) if (newIndexToOldIndexMap[j - s2] === 0 && isSameVNodeType(prevChild, c2[j])) {
					newIndex = j;
					break;
				}
				if (newIndex === void 0) unmount(prevChild, parentComponent, parentSuspense, true);
				else {
					newIndexToOldIndexMap[newIndex - s2] = i + 1;
					if (newIndex >= maxNewIndexSoFar) maxNewIndexSoFar = newIndex;
					else moved = true;
					patch(prevChild, c2[newIndex], container, null, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
					patched++;
				}
			}
			const increasingNewIndexSequence = moved ? getSequence(newIndexToOldIndexMap) : EMPTY_ARR;
			j = increasingNewIndexSequence.length - 1;
			for (i = toBePatched - 1; i >= 0; i--) {
				const nextIndex = s2 + i;
				const nextChild = c2[nextIndex];
				const anchor = nextIndex + 1 < l2 ? c2[nextIndex + 1].el : parentAnchor;
				if (newIndexToOldIndexMap[i] === 0) patch(null, nextChild, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized);
				else if (moved) {
					if (j < 0 || i !== increasingNewIndexSequence[j]) move(nextChild, container, anchor, 2);
					else j--;
				}
			}
		}
	};
	const move = (vnode, container, anchor, moveType, parentSuspense = null) => {
		const { el, type, transition, children, shapeFlag } = vnode;
		if (shapeFlag & 6) {
			move(vnode.component.subTree, container, anchor, moveType);
			return;
		}
		if (shapeFlag & 128) {
			vnode.suspense.move(container, anchor, moveType);
			return;
		}
		if (shapeFlag & 64) {
			type.move(vnode, container, anchor, internals);
			return;
		}
		if (type === Fragment) {
			hostInsert(el, container, anchor);
			for (let i = 0; i < children.length; i++) move(children[i], container, anchor, moveType);
			hostInsert(vnode.anchor, container, anchor);
			return;
		}
		if (type === Static) {
			moveStaticNode(vnode, container, anchor);
			return;
		}
		if (moveType !== 2 && shapeFlag & 1 && transition) {
			if (moveType === 0) {
				transition.beforeEnter(el);
				hostInsert(el, container, anchor);
				queuePostRenderEffect(() => transition.enter(el), parentSuspense);
			} else {
				const { leave, delayLeave, afterLeave } = transition;
				const remove2 = () => hostInsert(el, container, anchor);
				const performLeave = () => {
					leave(el, () => {
						remove2();
						afterLeave && afterLeave();
					});
				};
				if (delayLeave) delayLeave(el, remove2, performLeave);
				else performLeave();
			}
		} else hostInsert(el, container, anchor);
	};
	const unmount = (vnode, parentComponent, parentSuspense, doRemove = false, optimized = false) => {
		const { type, props, ref, children, dynamicChildren, shapeFlag, patchFlag, dirs, cacheIndex } = vnode;
		if (patchFlag === -2) optimized = false;
		if (ref != null) setRef(ref, null, parentSuspense, vnode, true);
		if (cacheIndex != null) parentComponent.renderCache[cacheIndex] = void 0;
		if (shapeFlag & 256) {
			parentComponent.ctx.deactivate(vnode);
			return;
		}
		const shouldInvokeDirs = shapeFlag & 1 && dirs;
		const shouldInvokeVnodeHook = !isAsyncWrapper(vnode);
		let vnodeHook;
		if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeBeforeUnmount)) invokeVNodeHook(vnodeHook, parentComponent, vnode);
		if (shapeFlag & 6) unmountComponent(vnode.component, parentSuspense, doRemove);
		else {
			if (shapeFlag & 128) {
				vnode.suspense.unmount(parentSuspense, doRemove);
				return;
			}
			if (shouldInvokeDirs) invokeDirectiveHook(vnode, null, parentComponent, "beforeUnmount");
			if (shapeFlag & 64) vnode.type.remove(vnode, parentComponent, parentSuspense, internals, doRemove);
			else if (dynamicChildren && !dynamicChildren.hasOnce && (type !== Fragment || patchFlag > 0 && patchFlag & 64)) unmountChildren(dynamicChildren, parentComponent, parentSuspense, false, true);
			else if (type === Fragment && patchFlag & 384 || !optimized && shapeFlag & 16) unmountChildren(children, parentComponent, parentSuspense);
			if (doRemove) remove(vnode);
		}
		if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeUnmounted) || shouldInvokeDirs) queuePostRenderEffect(() => {
			vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
			shouldInvokeDirs && invokeDirectiveHook(vnode, null, parentComponent, "unmounted");
		}, parentSuspense);
	};
	const remove = (vnode) => {
		const { type, el, anchor, transition } = vnode;
		if (type === Fragment) {
			removeFragment(el, anchor);
			return;
		}
		if (type === Static) {
			removeStaticNode(vnode);
			return;
		}
		const performRemove = () => {
			hostRemove(el);
			if (transition && !transition.persisted && transition.afterLeave) transition.afterLeave();
		};
		if (vnode.shapeFlag & 1 && transition && !transition.persisted) {
			const { leave, delayLeave } = transition;
			const performLeave = () => leave(el, performRemove);
			if (delayLeave) delayLeave(vnode.el, performRemove, performLeave);
			else performLeave();
		} else performRemove();
	};
	const removeFragment = (cur, end) => {
		let next;
		while (cur !== end) {
			next = hostNextSibling(cur);
			hostRemove(cur);
			cur = next;
		}
		hostRemove(end);
	};
	const unmountComponent = (instance, parentSuspense, doRemove) => {
		const { bum, scope, job, subTree, um, m, a } = instance;
		invalidateMount(m);
		invalidateMount(a);
		if (bum) invokeArrayFns(bum);
		scope.stop();
		if (job) {
			job.flags |= 8;
			unmount(subTree, instance, parentSuspense, doRemove);
		}
		if (um) queuePostRenderEffect(um, parentSuspense);
		queuePostRenderEffect(() => {
			instance.isUnmounted = true;
		}, parentSuspense);
		if (parentSuspense && parentSuspense.pendingBranch && !parentSuspense.isUnmounted && instance.asyncDep && !instance.asyncResolved && instance.suspenseId === parentSuspense.pendingId) {
			parentSuspense.deps--;
			if (parentSuspense.deps === 0) parentSuspense.resolve();
		}
	};
	const unmountChildren = (children, parentComponent, parentSuspense, doRemove = false, optimized = false, start = 0) => {
		for (let i = start; i < children.length; i++) unmount(children[i], parentComponent, parentSuspense, doRemove, optimized);
	};
	const getNextHostNode = (vnode) => {
		if (vnode.shapeFlag & 6) return getNextHostNode(vnode.component.subTree);
		if (vnode.shapeFlag & 128) return vnode.suspense.next();
		const el = hostNextSibling(vnode.anchor || vnode.el);
		const teleportEnd = el && el[TeleportEndKey];
		return teleportEnd ? hostNextSibling(teleportEnd) : el;
	};
	let isFlushing = false;
	const render = (vnode, container, namespace) => {
		if (vnode == null) {
			if (container._vnode) unmount(container._vnode, null, null, true);
		} else patch(container._vnode || null, vnode, container, null, null, null, namespace);
		container._vnode = vnode;
		if (!isFlushing) {
			isFlushing = true;
			flushPreFlushCbs();
			flushPostFlushCbs();
			isFlushing = false;
		}
	};
	const internals = {
		p: patch,
		um: unmount,
		m: move,
		r: remove,
		mt: mountComponent,
		mc: mountChildren,
		pc: patchChildren,
		pbc: patchBlockChildren,
		n: getNextHostNode,
		o: options
	};
	let hydrate;
	let hydrateNode;
	if (createHydrationFns) [hydrate, hydrateNode] = createHydrationFns(internals);
	return {
		render,
		hydrate,
		createApp: createAppAPI(render, hydrate)
	};
}
function resolveChildrenNamespace({ type, props }, currentNamespace) {
	return currentNamespace === "svg" && type === "foreignObject" || currentNamespace === "mathml" && type === "annotation-xml" && props && props.encoding && props.encoding.includes("html") ? void 0 : currentNamespace;
}
function toggleRecurse({ effect, job }, allowed) {
	if (allowed) {
		effect.flags |= 32;
		job.flags |= 4;
	} else {
		effect.flags &= -33;
		job.flags &= -5;
	}
}
function needTransition(parentSuspense, transition) {
	return (!parentSuspense || parentSuspense && !parentSuspense.pendingBranch) && transition && !transition.persisted;
}
function traverseStaticChildren(n1, n2, shallow = false) {
	const ch1 = n1.children;
	const ch2 = n2.children;
	if (isArray(ch1) && isArray(ch2)) for (let i = 0; i < ch1.length; i++) {
		const c1 = ch1[i];
		let c2 = ch2[i];
		if (c2.shapeFlag & 1 && !c2.dynamicChildren) {
			if (c2.patchFlag <= 0 || c2.patchFlag === 32) {
				c2 = ch2[i] = cloneIfMounted(ch2[i]);
				c2.el = c1.el;
			}
			if (!shallow && c2.patchFlag !== -2) traverseStaticChildren(c1, c2);
		}
		if (c2.type === Text) c2.el = c1.el;
	}
}
function getSequence(arr) {
	const p = arr.slice();
	const result = [0];
	let i, j, u, v, c;
	const len = arr.length;
	for (i = 0; i < len; i++) {
		const arrI = arr[i];
		if (arrI !== 0) {
			j = result[result.length - 1];
			if (arr[j] < arrI) {
				p[i] = j;
				result.push(i);
				continue;
			}
			u = 0;
			v = result.length - 1;
			while (u < v) {
				c = u + v >> 1;
				if (arr[result[c]] < arrI) u = c + 1;
				else v = c;
			}
			if (arrI < arr[result[u]]) {
				if (u > 0) p[i] = result[u - 1];
				result[u] = i;
			}
		}
	}
	u = result.length;
	v = result[u - 1];
	while (u-- > 0) {
		result[u] = v;
		v = p[v];
	}
	return result;
}
function locateNonHydratedAsyncRoot(instance) {
	const subComponent = instance.subTree.component;
	if (subComponent) {
		if (subComponent.asyncDep && !subComponent.asyncResolved) return subComponent;
		else return locateNonHydratedAsyncRoot(subComponent);
	}
}
function invalidateMount(hooks) {
	if (hooks) for (let i = 0; i < hooks.length; i++) hooks[i].flags |= 8;
}
var ssrContextKey = Symbol.for("v-scx");
var useSSRContext = () => {
	{
		const ctx = inject(ssrContextKey);
		if (!ctx) {}
		return ctx;
	}
};
function watch(source, cb, options) {
	return doWatch(source, cb, options);
}
function doWatch(source, cb, options = EMPTY_OBJ) {
	const { immediate, deep, flush, once } = options;
	const baseWatchOptions = extend({}, options);
	const runsImmediately = cb && immediate || !cb && flush !== "post";
	let ssrCleanup;
	if (isInSSRComponentSetup) {
		if (flush === "sync") {
			const ctx = useSSRContext();
			ssrCleanup = ctx.__watcherHandles || (ctx.__watcherHandles = []);
		} else if (!runsImmediately) {
			const watchStopHandle = () => {};
			watchStopHandle.stop = NOOP;
			watchStopHandle.resume = NOOP;
			watchStopHandle.pause = NOOP;
			return watchStopHandle;
		}
	}
	const instance = currentInstance;
	baseWatchOptions.call = (fn, type, args) => callWithAsyncErrorHandling(fn, instance, type, args);
	let isPre = false;
	if (flush === "post") baseWatchOptions.scheduler = (job) => {
		queuePostRenderEffect(job, instance && instance.suspense);
	};
	else if (flush !== "sync") {
		isPre = true;
		baseWatchOptions.scheduler = (job, isFirstRun) => {
			if (isFirstRun) job();
			else queueJob(job);
		};
	}
	baseWatchOptions.augmentJob = (job) => {
		if (cb) job.flags |= 4;
		if (isPre) {
			job.flags |= 2;
			if (instance) {
				job.id = instance.uid;
				job.i = instance;
			}
		}
	};
	const watchHandle = watch$1(source, cb, baseWatchOptions);
	if (isInSSRComponentSetup) {
		if (ssrCleanup) ssrCleanup.push(watchHandle);
		else if (runsImmediately) watchHandle();
	}
	return watchHandle;
}
function instanceWatch(source, value, options) {
	const publicThis = this.proxy;
	const getter = isString(source) ? source.includes(".") ? createPathGetter(publicThis, source) : () => publicThis[source] : source.bind(publicThis, publicThis);
	let cb;
	if (isFunction(value)) cb = value;
	else {
		cb = value.handler;
		options = value;
	}
	const reset = setCurrentInstance(this);
	const res = doWatch(getter, cb.bind(publicThis), options);
	reset();
	return res;
}
function createPathGetter(ctx, path) {
	const segments = path.split(".");
	return () => {
		let cur = ctx;
		for (let i = 0; i < segments.length && cur; i++) cur = cur[segments[i]];
		return cur;
	};
}
var getModelModifiers = (props, modelName) => {
	return modelName === "modelValue" || modelName === "model-value" ? props.modelModifiers : props[`${modelName}Modifiers`] || props[`${camelize(modelName)}Modifiers`] || props[`${hyphenate(modelName)}Modifiers`];
};
function emit(instance, event, ...rawArgs) {
	if (instance.isUnmounted) return;
	const props = instance.vnode.props || EMPTY_OBJ;
	let args = rawArgs;
	const isModelListener = event.startsWith("update:");
	const modifiers = isModelListener && getModelModifiers(props, event.slice(7));
	if (modifiers) {
		if (modifiers.trim) args = rawArgs.map((a) => isString(a) ? a.trim() : a);
		if (modifiers.number) args = rawArgs.map(looseToNumber);
	}
	let handlerName;
	let handler = props[handlerName = toHandlerKey(event)] || props[handlerName = toHandlerKey(camelize(event))];
	if (!handler && isModelListener) handler = props[handlerName = toHandlerKey(hyphenate(event))];
	if (handler) callWithAsyncErrorHandling(handler, instance, 6, args);
	const onceHandler = props[handlerName + `Once`];
	if (onceHandler) {
		if (!instance.emitted) instance.emitted = {};
		else if (instance.emitted[handlerName]) return;
		instance.emitted[handlerName] = true;
		callWithAsyncErrorHandling(onceHandler, instance, 6, args);
	}
}
function normalizeEmitsOptions(comp, appContext, asMixin = false) {
	const cache = appContext.emitsCache;
	const cached = cache.get(comp);
	if (cached !== void 0) return cached;
	const raw = comp.emits;
	let normalized = {};
	let hasExtends = false;
	if (!isFunction(comp)) {
		const extendEmits = (raw2) => {
			const normalizedFromExtend = normalizeEmitsOptions(raw2, appContext, true);
			if (normalizedFromExtend) {
				hasExtends = true;
				extend(normalized, normalizedFromExtend);
			}
		};
		if (!asMixin && appContext.mixins.length) appContext.mixins.forEach(extendEmits);
		if (comp.extends) extendEmits(comp.extends);
		if (comp.mixins) comp.mixins.forEach(extendEmits);
	}
	if (!raw && !hasExtends) {
		if (isObject(comp)) cache.set(comp, null);
		return null;
	}
	if (isArray(raw)) raw.forEach((key) => normalized[key] = null);
	else extend(normalized, raw);
	if (isObject(comp)) cache.set(comp, normalized);
	return normalized;
}
function isEmitListener(options, key) {
	if (!options || !isOn(key)) return false;
	key = key.slice(2).replace(/Once$/, "");
	return hasOwn(options, key[0].toLowerCase() + key.slice(1)) || hasOwn(options, hyphenate(key)) || hasOwn(options, key);
}
function renderComponentRoot(instance) {
	const { type: Component, vnode, proxy, withProxy, propsOptions: [propsOptions], slots, attrs, emit, render, renderCache, props, data, setupState, ctx, inheritAttrs } = instance;
	const prev = setCurrentRenderingInstance(instance);
	let result;
	let fallthroughAttrs;
	try {
		if (vnode.shapeFlag & 4) {
			const proxyToUse = withProxy || proxy;
			const thisProxy = proxyToUse;
			result = normalizeVNode(render.call(thisProxy, proxyToUse, renderCache, props, setupState, data, ctx));
			fallthroughAttrs = attrs;
		} else {
			const render2 = Component;
			result = normalizeVNode(render2.length > 1 ? render2(props, {
				attrs,
				slots,
				emit
			}) : render2(props, null));
			fallthroughAttrs = Component.props ? attrs : getFunctionalFallthrough(attrs);
		}
	} catch (err) {
		blockStack.length = 0;
		handleError(err, instance, 1);
		result = createVNode(Comment);
	}
	let root = result;
	if (fallthroughAttrs && inheritAttrs !== false) {
		const keys = Object.keys(fallthroughAttrs);
		const { shapeFlag } = root;
		if (keys.length) {
			if (shapeFlag & 7) {
				if (propsOptions && keys.some(isModelListener)) fallthroughAttrs = filterModelListeners(fallthroughAttrs, propsOptions);
				root = cloneVNode(root, fallthroughAttrs, false, true);
			}
		}
	}
	if (vnode.dirs) {
		root = cloneVNode(root, null, false, true);
		root.dirs = root.dirs ? root.dirs.concat(vnode.dirs) : vnode.dirs;
	}
	if (vnode.transition) setTransitionHooks(root, vnode.transition);
	result = root;
	setCurrentRenderingInstance(prev);
	return result;
}
var getFunctionalFallthrough = (attrs) => {
	let res;
	for (const key in attrs) if (key === "class" || key === "style" || isOn(key)) (res || (res = {}))[key] = attrs[key];
	return res;
};
var filterModelListeners = (attrs, props) => {
	const res = {};
	for (const key in attrs) if (!isModelListener(key) || !(key.slice(9) in props)) res[key] = attrs[key];
	return res;
};
function shouldUpdateComponent(prevVNode, nextVNode, optimized) {
	const { props: prevProps, children: prevChildren, component } = prevVNode;
	const { props: nextProps, children: nextChildren, patchFlag } = nextVNode;
	const emits = component.emitsOptions;
	if (nextVNode.dirs || nextVNode.transition) return true;
	if (optimized && patchFlag >= 0) {
		if (patchFlag & 1024) return true;
		if (patchFlag & 16) {
			if (!prevProps) return !!nextProps;
			return hasPropsChanged(prevProps, nextProps, emits);
		} else if (patchFlag & 8) {
			const dynamicProps = nextVNode.dynamicProps;
			for (let i = 0; i < dynamicProps.length; i++) {
				const key = dynamicProps[i];
				if (nextProps[key] !== prevProps[key] && !isEmitListener(emits, key)) return true;
			}
		}
	} else {
		if (prevChildren || nextChildren) {
			if (!nextChildren || !nextChildren.$stable) return true;
		}
		if (prevProps === nextProps) return false;
		if (!prevProps) return !!nextProps;
		if (!nextProps) return true;
		return hasPropsChanged(prevProps, nextProps, emits);
	}
	return false;
}
function hasPropsChanged(prevProps, nextProps, emitsOptions) {
	const nextKeys = Object.keys(nextProps);
	if (nextKeys.length !== Object.keys(prevProps).length) return true;
	for (let i = 0; i < nextKeys.length; i++) {
		const key = nextKeys[i];
		if (nextProps[key] !== prevProps[key] && !isEmitListener(emitsOptions, key)) return true;
	}
	return false;
}
function updateHOCHostEl({ vnode, parent }, el) {
	while (parent) {
		const root = parent.subTree;
		if (root.suspense && root.suspense.activeBranch === vnode) root.el = vnode.el;
		if (root === vnode) {
			(vnode = parent.vnode).el = el;
			parent = parent.parent;
		} else break;
	}
}
var isSuspense = (type) => type.__isSuspense;
function queueEffectWithSuspense(fn, suspense) {
	if (suspense && suspense.pendingBranch) {
		if (isArray(fn)) suspense.effects.push(...fn);
		else suspense.effects.push(fn);
	} else queuePostFlushCb(fn);
}
var Fragment = Symbol.for("v-fgt");
var Text = Symbol.for("v-txt");
var Comment = Symbol.for("v-cmt");
var Static = Symbol.for("v-stc");
var blockStack = [];
var currentBlock = null;
function openBlock(disableTracking = false) {
	blockStack.push(currentBlock = disableTracking ? null : []);
}
function closeBlock() {
	blockStack.pop();
	currentBlock = blockStack[blockStack.length - 1] || null;
}
var isBlockTreeEnabled = 1;
function setBlockTracking(value, inVOnce = false) {
	isBlockTreeEnabled += value;
	if (value < 0 && currentBlock && inVOnce) currentBlock.hasOnce = true;
}
function setupBlock(vnode) {
	vnode.dynamicChildren = isBlockTreeEnabled > 0 ? currentBlock || EMPTY_ARR : null;
	closeBlock();
	if (isBlockTreeEnabled > 0 && currentBlock) currentBlock.push(vnode);
	return vnode;
}
function createElementBlock(type, props, children, patchFlag, dynamicProps, shapeFlag) {
	return setupBlock(createBaseVNode(type, props, children, patchFlag, dynamicProps, shapeFlag, true));
}
function isVNode(value) {
	return value ? value.__v_isVNode === true : false;
}
function isSameVNodeType(n1, n2) {
	return n1.type === n2.type && n1.key === n2.key;
}
var normalizeKey = ({ key }) => key != null ? key : null;
var normalizeRef = ({ ref, ref_key, ref_for }) => {
	if (typeof ref === "number") ref = "" + ref;
	return ref != null ? isString(ref) || isRef(ref) || isFunction(ref) ? {
		i: currentRenderingInstance,
		r: ref,
		k: ref_key,
		f: !!ref_for
	} : ref : null;
};
function createBaseVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, shapeFlag = type === Fragment ? 0 : 1, isBlockNode = false, needFullChildrenNormalization = false) {
	const vnode = {
		__v_isVNode: true,
		__v_skip: true,
		type,
		props,
		key: props && normalizeKey(props),
		ref: props && normalizeRef(props),
		scopeId: currentScopeId,
		slotScopeIds: null,
		children,
		component: null,
		suspense: null,
		ssContent: null,
		ssFallback: null,
		dirs: null,
		transition: null,
		el: null,
		anchor: null,
		target: null,
		targetStart: null,
		targetAnchor: null,
		staticCount: 0,
		shapeFlag,
		patchFlag,
		dynamicProps,
		dynamicChildren: null,
		appContext: null,
		ctx: currentRenderingInstance
	};
	if (needFullChildrenNormalization) {
		normalizeChildren(vnode, children);
		if (shapeFlag & 128) type.normalize(vnode);
	} else if (children) vnode.shapeFlag |= isString(children) ? 8 : 16;
	if (isBlockTreeEnabled > 0 && !isBlockNode && currentBlock && (vnode.patchFlag > 0 || shapeFlag & 6) && vnode.patchFlag !== 32) currentBlock.push(vnode);
	return vnode;
}
var createVNode = _createVNode;
function _createVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, isBlockNode = false) {
	if (!type || type === NULL_DYNAMIC_COMPONENT) type = Comment;
	if (isVNode(type)) {
		const cloned = cloneVNode(type, props, true);
		if (children) normalizeChildren(cloned, children);
		if (isBlockTreeEnabled > 0 && !isBlockNode && currentBlock) {
			if (cloned.shapeFlag & 6) currentBlock[currentBlock.indexOf(type)] = cloned;
			else currentBlock.push(cloned);
		}
		cloned.patchFlag = -2;
		return cloned;
	}
	if (isClassComponent(type)) type = type.__vccOpts;
	if (props) {
		props = guardReactiveProps(props);
		let { class: klass, style } = props;
		if (klass && !isString(klass)) props.class = normalizeClass(klass);
		if (isObject(style)) {
			if (isProxy(style) && !isArray(style)) style = extend({}, style);
			props.style = normalizeStyle(style);
		}
	}
	const shapeFlag = isString(type) ? 1 : isSuspense(type) ? 128 : isTeleport(type) ? 64 : isObject(type) ? 4 : isFunction(type) ? 2 : 0;
	return createBaseVNode(type, props, children, patchFlag, dynamicProps, shapeFlag, isBlockNode, true);
}
function guardReactiveProps(props) {
	if (!props) return null;
	return isProxy(props) || isInternalObject(props) ? extend({}, props) : props;
}
function cloneVNode(vnode, extraProps, mergeRef = false, cloneTransition = false) {
	const { props, ref, patchFlag, children, transition } = vnode;
	const mergedProps = extraProps ? mergeProps(props || {}, extraProps) : props;
	const cloned = {
		__v_isVNode: true,
		__v_skip: true,
		type: vnode.type,
		props: mergedProps,
		key: mergedProps && normalizeKey(mergedProps),
		ref: extraProps && extraProps.ref ? mergeRef && ref ? isArray(ref) ? ref.concat(normalizeRef(extraProps)) : [ref, normalizeRef(extraProps)] : normalizeRef(extraProps) : ref,
		scopeId: vnode.scopeId,
		slotScopeIds: vnode.slotScopeIds,
		children,
		target: vnode.target,
		targetStart: vnode.targetStart,
		targetAnchor: vnode.targetAnchor,
		staticCount: vnode.staticCount,
		shapeFlag: vnode.shapeFlag,
		patchFlag: extraProps && vnode.type !== Fragment ? patchFlag === -1 ? 16 : patchFlag | 16 : patchFlag,
		dynamicProps: vnode.dynamicProps,
		dynamicChildren: vnode.dynamicChildren,
		appContext: vnode.appContext,
		dirs: vnode.dirs,
		transition,
		component: vnode.component,
		suspense: vnode.suspense,
		ssContent: vnode.ssContent && cloneVNode(vnode.ssContent),
		ssFallback: vnode.ssFallback && cloneVNode(vnode.ssFallback),
		el: vnode.el,
		anchor: vnode.anchor,
		ctx: vnode.ctx,
		ce: vnode.ce
	};
	if (transition && cloneTransition) setTransitionHooks(cloned, transition.clone(cloned));
	return cloned;
}
function createTextVNode(text = " ", flag = 0) {
	return createVNode(Text, null, text, flag);
}
function normalizeVNode(child) {
	if (child == null || typeof child === "boolean") return createVNode(Comment);
	else if (isArray(child)) return createVNode(Fragment, null, child.slice());
	else if (isVNode(child)) return cloneIfMounted(child);
	else return createVNode(Text, null, String(child));
}
function cloneIfMounted(child) {
	return child.el === null && child.patchFlag !== -1 || child.memo ? child : cloneVNode(child);
}
function normalizeChildren(vnode, children) {
	let type = 0;
	const { shapeFlag } = vnode;
	if (children == null) children = null;
	else if (isArray(children)) type = 16;
	else if (typeof children === "object") {
		if (shapeFlag & 65) {
			const slot = children.default;
			if (slot) {
				slot._c && (slot._d = false);
				normalizeChildren(vnode, slot());
				slot._c && (slot._d = true);
			}
			return;
		} else {
			type = 32;
			const slotFlag = children._;
			if (!slotFlag && !isInternalObject(children)) children._ctx = currentRenderingInstance;
			else if (slotFlag === 3 && currentRenderingInstance) {
				if (currentRenderingInstance.slots._ === 1) children._ = 1;
				else {
					children._ = 2;
					vnode.patchFlag |= 1024;
				}
			}
		}
	} else if (isFunction(children)) {
		children = {
			default: children,
			_ctx: currentRenderingInstance
		};
		type = 32;
	} else {
		children = String(children);
		if (shapeFlag & 64) {
			type = 16;
			children = [createTextVNode(children)];
		} else type = 8;
	}
	vnode.children = children;
	vnode.shapeFlag |= type;
}
function mergeProps(...args) {
	const ret = {};
	for (let i = 0; i < args.length; i++) {
		const toMerge = args[i];
		for (const key in toMerge) if (key === "class") {
			if (ret.class !== toMerge.class) ret.class = normalizeClass([ret.class, toMerge.class]);
		} else if (key === "style") ret.style = normalizeStyle([ret.style, toMerge.style]);
		else if (isOn(key)) {
			const existing = ret[key];
			const incoming = toMerge[key];
			if (incoming && existing !== incoming && !(isArray(existing) && existing.includes(incoming))) ret[key] = existing ? [].concat(existing, incoming) : incoming;
		} else if (key !== "") ret[key] = toMerge[key];
	}
	return ret;
}
function invokeVNodeHook(hook, instance, vnode, prevVNode = null) {
	callWithAsyncErrorHandling(hook, instance, 7, [vnode, prevVNode]);
}
var emptyAppContext = createAppContext();
var uid = 0;
function createComponentInstance(vnode, parent, suspense) {
	const type = vnode.type;
	const appContext = (parent ? parent.appContext : vnode.appContext) || emptyAppContext;
	const instance = {
		uid: uid++,
		vnode,
		type,
		parent,
		appContext,
		root: null,
		next: null,
		subTree: null,
		effect: null,
		update: null,
		job: null,
		scope: new EffectScope(true),
		render: null,
		proxy: null,
		exposed: null,
		exposeProxy: null,
		withProxy: null,
		provides: parent ? parent.provides : Object.create(appContext.provides),
		ids: parent ? parent.ids : [
			"",
			0,
			0
		],
		accessCache: null,
		renderCache: [],
		components: null,
		directives: null,
		propsOptions: normalizePropsOptions(type, appContext),
		emitsOptions: normalizeEmitsOptions(type, appContext),
		emit: null,
		emitted: null,
		propsDefaults: EMPTY_OBJ,
		inheritAttrs: type.inheritAttrs,
		ctx: EMPTY_OBJ,
		data: EMPTY_OBJ,
		props: EMPTY_OBJ,
		attrs: EMPTY_OBJ,
		slots: EMPTY_OBJ,
		refs: EMPTY_OBJ,
		setupState: EMPTY_OBJ,
		setupContext: null,
		suspense,
		suspenseId: suspense ? suspense.pendingId : 0,
		asyncDep: null,
		asyncResolved: false,
		isMounted: false,
		isUnmounted: false,
		isDeactivated: false,
		bc: null,
		c: null,
		bm: null,
		m: null,
		bu: null,
		u: null,
		um: null,
		bum: null,
		da: null,
		a: null,
		rtg: null,
		rtc: null,
		ec: null,
		sp: null
	};
	instance.ctx = { _: instance };
	instance.root = parent ? parent.root : instance;
	instance.emit = emit.bind(null, instance);
	if (vnode.ce) vnode.ce(instance);
	return instance;
}
var currentInstance = null;
var internalSetCurrentInstance;
var setInSSRSetupState;
{
	const g = getGlobalThis();
	const registerGlobalSetter = (key, setter) => {
		let setters;
		if (!(setters = g[key])) setters = g[key] = [];
		setters.push(setter);
		return (v) => {
			if (setters.length > 1) setters.forEach((set) => set(v));
			else setters[0](v);
		};
	};
	internalSetCurrentInstance = registerGlobalSetter(`__VUE_INSTANCE_SETTERS__`, (v) => currentInstance = v);
	setInSSRSetupState = registerGlobalSetter(`__VUE_SSR_SETTERS__`, (v) => isInSSRComponentSetup = v);
}
var setCurrentInstance = (instance) => {
	const prev = currentInstance;
	internalSetCurrentInstance(instance);
	instance.scope.on();
	return () => {
		instance.scope.off();
		internalSetCurrentInstance(prev);
	};
};
var unsetCurrentInstance = () => {
	currentInstance && currentInstance.scope.off();
	internalSetCurrentInstance(null);
};
function isStatefulComponent(instance) {
	return instance.vnode.shapeFlag & 4;
}
var isInSSRComponentSetup = false;
function setupComponent(instance, isSSR = false, optimized = false) {
	isSSR && setInSSRSetupState(isSSR);
	const { props, children } = instance.vnode;
	const isStateful = isStatefulComponent(instance);
	initProps(instance, props, isStateful, isSSR);
	initSlots(instance, children, optimized);
	const setupResult = isStateful ? setupStatefulComponent(instance, isSSR) : void 0;
	isSSR && setInSSRSetupState(false);
	return setupResult;
}
function setupStatefulComponent(instance, isSSR) {
	const Component = instance.type;
	instance.accessCache = /* @__PURE__ */ Object.create(null);
	instance.proxy = new Proxy(instance.ctx, PublicInstanceProxyHandlers);
	const { setup } = Component;
	if (setup) {
		pauseTracking();
		const setupContext = instance.setupContext = setup.length > 1 ? createSetupContext(instance) : null;
		const reset = setCurrentInstance(instance);
		const setupResult = callWithErrorHandling(setup, instance, 0, [instance.props, setupContext]);
		const isAsyncSetup = isPromise(setupResult);
		resetTracking();
		reset();
		if ((isAsyncSetup || instance.sp) && !isAsyncWrapper(instance)) markAsyncBoundary(instance);
		if (isAsyncSetup) {
			setupResult.then(unsetCurrentInstance, unsetCurrentInstance);
			if (isSSR) return setupResult.then((resolvedResult) => {
				handleSetupResult(instance, resolvedResult, isSSR);
			}).catch((e) => {
				handleError(e, instance, 0);
			});
			else instance.asyncDep = setupResult;
		} else handleSetupResult(instance, setupResult, isSSR);
	} else finishComponentSetup(instance, isSSR);
}
function handleSetupResult(instance, setupResult, isSSR) {
	if (isFunction(setupResult)) {
		if (instance.type.__ssrInlineRender) instance.ssrRender = setupResult;
		else instance.render = setupResult;
	} else if (isObject(setupResult)) instance.setupState = proxyRefs(setupResult);
	finishComponentSetup(instance, isSSR);
}
function finishComponentSetup(instance, isSSR, skipOptions) {
	const Component = instance.type;
	if (!instance.render) instance.render = Component.render || NOOP;
	{
		const reset = setCurrentInstance(instance);
		pauseTracking();
		try {
			applyOptions(instance);
		} finally {
			resetTracking();
			reset();
		}
	}
}
var attrsProxyHandlers = { get(target, key) {
	track(target, "get", "");
	return target[key];
} };
function createSetupContext(instance) {
	const expose = (exposed) => {
		instance.exposed = exposed || {};
	};
	return {
		attrs: new Proxy(instance.attrs, attrsProxyHandlers),
		slots: instance.slots,
		emit: instance.emit,
		expose
	};
}
function getComponentPublicInstance(instance) {
	if (instance.exposed) return instance.exposeProxy || (instance.exposeProxy = new Proxy(proxyRefs(markRaw(instance.exposed)), {
		get(target, key) {
			if (key in target) return target[key];
			else if (key in publicPropertiesMap) return publicPropertiesMap[key](instance);
		},
		has(target, key) {
			return key in target || key in publicPropertiesMap;
		}
	}));
	else return instance.proxy;
}
function isClassComponent(value) {
	return isFunction(value) && "__vccOpts" in value;
}
var computed = (getterOrOptions, debugOptions) => {
	return computed$1(getterOrOptions, debugOptions, isInSSRComponentSetup);
};
function h(type, propsOrChildren, children) {
	const l = arguments.length;
	if (l === 2) {
		if (isObject(propsOrChildren) && !isArray(propsOrChildren)) {
			if (isVNode(propsOrChildren)) return createVNode(type, null, [propsOrChildren]);
			return createVNode(type, propsOrChildren);
		} else return createVNode(type, null, propsOrChildren);
	} else {
		if (l > 3) children = Array.prototype.slice.call(arguments, 2);
		else if (l === 3 && isVNode(children)) children = [children];
		return createVNode(type, propsOrChildren, children);
	}
}
var version = "3.5.13";
// ../../node_modules/.bun/@vue+runtime-dom@3.5.13/node_modules/@vue/runtime-dom/dist/runtime-dom.esm-bundler.js
/**
* @vue/runtime-dom v3.5.13
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
var policy = void 0;
var tt = typeof window !== "undefined" && window.trustedTypes;
if (tt) try {
	policy = /* @__PURE__ */ tt.createPolicy("vue", { createHTML: (val) => val });
} catch (e) {}
var unsafeToTrustedHTML = policy ? (val) => policy.createHTML(val) : (val) => val;
var svgNS = "http://www.w3.org/2000/svg";
var mathmlNS = "http://www.w3.org/1998/Math/MathML";
var doc = typeof document !== "undefined" ? document : null;
var templateContainer = doc && /* @__PURE__ */ doc.createElement("template");
var nodeOps = {
	insert: (child, parent, anchor) => {
		parent.insertBefore(child, anchor || null);
	},
	remove: (child) => {
		const parent = child.parentNode;
		if (parent) parent.removeChild(child);
	},
	createElement: (tag, namespace, is, props) => {
		const el = namespace === "svg" ? doc.createElementNS(svgNS, tag) : namespace === "mathml" ? doc.createElementNS(mathmlNS, tag) : is ? doc.createElement(tag, { is }) : doc.createElement(tag);
		if (tag === "select" && props && props.multiple != null) el.setAttribute("multiple", props.multiple);
		return el;
	},
	createText: (text) => doc.createTextNode(text),
	createComment: (text) => doc.createComment(text),
	setText: (node, text) => {
		node.nodeValue = text;
	},
	setElementText: (el, text) => {
		el.textContent = text;
	},
	parentNode: (node) => node.parentNode,
	nextSibling: (node) => node.nextSibling,
	querySelector: (selector) => doc.querySelector(selector),
	setScopeId(el, id) {
		el.setAttribute(id, "");
	},
	insertStaticContent(content, parent, anchor, namespace, start, end) {
		const before = anchor ? anchor.previousSibling : parent.lastChild;
		if (start && (start === end || start.nextSibling)) while (true) {
			parent.insertBefore(start.cloneNode(true), anchor);
			if (start === end || !(start = start.nextSibling)) break;
		}
		else {
			templateContainer.innerHTML = unsafeToTrustedHTML(namespace === "svg" ? `<svg>${content}</svg>` : namespace === "mathml" ? `<math>${content}</math>` : content);
			const template = templateContainer.content;
			if (namespace === "svg" || namespace === "mathml") {
				const wrapper = template.firstChild;
				while (wrapper.firstChild) template.appendChild(wrapper.firstChild);
				template.removeChild(wrapper);
			}
			parent.insertBefore(template, anchor);
		}
		return [before ? before.nextSibling : parent.firstChild, anchor ? anchor.previousSibling : parent.lastChild];
	}
};
var vtcKey = Symbol("_vtc");
function patchClass(el, value, isSVG) {
	const transitionClasses = el[vtcKey];
	if (transitionClasses) value = (value ? [value, ...transitionClasses] : [...transitionClasses]).join(" ");
	if (value == null) el.removeAttribute("class");
	else if (isSVG) el.setAttribute("class", value);
	else el.className = value;
}
var vShowOriginalDisplay = Symbol("_vod");
var vShowHidden = Symbol("_vsh");
var CSS_VAR_TEXT = Symbol("");
var displayRE = /(^|;)\s*display\s*:/;
function patchStyle(el, prev, next) {
	const style = el.style;
	const isCssString = isString(next);
	let hasControlledDisplay = false;
	if (next && !isCssString) {
		if (prev) {
			if (!isString(prev)) {
				for (const key in prev) if (next[key] == null) setStyle(style, key, "");
			} else for (const prevStyle of prev.split(";")) {
				const key = prevStyle.slice(0, prevStyle.indexOf(":")).trim();
				if (next[key] == null) setStyle(style, key, "");
			}
		}
		for (const key in next) {
			if (key === "display") hasControlledDisplay = true;
			setStyle(style, key, next[key]);
		}
	} else if (isCssString) {
		if (prev !== next) {
			const cssVarText = style[CSS_VAR_TEXT];
			if (cssVarText) next += ";" + cssVarText;
			style.cssText = next;
			hasControlledDisplay = displayRE.test(next);
		}
	} else if (prev) el.removeAttribute("style");
	if (vShowOriginalDisplay in el) {
		el[vShowOriginalDisplay] = hasControlledDisplay ? style.display : "";
		if (el[vShowHidden]) style.display = "none";
	}
}
var importantRE = /\s*!important$/;
function setStyle(style, name, val) {
	if (isArray(val)) val.forEach((v) => setStyle(style, name, v));
	else {
		if (val == null) val = "";
		if (name.startsWith("--")) style.setProperty(name, val);
		else {
			const prefixed = autoPrefix(style, name);
			if (importantRE.test(val)) style.setProperty(hyphenate(prefixed), val.replace(importantRE, ""), "important");
			else style[prefixed] = val;
		}
	}
}
var prefixes = [
	"Webkit",
	"Moz",
	"ms"
];
var prefixCache = {};
function autoPrefix(style, rawName) {
	const cached = prefixCache[rawName];
	if (cached) return cached;
	let name = camelize(rawName);
	if (name !== "filter" && name in style) return prefixCache[rawName] = name;
	name = capitalize(name);
	for (let i = 0; i < prefixes.length; i++) {
		const prefixed = prefixes[i] + name;
		if (prefixed in style) return prefixCache[rawName] = prefixed;
	}
	return rawName;
}
var xlinkNS = "http://www.w3.org/1999/xlink";
function patchAttr(el, key, value, isSVG, instance, isBoolean = isSpecialBooleanAttr(key)) {
	if (isSVG && key.startsWith("xlink:")) {
		if (value == null) el.removeAttributeNS(xlinkNS, key.slice(6, key.length));
		else el.setAttributeNS(xlinkNS, key, value);
	} else if (value == null || isBoolean && !includeBooleanAttr(value)) el.removeAttribute(key);
	else el.setAttribute(key, isBoolean ? "" : isSymbol(value) ? String(value) : value);
}
function patchDOMProp(el, key, value, parentComponent, attrName) {
	if (key === "innerHTML" || key === "textContent") {
		if (value != null) el[key] = key === "innerHTML" ? unsafeToTrustedHTML(value) : value;
		return;
	}
	const tag = el.tagName;
	if (key === "value" && tag !== "PROGRESS" && !tag.includes("-")) {
		const oldValue = tag === "OPTION" ? el.getAttribute("value") || "" : el.value;
		const newValue = value == null ? el.type === "checkbox" ? "on" : "" : String(value);
		if (oldValue !== newValue || !("_value" in el)) el.value = newValue;
		if (value == null) el.removeAttribute(key);
		el._value = value;
		return;
	}
	let needRemove = false;
	if (value === "" || value == null) {
		const type = typeof el[key];
		if (type === "boolean") value = includeBooleanAttr(value);
		else if (value == null && type === "string") {
			value = "";
			needRemove = true;
		} else if (type === "number") {
			value = 0;
			needRemove = true;
		}
	}
	try {
		el[key] = value;
	} catch (e) {}
	needRemove && el.removeAttribute(attrName || key);
}
function addEventListener(el, event, handler, options) {
	el.addEventListener(event, handler, options);
}
function removeEventListener(el, event, handler, options) {
	el.removeEventListener(event, handler, options);
}
var veiKey = Symbol("_vei");
function patchEvent(el, rawName, prevValue, nextValue, instance = null) {
	const invokers = el[veiKey] || (el[veiKey] = {});
	const existingInvoker = invokers[rawName];
	if (nextValue && existingInvoker) existingInvoker.value = nextValue;
	else {
		const [name, options] = parseName(rawName);
		if (nextValue) addEventListener(el, name, invokers[rawName] = createInvoker(nextValue, instance), options);
		else if (existingInvoker) {
			removeEventListener(el, name, existingInvoker, options);
			invokers[rawName] = void 0;
		}
	}
}
var optionsModifierRE = /(?:Once|Passive|Capture)$/;
function parseName(name) {
	let options;
	if (optionsModifierRE.test(name)) {
		options = {};
		let m;
		while (m = name.match(optionsModifierRE)) {
			name = name.slice(0, name.length - m[0].length);
			options[m[0].toLowerCase()] = true;
		}
	}
	return [name[2] === ":" ? name.slice(3) : hyphenate(name.slice(2)), options];
}
var cachedNow = 0;
var p = /* @__PURE__ */ Promise.resolve();
var getNow = () => cachedNow || (p.then(() => cachedNow = 0), cachedNow = Date.now());
function createInvoker(initialValue, instance) {
	const invoker = (e) => {
		if (!e._vts) e._vts = Date.now();
		else if (e._vts <= invoker.attached) return;
		callWithAsyncErrorHandling(patchStopImmediatePropagation(e, invoker.value), instance, 5, [e]);
	};
	invoker.value = initialValue;
	invoker.attached = getNow();
	return invoker;
}
function patchStopImmediatePropagation(e, value) {
	if (isArray(value)) {
		const originalStop = e.stopImmediatePropagation;
		e.stopImmediatePropagation = () => {
			originalStop.call(e);
			e._stopped = true;
		};
		return value.map((fn) => (e2) => !e2._stopped && fn && fn(e2));
	} else return value;
}
var isNativeOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && key.charCodeAt(2) > 96 && key.charCodeAt(2) < 123;
var patchProp = (el, key, prevValue, nextValue, namespace, parentComponent) => {
	const isSVG = namespace === "svg";
	if (key === "class") patchClass(el, nextValue, isSVG);
	else if (key === "style") patchStyle(el, prevValue, nextValue);
	else if (isOn(key)) {
		if (!isModelListener(key)) patchEvent(el, key, prevValue, nextValue, parentComponent);
	} else if (key[0] === "." ? (key = key.slice(1), true) : key[0] === "^" ? (key = key.slice(1), false) : shouldSetAsProp(el, key, nextValue, isSVG)) {
		patchDOMProp(el, key, nextValue);
		if (!el.tagName.includes("-") && (key === "value" || key === "checked" || key === "selected")) patchAttr(el, key, nextValue, isSVG, parentComponent, key !== "value");
	} else if (el._isVueCE && (/[A-Z]/.test(key) || !isString(nextValue))) patchDOMProp(el, camelize(key), nextValue, parentComponent, key);
	else {
		if (key === "true-value") el._trueValue = nextValue;
		else if (key === "false-value") el._falseValue = nextValue;
		patchAttr(el, key, nextValue, isSVG);
	}
};
function shouldSetAsProp(el, key, value, isSVG) {
	if (isSVG) {
		if (key === "innerHTML" || key === "textContent") return true;
		if (key in el && isNativeOn(key) && isFunction(value)) return true;
		return false;
	}
	if (key === "spellcheck" || key === "draggable" || key === "translate") return false;
	if (key === "form") return false;
	if (key === "list" && el.tagName === "INPUT") return false;
	if (key === "type" && el.tagName === "TEXTAREA") return false;
	if (key === "width" || key === "height") {
		const tag = el.tagName;
		if (tag === "IMG" || tag === "VIDEO" || tag === "CANVAS" || tag === "SOURCE") return false;
	}
	if (isNativeOn(key) && isString(value)) return false;
	return key in el;
}
/*! #__NO_SIDE_EFFECTS__ */
/*! #__NO_SIDE_EFFECTS__ */
var rendererOptions = /* @__PURE__ */ extend({ patchProp }, nodeOps);
var renderer;
function ensureRenderer() {
	return renderer || (renderer = createRenderer(rendererOptions));
}
var createApp = (...args) => {
	const app = ensureRenderer().createApp(...args);
	const { mount } = app;
	app.mount = (containerOrSelector) => {
		const container = normalizeContainer(containerOrSelector);
		if (!container) return;
		const component = app._component;
		if (!isFunction(component) && !component.render && !component.template) component.template = container.innerHTML;
		if (container.nodeType === 1) container.textContent = "";
		const proxy = mount(container, false, resolveRootNamespace(container));
		if (container instanceof Element) {
			container.removeAttribute("v-cloak");
			container.setAttribute("data-v-app", "");
		}
		return proxy;
	};
	return app;
};
function resolveRootNamespace(container) {
	if (container instanceof SVGElement) return "svg";
	if (typeof MathMLElement === "function" && container instanceof MathMLElement) return "mathml";
}
function normalizeContainer(container) {
	if (isString(container)) return document.querySelector(container);
	return container;
}
// ../../packages/spinnaret/src/values.ts
var pct = (n) => ({ pct: n });
var rem = (n) => ({ rem: n });
var vw = (n) => ({ vw: n });
var vh = (n) => ({ vh: n });
var mix = (a, b, percent) => ({ mix: [
	a,
	b,
	percent
] });
var blur = (radius) => ({ blur: radius });
var neg = (value) => ({ neg: value });
var translate = (x, y) => ({ translate: [x, y] });
var side = (width, style, color) => ({ side: color === void 0 ? [width, style] : [
	width,
	style,
	color
] });
var calcOp = (op) => (...args) => ({ calc: [op, ...args] });
var add = calcOp("add");
var sub = calcOp("sub");
var mul = calcOp("mul");
var div = calcOp("div");
var min = calcOp("min");
var polygon = (points) => ({ clip: {
	kind: "polygon",
	points
} });
var text = (s) => ({ text: s });
var scale = (x, y) => ({ scaleFn: y === void 0 ? [x] : [x, y] });
var translateY = (y) => ({ axisFn: ["y", y] });
var animate = (name, duration, easing, iteration = "infinite") => ({ keyframes: {
	name,
	duration,
	easing,
	iteration
} });
/** Runtime-varying value: the runtime writes the custom property; the
*  fallback is the static default before the first write. */
var v = (name, fallback) => fallback === void 0 ? { varRef: name } : {
	varRef: name,
	fallback
};
var flex = (grow, shrink, basis) => ({ flexTriple: [
	grow,
	shrink,
	basis
] });
var layer = (inset, x, y, blur, spread, color) => ({ shadowLayer: {
	inset,
	x,
	y,
	blur,
	spread,
	color
} });
var insetShadow = (x, y, blur, spread, color) => layer(true, x, y, blur, spread, color);
/** Discriminant keys of constructed values; anything else object-shaped is a map. */
var VALUE_MARKERS = /* @__PURE__ */ new Set([
	"token",
	"pct",
	"rem",
	"em",
	"vw",
	"vh",
	"dvh",
	"ch",
	"mix",
	"blur",
	"neg",
	"translate",
	"axisFn",
	"scaleFn",
	"side",
	"calc",
	"clip",
	"text",
	"keyframes",
	"flexTriple",
	"shadowLayer",
	"gradient",
	"varRef",
	"radialGradient",
	"autoFill",
	"autoFit"
]);
var isValueObject = (node) => {
	if (typeof node !== "object" || node === null) return false;
	const keys = Object.keys(node);
	if (keys.length === 1) return VALUE_MARKERS.has(keys[0]);
	return keys.length === 2 && keys.includes("varRef") && keys.includes("fallback");
};
// ../../packages/spinnaret/src/schema.ts
function definePrimitive(name, definition) {
	const fn = ((sel = {}) => {
		const full = {
			...definition.defaultVariants,
			...sel
		};
		return [name, ...Object.entries(full).map(([axis, value]) => `${name}--${axis}-${value}`)].join(" ");
	});
	fn.definition = definition;
	fn.primitiveName = name;
	return fn;
}
// ../../packages/spinnaret/src/slots.ts
/** The root slot is the component itself: bare name, like a plain primitive. */
var slotName = (name, slot) => slot === "root" ? name : `${name}-${slot}`;
/** The selection entries a slot declares; undeclared axes never reach it. */
var declaredEntries = (def, selection) => {
	const declared = new Set(Object.keys(def.variants ?? {}));
	return Object.entries(selection).filter(([axis]) => declared.has(axis));
};
function defineSlotPrimitive(name, definition) {
	const fn = ((sel = {}) => {
		const full = {
			...definition.defaultVariants,
			...sel
		};
		const out = {};
		for (const slot of Object.keys(definition.slots)) {
			const picked = declaredEntries(definition.slots[slot], full);
			out[slot] = [slotName(name, slot), ...picked.map(([axis, value]) => `${slotName(name, slot)}--${axis}-${value}`)].join(" ");
		}
		return out;
	});
	fn.definition = definition;
	fn.primitiveName = name;
	return fn;
}
// ../../packages/spinnaret/src/utilities.ts
/** Responsive key: `md` media, `@md` nearest container, `@sidebar.md`
*  named; `max-` inverts to below the breakpoint. Null when malformed. */
function parseBreakpointKey(key) {
	if (typeof key !== "string") return null;
	const split = (raw) => raw.startsWith("max-") ? {
		breakpoint: raw.slice(4),
		max: true
	} : { breakpoint: raw };
	if (!key.startsWith("@")) return split(key);
	const rest = key.slice(1);
	if (rest === "") return null;
	const dot = rest.indexOf(".");
	if (dot === -1) return {
		...split(rest),
		container: ""
	};
	const name = rest.slice(0, dot);
	const bp = rest.slice(dot + 1);
	if (name === "" || bp === "" || bp.includes(".")) return null;
	if (!/^-?[A-Za-z_][\w-]*$/.test(name)) return null;
	return {
		...split(bp),
		container: name
	};
}
var isPlainRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** A ui() argument to flat declarations (compiler converts, runtime is
*  the identity). Not utility-shaped input is rejected by dotted path. */
function flattenUiProps(props, convert) {
	const decls = [];
	const rejected = [];
	if (!isPlainRecord(props)) return {
		decls,
		rejected: ["props"]
	};
	const prop = (key, value, state) => {
		const cond = state === void 0 ? {} : { state };
		const prefix = state === void 0 ? key : `states.${state}.${key}`;
		if (isPlainRecord(value) && !isValueObject(value)) {
			for (const [bp, entry] of Object.entries(value)) {
				const converted = convert(entry);
				const path = `${prefix}.${bp}`;
				if (converted === null) {
					rejected.push(path);
					continue;
				}
				if (bp === "base") {
					decls.push({
						prop: key,
						value: converted,
						...cond
					});
					continue;
				}
				const parsed = parseBreakpointKey(bp);
				if (parsed === null) {
					rejected.push(path);
					continue;
				}
				decls.push({
					prop: key,
					value: converted,
					...cond,
					breakpoint: parsed.breakpoint,
					...parsed.container === void 0 ? {} : { container: parsed.container },
					...parsed.max ? { max: true } : {}
				});
			}
			return;
		}
		const converted = convert(value);
		if (converted === null) {
			rejected.push(prefix);
			return;
		}
		decls.push({
			prop: key,
			value: converted,
			...cond
		});
	};
	for (const [key, value] of Object.entries(props)) {
		if (key === "states") {
			if (!isPlainRecord(value)) {
				rejected.push("states");
				continue;
			}
			for (const [state, decls] of Object.entries(value)) {
				if (!isPlainRecord(decls)) {
					rejected.push(`states.${state}`);
					continue;
				}
				for (const [p, v] of Object.entries(decls)) {
					if (p === "states" || p === "nest" || p === "vars") {
						rejected.push(`states.${state}.${p}`);
						continue;
					}
					prop(p, v, state);
				}
			}
			continue;
		}
		if (key === "nest" || key === "vars") {
			rejected.push(key);
			continue;
		}
		prop(key, value);
	}
	return {
		decls,
		rejected
	};
}
/** Raw string safe for a class attribute. `~` doubles first (order is
*  load-bearing); no other spelling introduces `~`, so distinct strings
*  never share a name. */
function encodeString(value) {
	return value.replace(/~/g, "~~").replace(/\\/g, "~b").replace(/ /g, "~_").replace(/"/g, "~dq").replace(/'/g, "~sq");
}
/** One style value, spelled as written: distinct spellings stay distinct
*  classes. Token refs spell their path bare; `calc` leads with its op
*  and the axis helpers spell the author's call. */
function serializeValue(value) {
	if (typeof value === "string") return encodeString(value);
	if (typeof value === "number") return String(value);
	if (Array.isArray(value)) return value.map(serializeValue).join(",");
	if (typeof value !== "object" || value === null) return "null";
	const record = value;
	const keys = Object.keys(record).sort();
	const sole = keys.length === 1 ? keys[0] : void 0;
	const soleValue = sole === void 0 ? void 0 : record[sole];
	if (sole === "token" && typeof soleValue === "string") return soleValue;
	if (sole === "calc" && Array.isArray(soleValue)) {
		const [op, ...args] = soleValue;
		return `${String(op)}(${args.map(serializeValue).join(",")})`;
	}
	if (sole === "axisFn" && Array.isArray(soleValue)) {
		const [axis, arg] = soleValue;
		return `${axis === "y" ? "translateY" : "translateX"}(${serializeValue(arg)})`;
	}
	if (sole === "scaleFn" && Array.isArray(soleValue)) return `scale(${soleValue.map(serializeValue).join(",")})`;
	if (typeof record["varRef"] === "string") {
		const fallback = record["fallback"];
		const tail = fallback === void 0 ? "" : `,${serializeValue(fallback)}`;
		return `v(${record["varRef"]}${tail})`;
	}
	if (typeof record["text"] === "string") return `text(${encodeString(record["text"])})`;
	if ("autoFill" in record) return `autoFill(${serializeValue(record["autoFill"])})`;
	if ("autoFit" in record) return `autoFit(${serializeValue(record["autoFit"])})`;
	if (sole === "clip" && typeof soleValue === "object" && soleValue !== null) {
		const shape = record["clip"];
		return `${typeof shape.kind === "string" ? shape.kind : "clip"}(${Array.isArray(shape.args) ? shape.args.map(serializeValue).join(",") : shape.points !== void 0 ? serializeValue(shape.points) : ""})`;
	}
	return keys.map((key) => {
		const inner = record[key];
		return `${key}(${Array.isArray(inner) ? inner.map(serializeValue).join(",") : serializeValue(inner)})`;
	}).join(",");
}
/** Class for one declaration: namespace, conditions, then `prop_value`.
*  Derived, never hashed, so compiler and runtime names agree. */
function utilityClassName(decl) {
	const bpName = decl.breakpoint === void 0 ? void 0 : decl.max ? `max-${decl.breakpoint}` : decl.breakpoint;
	const bpAffix = bpName === void 0 ? void 0 : decl.container === void 0 ? bpName : decl.container === "" ? `@${bpName}` : `@${decl.container}.${bpName}`;
	const affixes = [...bpAffix === void 0 ? [] : [bpAffix], ...decl.state === void 0 ? [] : [decl.state]];
	return `u-${affixes.length > 0 ? `${affixes.join(":")}:` : ""}${decl.prop}_${serializeValue(decl.value)}`;
}
function ui(props) {
	const { decls, rejected } = flattenUiProps(props, (value) => value === void 0 ? null : value);
	if (rejected.length > 0) throw new Error(`ui(): not utility-shaped: ${rejected.join(", ")} — nest and vars belong in primitives.`);
	return decls.map(utilityClassName).join(" ");
}
// ../../packages/theme/src/tokens.ts
/** Every token by its nested DTCG path. */
var tokens = {
	color: {
		text: { token: "color.text" },
		text_muted: { token: "color.text-muted" },
		surface: { token: "color.surface" },
		surface_raised: { token: "color.surface-raised" },
		border: { token: "color.border" },
		border_control: { token: "color.border-control" },
		primary: { token: "color.primary" },
		secondary: { token: "color.secondary" },
		accent: { token: "color.accent" },
		semantic: {
			success: { token: "color.semantic.success" },
			warning: { token: "color.semantic.warning" },
			error: { token: "color.semantic.error" },
			info: { token: "color.semantic.info" }
		},
		on_primary: { token: "color.on-primary" },
		on_secondary: { token: "color.on-secondary" },
		on_accent: { token: "color.on-accent" },
		selected: { token: "color.selected" },
		on_selected: { token: "color.on-selected" },
		on_semantic_error: { token: "color.on-semantic-error" },
		on_semantic_success: { token: "color.on-semantic-success" },
		on_semantic_warning: { token: "color.on-semantic-warning" },
		on_semantic_info: { token: "color.on-semantic-info" },
		disabled: { token: "color.disabled" },
		on_disabled: { token: "color.on-disabled" },
		focus_ring: { token: "color.focus-ring" },
		link: { token: "color.link" },
		white: { token: "color.white" },
		black: { token: "color.black" },
		neutral: {
			50: { token: "color.neutral.50" },
			100: { token: "color.neutral.100" },
			200: { token: "color.neutral.200" },
			300: { token: "color.neutral.300" },
			400: { token: "color.neutral.400" },
			500: { token: "color.neutral.500" },
			600: { token: "color.neutral.600" },
			700: { token: "color.neutral.700" },
			800: { token: "color.neutral.800" },
			900: { token: "color.neutral.900" }
		},
		surface_sunken: { token: "color.surface-sunken" },
		scrim: { token: "color.scrim" },
		field: { token: "color.field" },
		border_strong: { token: "color.border-strong" },
		on_danger: { token: "color.on-danger" }
	},
	font: {
		family: {
			sans: { token: "font.family.sans" },
			heading: { token: "font.family.heading" },
			body: { token: "font.family.body" },
			serif: { token: "font.family.serif" },
			mono: { token: "font.family.mono" },
			brand: { token: "font.family.brand" }
		},
		size: {
			_2xs: { token: "font.size.2xs" },
			xs: { token: "font.size.xs" },
			sm: { token: "font.size.sm" },
			md: { token: "font.size.md" },
			lg: { token: "font.size.lg" },
			xl: { token: "font.size.xl" },
			_2xl: { token: "font.size.2xl" },
			_3xl: { token: "font.size.3xl" }
		},
		weight: {
			regular: { token: "font.weight.regular" },
			medium: { token: "font.weight.medium" },
			semibold: { token: "font.weight.semibold" },
			bold: { token: "font.weight.bold" }
		},
		tracking: {
			tighter: { token: "font.tracking.tighter" },
			tight: { token: "font.tracking.tight" },
			normal: { token: "font.tracking.normal" },
			wide: { token: "font.tracking.wide" },
			wider: { token: "font.tracking.wider" },
			widest: { token: "font.tracking.widest" }
		},
		leading: {
			none: { token: "font.leading.none" },
			tight: { token: "font.leading.tight" },
			snug: { token: "font.leading.snug" },
			normal: { token: "font.leading.normal" },
			relaxed: { token: "font.leading.relaxed" },
			loose: { token: "font.leading.loose" }
		},
		style: {
			brand: {
				family: { token: "font.style.brand.family" },
				size: { token: "font.style.brand.size" },
				weight: { token: "font.style.brand.weight" },
				tracking: { token: "font.style.brand.tracking" },
				leading: { token: "font.style.brand.leading" }
			},
			display: {
				family: { token: "font.style.display.family" },
				size: { token: "font.style.display.size" },
				weight: { token: "font.style.display.weight" },
				tracking: { token: "font.style.display.tracking" },
				leading: { token: "font.style.display.leading" }
			},
			title: {
				family: { token: "font.style.title.family" },
				size: { token: "font.style.title.size" },
				weight: { token: "font.style.title.weight" },
				tracking: { token: "font.style.title.tracking" },
				leading: { token: "font.style.title.leading" }
			},
			heading: {
				family: { token: "font.style.heading.family" },
				size: { token: "font.style.heading.size" },
				weight: { token: "font.style.heading.weight" },
				tracking: { token: "font.style.heading.tracking" },
				leading: { token: "font.style.heading.leading" }
			},
			subtitle: {
				family: { token: "font.style.subtitle.family" },
				size: { token: "font.style.subtitle.size" },
				weight: { token: "font.style.subtitle.weight" },
				tracking: { token: "font.style.subtitle.tracking" },
				leading: { token: "font.style.subtitle.leading" }
			},
			subtitle_emphasized: {
				family: { token: "font.style.subtitle-emphasized.family" },
				size: { token: "font.style.subtitle-emphasized.size" },
				weight: { token: "font.style.subtitle-emphasized.weight" },
				tracking: { token: "font.style.subtitle-emphasized.tracking" },
				leading: { token: "font.style.subtitle-emphasized.leading" }
			},
			lead: {
				family: { token: "font.style.lead.family" },
				size: { token: "font.style.lead.size" },
				weight: { token: "font.style.lead.weight" },
				tracking: { token: "font.style.lead.tracking" },
				leading: { token: "font.style.lead.leading" }
			},
			body: {
				family: { token: "font.style.body.family" },
				size: { token: "font.style.body.size" },
				weight: { token: "font.style.body.weight" },
				tracking: { token: "font.style.body.tracking" },
				leading: { token: "font.style.body.leading" }
			},
			body_sm: {
				family: { token: "font.style.body-sm.family" },
				size: { token: "font.style.body-sm.size" },
				weight: { token: "font.style.body-sm.weight" },
				tracking: { token: "font.style.body-sm.tracking" },
				leading: { token: "font.style.body-sm.leading" }
			},
			quote: {
				family: { token: "font.style.quote.family" },
				size: { token: "font.style.quote.size" },
				weight: { token: "font.style.quote.weight" },
				tracking: { token: "font.style.quote.tracking" },
				leading: { token: "font.style.quote.leading" }
			},
			code: {
				family: { token: "font.style.code.family" },
				size: { token: "font.style.code.size" },
				weight: { token: "font.style.code.weight" },
				tracking: { token: "font.style.code.tracking" },
				leading: { token: "font.style.code.leading" }
			},
			label: {
				family: { token: "font.style.label.family" },
				size: { token: "font.style.label.size" },
				weight: { token: "font.style.label.weight" },
				tracking: { token: "font.style.label.tracking" },
				leading: { token: "font.style.label.leading" }
			},
			label_regular: {
				family: { token: "font.style.label-regular.family" },
				size: { token: "font.style.label-regular.size" },
				weight: { token: "font.style.label-regular.weight" },
				tracking: { token: "font.style.label-regular.tracking" },
				leading: { token: "font.style.label-regular.leading" }
			},
			caption: {
				family: { token: "font.style.caption.family" },
				size: { token: "font.style.caption.size" },
				weight: { token: "font.style.caption.weight" },
				tracking: { token: "font.style.caption.tracking" },
				leading: { token: "font.style.caption.leading" }
			},
			overline: {
				family: { token: "font.style.overline.family" },
				size: { token: "font.style.overline.size" },
				weight: { token: "font.style.overline.weight" },
				tracking: { token: "font.style.overline.tracking" },
				leading: { token: "font.style.overline.leading" }
			},
			body_emphasized: {
				family: { token: "font.style.body-emphasized.family" },
				size: { token: "font.style.body-emphasized.size" },
				weight: { token: "font.style.body-emphasized.weight" },
				tracking: { token: "font.style.body-emphasized.tracking" },
				leading: { token: "font.style.body-emphasized.leading" }
			},
			caption_emphasized: {
				family: { token: "font.style.caption-emphasized.family" },
				size: { token: "font.style.caption-emphasized.size" },
				weight: { token: "font.style.caption-emphasized.weight" },
				tracking: { token: "font.style.caption-emphasized.tracking" },
				leading: { token: "font.style.caption-emphasized.leading" }
			}
		}
	},
	focus: {
		width: { token: "focus.width" },
		offset: { token: "focus.offset" }
	},
	spacing: {
		0: { token: "spacing.0" },
		1: { token: "spacing.1" },
		2: { token: "spacing.2" },
		3: { token: "spacing.3" },
		4: { token: "spacing.4" },
		5: { token: "spacing.5" },
		6: { token: "spacing.6" },
		7: { token: "spacing.7" },
		8: { token: "spacing.8" },
		10: { token: "spacing.10" },
		12: { token: "spacing.12" },
		14: { token: "spacing.14" },
		16: { token: "spacing.16" },
		20: { token: "spacing.20" },
		24: { token: "spacing.24" },
		36: { token: "spacing.36" },
		40: { token: "spacing.40" },
		56: { token: "spacing.56" },
		60: { token: "spacing.60" },
		64: { token: "spacing.64" }
	},
	radius: {
		none: { token: "radius.none" },
		sm: { token: "radius.sm" },
		md: { token: "radius.md" },
		lg: { token: "radius.lg" },
		full: { token: "radius.full" },
		control: { token: "radius.control" },
		surface: { token: "radius.surface" },
		badge: { token: "radius.badge" }
	},
	shadow: {
		control: { token: "shadow.control" },
		control_hover: { token: "shadow.control-hover" },
		control_active: { token: "shadow.control-active" },
		surface: { token: "shadow.surface" },
		sm: { token: "shadow.sm" },
		md: { token: "shadow.md" },
		lg: { token: "shadow.lg" }
	},
	surface: { blur: { token: "surface.blur" } },
	border: {
		width: { token: "border.width" },
		width_2: { token: "border.width-2" },
		width_4: { token: "border.width-4" },
		width_8: { token: "border.width-8" },
		style: {
			solid: {
				width: { token: "border.style.solid.width" },
				style: { token: "border.style.solid.style" },
				color: { token: "border.style.solid.color" }
			},
			strong: {
				width: { token: "border.style.strong.width" },
				style: { token: "border.style.strong.style" },
				color: { token: "border.style.strong.color" }
			},
			dashed: {
				width: { token: "border.style.dashed.width" },
				style: { token: "border.style.dashed.style" },
				color: { token: "border.style.dashed.color" }
			},
			dotted: {
				width: { token: "border.style.dotted.width" },
				style: { token: "border.style.dotted.style" },
				color: { token: "border.style.dotted.color" }
			},
			double: {
				width: { token: "border.style.double.width" },
				style: { token: "border.style.double.style" },
				color: { token: "border.style.double.color" }
			},
			none: {
				width: { token: "border.style.none.width" },
				style: { token: "border.style.none.style" },
				color: { token: "border.style.none.color" }
			}
		}
	},
	opacity: {
		0: { token: "opacity.0" },
		5: { token: "opacity.5" },
		10: { token: "opacity.10" },
		15: { token: "opacity.15" },
		20: { token: "opacity.20" },
		25: { token: "opacity.25" },
		30: { token: "opacity.30" },
		35: { token: "opacity.35" },
		40: { token: "opacity.40" },
		45: { token: "opacity.45" },
		50: { token: "opacity.50" },
		55: { token: "opacity.55" },
		60: { token: "opacity.60" },
		65: { token: "opacity.65" },
		70: { token: "opacity.70" },
		75: { token: "opacity.75" },
		80: { token: "opacity.80" },
		85: { token: "opacity.85" },
		90: { token: "opacity.90" },
		95: { token: "opacity.95" },
		100: { token: "opacity.100" }
	},
	motion: {
		duration: {
			fast: { token: "motion.duration.fast" },
			base: { token: "motion.duration.base" },
			slow: { token: "motion.duration.slow" },
			loop: { token: "motion.duration.loop" }
		},
		easing: {
			linear: { token: "motion.easing.linear" },
			standard: { token: "motion.easing.standard" },
			decelerate: { token: "motion.easing.decelerate" },
			accelerate: { token: "motion.easing.accelerate" }
		}
	},
	breakpoint: {
		sm: { token: "breakpoint.sm" },
		md: { token: "breakpoint.md" },
		lg: { token: "breakpoint.lg" },
		xl: { token: "breakpoint.xl" }
	},
	z_index: {
		base: { token: "z-index.base" },
		dropdown: { token: "z-index.dropdown" },
		modal: { token: "z-index.modal" },
		toast: { token: "z-index.toast" }
	},
	icon: {
		sm: { token: "icon.sm" },
		md: { token: "icon.md" },
		lg: { token: "icon.lg" }
	},
	avatar: {
		sm: { token: "avatar.sm" },
		md: { token: "avatar.md" },
		lg: { token: "avatar.lg" }
	},
	button: {
		hover_lift_x: { token: "button.hover-lift-x" },
		hover_lift_y: { token: "button.hover-lift-y" },
		active_x: { token: "button.active-x" },
		active_y: { token: "button.active-y" }
	},
	checkbox: {
		depth: { token: "checkbox.depth" },
		checked_border: { token: "checkbox.checked-border" },
		shadow: { token: "checkbox.shadow" }
	},
	switch: {
		depth: { token: "switch.depth" },
		radius: { token: "switch.radius" },
		thumb_radius: { token: "switch.thumb-radius" },
		checked_border: { token: "switch.checked-border" },
		shadow: { token: "switch.shadow" }
	},
	card: {
		padding: { token: "card.padding" },
		width: { token: "card.width" }
	},
	scrollbar: {
		width: { token: "scrollbar.width" },
		thumb: { token: "scrollbar.thumb" }
	},
	badge: { edge: { token: "badge.edge" } },
	height: {
		control: { token: "height.control" },
		control_xs: { token: "height.control-xs" },
		control_sm: { token: "height.control-sm" },
		control_lg: { token: "height.control-lg" }
	},
	element: {
		h1: { type: {
			family: { token: "element.h1.type.family" },
			size: { token: "element.h1.type.size" },
			weight: { token: "element.h1.type.weight" },
			tracking: { token: "element.h1.type.tracking" },
			leading: { token: "element.h1.type.leading" }
		} },
		h2: { type: {
			family: { token: "element.h2.type.family" },
			size: { token: "element.h2.type.size" },
			weight: { token: "element.h2.type.weight" },
			tracking: { token: "element.h2.type.tracking" },
			leading: { token: "element.h2.type.leading" }
		} },
		h3: { type: {
			family: { token: "element.h3.type.family" },
			size: { token: "element.h3.type.size" },
			weight: { token: "element.h3.type.weight" },
			tracking: { token: "element.h3.type.tracking" },
			leading: { token: "element.h3.type.leading" }
		} },
		h4: { type: {
			family: { token: "element.h4.type.family" },
			size: { token: "element.h4.type.size" },
			weight: { token: "element.h4.type.weight" },
			tracking: { token: "element.h4.type.tracking" },
			leading: { token: "element.h4.type.leading" }
		} },
		h5: { type: {
			family: { token: "element.h5.type.family" },
			size: { token: "element.h5.type.size" },
			weight: { token: "element.h5.type.weight" },
			tracking: { token: "element.h5.type.tracking" },
			leading: { token: "element.h5.type.leading" }
		} },
		h6: { type: {
			family: { token: "element.h6.type.family" },
			size: { token: "element.h6.type.size" },
			weight: { token: "element.h6.type.weight" },
			tracking: { token: "element.h6.type.tracking" },
			leading: { token: "element.h6.type.leading" }
		} },
		p: { type: {
			family: { token: "element.p.type.family" },
			size: { token: "element.p.type.size" },
			weight: { token: "element.p.type.weight" },
			tracking: { token: "element.p.type.tracking" },
			leading: { token: "element.p.type.leading" }
		} },
		blockquote: { type: {
			family: { token: "element.blockquote.type.family" },
			size: { token: "element.blockquote.type.size" },
			weight: { token: "element.blockquote.type.weight" },
			tracking: { token: "element.blockquote.type.tracking" },
			leading: { token: "element.blockquote.type.leading" }
		} },
		code: { type: {
			family: { token: "element.code.type.family" },
			size: { token: "element.code.type.size" },
			weight: { token: "element.code.type.weight" },
			tracking: { token: "element.code.type.tracking" },
			leading: { token: "element.code.type.leading" }
		} },
		small: { type: {
			family: { token: "element.small.type.family" },
			size: { token: "element.small.type.size" },
			weight: { token: "element.small.type.weight" },
			tracking: { token: "element.small.type.tracking" },
			leading: { token: "element.small.type.leading" }
		} },
		figcaption: { type: {
			family: { token: "element.figcaption.type.family" },
			size: { token: "element.figcaption.type.size" },
			weight: { token: "element.figcaption.type.weight" },
			tracking: { token: "element.figcaption.type.tracking" },
			leading: { token: "element.figcaption.type.leading" }
		} },
		th: { type: {
			family: { token: "element.th.type.family" },
			size: { token: "element.th.type.size" },
			weight: { token: "element.th.type.weight" },
			tracking: { token: "element.th.type.tracking" },
			leading: { token: "element.th.type.leading" }
		} },
		caption: { type: {
			family: { token: "element.caption.type.family" },
			size: { token: "element.caption.type.size" },
			weight: { token: "element.caption.type.weight" },
			tracking: { token: "element.caption.type.tracking" },
			leading: { token: "element.caption.type.leading" }
		} },
		label: { type: {
			family: { token: "element.label.type.family" },
			size: { token: "element.label.type.size" },
			weight: { token: "element.label.type.weight" },
			tracking: { token: "element.label.type.tracking" },
			leading: { token: "element.label.type.leading" }
		} },
		legend: { type: {
			family: { token: "element.legend.type.family" },
			size: { token: "element.legend.type.size" },
			weight: { token: "element.legend.type.weight" },
			tracking: { token: "element.legend.type.tracking" },
			leading: { token: "element.legend.type.leading" }
		} },
		dt: { type: {
			family: { token: "element.dt.type.family" },
			size: { token: "element.dt.type.size" },
			weight: { token: "element.dt.type.weight" },
			tracking: { token: "element.dt.type.tracking" },
			leading: { token: "element.dt.type.leading" }
		} }
	},
	link: {
		underline: { token: "link.underline" },
		offset: { token: "link.offset" }
	}
};
// ../../packages/primitives/src/primitives/alert.primitive.ts
var alert = defineSlotPrimitive("alert", {
	defaultVariants: {
		tone: "neutral",
		style: "solid"
	},
	slots: {
		root: {
			base: {
				display: "flex",
				alignItems: "start",
				gap: tokens.spacing[3],
				borderRadius: tokens.radius.surface,
				backgroundColor: tokens.color.surface_raised,
				paddingBlock: tokens.spacing[3],
				paddingInline: tokens.spacing[4],
				color: tokens.color.text,
				borderWidth: tokens.border.width,
				borderStyle: "solid",
				borderColor: tokens.color.border,
				nest: { "& .alert-description": { color: "inherit" } }
			},
			variants: {
				tone: {
					accent: { vars: { "--alert-tone": tokens.color.accent } },
					success: { vars: { "--alert-tone": tokens.color.semantic.success } },
					warning: { vars: { "--alert-tone": tokens.color.semantic.warning } },
					danger: { vars: { "--alert-tone": tokens.color.semantic.error } },
					primary: { vars: { "--alert-tone": tokens.color.primary } },
					secondary: { vars: { "--alert-tone": tokens.color.secondary } },
					neutral: { vars: { "--alert-tone": tokens.color.text_muted } }
				},
				style: {
					solid: {},
					muted: {},
					filled: {},
					outline: {}
				}
			},
			compoundVariants: [
				{
					when: {
						tone: "accent",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.accent, 70)
					}
				},
				{
					when: {
						tone: "success",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 70)
					}
				},
				{
					when: {
						tone: "warning",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 70)
					}
				},
				{
					when: {
						tone: "danger",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 70)
					}
				},
				{
					when: {
						tone: "primary",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.primary, 70)
					}
				},
				{
					when: {
						tone: "secondary",
						style: "solid"
					},
					apply: {
						backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 88),
						borderColor: mix(tokens.color.surface_raised, tokens.color.secondary, 70)
					}
				},
				{
					when: {
						tone: "accent",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 95) }
				},
				{
					when: {
						tone: "success",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 95) }
				},
				{
					when: {
						tone: "warning",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 95) }
				},
				{
					when: {
						tone: "danger",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 95) }
				},
				{
					when: {
						tone: "primary",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 95) }
				},
				{
					when: {
						tone: "secondary",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 95) }
				},
				{
					when: {
						tone: "neutral",
						style: "muted"
					},
					apply: { backgroundColor: mix(tokens.color.surface_raised, tokens.color.border, 95) }
				},
				{
					when: {
						tone: "accent",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_accent },
						backgroundColor: tokens.color.accent,
						color: tokens.color.on_accent,
						borderColor: tokens.color.accent
					}
				},
				{
					when: {
						tone: "success",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_semantic_success },
						backgroundColor: tokens.color.semantic.success,
						color: tokens.color.on_semantic_success,
						borderColor: tokens.color.semantic.success
					}
				},
				{
					when: {
						tone: "warning",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_semantic_warning },
						backgroundColor: tokens.color.semantic.warning,
						color: tokens.color.on_semantic_warning,
						borderColor: tokens.color.semantic.warning
					}
				},
				{
					when: {
						tone: "danger",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_semantic_error },
						backgroundColor: tokens.color.semantic.error,
						color: tokens.color.on_semantic_error,
						borderColor: tokens.color.semantic.error
					}
				},
				{
					when: {
						tone: "primary",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_primary },
						backgroundColor: tokens.color.primary,
						color: tokens.color.on_primary,
						borderColor: tokens.color.primary
					}
				},
				{
					when: {
						tone: "secondary",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.on_secondary },
						backgroundColor: tokens.color.secondary,
						color: tokens.color.on_secondary,
						borderColor: tokens.color.secondary
					}
				},
				{
					when: {
						tone: "neutral",
						style: "filled"
					},
					apply: {
						vars: { "--alert-tone": tokens.color.surface_raised },
						backgroundColor: tokens.color.text_muted,
						color: tokens.color.surface_raised,
						borderColor: tokens.color.text_muted
					}
				},
				{
					when: {
						tone: "accent",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.accent
					}
				},
				{
					when: {
						tone: "success",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.semantic.success
					}
				},
				{
					when: {
						tone: "warning",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.semantic.warning
					}
				},
				{
					when: {
						tone: "danger",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.semantic.error
					}
				},
				{
					when: {
						tone: "primary",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.primary
					}
				},
				{
					when: {
						tone: "secondary",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.secondary
					}
				},
				{
					when: {
						tone: "neutral",
						style: "outline"
					},
					apply: {
						backgroundColor: tokens.color.surface_raised,
						borderColor: tokens.color.border
					}
				}
			]
		},
		icon: { base: {
			display: "flex",
			flexShrink: 0,
			color: v("--alert-tone", tokens.color.text_muted),
			nest: { "& > svg, & > img": {
				width: tokens.spacing[5],
				height: tokens.spacing[5]
			} }
		} },
		body: { base: {
			display: "flex",
			flexDirection: "column",
			gap: tokens.spacing[1],
			minWidth: 0,
			flex: 1
		} },
		title: { base: {
			textStyle: "label",
			color: mix(v("--alert-tone", tokens.color.text), "currentColor", 72),
			minWidth: 0
		} },
		description: { base: {
			textStyle: "body-sm",
			minWidth: 0
		} },
		action: { base: {
			display: "flex",
			alignItems: "center",
			flexShrink: 0,
			marginInlineStart: "auto"
		} }
	}
});
// ../../packages/primitives/src/primitives/badge.primitive.ts
var badge = definePrimitive("badge", {
	base: {
		display: "inline-flex",
		alignItems: "center",
		gap: tokens.spacing[1],
		width: "fit",
		borderRadius: tokens.radius.badge,
		textStyle: "caption-emphasized",
		paddingInline: tokens.spacing[2],
		paddingBlock: tokens.spacing[1],
		lineHeight: 1,
		color: tokens.color.text,
		borderWidth: tokens.badge.edge,
		borderStyle: "solid",
		borderColor: tokens.color.border
	},
	variants: {
		tone: {
			primary: {
				backgroundColor: tokens.color.primary,
				color: tokens.color.on_primary
			},
			secondary: {
				backgroundColor: tokens.color.secondary,
				color: tokens.color.on_secondary
			},
			neutral: {
				backgroundColor: tokens.color.surface_raised,
				borderWidth: tokens.border.width
			},
			accent: {
				backgroundColor: tokens.color.accent,
				color: tokens.color.on_accent
			},
			success: {
				backgroundColor: tokens.color.semantic.success,
				color: tokens.color.on_semantic_success
			},
			warning: {
				backgroundColor: tokens.color.semantic.warning,
				color: tokens.color.on_semantic_warning
			},
			danger: {
				backgroundColor: tokens.color.semantic.error,
				color: tokens.color.on_semantic_error
			},
			info: {
				backgroundColor: tokens.color.semantic.info,
				color: tokens.color.on_semantic_info
			}
		},
		style: {
			solid: {},
			muted: {}
		},
		size: {
			sm: {
				textStyle: "caption",
				paddingInline: tokens.spacing[1],
				paddingBlock: div(tokens.spacing[1], 2)
			},
			lg: {
				textStyle: "label",
				paddingInline: tokens.spacing[4],
				paddingBlock: tokens.spacing[1]
			}
		},
		dot: { true: { nest: { "&::before": {
			content: text(""),
			flexShrink: 0,
			width: div(tokens.spacing[3], 2),
			height: div(tokens.spacing[3], 2),
			borderRadius: tokens.radius.full,
			backgroundColor: "currentColor"
		} } } },
		pill: { true: { borderRadius: tokens.radius.full } }
	},
	defaultVariants: {
		tone: "neutral",
		style: "solid"
	},
	compoundVariants: [
		{
			when: {
				tone: "primary",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.primary,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.primary, 92)
			}
		},
		{
			when: {
				tone: "secondary",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.secondary,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.secondary, 92)
			}
		},
		{
			when: {
				tone: "neutral",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.border,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.border, 92)
			}
		},
		{
			when: {
				tone: "accent",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.accent,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.accent, 92)
			}
		},
		{
			when: {
				tone: "success",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.semantic.success,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.success, 92)
			}
		},
		{
			when: {
				tone: "warning",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.semantic.warning,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.warning, 92)
			}
		},
		{
			when: {
				tone: "danger",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.semantic.error,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.error, 92)
			}
		},
		{
			when: {
				tone: "info",
				style: "muted"
			},
			apply: {
				color: tokens.color.text,
				borderColor: tokens.color.semantic.info,
				backgroundColor: mix(tokens.color.surface_raised, tokens.color.semantic.info, 92)
			}
		}
	]
});
// ../../packages/primitives/src/primitives/button.primitive.ts
var button = definePrimitive("button", {
	base: {
		display: "inline-flex",
		width: "fit",
		maxWidth: "full",
		alignItems: "center",
		justifyContent: "center",
		gap: tokens.spacing[2],
		minHeight: tokens.height.control,
		paddingInline: tokens.spacing[4],
		paddingBlock: tokens.spacing[2],
		textStyle: "label",
		backgroundColor: tokens.color.surface_raised,
		borderRadius: tokens.radius.control,
		boxShadow: tokens.shadow.control,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border_control,
		color: tokens.color.text,
		boxSizing: "border-box",
		transitionProperty: "default",
		transitionDuration: tokens.motion.duration.fast,
		transitionTimingFunction: tokens.motion.easing.standard,
		cursor: "pointer",
		userSelect: "none",
		textAlign: "center",
		textDecoration: "none",
		whiteSpace: "normal",
		overflowWrap: "break-word",
		verticalAlign: "middle",
		backdropFilter: blur(tokens.surface.blur),
		WebkitBackdropFilter: blur(tokens.surface.blur),
		WebkitTapHighlightColor: "transparent",
		touchAction: "manipulation",
		nest: {
			"& svg": {
				width: tokens.icon.md,
				height: tokens.icon.md,
				flexShrink: 0
			},
			"& [data-icon]": {
				width: tokens.icon.md,
				height: tokens.icon.md,
				flexShrink: 0
			}
		}
	},
	variants: {
		tone: {
			primary: {
				backgroundColor: tokens.color.primary,
				color: tokens.color.on_primary,
				borderColor: tokens.color.primary
			},
			secondary: {
				backgroundColor: tokens.color.secondary,
				color: tokens.color.on_secondary,
				borderColor: tokens.color.border_control
			},
			outline: {
				borderColor: tokens.color.accent,
				boxShadow: "none",
				backgroundColor: "transparent",
				color: tokens.color.text
			},
			ghost: {
				borderColor: "transparent",
				boxShadow: "none",
				backgroundColor: "transparent",
				backdropFilter: "none",
				WebkitBackdropFilter: "none",
				color: tokens.color.text
			},
			subtle: {
				backgroundColor: tokens.color.surface_raised,
				borderColor: tokens.color.border_control,
				boxShadow: "none",
				color: tokens.color.text
			},
			danger: {
				backgroundColor: tokens.color.semantic.error,
				color: tokens.color.on_semantic_error,
				borderColor: tokens.color.semantic.error
			},
			"danger-outline": {
				borderColor: tokens.color.semantic.error,
				boxShadow: "none",
				backgroundColor: "transparent",
				color: mix(tokens.color.text, tokens.color.semantic.error, 38)
			},
			"danger-subtle": {
				backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 12),
				borderColor: "transparent",
				boxShadow: "none",
				color: mix(tokens.color.text, tokens.color.semantic.error, 38)
			},
			contrast: {
				backgroundColor: tokens.color.text,
				color: tokens.color.surface,
				borderColor: tokens.color.text
			},
			bare: {
				width: "auto",
				minHeight: 0,
				backgroundColor: "transparent",
				borderColor: "transparent",
				borderRadius: tokens.radius.none,
				boxShadow: "none",
				backdropFilter: "none",
				WebkitBackdropFilter: "none",
				paddingInline: tokens.spacing[0],
				paddingBlock: tokens.spacing[0],
				borderWidth: 0,
				color: "inherit",
				fontWeight: "normal",
				letterSpacing: "normal",
				textTransform: "none"
			}
		},
		size: {
			xs: {
				textStyle: "label",
				paddingInline: tokens.spacing[2],
				paddingBlock: tokens.spacing[1],
				minHeight: tokens.height.control_xs
			},
			sm: {
				textStyle: "label",
				paddingInline: tokens.spacing[2],
				paddingBlock: tokens.spacing[1],
				minHeight: tokens.height.control_sm
			},
			md: {
				textStyle: "label",
				paddingInline: tokens.spacing[4],
				paddingBlock: tokens.spacing[2],
				minHeight: tokens.height.control
			},
			lg: {
				textStyle: "subtitle",
				paddingInline: tokens.spacing[8],
				paddingBlock: tokens.spacing[4],
				minHeight: tokens.height.control_lg
			},
			icon: {
				width: tokens.height.control,
				height: tokens.height.control,
				minWidth: tokens.height.control,
				padding: tokens.spacing[0]
			}
		},
		width: { full: { width: "full" } },
		shape: {
			pill: { borderRadius: tokens.radius.full },
			square: { borderRadius: tokens.radius.none }
		}
	},
	states: {
		hover: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
			backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 12),
			boxShadow: tokens.shadow.control_hover,
			transform: translate(tokens.button.hover_lift_x, tokens.button.hover_lift_y)
		} } },
		active: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
			backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 22),
			boxShadow: tokens.shadow.control_active,
			transform: translate(tokens.button.active_x, tokens.button.active_y)
		} } },
		focusVisible: {
			outlineWidth: tokens.focus.width,
			outlineStyle: "solid",
			outlineColor: tokens.color.focus_ring,
			outlineOffset: tokens.focus.offset
		},
		disabled: {
			backgroundColor: tokens.color.disabled,
			color: tokens.color.on_disabled,
			borderColor: tokens.color.on_disabled,
			transform: "none",
			cursor: "not-allowed"
		},
		busy: {
			cursor: "wait",
			nest: { "& [data-spinner]": { animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear) } }
		}
	},
	compoundVariants: [
		{
			when: { tone: "primary" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.text, tokens.color.primary, 10),
				transform: translate(tokens.button.hover_lift_x, tokens.button.hover_lift_y)
			} } }
		},
		{
			when: { tone: "primary" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.text, tokens.color.primary, 20),
				transform: translate(tokens.button.active_x, tokens.button.active_y)
			} } }
		},
		{
			when: { tone: "secondary" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.on_secondary, tokens.color.secondary, 12) } } }
		},
		{
			when: { tone: "secondary" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.on_secondary, tokens.color.secondary, 22) } } }
		},
		{
			when: { tone: "danger" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.text, tokens.color.semantic.error, 10) } } }
		},
		{
			when: { tone: "danger" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.text, tokens.color.semantic.error, 20) } } }
		},
		{
			when: { tone: "contrast" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.surface, tokens.color.text, 12) } } }
		},
		{
			when: { tone: "contrast" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": { backgroundColor: mix(tokens.color.surface, tokens.color.text, 22) } } }
		},
		{
			when: { tone: "outline" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 12),
				boxShadow: "none"
			} } }
		},
		{
			when: { tone: "outline" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.text, tokens.color.surface_raised, 22),
				boxShadow: "none"
			} } }
		},
		{
			when: { tone: "ghost" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "ghost" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "subtle" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "subtle" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "bare" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: "transparent",
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "bare" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: "transparent",
				boxShadow: "none",
				transform: "none"
			} } }
		},
		{
			when: { tone: "bare" },
			state: "disabled",
			apply: {
				backgroundColor: "transparent",
				color: tokens.color.text_muted,
				borderColor: "transparent",
				boxShadow: "none"
			}
		},
		{
			when: { tone: "danger-outline" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 12),
				boxShadow: "none"
			} } }
		},
		{
			when: { tone: "danger-outline" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 22),
				boxShadow: "none"
			} } }
		},
		{
			when: { tone: "danger-subtle" },
			state: "hover",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 20),
				boxShadow: "none"
			} } }
		},
		{
			when: { tone: "danger-subtle" },
			state: "active",
			apply: { nest: { "&:where(:not(:disabled,[aria-disabled='true'],[aria-busy='true']))": {
				backgroundColor: mix(tokens.color.semantic.error, tokens.color.surface_raised, 28),
				boxShadow: "none"
			} } }
		}
	]
});
// ../../packages/primitives/src/primitives/card.primitive.ts
var compactInset = tokens.spacing[3];
var spaciousInset = tokens.spacing[8];
var defaultBleed = neg(tokens.card.padding);
var compactBleed = neg(compactInset);
var spaciousBleed = neg(spaciousInset);
var card = defineSlotPrimitive("card", {
	defaultVariants: { width: "default" },
	slots: {
		root: {
			base: {
				display: "flex",
				flexDirection: "column",
				width: pct(100),
				minWidth: 0,
				gap: tokens.spacing[3],
				borderRadius: tokens.radius.surface,
				boxShadow: tokens.shadow.surface,
				backgroundColor: tokens.color.surface_raised,
				borderWidth: tokens.border.width,
				borderStyle: "solid",
				borderColor: tokens.color.border,
				padding: tokens.card.padding,
				backdropFilter: blur(tokens.surface.blur),
				WebkitBackdropFilter: blur(tokens.surface.blur),
				nest: {
					"& > .card-figure": { marginInline: defaultBleed },
					"& > .card-figure:first-child": {
						marginBlockStart: defaultBleed,
						borderStartStartRadius: tokens.radius.surface,
						borderStartEndRadius: tokens.radius.surface
					},
					"& > .card-figure:last-child": {
						marginBlockEnd: defaultBleed,
						borderEndStartRadius: tokens.radius.surface,
						borderEndEndRadius: tokens.radius.surface
					}
				}
			},
			variants: {
				width: {
					narrow: { maxWidth: rem(24) },
					default: { maxWidth: tokens.card.width },
					wide: { maxWidth: rem(48) }
				},
				interactive: { true: {
					transitionProperty: "colors",
					transitionDuration: tokens.motion.duration.fast,
					transitionTimingFunction: tokens.motion.easing.standard
				} },
				ghost: { true: {
					boxShadow: "none",
					backgroundColor: "transparent",
					borderStyle: "none",
					backdropFilter: "none",
					WebkitBackdropFilter: "none"
				} },
				padding: {
					compact: {
						padding: compactInset,
						nest: {
							"& > .card-figure": { marginInline: compactBleed },
							"& > .card-figure:first-child": { marginBlockStart: compactBleed },
							"& > .card-figure:last-child": { marginBlockEnd: compactBleed }
						}
					},
					spacious: {
						padding: spaciousInset,
						nest: {
							"& > .card-figure": { marginInline: spaciousBleed },
							"& > .card-figure:first-child": { marginBlockStart: spaciousBleed },
							"& > .card-figure:last-child": { marginBlockEnd: spaciousBleed }
						}
					}
				},
				radius: {
					sharp: { borderRadius: tokens.radius.none },
					round: { borderRadius: tokens.radius.lg }
				}
			},
			compoundVariants: [{
				when: { interactive: "true" },
				state: "hover",
				apply: { borderColor: tokens.color.border_strong }
			}, {
				when: { interactive: "true" },
				state: "focusWithin",
				apply: { borderColor: tokens.color.border_strong }
			}]
		},
		header: { base: {
			display: "flex",
			flexWrap: "wrap",
			alignItems: "start",
			gap: tokens.spacing[4],
			rowGap: tokens.spacing[2],
			nest: { "& > :first-child": {
				minWidth: 0,
				flex: flex(1, 1, tokens.spacing[36])
			} }
		} },
		title: { base: {
			textStyle: "subtitle-emphasized",
			minWidth: 0,
			color: tokens.color.text,
			overflowWrap: "anywhere"
		} },
		description: { base: {
			textStyle: "body-sm",
			color: tokens.color.text_muted,
			minWidth: 0,
			width: "full",
			order: "last",
			overflowWrap: "anywhere"
		} },
		action: { base: {
			display: "flex",
			flexWrap: "wrap",
			alignItems: "center",
			gap: tokens.spacing[2],
			marginInlineStart: "auto",
			maxWidth: "full"
		} },
		content: { base: {
			display: "block",
			minWidth: 0
		} },
		footer: {
			base: {
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				gap: tokens.spacing[4],
				marginBlockStart: tokens.spacing[2]
			},
			variants: { align: {
				end: { justifyContent: "end" },
				between: { justifyContent: "between" }
			} }
		},
		figure: { base: {
			display: "block",
			overflow: "hidden",
			minWidth: 0,
			nest: { "& > svg, & > img": {
				display: "block",
				maxWidth: "full",
				height: "auto"
			} }
		} }
	}
});
// ../../packages/primitives/src/primitives/checkbox.primitive.ts
var depthScale = div(tokens.checkbox.depth, 1.5);
var tickInset = div(tokens.spacing[5], 8);
var smTickInset = div(tokens.spacing[4], 8);
var lgTickInset = div(tokens.spacing[6], 8);
var checkedState = {
	backgroundColor: tokens.color.primary,
	color: tokens.color.on_primary,
	borderColor: tokens.checkbox.checked_border,
	boxShadow: [tokens.checkbox.shadow, insetShadow(0, mul(tokens.border.width, depthScale), 0, 0, tokens.color.border)]
};
var checkbox = definePrimitive("checkbox", {
	base: {
		display: "inline-block",
		position: "relative",
		padding: tokens.spacing[0],
		minHeight: 0,
		cursor: "pointer",
		borderRadius: tokens.radius.sm,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border_strong,
		transitionDuration: tokens.motion.duration.fast,
		transitionTimingFunction: tokens.motion.easing.standard,
		appearance: "none",
		flex: "none",
		verticalAlign: div(mul(tokens.icon.md, -1), 8),
		width: tokens.spacing[5],
		height: tokens.spacing[5],
		backgroundColor: tokens.color.field,
		color: tokens.color.text,
		boxShadow: [
			tokens.checkbox.shadow,
			insetShadow(0, mul(tokens.border.width, depthScale), mul(tokens.border.width, 2, depthScale), 0, tokens.color.border),
			insetShadow(0, mul(tokens.border.width, -1, depthScale), 0, 0, tokens.color.surface_raised)
		],
		transitionProperty: [
			"background-color",
			"box-shadow",
			"border-color"
		],
		nest: {
			"&::before": {
				display: "block",
				position: "absolute",
				backgroundColor: "currentColor",
				opacity: tokens.opacity[0],
				content: text(""),
				inset: tickInset,
				rotate: 45,
				transformOrigin: "center",
				clipPath: polygon([
					[pct(20), pct(100)],
					[pct(20), pct(80)],
					[pct(50), pct(80)],
					[pct(50), pct(80)],
					[pct(70), pct(80)],
					[pct(70), pct(100)]
				]),
				transitionProperty: [
					"clip-path",
					"opacity",
					"scale"
				],
				transitionDuration: tokens.motion.duration.fast,
				transitionTimingFunction: tokens.motion.easing.standard,
				transitionDelay: tokens.motion.duration.fast
			},
			"&:checked::before": [{
				opacity: tokens.opacity[100],
				translate: translate(0, mul(-1, tokens.border.width)),
				clipPath: polygon([
					[pct(20), pct(100)],
					[pct(20), pct(80)],
					[pct(50), pct(80)],
					[pct(50), pct(0)],
					[pct(70), pct(0)],
					[pct(70), pct(100)]
				])
			}, {
				at: "starting-style",
				opacity: tokens.opacity[0],
				clipPath: polygon([
					[pct(20), pct(100)],
					[pct(20), pct(80)],
					[pct(50), pct(80)],
					[pct(50), pct(80)],
					[pct(70), pct(80)],
					[pct(70), pct(100)]
				])
			}],
			"&:indeterminate::before": {
				opacity: tokens.opacity[100],
				rotate: 0,
				scale: [1, .5],
				clipPath: polygon([
					[pct(20), pct(100)],
					[pct(20), pct(80)],
					[pct(50), pct(80)],
					[pct(50), pct(80)],
					[pct(80), pct(80)],
					[pct(80), pct(100)]
				])
			}
		}
	},
	variants: { size: {
		sm: {
			width: tokens.spacing[4],
			height: tokens.spacing[4],
			nest: { "&::before": { inset: smTickInset } }
		},
		md: {
			width: tokens.spacing[5],
			height: tokens.spacing[5],
			nest: { "&::before": { inset: tickInset } }
		},
		lg: {
			width: tokens.spacing[6],
			height: tokens.spacing[6],
			nest: { "&::before": { inset: lgTickInset } }
		}
	} },
	states: {
		checked: checkedState,
		indeterminate: checkedState,
		focusVisible: {
			borderColor: tokens.color.focus_ring,
			outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
			outlineOffset: tokens.focus.offset
		},
		disabled: {
			cursor: "not-allowed",
			boxShadow: "none",
			backgroundColor: tokens.color.disabled,
			color: tokens.color.on_disabled,
			borderColor: tokens.color.on_disabled
		}
	}
});
// ../../packages/primitives/src/primitives/dialog.primitive.ts
var headerRow = {
	display: "flex",
	alignItems: "start",
	gap: tokens.spacing[3],
	marginBottom: tokens.spacing[4]
};
var titleText = {
	textStyle: "subtitle-emphasized",
	color: tokens.color.text,
	margin: tokens.spacing[0],
	minWidth: 0,
	flexGrow: 1
};
var footerRow = {
	display: "flex",
	flexWrap: "wrap",
	alignItems: "center",
	justifyContent: "end",
	gap: tokens.spacing[2],
	marginTop: tokens.spacing[4]
};
var enterTiming = {
	transitionDuration: tokens.motion.duration.fast,
	transitionTimingFunction: tokens.motion.easing.standard
};
var viewportGap = sub(vw(100), tokens.spacing[8]);
var cardWidth = min(tokens.card.width, viewportGap);
var dialog = defineSlotPrimitive("dialog", { slots: {
	root: {
		base: {
			position: "relative",
			margin: "auto",
			padding: tokens.card.padding,
			borderWidth: tokens.border.width,
			borderStyle: "solid",
			borderColor: tokens.color.border,
			borderRadius: tokens.radius.surface,
			backgroundColor: tokens.color.surface_raised,
			boxShadow: tokens.shadow.lg,
			overflowY: "auto",
			color: tokens.color.text,
			backdropFilter: blur(tokens.surface.blur),
			WebkitBackdropFilter: blur(tokens.surface.blur),
			width: cardWidth,
			maxHeight: sub(vh(100), tokens.spacing[16]),
			nest: {
				"&:not(:modal)": {
					margin: tokens.spacing[0],
					boxShadow: "none",
					maxHeight: "none"
				},
				"&:modal::backdrop": {
					backgroundColor: tokens.color.scrim,
					opacity: tokens.opacity[100],
					...enterTiming,
					transitionProperty: ["opacity"]
				},
				"& > header:first-of-type": { ...headerRow },
				"& > header:first-of-type > :is(h1, h2, h3)": { ...titleText },
				"& > footer:last-of-type": { ...footerRow },
				"&[open]": [{
					opacity: tokens.opacity[100],
					...enterTiming,
					transform: [translateY(0), scale(1)],
					transitionProperty: [
						"opacity",
						"transform",
						"overlay",
						"display"
					],
					transitionBehavior: "allow-discrete"
				}, {
					at: "starting-style",
					opacity: tokens.opacity[0],
					transform: [translateY(mul(tokens.spacing[2], -1)), scale(.98)]
				}],
				"&[open]::backdrop": [{
					...enterTiming,
					transitionProperty: [
						"opacity",
						"overlay",
						"display"
					],
					transitionBehavior: "allow-discrete"
				}, {
					at: "starting-style",
					opacity: tokens.opacity[0]
				}]
			}
		},
		variants: { size: {
			sm: { width: min(rem(20), viewportGap) },
			md: { width: cardWidth },
			lg: { width: min(rem(40), viewportGap) }
		} }
	},
	header: { base: {
		...headerRow,
		minWidth: 0
	} },
	title: { base: { ...titleText } },
	description: { base: {
		textStyle: "body-sm",
		color: tokens.color.text_muted,
		minWidth: 0
	} },
	action: { base: { flexShrink: 0 } },
	content: { base: {
		display: "block",
		minWidth: 0
	} },
	footer: { base: {
		...footerRow,
		minWidth: 0
	} }
} });
// ../../packages/primitives/src/primitives/field.primitive.ts
var focusRing = {
	borderColor: tokens.color.focus_ring,
	outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
	outlineOffset: tokens.focus.offset
};
var textareaMinHeight = add(tokens.spacing[16], tokens.spacing[4]);
var field = definePrimitive("field", {
	base: {
		width: "full",
		minWidth: 0,
		minHeight: tokens.height.control,
		backgroundColor: tokens.color.field,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border_strong,
		borderRadius: tokens.radius.control,
		paddingInline: tokens.spacing[3],
		paddingBlock: tokens.spacing[2],
		textStyle: "body-sm",
		color: tokens.color.text,
		transitionDuration: tokens.motion.duration.fast,
		transitionTimingFunction: tokens.motion.easing.standard,
		transitionProperty: [
			"color",
			"background-color",
			"border-color",
			"outline"
		],
		nest: {
			"select&:not([multiple]):is(:not([size]), [size=\"1\"])": { paddingBlock: tokens.spacing[0] },
			"input&:is([type=\"submit\"], [type=\"reset\"], [type=\"button\"], [type=\"file\"], [type=\"image\"], [type=\"hidden\"])": {
				padding: tokens.spacing[0],
				width: "auto"
			},
			"input&:is([type=\"submit\"], [type=\"reset\"], [type=\"button\"])": {
				boxShadow: tokens.shadow.control,
				cursor: "pointer",
				textAlign: "center",
				userSelect: "none",
				verticalAlign: "middle",
				touchAction: "manipulation",
				WebkitTapHighlightColor: "transparent"
			},
			"textarea&": {
				display: "block",
				borderRadius: tokens.radius.surface,
				resize: "vertical",
				minHeight: textareaMinHeight
			},
			"&::placeholder": {
				color: tokens.color.text_muted,
				opacity: tokens.opacity[100]
			},
			"&[aria-invalid]:not([aria-invalid=\"true\"]):not([aria-invalid=\"false\"])": { borderColor: tokens.color.primary },
			"&[aria-invalid=\"false\"]": { borderColor: tokens.color.semantic.success },
			"&[aria-invalid=\"true\"]": { borderColor: tokens.color.semantic.error },
			"&:focus:not(:focus-visible)": { outline: "none" },
			"&:focus": { ...focusRing },
			"&[type='number']::-webkit-outer-spin-button, &[type='number']::-webkit-inner-spin-button": {
				WebkitAppearance: "none",
				margin: 0
			},
			"&[type='number']": {
				appearance: "textfield",
				MozAppearance: "textfield"
			}
		}
	},
	variants: {
		size: {
			sm: {
				textStyle: "body-sm",
				paddingInline: tokens.spacing[2],
				paddingBlock: tokens.spacing[1],
				minHeight: tokens.height.control_sm,
				nest: { "textarea&": { minHeight: 0 } }
			},
			md: {
				textStyle: "body-sm",
				paddingInline: tokens.spacing[3],
				paddingBlock: tokens.spacing[2],
				minHeight: tokens.height.control
			},
			lg: {
				textStyle: "lead",
				paddingInline: tokens.spacing[4],
				paddingBlock: tokens.spacing[4],
				minHeight: tokens.height.control_lg
			}
		},
		bare: { true: {
			backgroundColor: "transparent",
			borderWidth: 0,
			borderColor: "transparent",
			borderRadius: tokens.radius.none,
			boxShadow: "none",
			backdropFilter: "none",
			WebkitBackdropFilter: "none",
			padding: tokens.spacing[0],
			minHeight: 0,
			width: "auto",
			height: "auto",
			color: "inherit",
			fontWeight: "normal",
			letterSpacing: "normal",
			textTransform: "none",
			nest: {
				"textarea&": { minHeight: 0 },
				"input&:focus, textarea&:focus, select&:focus": {
					outlineWidth: tokens.focus.width,
					outlineStyle: "solid",
					outlineColor: "transparent"
				}
			}
		} }
	},
	states: {
		disabled: {
			backgroundColor: tokens.color.disabled,
			color: tokens.color.on_disabled,
			borderColor: tokens.color.on_disabled,
			cursor: "not-allowed"
		},
		focusVisible: { ...focusRing }
	}
});
// ../../packages/primitives/src/primitives/fieldset.primitive.ts
var fieldset = definePrimitive("fieldset", { base: {
	width: "full",
	minWidth: 0,
	display: "flex",
	flexDirection: "column",
	alignItems: "stretch",
	gap: tokens.spacing[4],
	borderRadius: tokens.radius.surface,
	borderWidth: tokens.border.width,
	borderStyle: "solid",
	borderColor: tokens.color.border,
	paddingTop: tokens.spacing[3],
	paddingInline: tokens.spacing[4],
	paddingBottom: tokens.spacing[4],
	nest: { "& > legend": {
		display: "inline-flex",
		alignItems: "center",
		gap: tokens.spacing[2],
		fontFamily: tokens.element.legend.type.family,
		fontSize: tokens.element.legend.type.size,
		fontWeight: tokens.element.legend.type.weight,
		letterSpacing: tokens.element.legend.type.tracking,
		lineHeight: tokens.element.legend.type.leading,
		paddingInline: tokens.spacing[2]
	} }
} });
// ../../packages/primitives/src/primitives/label.primitive.ts
var label = definePrimitive("label", {
	base: {
		display: "flex",
		flexDirection: "column",
		gap: tokens.spacing[1],
		fontFamily: tokens.element.label.type.family,
		fontSize: tokens.element.label.type.size,
		fontWeight: tokens.element.label.type.weight,
		letterSpacing: tokens.element.label.type.tracking,
		lineHeight: tokens.element.label.type.leading,
		color: tokens.color.text,
		nest: { "&:has(> input:is([type=\"checkbox\"], [type=\"radio\"]))": {
			flexDirection: "row",
			flexWrap: "wrap",
			alignItems: "center",
			width: "fit",
			cursor: "pointer",
			gap: tokens.spacing[2]
		} }
	},
	variants: { required: { true: { nest: { "&::after": {
		content: text("*"),
		color: tokens.color.semantic.error,
		marginInlineStart: tokens.spacing[1]
	} } } } }
});
// ../../packages/primitives/src/primitives/stat.primitive.ts
var stat = defineSlotPrimitive("stat", { slots: {
	root: { base: {
		display: "flex",
		minWidth: 0,
		flexDirection: "column",
		gap: tokens.spacing[1],
		overflowWrap: "anywhere"
	} },
	row: { base: {
		display: "flex",
		flexWrap: "wrap",
		alignItems: "start",
		gap: tokens.spacing[4],
		nest: { "& > *": {
			minWidth: 0,
			flex: flex(1, 1, tokens.spacing[36])
		} }
	} },
	title: { base: {
		textStyle: "caption-emphasized",
		color: tokens.color.text_muted
	} },
	value: { base: {
		textStyle: "title",
		fontVariantNumeric: "tabular-nums",
		color: tokens.color.text
	} },
	delta: {
		base: {
			display: "inline-flex",
			alignItems: "baseline",
			gap: tokens.spacing[1],
			textStyle: "caption-emphasized",
			fontVariantNumeric: "tabular-nums",
			color: tokens.color.text_muted
		},
		variants: { tone: {
			success: { color: tokens.color.semantic.success },
			danger: { color: tokens.color.semantic.error },
			warning: { color: tokens.color.semantic.warning },
			neutral: { color: tokens.color.text_muted }
		} }
	},
	desc: { base: {
		textStyle: "caption",
		color: tokens.color.text_muted
	} }
} });
// ../../packages/primitives/src/primitives/table.primitive.ts
var cellRule = side(tokens.border.width, "solid", tokens.color.border);
var table = definePrimitive("table", {
	base: {
		textStyle: "body-sm",
		width: "full",
		color: tokens.color.text,
		borderCollapse: "collapse",
		borderSpacing: 0,
		fontVariantNumeric: "tabular-nums",
		textAlign: "start",
		nest: {
			"td, th": {
				paddingInline: tokens.spacing[3],
				paddingBlock: tokens.spacing[2],
				borderBottom: cellRule
			},
			th: {
				fontFamily: tokens.element.th.type.family,
				fontSize: tokens.element.th.type.size,
				fontWeight: tokens.element.th.type.weight,
				letterSpacing: tokens.element.th.type.tracking,
				lineHeight: tokens.element.th.type.leading,
				color: tokens.color.text_muted,
				backgroundColor: tokens.color.surface,
				borderBottom: side(tokens.border.width, "solid", tokens.color.border_strong),
				position: "sticky",
				zIndex: 1,
				textAlign: "start",
				insetBlockStart: 0
			},
			"th[scope=\"row\"]": {
				fontFamily: tokens.font.style.body_emphasized.family,
				fontSize: tokens.font.style.body_emphasized.size,
				fontWeight: tokens.font.style.body_emphasized.weight,
				letterSpacing: tokens.font.style.body_emphasized.tracking,
				lineHeight: tokens.font.style.body_emphasized.leading,
				color: tokens.color.text,
				backgroundColor: "transparent",
				borderBottom: cellRule,
				position: "static",
				textAlign: "start"
			},
			"[data-align=\"end\"]": {
				textAlign: "end",
				whiteSpace: "nowrap"
			},
			"[data-align=\"center\"]": { textAlign: "center" },
			caption: {
				fontFamily: tokens.element.caption.type.family,
				fontSize: tokens.element.caption.type.size,
				fontWeight: tokens.element.caption.type.weight,
				letterSpacing: tokens.element.caption.type.tracking,
				lineHeight: tokens.element.caption.type.leading,
				color: tokens.color.text,
				textAlign: "start",
				paddingBlockEnd: tokens.spacing[2]
			},
			":is(tbody, tfoot) > tr:last-child > :is(td, th)": { borderBottom: "none" },
			":is(tbody, thead) > tr:first-child > *": { borderTop: "none" },
			"tfoot > tr > :is(td, th)": {
				fontWeight: tokens.font.style.body_emphasized.weight,
				borderTop: cellRule,
				borderBottom: "none"
			}
		}
	},
	variants: {
		striped: { true: { nest: { "table& tbody > tr:nth-of-type(odd) > *": { backgroundColor: tokens.color.surface_sunken } } } },
		wrap: { true: {
			tableLayout: "fixed",
			nest: { "table& :is(td, th)": {
				whiteSpace: "normal",
				verticalAlign: "top",
				overflowWrap: "anywhere"
			} }
		} },
		bordered: { true: {
			borderWidth: tokens.border.width,
			borderStyle: "solid",
			borderColor: tokens.color.border,
			nest: { "td:not(:last-child), th:not(:last-child)": { borderInlineEnd: cellRule } }
		} },
		density: {
			compact: { nest: { "td, th": {
				paddingInline: tokens.spacing[2],
				paddingBlock: tokens.spacing[1]
			} } },
			spacious: { nest: { "td, th": {
				paddingInline: tokens.spacing[4],
				paddingBlock: tokens.spacing[3]
			} } }
		}
	}
});
// examples/vue/main.ts
var COMPONENTS = {
	fieldset: {
		__name: "FieldsetSubject",
		setup(__props) {
			return (_ctx, _cache) => {
				return openBlock(), createElementBlock("fieldset", { class: normalizeClass(unref(fieldset)()) }, [
					_cache[2] || (_cache[2] = createBaseVNode("legend", null, "Invite a teammate", -1)),
					createBaseVNode("p", { class: normalizeClass(unref(ui)({ color: unref(tokens).color.text_muted })) }, " Workspace members can edit themes and deploy previews. ", 2),
					createBaseVNode("div", { class: normalizeClass(unref(ui)({
						display: "flex",
						flexDirection: "column",
						gap: unref(tokens).spacing[1]
					})) }, [_cache[0] || (_cache[0] = createBaseVNode("label", { for: "guest" }, "Work email", -1)), createBaseVNode("input", {
						id: "guest",
						type: "email",
						class: normalizeClass(unref(field)()),
						placeholder: "ada@acme.dev"
					}, null, 2)], 2),
					createBaseVNode("label", { class: normalizeClass(unref(label)({})) }, [createBaseVNode("input", {
						type: "checkbox",
						class: normalizeClass(unref(checkbox)({}))
					}, null, 2), _cache[1] || (_cache[1] = createTextVNode(" Grant admin access "))], 2),
					createBaseVNode("div", {
						role: "status",
						class: normalizeClass(unref(alert)({ tone: "accent" }).root)
					}, [createBaseVNode("div", { class: normalizeClass(unref(alert)({}).body) }, [createBaseVNode("p", { class: normalizeClass(unref(alert)({}).description) }, "Invites expire after 7 days.", 2)], 2)], 2),
					createBaseVNode("div", { class: normalizeClass(unref(ui)({
						display: "flex",
						flexWrap: "wrap",
						gap: unref(tokens).spacing[2]
					})) }, [createBaseVNode("button", {
						class: normalizeClass(unref(button)({ tone: "primary" })),
						type: "button"
					}, "Send invite", 2), createBaseVNode("button", {
						class: normalizeClass(unref(button)({ tone: "secondary" })),
						type: "button"
					}, "Copy link", 2)], 2),
					createBaseVNode("badge", { class: normalizeClass(unref(badge)({ tone: "primary" })) }, "Admin", 2)
				], 2);
			};
		}
	},
	tokens: {
		__name: "TokensSubject",
		setup(__props) {
			const TOKEN_ROWS = [
				["primary", ui({
					backgroundColor: tokens.color.primary,
					color: tokens.color.on_primary
				})],
				["surface", ui({ backgroundColor: tokens.color.surface })],
				["success", ui({
					backgroundColor: tokens.color.semantic.success,
					color: tokens.color.on_semantic_success
				})],
				["warning", ui({
					backgroundColor: tokens.color.semantic.warning,
					color: tokens.color.on_semantic_warning
				})],
				["error", ui({
					backgroundColor: tokens.color.semantic.error,
					color: tokens.color.on_semantic_error
				})],
				["accent", ui({
					backgroundColor: tokens.color.accent,
					color: tokens.color.on_accent
				})]
			];
			return (_ctx, _cache) => {
				return openBlock(), createElementBlock("table", { class: normalizeClass(unref(table)({ wrap: "true" })) }, [_cache[0] || (_cache[0] = createBaseVNode("thead", null, [createBaseVNode("tr", null, [createBaseVNode("th", null, "Token"), createBaseVNode("th", null, "Sample")])], -1)), createBaseVNode("tbody", null, [(openBlock(), createElementBlock(Fragment, null, renderList(TOKEN_ROWS, ([name, cls]) => {
					return createBaseVNode("tr", { key: name }, [createBaseVNode("td", null, toDisplayString(name), 1), createBaseVNode("td", { class: normalizeClass(cls) }, toDisplayString(name), 3)]);
				}), 64))])], 2);
			};
		}
	},
	dialog: {
		__name: "DialogSubject",
		setup(__props) {
			const dialogEl = ref(null);
			return (_ctx, _cache) => {
				return openBlock(), createElementBlock("fieldset", { class: normalizeClass(unref(fieldset)()) }, [
					_cache[4] || (_cache[4] = createBaseVNode("legend", null, "Release to production", -1)),
					createBaseVNode("p", { class: normalizeClass(unref(ui)({ color: unref(tokens).color.text_muted })) }, " Native dialog styled by Spin tokens; Escape or Cancel closes it. ", 2),
					createBaseVNode("button", {
						class: normalizeClass(unref(button)({ tone: "primary" })),
						type: "button",
						onClick: _cache[0] || (_cache[0] = ($event) => dialogEl.value?.showModal())
					}, " Open dialog ", 2),
					createBaseVNode("dialog", {
						class: normalizeClass(unref(dialog)({}).root),
						ref_key: "dialogEl",
						ref: dialogEl
					}, [
						_cache[3] || (_cache[3] = createBaseVNode("header", null, [createBaseVNode("h2", null, "Confirm deployment")], -1)),
						createBaseVNode("p", { class: normalizeClass(unref(dialog)().description) }, "Promote build 2.4.0 to all production regions?", 2),
						createBaseVNode("footer", null, [createBaseVNode("button", {
							class: normalizeClass(unref(button)({ tone: "ghost" })),
							onClick: _cache[1] || (_cache[1] = ($event) => dialogEl.value?.close())
						}, "Cancel", 2), createBaseVNode("button", {
							class: normalizeClass(unref(button)({ tone: "primary" })),
							onClick: _cache[2] || (_cache[2] = ($event) => dialogEl.value?.close())
						}, "Deploy now", 2)])
					], 2)
				], 2);
			};
		}
	},
	stats: {
		__name: "StatsSubject",
		setup(__props) {
			return (_ctx, _cache) => {
				return openBlock(), createElementBlock("section", { class: normalizeClass(unref(ui)({
					display: "flex",
					flexDirection: "column",
					gap: unref(tokens).spacing[6]
				})) }, [createBaseVNode("div", { class: normalizeClass(unref(ui)({
					display: "flex",
					flexWrap: "wrap",
					alignItems: "start",
					gap: unref(tokens).spacing[6]
				})) }, [createBaseVNode("div", { class: normalizeClass(unref(stat)().root) }, [
					createBaseVNode("div", { class: normalizeClass(unref(stat)().title) }, "Active users", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().value) }, "12,480", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)({ tone: "success" }).delta) }, "+8.2%", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().desc) }, "vs last week", 2)
				], 2), createBaseVNode("div", { class: normalizeClass(unref(stat)().root) }, [
					createBaseVNode("div", { class: normalizeClass(unref(stat)().title) }, "p95 latency", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().value) }, "214 ms", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)({ tone: "success" }).delta) }, "-18 ms", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().desc) }, "vs previous 7 days", 2)
				], 2)], 2), createBaseVNode("article", { class: normalizeClass(unref(card)({ width: "narrow" }).root) }, [createBaseVNode("div", { class: normalizeClass(unref(card)().header) }, [createBaseVNode("div", null, [createBaseVNode("h3", { class: normalizeClass(unref(card)().title) }, "Release health", 2), createBaseVNode("p", { class: normalizeClass(unref(card)().description) }, "Rolling 24 hours", 2)]), createBaseVNode("div", { class: normalizeClass(unref(card)().action) }, [createBaseVNode("badge", { class: normalizeClass(unref(badge)({ tone: "success" })) }, "Healthy", 2)], 2)], 2), createBaseVNode("div", { class: normalizeClass(unref(card)().content) }, [createBaseVNode("div", { class: normalizeClass(unref(stat)().root) }, [
					createBaseVNode("div", { class: normalizeClass(unref(stat)().title) }, "Error rate", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().value) }, "0.42%", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)({ tone: "success" }).delta) }, "-0.11%", 2),
					createBaseVNode("div", { class: normalizeClass(unref(stat)().desc) }, "vs previous 24 hours", 2)
				], 2)], 2)], 2)], 2);
			};
		}
	}
};
function mount(root, subject = "fieldset") {
	const SubjectComponent = COMPONENTS[subject];
	const app = createApp({ render: () => h(SubjectComponent) });
	app.mount(root);
	return () => app.unmount();
}
export { mount };
