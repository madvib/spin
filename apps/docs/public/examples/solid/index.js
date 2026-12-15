// ../../node_modules/.bun/solid-js@1.9.21/node_modules/solid-js/dist/solid.js
var sharedConfig = {
	context: void 0,
	registry: void 0,
	effects: void 0,
	done: false,
	getContextId() {
		return getContextId(this.context.count);
	},
	getNextContextId() {
		return getContextId(this.context.count++);
	}
};
function getContextId(count) {
	const num = String(count), len = num.length - 1;
	return sharedConfig.context.id + (len ? String.fromCharCode(96 + len) : "") + num;
}
function setHydrateContext(context) {
	sharedConfig.context = context;
}
function nextHydrateContext() {
	return {
		...sharedConfig.context,
		id: sharedConfig.getNextContextId(),
		count: 0
	};
}
var equalFn = (a, b) => a === b;
var $TRACK = Symbol("solid-track");
var signalOptions = { equals: equalFn };
var ERROR = null;
var runEffects = runQueue;
var STALE = 1;
var PENDING = 2;
var UNOWNED = {
	owned: null,
	cleanups: null,
	context: null,
	owner: null
};
var Owner = null;
var Transition = null;
var Scheduler = null;
var ExternalSourceConfig = null;
var Listener = null;
var Updates = null;
var Effects = null;
var ExecCount = 0;
function createRoot(fn, detachedOwner) {
	const listener = Listener, owner = Owner, unowned = fn.length === 0, current = detachedOwner === void 0 ? owner : detachedOwner, root = unowned ? UNOWNED : {
		owned: null,
		cleanups: null,
		context: current ? current.context : null,
		owner: current
	}, updateFn = unowned ? fn : () => fn(createDisposer(root));
	Owner = root;
	Listener = null;
	try {
		return runUpdates(updateFn, true);
	} finally {
		Listener = listener;
		Owner = owner;
	}
}
function createDisposer(root) {
	return () => untrack$1(() => cleanNode(root));
}
function createSignal(value, options) {
	options = options ? Object.assign({}, signalOptions, options) : signalOptions;
	const s = {
		value,
		observers: null,
		observerSlots: null,
		comparator: options.equals || void 0
	};
	const setter = (value) => {
		if (typeof value === "function") {
			if (Transition && Transition.running && Transition.sources.has(s)) value = value(s.tValue);
			else value = value(s.value);
		}
		return writeSignal(s, value);
	};
	return [readSignal.bind(s), setter];
}
function createRenderEffect(fn, value, options) {
	const c = createComputation(fn, value, false, STALE);
	if (Scheduler && Transition && Transition.running) Updates.push(c);
	else updateComputation(c);
}
function createMemo(fn, value, options) {
	options = options ? Object.assign({}, signalOptions, options) : signalOptions;
	const c = createComputation(fn, value, true, 0);
	c.observers = null;
	c.observerSlots = null;
	c.comparator = options.equals || void 0;
	if (Scheduler && Transition && Transition.running) {
		c.tState = STALE;
		Updates.push(c);
	} else updateComputation(c);
	return readSignal.bind(c);
}
function untrack$1(fn) {
	if (!ExternalSourceConfig && Listener === null) return fn();
	const listener = Listener;
	Listener = null;
	try {
		if (ExternalSourceConfig) return ExternalSourceConfig.untrack(fn);
		return fn();
	} finally {
		Listener = listener;
	}
}
function onCleanup(fn) {
	if (Owner === null);
	else if (Owner.cleanups === null) Owner.cleanups = [fn];
	else Owner.cleanups.push(fn);
	return fn;
}
function getOwner() {
	return Owner;
}
function startTransition(fn) {
	if (Transition && Transition.running) {
		fn();
		return Transition.done;
	}
	const l = Listener;
	const o = Owner;
	return Promise.resolve().then(() => {
		Listener = l;
		Owner = o;
		let t;
		if (Scheduler || SuspenseContext) {
			t = Transition || (Transition = {
				sources: /* @__PURE__ */ new Set(),
				effects: [],
				promises: /* @__PURE__ */ new Set(),
				disposed: /* @__PURE__ */ new Set(),
				queue: /* @__PURE__ */ new Set(),
				running: true
			});
			t.done || (t.done = new Promise((res) => t.resolve = res));
			t.running = true;
		}
		runUpdates(fn, false);
		Listener = Owner = null;
		return t ? t.done : void 0;
	});
}
var [transPending, setTransPending] = /*@__PURE__*/ createSignal(false);
var SuspenseContext;
function repairObserverSlots(source) {
	source.observerSlots = source.observers.map((observer, slot) => {
		const sources = observer.sources;
		if (!sources) return -1;
		for (let i = sources.length - 1; i >= 0; i--) if (sources[i] === source && observer.sourceSlots && observer.sourceSlots[i] === slot) return i;
		return sources.lastIndexOf(source);
	});
}
function readSignal() {
	const runningTransition = Transition && Transition.running;
	if (this.sources && (runningTransition ? this.tState : this.state)) {
		if ((runningTransition ? this.tState : this.state) === STALE) updateComputation(this);
		else {
			const updates = Updates;
			Updates = null;
			runUpdates(() => lookUpstream(this), false);
			Updates = updates;
		}
	}
	if (Listener) {
		const observers = this.observers;
		if (!observers || observers[observers.length - 1] !== Listener) {
			const sSlot = observers ? observers.length : 0;
			if (!Listener.sources) {
				const sources = [this];
				const sourceSlots = [sSlot];
				Listener.sources = sources;
				Listener.sourceSlots = sourceSlots;
			} else {
				Listener.sources.push(this);
				Listener.sourceSlots.push(sSlot);
			}
			if (!observers) {
				const newObservers = [Listener];
				const newObserverSlots = [Listener.sources.length - 1];
				this.observers = newObservers;
				this.observerSlots = newObserverSlots;
			} else {
				if (!this.observerSlots || this.observerSlots.length !== observers.length) repairObserverSlots(this);
				observers.push(Listener);
				this.observerSlots.push(Listener.sources.length - 1);
			}
		}
	}
	if (runningTransition && Transition.sources.has(this)) return this.tValue;
	return this.value;
}
function writeSignal(node, value, isComp) {
	let current = Transition && Transition.running && Transition.sources.has(node) ? node.tValue : node.value;
	if (!node.comparator || !node.comparator(current, value)) {
		if (Transition) {
			const TransitionRunning = Transition.running;
			if (TransitionRunning || !isComp && Transition.sources.has(node)) {
				Transition.sources.add(node);
				node.tValue = value;
			}
			if (!TransitionRunning) node.value = value;
		} else node.value = value;
		if (node.observers && node.observers.length) runUpdates(() => {
			for (let i = 0; i < node.observers.length; i += 1) {
				const o = node.observers[i];
				const TransitionRunning = Transition && Transition.running;
				if (TransitionRunning && Transition.disposed.has(o)) continue;
				if (TransitionRunning ? !o.tState : !o.state) {
					if (o.pure) Updates.push(o);
					else Effects.push(o);
					if (o.observers) markDownstream(o);
				}
				if (!TransitionRunning) o.state = STALE;
				else o.tState = STALE;
			}
			if (Updates.length > 1e6) {
				Updates = [];
				throw new Error();
			}
		}, false);
	}
	return value;
}
function updateComputation(node) {
	if (!node.fn) return;
	cleanNode(node, true);
	const time = ExecCount;
	runComputation(node, Transition && Transition.running && Transition.sources.has(node) ? node.tValue : node.value, time);
	if (Transition && !Transition.running && Transition.sources.has(node)) queueMicrotask(() => {
		runUpdates(() => {
			Transition && (Transition.running = true);
			Listener = Owner = node;
			runComputation(node, node.tValue, time);
			Listener = Owner = null;
		}, false);
	});
}
function runComputation(node, value, time) {
	let nextValue;
	const owner = Owner, listener = Listener;
	Listener = Owner = node;
	try {
		nextValue = node.fn(value);
	} catch (err) {
		if (node.pure) {
			if (Transition && Transition.running) {
				node.tState = STALE;
				node.tOwned && node.tOwned.forEach((n) => cleanNode(n));
				node.tOwned = void 0;
			} else {
				node.state = STALE;
				node.owned && node.owned.forEach((n) => cleanNode(n));
				node.owned = null;
			}
		}
		node.updatedAt = time + 1;
		return handleError(err);
	} finally {
		Listener = listener;
		Owner = owner;
	}
	if (!node.updatedAt || node.updatedAt <= time) {
		if (node.updatedAt != null && "observers" in node) writeSignal(node, nextValue, true);
		else if (Transition && Transition.running && node.pure) {
			if (!Transition.sources.has(node)) node.value = nextValue;
			Transition.sources.add(node);
			node.tValue = nextValue;
		} else node.value = nextValue;
		node.updatedAt = time;
	}
}
function createComputation(fn, init, pure, state = STALE, options) {
	const c = {
		fn,
		state,
		updatedAt: null,
		owned: null,
		sources: null,
		sourceSlots: null,
		cleanups: null,
		value: init,
		owner: Owner,
		context: Owner ? Owner.context : null,
		pure
	};
	if (Transition && Transition.running) {
		c.state = 0;
		c.tState = state;
	}
	if (Owner === null);
	else if (Owner !== UNOWNED) {
		if (Transition && Transition.running && Owner.pure) {
			if (!Owner.tOwned) Owner.tOwned = [c];
			else Owner.tOwned.push(c);
		} else if (!Owner.owned) Owner.owned = [c];
		else Owner.owned.push(c);
	}
	if (ExternalSourceConfig && c.fn) {
		const sourceFn = c.fn;
		const [track, trigger] = createSignal(void 0, { equals: false });
		const ordinary = ExternalSourceConfig.factory(sourceFn, trigger);
		onCleanup(() => ordinary.dispose());
		let inTransition;
		let trackedOrdinary = false;
		const triggerInTransition = () => startTransition(trigger).then(() => {
			if (inTransition) {
				inTransition.dispose();
				inTransition = void 0;
				if (!trackedOrdinary) trigger();
			}
		});
		c.fn = (x) => {
			track();
			if (Transition && Transition.running) {
				if (!inTransition) inTransition = ExternalSourceConfig.factory(sourceFn, triggerInTransition);
				return inTransition.track(x);
			}
			trackedOrdinary = true;
			return ordinary.track(x);
		};
	}
	return c;
}
function runTop(node) {
	const runningTransition = Transition && Transition.running;
	if ((runningTransition ? node.tState : node.state) === 0) return;
	if ((runningTransition ? node.tState : node.state) === PENDING) return lookUpstream(node);
	if (node.suspense && untrack$1(node.suspense.inFallback)) return node.suspense.effects.push(node);
	const ancestors = [node];
	while ((node = node.owner) && (!node.updatedAt || node.updatedAt < ExecCount)) {
		if (runningTransition && Transition.disposed.has(node)) return;
		if (runningTransition ? node.tState : node.state) ancestors.push(node);
	}
	for (let i = ancestors.length - 1; i >= 0; i--) {
		node = ancestors[i];
		if (runningTransition) {
			let top = node, prev = ancestors[i + 1];
			while ((top = top.owner) && top !== prev) if (Transition.disposed.has(top)) return;
		}
		if ((runningTransition ? node.tState : node.state) === STALE) updateComputation(node);
		else if ((runningTransition ? node.tState : node.state) === PENDING) {
			const updates = Updates;
			Updates = null;
			runUpdates(() => lookUpstream(node, ancestors[0]), false);
			Updates = updates;
		}
	}
}
function runUpdates(fn, init) {
	if (Updates) return fn();
	let wait = false;
	if (!init) Updates = [];
	if (Effects) wait = true;
	else Effects = [];
	ExecCount++;
	try {
		const res = fn();
		completeUpdates(wait);
		return res;
	} catch (err) {
		if (!wait) Effects = null;
		Updates = null;
		handleError(err);
	}
}
function completeUpdates(wait) {
	if (Updates) {
		if (Scheduler && Transition && Transition.running) scheduleQueue(Updates);
		else runQueue(Updates);
		Updates = null;
	}
	if (wait) return;
	let res;
	if (Transition) {
		if (!Transition.promises.size && !Transition.queue.size) {
			const sources = Transition.sources;
			const disposed = Transition.disposed;
			Effects.push.apply(Effects, Transition.effects);
			res = Transition.resolve;
			for (const e of Effects) {
				"tState" in e && (e.state = e.tState);
				delete e.tState;
			}
			Transition = null;
			runUpdates(() => {
				for (const d of disposed) cleanNode(d);
				for (const v of sources) {
					v.value = v.tValue;
					if (v.owned) for (let i = 0, len = v.owned.length; i < len; i++) cleanNode(v.owned[i]);
					if (v.tOwned) v.owned = v.tOwned;
					delete v.tValue;
					delete v.tOwned;
					v.tState = 0;
				}
				setTransPending(false);
			}, false);
		} else if (Transition.running) {
			Transition.running = false;
			Transition.effects.push.apply(Transition.effects, Effects);
			Effects = null;
			setTransPending(true);
			return;
		}
	}
	const e = Effects;
	Effects = null;
	if (e.length) runUpdates(() => runEffects(e), false);
	if (res) res();
}
function runQueue(queue) {
	for (let i = 0; i < queue.length; i++) runTop(queue[i]);
}
function scheduleQueue(queue) {
	for (let i = 0; i < queue.length; i++) {
		const item = queue[i];
		const tasks = Transition.queue;
		if (!tasks.has(item)) {
			tasks.add(item);
			Scheduler(() => {
				tasks.delete(item);
				runUpdates(() => {
					Transition.running = true;
					runTop(item);
				}, false);
				Transition && (Transition.running = false);
			});
		}
	}
}
function lookUpstream(node, ignore) {
	const runningTransition = Transition && Transition.running;
	if (runningTransition) node.tState = 0;
	else node.state = 0;
	for (let i = 0; i < node.sources.length; i += 1) {
		const source = node.sources[i];
		if (source.sources) {
			const state = runningTransition ? source.tState : source.state;
			if (state === STALE) {
				if (source !== ignore && (!source.updatedAt || source.updatedAt < ExecCount)) runTop(source);
			} else if (state === PENDING) lookUpstream(source, ignore);
		}
	}
}
function markDownstream(node) {
	const runningTransition = Transition && Transition.running;
	for (let i = 0; i < node.observers.length; i += 1) {
		const o = node.observers[i];
		if (runningTransition ? !o.tState : !o.state) {
			if (runningTransition) o.tState = PENDING;
			else o.state = PENDING;
			if (o.pure) Updates.push(o);
			else Effects.push(o);
			o.observers && markDownstream(o);
		}
	}
}
function releaseTransitionSource(node) {
	if (Transition && Transition.sources.has(node)) {
		Transition.sources.delete(node);
		delete node.tValue;
	}
}
function cleanNode(node, recompute) {
	let i;
	if (node.sources) while (node.sources.length) {
		const source = node.sources.pop(), index = node.sourceSlots.pop(), obs = source.observers;
		if (obs && obs.length) {
			if (!source.observerSlots || source.observerSlots.length !== obs.length) repairObserverSlots(source);
			const n = obs.pop(), s = source.observerSlots.pop();
			if (index < obs.length) {
				n.sourceSlots[s] = index;
				obs[index] = n;
				source.observerSlots[index] = s;
			}
		}
		if (!recompute && (!obs || !obs.length) && Transition) releaseTransitionSource(source);
	}
	if (node.tOwned) {
		for (i = node.tOwned.length - 1; i >= 0; i--) cleanNode(node.tOwned[i]);
		delete node.tOwned;
	}
	if (Transition && Transition.running && node.pure) reset(node, true);
	else if (node.owned) {
		for (i = node.owned.length - 1; i >= 0; i--) cleanNode(node.owned[i]);
		node.owned = null;
	}
	if (!recompute) releaseTransitionSource(node);
	if (node.cleanups) {
		for (i = node.cleanups.length - 1; i >= 0; i--) node.cleanups[i]();
		node.cleanups = null;
	}
	if (Transition && Transition.running) node.tState = 0;
	else node.state = 0;
}
function reset(node, top) {
	if (!top) {
		node.tState = 0;
		Transition.disposed.add(node);
		releaseTransitionSource(node);
	}
	if (node.owned) for (let i = 0; i < node.owned.length; i++) reset(node.owned[i]);
}
function castError(err) {
	if (err instanceof Error) return err;
	return new Error(typeof err === "string" ? err : "Unknown error", { cause: err });
}
function runErrors(err, fns, owner) {
	try {
		for (const f of fns) f(err);
	} catch (e) {
		handleError(e, owner && owner.owner || null);
	}
}
function handleError(err, owner = Owner) {
	const fns = ERROR && owner && owner.context && owner.context[ERROR];
	const error = castError(err);
	if (!fns) throw error;
	if (Effects) Effects.push({
		fn() {
			runErrors(error, fns, owner);
		},
		state: STALE
	});
	else runErrors(error, fns, owner);
}
var FALLBACK = Symbol("fallback");
function dispose(d) {
	for (let i = 0; i < d.length; i++) d[i]();
}
function mapArray(list, mapFn, options = {}) {
	let items = [], mapped = [], disposers = [], len = 0, indexes = mapFn.length > 1 ? [] : null;
	onCleanup(() => dispose(disposers));
	return () => {
		let newItems = list() || [], newLen = newItems.length, i, j;
		newItems[$TRACK];
		return untrack$1(() => {
			let newIndices, newIndicesNext, temp, tempdisposers, tempIndexes, start, end, newEnd, item;
			if (newLen === 0) {
				if (len !== 0) {
					dispose(disposers);
					disposers = [];
					items = [];
					mapped = [];
					len = 0;
					indexes && (indexes = []);
				}
				if (options.fallback) {
					items = [FALLBACK];
					mapped[0] = createRoot((disposer) => {
						disposers[0] = disposer;
						return options.fallback();
					});
					len = 1;
				}
			} else if (len === 0) {
				mapped = new Array(newLen);
				for (j = 0; j < newLen; j++) {
					items[j] = newItems[j];
					mapped[j] = createRoot(mapper);
				}
				len = newLen;
			} else {
				temp = new Array(newLen);
				tempdisposers = new Array(newLen);
				indexes && (tempIndexes = new Array(newLen));
				for (start = 0, end = Math.min(len, newLen); start < end && items[start] === newItems[start]; start++);
				for (end = len - 1, newEnd = newLen - 1; end >= start && newEnd >= start && items[end] === newItems[newEnd]; end--, newEnd--) {
					temp[newEnd] = mapped[end];
					tempdisposers[newEnd] = disposers[end];
					indexes && (tempIndexes[newEnd] = indexes[end]);
				}
				newIndices = /* @__PURE__ */ new Map();
				newIndicesNext = new Array(newEnd + 1);
				for (j = newEnd; j >= start; j--) {
					item = newItems[j];
					i = newIndices.get(item);
					newIndicesNext[j] = i === void 0 ? -1 : i;
					newIndices.set(item, j);
				}
				for (i = start; i <= end; i++) {
					item = items[i];
					j = newIndices.get(item);
					if (j !== void 0 && j !== -1) {
						temp[j] = mapped[i];
						tempdisposers[j] = disposers[i];
						indexes && (tempIndexes[j] = indexes[i]);
						j = newIndicesNext[j];
						newIndices.set(item, j);
					} else disposers[i]();
				}
				for (j = start; j < newLen; j++) if (j in temp) {
					mapped[j] = temp[j];
					disposers[j] = tempdisposers[j];
					if (indexes) {
						indexes[j] = tempIndexes[j];
						indexes[j](j);
					}
				} else mapped[j] = createRoot(mapper);
				mapped = mapped.slice(0, len = newLen);
				items = newItems.slice(0);
			}
			return mapped;
		});
		function mapper(disposer) {
			disposers[j] = disposer;
			if (indexes) {
				const [s, set] = createSignal(j);
				indexes[j] = set;
				return mapFn(newItems[j], s);
			}
			return mapFn(newItems[j]);
		}
	};
}
var hydrationEnabled = false;
function createComponent(Comp, props) {
	if (hydrationEnabled) {
		if (sharedConfig.context) {
			const c = sharedConfig.context;
			setHydrateContext(nextHydrateContext());
			const r = untrack$1(() => Comp(props || {}));
			setHydrateContext(c);
			return r;
		}
	}
	return untrack$1(() => Comp(props || {}));
}
function For(props) {
	const fallback = "fallback" in props && { fallback: () => props.fallback };
	return createMemo(mapArray(() => props.each, props.children, fallback || void 0));
}
// ../../node_modules/.bun/solid-js@1.9.21/node_modules/solid-js/web/dist/web.js
function reconcileArrays(parentNode, a, b) {
	let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, after = a[aEnd - 1].nextSibling, map = null;
	while (aStart < aEnd || bStart < bEnd) {
		if (a[aStart] === b[bStart]) {
			aStart++;
			bStart++;
			continue;
		}
		while (a[aEnd - 1] === b[bEnd - 1]) {
			aEnd--;
			bEnd--;
		}
		if (aEnd === aStart) {
			const node = bEnd < bLength ? bStart ? b[bStart - 1].nextSibling : b[bEnd - bStart] : after;
			while (bStart < bEnd) parentNode.insertBefore(b[bStart++], node);
		} else if (bEnd === bStart) while (aStart < aEnd) {
			if (!map || !map.has(a[aStart])) a[aStart].remove();
			aStart++;
		}
		else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
			const node = a[--aEnd].nextSibling;
			parentNode.insertBefore(b[bStart++], a[aStart++].nextSibling);
			parentNode.insertBefore(b[--bEnd], node);
			a[aEnd] = b[bEnd];
		} else {
			if (!map) {
				map = /* @__PURE__ */ new Map();
				let i = bStart;
				while (i < bEnd) map.set(b[i], i++);
			}
			const index = map.get(a[aStart]);
			if (index != null) {
				if (bStart < index && index < bEnd) {
					let i = aStart, sequence = 1, t;
					while (++i < aEnd && i < bEnd) {
						if ((t = map.get(a[i])) == null || t !== index + sequence) break;
						sequence++;
					}
					if (sequence > index - bStart) {
						const node = a[aStart];
						while (bStart < index) parentNode.insertBefore(b[bStart++], node);
					} else parentNode.replaceChild(b[bStart++], a[aStart++]);
				} else aStart++;
			} else a[aStart++].remove();
		}
	}
}
function render(code, element, init, options = {}) {
	let disposer;
	createRoot((dispose) => {
		disposer = dispose;
		element === document ? code() : insert(element, code(), !init && element.firstChild ? null : void 0, init);
	}, options.owner);
	return () => {
		disposer();
		element.textContent = "";
	};
}
function template(html, isImportNode, isSVG, isMathML) {
	let node;
	const create = () => {
		const t = isMathML ? document.createElementNS("http://www.w3.org/1998/Math/MathML", "template") : document.createElement("template");
		t.innerHTML = html;
		return isSVG ? t.content.firstChild.firstChild : isMathML ? t.firstChild : t.content.firstChild;
	};
	const fn = isImportNode ? () => untrack$1(() => document.importNode(node || (node = create()), true)) : () => (node || (node = create())).cloneNode(true);
	fn.cloneNode = fn;
	return fn;
}
function className(node, value) {
	if (isHydrating(node)) return;
	if (value == null) node.removeAttribute("class");
	else node.className = value;
}
function insert(parent, accessor, marker, initial) {
	if (marker !== void 0 && !initial) initial = [];
	if (typeof accessor !== "function") return insertExpression(parent, accessor, initial, marker);
	createRenderEffect((current) => insertExpression(parent, accessor(), current, marker), initial);
}
function isHydrating(node) {
	return !!sharedConfig.context && !sharedConfig.done && (!node || node.isConnected);
}
function insertExpression(parent, value, current, marker, unwrapArray) {
	const hydrating = isHydrating(parent);
	if (hydrating) {
		!current && (current = [...parent.childNodes]);
		let cleaned = [];
		for (let i = 0; i < current.length; i++) {
			const node = current[i];
			if (node.nodeType === 8 && node.data.slice(0, 2) === "!$") node.remove();
			else cleaned.push(node);
		}
		current = cleaned;
	}
	while (typeof current === "function") current = current();
	if (value === current) return current;
	const t = typeof value, multi = marker !== void 0;
	parent = multi && current[0] && current[0].parentNode || parent;
	if (t === "string" || t === "number") {
		if (hydrating) return current;
		if (t === "number") {
			value = value.toString();
			if (value === current) return current;
		}
		if (multi) {
			let node = current[0];
			if (node && node.nodeType === 3) node.data !== value && (node.data = value);
			else node = document.createTextNode(value);
			current = cleanChildren(parent, current, marker, node);
		} else if (current !== "" && typeof current === "string") current = parent.firstChild.data = value;
		else current = parent.textContent = value;
	} else if (value == null || t === "boolean") {
		if (hydrating) return current;
		current = cleanChildren(parent, current, marker);
	} else if (t === "function") {
		createRenderEffect(() => {
			let v = value();
			while (typeof v === "function") v = v();
			current = insertExpression(parent, v, current, marker);
		});
		return () => current;
	} else if (Array.isArray(value)) {
		const array = [];
		const currentArray = current && Array.isArray(current);
		if (normalizeIncomingArray(array, value, current, unwrapArray)) {
			createRenderEffect(() => current = insertExpression(parent, array, current, marker, true));
			return () => current;
		}
		if (hydrating) {
			if (!array.length) return current;
			if (marker === void 0) return current = [...parent.childNodes];
			let node = array[0];
			if (node.parentNode !== parent) return current;
			const nodes = [node];
			while ((node = node.nextSibling) !== marker) nodes.push(node);
			return current = nodes;
		}
		if (array.length === 0) {
			current = cleanChildren(parent, current, marker);
			if (multi) return current;
		} else if (currentArray) {
			if (current.length === 0) appendNodes(parent, array, marker);
			else reconcileArrays(parent, current, array);
		} else {
			current && cleanChildren(parent);
			appendNodes(parent, array);
		}
		current = array;
	} else if (value.nodeType) {
		if (hydrating && value.parentNode) return current = multi ? [value] : value;
		if (Array.isArray(current)) {
			if (multi) return current = cleanChildren(parent, current, marker, value);
			cleanChildren(parent, current, null, value);
		} else if (current == null || current === "" || !parent.firstChild) parent.appendChild(value);
		else parent.replaceChild(value, parent.firstChild);
		current = value;
	}
	return current;
}
function normalizeIncomingArray(normalized, array, current, unwrap) {
	let dynamic = false;
	for (let i = 0, len = array.length; i < len; i++) {
		let item = array[i], prev = current && current[normalized.length], t;
		if (item == null || item === true || item === false);
		else if ((t = typeof item) === "object" && item.nodeType) normalized.push(item);
		else if (Array.isArray(item)) dynamic = normalizeIncomingArray(normalized, item, prev) || dynamic;
		else if (t === "function") {
			if (unwrap) {
				while (typeof item === "function") item = item();
				dynamic = normalizeIncomingArray(normalized, Array.isArray(item) ? item : [item], Array.isArray(prev) ? prev : [prev]) || dynamic;
			} else {
				normalized.push(item);
				dynamic = true;
			}
		} else {
			const value = String(item);
			if (prev && prev.nodeType === 3 && prev.data === value) normalized.push(prev);
			else normalized.push(document.createTextNode(value));
		}
	}
	return dynamic;
}
function appendNodes(parent, array, marker = null) {
	for (let i = 0, len = array.length; i < len; i++) parent.insertBefore(array[i], marker);
}
function cleanChildren(parent, current, marker, replacement) {
	if (marker === void 0) return parent.textContent = "";
	const node = replacement || document.createTextNode("");
	if (current.length) {
		let inserted = false;
		for (let i = current.length - 1; i >= 0; i--) {
			const el = current[i];
			if (node !== el) {
				const isParent = el.parentNode === parent;
				if (!inserted && !i) isParent ? parent.replaceChild(node, el) : parent.insertBefore(node, marker);
				else isParent && el.remove();
			} else inserted = true;
		}
	} else parent.insertBefore(node, marker);
	return [node];
}
// ../../node_modules/.bun/alien-signals@3.2.1/node_modules/alien-signals/esm/system.mjs
function createReactiveSystem({ update, notify, unwatched }) {
	return {
		link,
		unlink,
		propagate,
		checkDirty,
		shallowPropagate
	};
	function link(dep, sub, version) {
		const prevDep = sub.depsTail;
		if (prevDep !== void 0 && prevDep.dep === dep) return;
		const nextDep = prevDep !== void 0 ? prevDep.nextDep : sub.deps;
		if (nextDep !== void 0 && nextDep.dep === dep) {
			nextDep.version = version;
			sub.depsTail = nextDep;
			return;
		}
		const prevSub = dep.subsTail;
		if (prevSub !== void 0 && prevSub.version === version && prevSub.sub === sub) return;
		const newLink = sub.depsTail = dep.subsTail = {
			version,
			dep,
			sub,
			prevDep,
			nextDep,
			prevSub,
			nextSub: void 0
		};
		if (nextDep !== void 0) nextDep.prevDep = newLink;
		if (prevDep !== void 0) prevDep.nextDep = newLink;
		else sub.deps = newLink;
		if (prevSub !== void 0) prevSub.nextSub = newLink;
		else dep.subs = newLink;
	}
	function unlink(link, sub = link.sub) {
		const { dep, prevDep, nextDep, nextSub, prevSub } = link;
		if (nextDep !== void 0) nextDep.prevDep = prevDep;
		else sub.depsTail = prevDep;
		if (prevDep !== void 0) prevDep.nextDep = nextDep;
		else sub.deps = nextDep;
		if (nextSub !== void 0) nextSub.prevSub = prevSub;
		else dep.subsTail = prevSub;
		if (prevSub !== void 0) prevSub.nextSub = nextSub;
		else if ((dep.subs = nextSub) === void 0) unwatched(dep);
		return nextDep;
	}
	function propagate(link, innerWrite) {
		let next = link.nextSub;
		let stack;
		top: do {
			const sub = link.sub;
			let flags = sub.flags;
			if (!(flags & 60)) {
				sub.flags = flags | 32;
				if (innerWrite) sub.flags |= 8;
			} else if (!(flags & 12)) flags = 0;
			else if (!(flags & 4)) sub.flags = flags & -9 | 32;
			else if (!(flags & 48) && isValidLink(link, sub)) {
				sub.flags = flags | 40;
				flags &= 1;
			} else flags = 0;
			if (flags & 2) notify(sub);
			if (flags & 1) {
				const subSubs = sub.subs;
				if (subSubs !== void 0) {
					const nextSub = (link = subSubs).nextSub;
					if (nextSub !== void 0) {
						stack = {
							value: next,
							prev: stack
						};
						next = nextSub;
					}
					continue;
				}
			}
			if ((link = next) !== void 0) {
				next = link.nextSub;
				continue;
			}
			while (stack !== void 0) {
				link = stack.value;
				stack = stack.prev;
				if (link !== void 0) {
					next = link.nextSub;
					continue top;
				}
			}
			break;
		} while (true);
	}
	function checkDirty(link, sub) {
		let stack;
		let checkDepth = 0;
		let dirty = false;
		top: do {
			const dep = link.dep;
			const flags = dep.flags;
			if (sub.flags & 16) dirty = true;
			else if ((flags & 17) === 17) {
				const subs = dep.subs;
				if (update(dep)) {
					if (subs.nextSub !== void 0) shallowPropagate(subs);
					dirty = true;
				}
			} else if ((flags & 33) === 33) {
				stack = {
					value: link,
					prev: stack
				};
				link = dep.deps;
				sub = dep;
				++checkDepth;
				continue;
			}
			if (!dirty) {
				const nextDep = link.nextDep;
				if (nextDep !== void 0) {
					link = nextDep;
					continue;
				}
			}
			while (checkDepth--) {
				link = stack.value;
				stack = stack.prev;
				if (dirty) {
					const subs = sub.subs;
					if (update(sub)) {
						if (subs.nextSub !== void 0) shallowPropagate(subs);
						sub = link.sub;
						continue;
					}
					dirty = false;
				} else sub.flags &= -33;
				sub = link.sub;
				const nextDep = link.nextDep;
				if (nextDep !== void 0) {
					link = nextDep;
					continue top;
				}
			}
			return dirty && !!sub.flags;
		} while (true);
	}
	function shallowPropagate(link) {
		do {
			const sub = link.sub;
			const flags = sub.flags;
			if ((flags & 48) === 32) {
				sub.flags = flags | 16;
				if ((flags & 6) === 2) notify(sub);
			}
		} while ((link = link.nextSub) !== void 0);
	}
	function isValidLink(checkLink, sub) {
		let link = sub.depsTail;
		while (link !== void 0) {
			if (link === checkLink) return true;
			link = link.prevDep;
		}
		return false;
	}
}
// ../../node_modules/.bun/alien-signals@3.2.1/node_modules/alien-signals/esm/index.mjs
var HasChildEffect = 64;
var cycle = 0;
var runDepth = 0;
var batchDepth = 0;
var notifyIndex = 0;
var queuedLength = 0;
var activeSub;
var queued = [];
var { link, unlink, propagate, checkDirty, shallowPropagate } = createReactiveSystem({
	update(node) {
		if ("getter" in node) return updateComputed(node);
		if ("currentValue" in node) return updateSignal(node);
		node.flags = 1;
		return true;
	},
	notify(effect) {
		let insertIndex = queuedLength;
		let firstInsertedIndex = insertIndex;
		do {
			queued[insertIndex++] = effect;
			effect.flags &= -3;
			effect = effect.subs?.sub;
			if (effect === void 0 || !(effect.flags & 2)) break;
		} while (true);
		queuedLength = insertIndex;
		while (firstInsertedIndex < --insertIndex) {
			const left = queued[firstInsertedIndex];
			queued[firstInsertedIndex++] = queued[insertIndex];
			queued[insertIndex] = left;
		}
	},
	unwatched(node) {
		if ("getter" in node) {
			if (node.depsTail !== void 0) {
				node.flags = 17;
				disposeAllDepsInReverse(node);
			}
		} else if ("currentValue" in node) {} else if ("fn" in node) effectOper.call(node);
		else effectScopeOper.call(node);
	}
});
function setActiveSub(sub) {
	const prevSub = activeSub;
	activeSub = sub;
	return prevSub;
}
function startBatch() {
	++batchDepth;
}
function endBatch() {
	if (!--batchDepth) flush();
}
function signal(initialValue) {
	return signalOper.bind({
		currentValue: initialValue,
		pendingValue: initialValue,
		subs: void 0,
		subsTail: void 0,
		flags: 1
	});
}
function computed(getter) {
	return computedOper.bind({
		value: void 0,
		subs: void 0,
		subsTail: void 0,
		deps: void 0,
		depsTail: void 0,
		flags: 0,
		getter
	});
}
function effect(fn) {
	const e = {
		fn,
		cleanup: void 0,
		subs: void 0,
		subsTail: void 0,
		deps: void 0,
		depsTail: void 0,
		flags: 6
	};
	const prevSub = setActiveSub(e);
	if (prevSub !== void 0) {
		link(e, prevSub, 0);
		prevSub.flags |= HasChildEffect;
	}
	try {
		++runDepth;
		e.cleanup = e.fn();
	} finally {
		--runDepth;
		activeSub = prevSub;
		e.flags &= -5;
	}
	return effectOper.bind(e);
}
function effectScope(fn) {
	const e = {
		deps: void 0,
		depsTail: void 0,
		subs: void 0,
		subsTail: void 0,
		flags: 1
	};
	const prevSub = setActiveSub(e);
	if (prevSub !== void 0) {
		link(e, prevSub, 0);
		prevSub.flags |= HasChildEffect;
	}
	try {
		fn();
	} finally {
		activeSub = prevSub;
	}
	return effectScopeOper.bind(e);
}
function updateComputed(c) {
	if (c.flags & HasChildEffect) {
		let link = c.depsTail;
		while (link !== void 0) {
			const prev = link.prevDep;
			const dep = link.dep;
			if (!("getter" in dep) && !("currentValue" in dep)) unlink(link, c);
			link = prev;
		}
	}
	c.depsTail = void 0;
	c.flags = 5;
	const prevSub = setActiveSub(c);
	try {
		++cycle;
		const oldValue = c.value;
		return oldValue !== (c.value = c.getter(oldValue));
	} finally {
		activeSub = prevSub;
		c.flags &= -5;
		purgeDeps(c);
	}
}
function updateSignal(s) {
	s.flags = 1;
	return s.currentValue !== (s.currentValue = s.pendingValue);
}
function run(e) {
	const flags = e.flags;
	if (flags & 16 || flags & 32 && checkDirty(e.deps, e)) {
		if (flags & HasChildEffect) {
			let link = e.depsTail;
			while (link !== void 0) {
				const prev = link.prevDep;
				const dep = link.dep;
				if (!("getter" in dep) && !("currentValue" in dep)) unlink(link, e);
				link = prev;
			}
		}
		if (e.cleanup) {
			runCleanup(e);
			if (!e.flags) return;
		}
		e.depsTail = void 0;
		e.flags = 6;
		const prevSub = setActiveSub(e);
		try {
			++cycle;
			++runDepth;
			e.cleanup = e.fn();
		} finally {
			--runDepth;
			activeSub = prevSub;
			e.flags &= -5;
			purgeDeps(e);
		}
	} else if (e.deps !== void 0) e.flags = 2 | flags & HasChildEffect;
}
function flush() {
	try {
		while (notifyIndex < queuedLength) {
			const effect = queued[notifyIndex];
			queued[notifyIndex++] = void 0;
			run(effect);
		}
	} finally {
		while (notifyIndex < queuedLength) {
			const effect = queued[notifyIndex];
			queued[notifyIndex++] = void 0;
			effect.flags |= 10;
		}
		notifyIndex = 0;
		queuedLength = 0;
	}
}
function computedOper() {
	const flags = this.flags;
	if (flags & 16 || flags & 32 && (checkDirty(this.deps, this) || (this.flags = flags & -33, false))) {
		if (updateComputed(this)) {
			const subs = this.subs;
			if (subs !== void 0) shallowPropagate(subs);
		}
	} else if (!flags) {
		this.flags = 5;
		const prevSub = setActiveSub(this);
		try {
			this.value = this.getter();
		} finally {
			activeSub = prevSub;
			this.flags &= -5;
		}
	}
	const sub = activeSub;
	if (sub !== void 0) link(this, sub, cycle);
	return this.value;
}
function signalOper(...value) {
	if (value.length) {
		if (this.pendingValue !== (this.pendingValue = value[0])) {
			this.flags = 17;
			const subs = this.subs;
			if (subs !== void 0) {
				propagate(subs, !!runDepth);
				if (!batchDepth) flush();
			}
		}
	} else {
		if (this.flags & 16) {
			if (updateSignal(this)) {
				const subs = this.subs;
				if (subs !== void 0) shallowPropagate(subs);
			}
		}
		const sub = activeSub;
		if (sub !== void 0) link(this, sub, cycle);
		return this.currentValue;
	}
}
function runCleanup(e) {
	const cleanup = e.cleanup;
	e.cleanup = void 0;
	const prevSub = activeSub;
	activeSub = void 0;
	try {
		cleanup();
	} finally {
		activeSub = prevSub;
	}
}
function effectOper() {
	effectScopeOper.call(this);
	if (this.cleanup) runCleanup(this);
}
function effectScopeOper() {
	this.flags = 0;
	disposeAllDepsInReverse(this);
	const sub = this.subs;
	if (sub !== void 0) unlink(sub);
}
function disposeAllDepsInReverse(sub) {
	let link = sub.depsTail;
	while (link !== void 0) {
		const prev = link.prevDep;
		unlink(link, sub);
		link = prev;
	}
}
function purgeDeps(sub) {
	const depsTail = sub.depsTail;
	let dep = depsTail !== void 0 ? depsTail.nextDep : sub.deps;
	while (dep !== void 0) dep = unlink(dep, sub);
}
// ../../packages/runtime/src/runtime/core/signal.ts
/** `dispose` reaches every effect created under `run`: a binding must not outlive its element. */
/** Run `fn` with writes deferred, then flush once. */
function batch(fn) {
	startBatch();
	try {
		return fn();
	} finally {
		endBatch();
	}
}
/** Read without subscribing. */
function untrack(fn) {
	const prevSub = setActiveSub(void 0);
	try {
		return fn();
	} finally {
		setActiveSub(prevSub);
	}
}
/** The scope whose `run` is currently executing, if any. */
var activeScope;
/**
* The object form of alien-signals' `effectScope`. Teardown runs
* newest-first, effects before `own`ed teardown.
*/
function scope(parent = activeScope) {
	const groups = [];
	const teardowns = [];
	let disposed = false;
	const self = {
		parent,
		run(fn) {
			if (disposed) throw new Error("scope.run: the scope is disposed");
			const prevScope = activeScope;
			activeScope = self;
			try {
				let value;
				groups.push(effectScope(() => {
					value = fn();
				}));
				return value;
			} finally {
				activeScope = prevScope;
			}
		},
		own(dispose) {
			if (disposed) {
				dispose();
				return;
			}
			teardowns.push(dispose);
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			let failure;
			let failed = false;
			const drain = (fns) => {
				for (let i = fns.length - 1; i >= 0; i--) try {
					fns[i]?.();
				} catch (error) {
					if (!failed) {
						failed = true;
						failure = error;
					}
				}
				fns.length = 0;
			};
			drain(groups);
			drain(teardowns);
			if (failed) throw failure;
		}
	};
	return self;
}
/**
* Registers teardown with the scope currently running. Outside a scope
* there is nothing to defer to, so this throws rather than dropping it.
*/
function own(dispose) {
	if (activeScope === void 0) throw new Error("own: called outside of scope.run");
	activeScope.own(dispose);
}
// ../../packages/runtime/src/runtime/scope/table.ts
/** Maps each element to its connection ScopeTable. */
var elementTables = /* @__PURE__ */ new WeakMap();
function apiOf(value) {
	if (value !== null && typeof value === "object" && "api" in value) return value.api;
	return value;
}
/**
* Creates a scope table for the given owner scope, optionally bound to an
* element for DOM-ancestor chain lookup.
*
* The table is registered with the scope via `own()`, so when the scope is
* disposed, all instances created in it are destroyed.
*/
function createScopeTable(owner, el) {
	const instances = /* @__PURE__ */ new Map();
	function named(handle) {
		let byName = instances.get(handle);
		if (byName === void 0) instances.set(handle, byName = /* @__PURE__ */ new Map());
		return byName;
	}
	function firstEntry(byName) {
		if (byName === void 0) return void 0;
		return byName.get("") ?? byName.values().next().value;
	}
	owner.own(() => {
		if (el !== void 0) elementTables.delete(el);
		for (const byName of instances.values()) for (const [, instance] of byName) instance.dispose?.();
		instances.clear();
	});
	function findLocal(handle) {
		return firstEntry(instances.get(handle));
	}
	function findAncestor(handle) {
		for (let current = el?.parentElement ?? null; current !== null; current = current.parentElement) {
			const found = elementTables.get(current)?.entry(handle);
			if (found !== void 0) return found;
		}
	}
	function resolve(handle) {
		return (findLocal(handle) ?? findAncestor(handle))?.api;
	}
	function consume(handle) {
		const found = resolve(handle);
		if (found === void 0) throw new Error(`[spin] consume: no provider found for ${handle.name ?? "machine"}`);
		return found;
	}
	function watch(handle, factory, name) {
		const key = name ?? "";
		const byName = named(handle);
		const existing = byName.get(key);
		if (existing !== void 0) return existing.value;
		const value = factory();
		const entry = {
			value,
			api: apiOf(value),
			dispose: getDispose(value)
		};
		byName.set(key, entry);
		return value;
	}
	function entry(handle) {
		return findLocal(handle);
	}
	function hasNamed(handle, name) {
		return instances.get(handle)?.has(name) ?? false;
	}
	function namesOf(handle) {
		return [...instances.get(handle)?.keys() ?? []];
	}
	function dispose() {
		if (el !== void 0) elementTables.delete(el);
		for (const byName of instances.values()) for (const [, instance] of byName) instance.dispose?.();
		instances.clear();
	}
	function getDispose(value) {
		if (typeof value !== "object" || value === null) return void 0;
		if (!("dispose" in value)) return void 0;
		const disposeFn = value.dispose;
		if (typeof disposeFn !== "function") return void 0;
		return () => disposeFn();
	}
	const table = {
		resolve,
		watch,
		consume,
		dispose,
		entry,
		hasNamed,
		namesOf
	};
	if (el !== void 0) elementTables.set(el, table);
	return table;
}
// ../../packages/runtime/src/runtime/props.ts
/** Prop-text coercion: the one implementation every boundary calls. Pure — no signals, no DOM. */
/** The initial-value twin of a prop: `value` -> `defaultValue`. Host writing `value` owns it; writing only `defaultValue` seeds it. */
function defaultTwin(prop) {
	return `default${prop.charAt(0).toUpperCase()}${prop.slice(1)}`;
}
/** Resolve twins in a prop bag: each `defaultX` seeds `X` unless the host wrote `X`. Returns a copy. */
function resolveTwins(props, authored) {
	const out = { ...props };
	for (const key of Object.keys(props)) {
		if (!key.startsWith("default")) continue;
		const twin = key.charAt(7).toLowerCase() + key.slice(8);
		if (authored !== void 0 && authored(twin)) continue;
		out[twin] = props[key];
	}
	return out;
}
/** A plain record: an object, not null, not an array. */
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** bool: `""`/`"true"` is true, `"false"` is false, anything else (incl. absence) is the fallback. */
function coerceBool(raw, fallback) {
	if (raw === null || raw === void 0) return fallback;
	if (raw === "" || raw === "true") return true;
	if (raw === "false") return false;
	return fallback;
}
/** string: absent is empty. */
function coerceString(raw) {
	return raw ?? "";
}
/** int: absent or malformed is the fallback, never NaN. */
function coerceInt(raw, fallback) {
	if (raw === null || raw === void 0) return fallback;
	const n = parseInt(raw, 10);
	return Number.isNaN(n) ? fallback : n;
}
/** A JSON-encoded array; malformed or non-array is the fallback. */
function coerceJsonArray(raw, fallback) {
	if (raw === null || raw === void 0 || raw === "") return fallback;
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : fallback;
	} catch {
		return fallback;
	}
}
/**
* Object-array items: plain objects survive, the rest drop; declared `int`
* fields coerce, malformed becoming `undefined`.
*/
function coerceObjectArrayItems(value, fallback, fields) {
	if (!Array.isArray(value)) return fallback;
	const out = [];
	for (const item of value) {
		if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
		const obj = { ...item };
		if (fields) {
			for (const field of fields) if (field.type === "int") {
				const v = obj[field.name];
				const n = typeof v === "number" ? v : parseInt(String(v), 10);
				obj[field.name] = Number.isNaN(n) ? void 0 : n;
			}
		}
		out.push(obj);
	}
	return out;
}
/** An HTML attribute to a prop value: JSON when bracketed, raw otherwise. */
function coerceAttrValue(raw) {
	if (raw === null) return void 0;
	if (raw === "") return "";
	const first = raw[0];
	if (first === "[" || first === "{") try {
		return JSON.parse(raw);
	} catch {
		return raw;
	}
	return raw;
}
/**
* The `props()` script binding's runtime half: hosts write element props,
* the element reads them merged over the script's declared defaults.
* Reads stay live — each declared key is a getter over the host bag, so
* template expressions subscribe to the same signals the bridge reads.
* String values written through attributes coerce by declared type;
* property writes (already typed) pass through.
*/
function resolveSfcProps(decl, defaults, read) {
	const out = {};
	for (const field of decl) {
		if (Object.prototype.hasOwnProperty.call(out, field.name)) continue;
		Object.defineProperty(out, field.name, {
			enumerable: true,
			configurable: true,
			get: () => {
				const raw = resolveTwins(read())[field.name];
				const fallback = defaults[field.name];
				if (raw === void 0) return fallback;
				if (typeof raw !== "string") return raw;
				const type = field.type ?? "";
				if (type === "boolean") return coerceBool(raw, fallback === true);
				if (type === "number") return coerceInt(raw, fallback);
				if (type === "string") return raw;
				if (type === "string[]") return coerceJsonArray(raw, []);
				if (type.endsWith("[]")) return coerceObjectArrayItems(coerceJsonArray(raw, []), []);
				return raw;
			}
		});
	}
	return out;
}
// ../../packages/runtime/src/runtime/aria.ts
var ARIA_IDREF_ATTRIBUTES = [
	"aria-activedescendant",
	"aria-controls",
	"aria-describedby",
	"aria-details",
	"aria-errormessage",
	"aria-flowto",
	"aria-labelledby",
	"aria-owns"
];
var desiredAriaRefs = /* @__PURE__ */ new WeakMap();
var internalAriaWrites = /* @__PURE__ */ new WeakMap();
var ariaObservers = /* @__PURE__ */ new WeakMap();
var ariaRoots = /* @__PURE__ */ new WeakMap();
function isAriaIdrefAttribute(name) {
	return ARIA_IDREF_ATTRIBUTES.includes(name);
}
function desiredRefsFor(node, create) {
	let refs = desiredAriaRefs.get(node);
	if (refs === void 0 && create) {
		refs = /* @__PURE__ */ new Map();
		desiredAriaRefs.set(node, refs);
	}
	return refs;
}
function idOwners(host) {
	const owners = /* @__PURE__ */ new Map();
	if (host.id !== "") owners.set(host.id, host);
	for (const node of host.querySelectorAll("[id]")) if (node.id !== "" && !owners.has(node.id)) owners.set(node.id, node);
	return owners;
}
function ownedPrefixes(host, node, desired, owners) {
	const scopeName = node.getAttribute("data-scope");
	if (scopeName === null || scopeName === "" || desired === void 0) return [];
	const base = `${scopeName}:`;
	const roots = /* @__PURE__ */ new Set();
	let byScope = ariaRoots.get(host);
	if (byScope === void 0) {
		byScope = /* @__PURE__ */ new Map();
		ariaRoots.set(host, byScope);
	}
	const known = byScope.get(scopeName) ?? /* @__PURE__ */ new Set();
	for (const root of known) roots.add(root);
	if (host.id.startsWith(base)) roots.add(host.id);
	for (const id of owners.keys()) {
		if (!id.startsWith(base)) continue;
		const owner = owners.get(id);
		if (owner === void 0) continue;
		const part = owner.getAttribute("data-part") ?? "";
		if (part === "root") {
			roots.add(id);
			continue;
		}
		if (part !== "") {
			const suffix = `:${part}`;
			if (id.endsWith(suffix)) roots.add(id.slice(0, -suffix.length));
			else {
				const at = id.lastIndexOf(`${suffix}:`);
				if (at > base.length) roots.add(id.slice(0, at));
			}
			continue;
		}
		const at = id.lastIndexOf(":");
		if (at > base.length) roots.add(id.slice(0, at));
	}
	byScope.set(scopeName, roots);
	return [...roots];
}
function isOwnedToken(token, roots) {
	return roots.some((root) => token === root || token.startsWith(`${root}:`));
}
function writeAriaRef(node, attribute, desired, host, owners) {
	let next = desired;
	const roots = ownedPrefixes(host, node, desired, owners);
	if (next !== void 0 && roots.length > 0) {
		const kept = next.trim().split(/\s+/).filter((token) => token !== "" && (!isOwnedToken(token, roots) || owners.has(token)));
		next = kept.length > 0 ? kept.join(" ") : void 0;
	}
	if (node.getAttribute(attribute) === next) return;
	if (ariaObservers.has(host)) {
		let writes = internalAriaWrites.get(node);
		if (writes === void 0) {
			writes = /* @__PURE__ */ new Map();
			internalAriaWrites.set(node, writes);
		}
		const queue = writes.get(attribute) ?? [];
		queue.push({
			oldValue: node.getAttribute(attribute),
			newValue: next ?? null
		});
		writes.set(attribute, queue);
	}
	if (next === void 0) node.removeAttribute(attribute);
	else node.setAttribute(attribute, next);
}
function syncAriaRefs(node, props, host) {
	let refs = desiredRefsFor(node, false);
	if (!ARIA_IDREF_ATTRIBUTES.some((attribute) => attribute in props || refs?.has(attribute) === true)) return;
	refs ??= desiredRefsFor(node, true);
	const owners = idOwners(host);
	for (const attribute of ARIA_IDREF_ATTRIBUTES) {
		if (!(attribute in props)) {
			const previous = refs.get(attribute);
			if (previous?.adopted === true && previous.managed === false) continue;
			refs.delete(attribute);
			writeAriaRef(node, attribute, void 0, host, owners);
			continue;
		}
		const value = props[attribute];
		const desired = value === void 0 || value === null || value === false ? void 0 : value === true ? "" : String(value);
		const previous = refs.get(attribute);
		if (previous?.adopted === true && previous.managed === true && previous.machineValue === desired) continue;
		refs.set(attribute, {
			value: desired,
			adopted: false,
			managed: true,
			machineValue: desired
		});
		writeAriaRef(node, attribute, desired, host, owners);
	}
}
function adoptAriaRefs(host) {
	reconcileAriaRefs(host, true);
}
function partNodes(host) {
	return host.matches("[data-scope]") ? [host, ...host.querySelectorAll("[data-scope]")] : [...host.querySelectorAll("[data-scope]")];
}
function clearAriaRefs(host) {
	ariaObservers.get(host)?.disconnect();
	ariaObservers.delete(host);
	ariaRoots.delete(host);
	for (const node of partNodes(host)) {
		desiredAriaRefs.delete(node);
		internalAriaWrites.delete(node);
	}
}
function observeAriaRefs(host) {
	const Observer = host.ownerDocument?.defaultView?.MutationObserver;
	if (Observer === void 0 || ariaObservers.has(host)) return;
	const observer = new Observer((records) => {
		const owners = idOwners(host);
		for (const [index, record] of records.entries()) {
			if (record.type !== "attributes" || record.attributeName === null) continue;
			if (!isAriaIdrefAttribute(record.attributeName)) continue;
			const node = record.target;
			const attribute = record.attributeName;
			const next = records.slice(index + 1).find((candidate) => candidate.type === "attributes" && candidate.target === node && candidate.attributeName === attribute);
			const value = next?.type === "attributes" ? next.oldValue : node.getAttribute(attribute);
			const nodeWrites = internalAriaWrites.get(node);
			const writes = nodeWrites?.get(attribute);
			const expected = writes?.[0];
			if (writes !== void 0 && expected !== void 0 && expected.oldValue === record.oldValue && expected.newValue === value) {
				writes.shift();
				if (writes.length === 0) nodeWrites?.delete(attribute);
				continue;
			}
			const refs = desiredRefsFor(node, false);
			const state = refs?.get(attribute);
			if (refs !== void 0 && state !== void 0) refs.set(attribute, {
				value: value ?? void 0,
				adopted: true,
				managed: state.managed,
				machineValue: state.machineValue
			});
			else if (value !== null) {
				const roots = ownedPrefixes(host, node, value, owners);
				if (value.split(/\s+/).some((token) => isOwnedToken(token, roots))) desiredRefsFor(node, true)?.set(attribute, {
					value,
					adopted: true,
					managed: false,
					machineValue: void 0
				});
			}
		}
		reconcileAriaRefs(host, true, owners);
	});
	observer.observe(host, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeOldValue: true,
		attributeFilter: [
			"id",
			"data-scope",
			...ARIA_IDREF_ATTRIBUTES
		]
	});
	ariaObservers.set(host, observer);
}
function reconcileAriaRefs(host, adopt = false, owners = idOwners(host)) {
	const nodes = partNodes(host);
	for (const node of nodes) for (const attribute of ARIA_IDREF_ATTRIBUTES) {
		let refs = desiredRefsFor(node, false);
		if (refs === void 0 || !refs.has(attribute)) {
			if (!adopt) continue;
			const raw = node.getAttribute(attribute);
			if (raw === null) continue;
			const roots = ownedPrefixes(host, node, raw, owners);
			if (!raw.split(/\s+/).some((token) => isOwnedToken(token, roots))) continue;
			refs = desiredRefsFor(node, true);
			refs.set(attribute, {
				value: raw,
				adopted: true,
				managed: false,
				machineValue: void 0
			});
		}
		const state = refs.get(attribute);
		if (state === void 0) continue;
		writeAriaRef(node, attribute, state.value, host, owners);
	}
}
/** The id an ARIA relation points at. */
function targetId(scope, target) {
	if (target === void 0) return void 0;
	if ("id" in target) return target.id;
	if ("parts" in target) {
		const ids = target.parts.map((ref) => scope.id(ref.part, ref.slot));
		return ids.length > 0 ? ids.join(" ") : void 0;
	}
	return scope.id(target.part, target.slot);
}
/** A part the user cannot act on. */
function ariaDisabled(state) {
	return { "aria-disabled": state };
}
/** A part that is not in the page for a reader. */
function ariaHidden(state) {
	return { "aria-hidden": state };
}
/** A part whose value is not valid. */
function ariaInvalid(state) {
	return { "aria-invalid": state };
}
/** A prop's truth, as an ARIA state: only true states anything. */
function ariaFlag(value) {
	return value ? true : void 0;
}
/** Whether a part must be filled in. */
function ariaRequired(state) {
	return { "aria-required": state };
}
/** The element that names a part. */
function ariaLabelledBy(scope, target) {
	return { "aria-labelledby": targetId(scope, target) };
}
/** A control that opens a region. */
function disclosureTrigger(scope, init) {
	return {
		..."expanded" in init ? { "aria-expanded": init.expanded } : {},
		..."hasPopup" in init ? { "aria-haspopup": init.hasPopup } : {},
		..."controls" in init ? { "aria-controls": targetId(scope, init.controls) } : {}
	};
}
/** A surface that holds rows. */
function listSurface(scope, init) {
	return {
		..."labelledBy" in init ? { "aria-labelledby": targetId(scope, init.labelledBy) } : {},
		..."activeDescendant" in init ? { "aria-activedescendant": targetId(scope, init.activeDescendant) } : {},
		..."multiSelectable" in init ? { "aria-multiselectable": init.multiSelectable } : {},
		..."required" in init ? { "aria-required": init.required } : {},
		..."readOnly" in init ? { "aria-readonly": init.readOnly } : {}
	};
}
/** A row inside a set. */
function optionRow(init) {
	return {
		..."selected" in init ? { "aria-selected": init.selected } : {},
		..."checked" in init ? { "aria-checked": init.checked } : {},
		..."posInSet" in init ? { "aria-posinset": init.posInSet } : {},
		..."setSize" in init ? { "aria-setsize": init.setSize } : {},
		..."level" in init ? { "aria-level": init.level } : {},
		..."disabled" in init ? ariaDisabled(init.disabled) : {}
	};
}
// ../../packages/runtime/src/runtime/scope/element.ts
/** Props are properties, not attributes; string attributes land in the same live prop. */
/** One parser per declared prop type; an attribute lands in the same live prop a property write reaches. */
var attrParsers = {
	bool: (value) => coerceBool(value, false),
	string: (value) => coerceString(value),
	int: (value) => coerceInt(value, void 0),
	"string[]": (value) => coerceJsonArray(value, []),
	"object[]": (value) => coerceObjectArrayItems(coerceJsonArray(value, []), [])
};
/** Host-written prop names, vs coerced defaults (the controlled/uncontrolled split). */
var authoredProps$1 = /* @__PURE__ */ new WeakMap();
/** Each element's connection scope, entered by work running after the build. */
var elementScopes = /* @__PURE__ */ new WeakMap();
/** Per-element prop writers, so `writeProp` reaches names with no declared accessor. */
var writers = /* @__PURE__ */ new WeakMap();
function ownerElement(node) {
	for (let current = node; current !== null; current = current.parentElement) if (elementScopes.has(current)) return current;
}
/** The scope of the element owning `node` (a bag spread on an inner node belongs there). */
function scopeOf(node) {
	const owner = ownerElement(node);
	return owner === void 0 ? void 0 : elementScopes.get(owner);
}
/** Run `fn` in the owning element's scope; a detached fragment has none and runs as-is. */
function runInElement(el, fn) {
	const owner = scopeOf(el);
	return owner === void 0 ? fn() : owner.run(fn);
}
function hostOfPart(node) {
	return ownerElement(node) ?? node;
}
function authoredFor(el) {
	let set = authoredProps$1.get(el);
	if (!set) authoredProps$1.set(el, set = /* @__PURE__ */ new Set());
	return set;
}
/** Per-tag counters for generated ids: uniqueness per load is what part-id scoping needs. */
var idCounters = /* @__PURE__ */ new Map();
/** A unique id for a `tag` instance, used when the author sets no `id`. */
function uniqueId(tag) {
	const next = (idCounters.get(tag) ?? 0) + 1;
	idCounters.set(tag, next);
	return `${tag}-${next}`;
}
/** Register `tag`; `build` runs in the element's scope on every connection. */
function define(tag, spec) {
	if (typeof customElements === "undefined" || typeof HTMLElement === "undefined") return;
	const propNames = spec.props ?? [];
	const propNameSet = new Set(propNames);
	const parsers = spec.attributes ?? {};
	const observed = {};
	for (const [prop, parser] of Object.entries(parsers)) {
		observed[prop] = {
			prop,
			parser
		};
		const lower = prop.toLowerCase();
		if (lower !== prop) observed[lower] = {
			prop,
			parser
		};
		const kebab = prop.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
		if (kebab !== prop && kebab !== lower) observed[kebab] = {
			prop,
			parser
		};
	}
	const stores = /* @__PURE__ */ new WeakMap();
	function storeFor(el) {
		let store = stores.get(el);
		if (!store) stores.set(el, store = /* @__PURE__ */ new Map());
		return store;
	}
	function seedProps(el) {
		const store = storeFor(el);
		for (const name of propNames) if (!store.has(name)) store.set(name, signal(void 0));
	}
	function propFor(el, name) {
		const store = storeFor(el);
		let value = store.get(name);
		if (!value) store.set(name, value = signal(void 0));
		return value;
	}
	function propsFor(el) {
		return new Proxy({}, {
			get: (_target, key) => typeof key === "string" ? propFor(el, key)() : void 0,
			has: (_target, key) => typeof key === "string" && storeFor(el).has(key),
			ownKeys: () => {
				const store = storeFor(el);
				const out = [];
				for (const name of propNames) {
					const sig = store.get(name);
					if (sig !== void 0 && sig() !== void 0) out.push(name);
				}
				for (const name of store.keys()) if (!propNameSet.has(name)) out.push(name);
				return out;
			},
			getOwnPropertyDescriptor: () => ({
				configurable: true,
				enumerable: true
			})
		});
	}
	class Component extends HTMLElement {
		#scope;
		constructor() {
			super();
			for (const name of propNames) {
				const own = Object.getOwnPropertyDescriptor(this, name);
				if (own === void 0 || own.get !== void 0 || own.set !== void 0) continue;
				const value = own.value;
				delete this[name];
				authoredFor(this).add(name);
				propFor(this, name)(coerceWrite(name, value));
			}
			writers.set(this, (name, next) => {
				authoredFor(this).add(name);
				propFor(this, name)(coerceWrite(name, next));
			});
		}
		connectedCallback() {
			if (this.#scope !== void 0) return;
			if (this.style.display === "") {
				const view = this.ownerDocument.defaultView;
				if ((typeof view?.getComputedStyle === "function" ? view.getComputedStyle(this).display : "inline") === "inline") this.style.display = "block";
			}
			const owner = scope(this.parentElement !== null ? scopeOf(this.parentElement) : void 0);
			this.#scope = owner;
			elementScopes.set(this, owner);
			const table = createScopeTable(owner, this);
			for (const [attr, entry] of Object.entries(observed)) {
				if (authoredFor(this).has(entry.prop)) continue;
				if (!this.hasAttribute(attr)) continue;
				authoredFor(this).add(entry.prop);
				propFor(this, entry.prop)(entry.parser(this.getAttribute(attr)));
			}
			owner.run(() => {
				seedProps(this);
				spec.build({
					el: this,
					props: propsFor(this),
					scope: owner,
					resolve: (handle) => table.resolve(handle),
					watch: (handle, factory, name) => {
						const peers = table.namesOf(handle);
						if ((name ?? "") === "" && peers.length > 0 && !peers.includes("")) throw new Error(`[spin] ${tag}: two bindings share one machine; pass a binding name`);
						return table.watch(handle, factory, name);
					},
					consume: (handle) => table.consume(handle),
					authored: (name) => authoredFor(this).has(name)
				});
			});
			adoptAriaRefs(this);
			observeAriaRefs(this);
		}
		disconnectedCallback() {
			queueMicrotask(() => {
				if (this.isConnected) return;
				this.#scope?.dispose();
				this.#scope = void 0;
				clearAriaRefs(this);
			});
		}
		attributeChangedCallback(name, _previous, next) {
			const entry = observed[name];
			if (entry === void 0) return;
			authoredFor(this).add(entry.prop);
			propFor(this, entry.prop)(entry.parser(next));
		}
	}
	/** Coerce a host write by the prop's parser: strings take the attribute grammar; a non-string `object[]` write keeps only plain objects. */
	function coerceWrite(name, next) {
		const parser = parsers[name];
		if (parser === void 0) return next;
		if (typeof next === "string") return parser(next);
		if (parser !== attrParsers["object[]"]) return next;
		return coerceObjectArrayItems(next, []);
	}
	for (const name of propNames) Object.defineProperty(Component.prototype, name, {
		get() {
			return propFor(this, name)();
		},
		set(next) {
			authoredFor(this).add(name);
			propFor(this, name)(coerceWrite(name, next));
		},
		configurable: true,
		enumerable: true
	});
	Object.defineProperty(Component, "observedAttributes", {
		value: Object.keys(observed),
		configurable: true
	});
	if (customElements.get(tag) !== void 0) return;
	customElements.define(tag, Component);
}
// ../../packages/runtime/src/runtime/component/ids.ts
/** Focus a part by id: a missing node is a no-op, never a throw (the
* element may not be in the document). */
function focuser(id) {
	return (part, slot) => {
		if (typeof document === "undefined") return;
		document.getElementById(id(part, slot))?.focus({ preventScroll: true });
	};
}
/** Measure a part by id: a missing node reports null, never a throw (the
* element may not be in the document yet). Framework-core owned, so defs and
* bags read geometry through this instead of touching `document` directly;
* the node resolves through the same identity path `focuser` uses. */
function measurer(id) {
	return (part, slot) => {
		if (typeof document === "undefined") return null;
		const node = document.getElementById(id(part, slot));
		if (!(node instanceof Element)) return null;
		try {
			return node.getBoundingClientRect();
		} catch {
			return null;
		}
	};
}
function ids(name, id) {
	const root = id.startsWith(`${name}:`) ? id : `${name}:${id}`;
	return (part, slot) => {
		if (part === "") return root;
		return slot === void 0 || slot === null ? `${root}:${part}` : `${root}:${part}:${String(slot)}`;
	};
}
// ../../packages/runtime/src/runtime/machine/fsm/machine.ts
/** Config-first FSM forked from @xstate/fsm 2.1.0 (MIT, © Stately); headless — no props, markup, or DOM. */
var INIT = { type: "xstate.init" };
function stateOf(value, context) {
	return {
		value,
		context,
		matches: (v) => v === value
	};
}
/** `Array.isArray` does not narrow a readonly array, so the test is named. */
function isList(value) {
	return Array.isArray(value);
}
var EMPTY = [];
function normalize(entry) {
	if (entry === void 0) return EMPTY;
	return (isList(entry) ? entry : [entry]).flatMap((candidate) => {
		if (typeof candidate === "string") return [{
			target: candidate,
			cond: void 0,
			assign: void 0
		}];
		if (candidate === null || typeof candidate !== "object") return [];
		return [{
			target: candidate.target,
			cond: candidate.cond,
			assign: candidate.assign
		}];
	});
}
function isMatch(candidate, ctx, event) {
	return candidate.cond === void 0 || candidate.cond(ctx, event);
}
/** Apply assigns in order; each sees the context the previous one wrote. Malformed entries are skipped. */
function fold(assigns, startContext, event) {
	if (assigns === void 0 || startContext === void 0 || startContext === null) return startContext;
	let context = startContext;
	for (const entry of assigns) {
		const assign = typeof entry === "function" ? entry : entry?.assign;
		if (typeof assign !== "function") continue;
		context = {
			...context,
			...assign(context, event)
		};
	}
	return context;
}
function createMachine(spec) {
	const compile = (on) => {
		const table = /* @__PURE__ */ new Map();
		for (const [name, entry] of Object.entries(on ?? {})) table.set(name, normalize(entry));
		return table;
	};
	const config = {
		...spec.id === void 0 ? {} : { id: spec.id },
		initial: spec.initial,
		context: spec.context,
		...spec.on === void 0 ? {} : { on: spec.on },
		states: spec.states ?? {}
	};
	const rootTable = compile(spec.on);
	const stateTables = /* @__PURE__ */ new Map();
	for (const [stateName, stateDef] of Object.entries(spec.states ?? {})) stateTables.set(stateName, compile(stateDef?.on));
	const initial = fold(config.states[config.initial]?.entry, config.context ?? {}, INIT);
	return {
		config,
		fields: spec.fields ?? {},
		initialState: {
			value: config.initial,
			context: initial,
			matches: (v) => v === config.initial
		},
		transition(stateOrValue, eventOrType) {
			const event = eventOrType;
			const from = typeof stateOrValue === "string" ? stateOf(stateOrValue, config.context ?? {}) : stateOrValue ?? stateOf(config.initial, config.context ?? {});
			const current = from.value;
			const ctx = from.context ?? config.context ?? {};
			const name = event?.type;
			if (typeof name !== "string") return stateOf(current, ctx);
			const stateDef = config.states[current];
			const empty = EMPTY;
			const tiers = [stateTables.get(current)?.get(name) ?? empty, rootTable.get(name) ?? empty];
			const applyAssign = (assign, start) => fold(assign === void 0 ? void 0 : isList(assign) ? assign : [assign], start, event);
			for (const list of tiers) for (const candidate of list) {
				const { target, assign } = candidate;
				if (!isMatch(candidate, ctx, event)) continue;
				if (target === void 0) return {
					value: current,
					context: applyAssign(assign, ctx),
					matches: (v) => v === current
				};
				const nextDef = config.states[target];
				const written = applyAssign(assign, fold(stateDef?.exit, ctx, event));
				return {
					value: target,
					context: fold(nextDef?.entry, written, event),
					matches: (v) => v === target
				};
			}
			return stateOf(current, ctx);
		}
	};
}
function interpret(machine) {
	let rawState = machine.initialState.value;
	let rawContext = { ...machine.initialState.context };
	let stopped = false;
	const stateSig = signal(rawState);
	const fieldSignals = /* @__PURE__ */ new Map();
	const reactiveContext = {};
	const ensureField = (key, initialValue) => {
		let sig = fieldSignals.get(key);
		if (sig !== void 0) return sig;
		sig = signal(initialValue);
		fieldSignals.set(key, sig);
		Object.defineProperty(reactiveContext, key, {
			enumerable: true,
			configurable: true,
			get() {
				return sig();
			},
			set(next) {
				const rec = rawContext;
				if (!Object.is(rec[key], next)) {
					rec[key] = next;
					sig(next);
				}
			}
		});
		return sig;
	};
	for (const [key, val] of Object.entries(rawContext)) ensureField(key, val);
	const commitState = (nextValue, nextContext) => {
		batch(() => {
			if (nextValue !== rawState) {
				rawState = nextValue;
				stateSig(nextValue);
			}
			const prevRec = rawContext;
			const nextRec = nextContext;
			rawContext = { ...nextContext };
			for (const key of Object.keys(prevRec)) if (!(key in nextRec)) {
				fieldSignals.delete(key);
				delete reactiveContext[key];
			}
			for (const key of Object.keys(nextRec)) {
				const val = nextRec[key];
				const sig = fieldSignals.get(key);
				if (sig === void 0) ensureField(key, val);
				else if (!Object.is(prevRec[key], val)) sig(val);
			}
		});
	};
	const stateView = {
		get value() {
			return stateSig();
		},
		get context() {
			return reactiveContext;
		},
		matches: (v) => stateSig() === v
	};
	const service = {
		setContext(patch) {
			commitState(rawState, {
				...rawContext,
				...patch
			});
		},
		send(event) {
			if (stopped) return;
			const next = untrack(() => machine.transition({
				value: rawState,
				context: rawContext,
				matches: (v) => v === rawState
			}, event));
			commitState(next.value, next.context);
		},
		start(next) {
			stopped = false;
			if (next !== void 0) {
				const value = typeof next === "string" ? next : next?.value;
				if (typeof value !== "string") return service;
				const context = typeof next === "string" ? machine.initialState.context : next.context ?? machine.initialState.context;
				const seeded = fold(machine.config.states[value]?.entry, context, INIT);
				commitState(value, seeded);
			} else commitState(machine.initialState.value, machine.initialState.context);
			return service;
		},
		stop() {
			stopped = true;
			return service;
		},
		get state() {
			return stateView;
		},
		get stopped() {
			return stopped;
		}
	};
	return service;
}
// ../../packages/runtime/src/runtime/component/define.ts
/** Present (`""`) when the condition holds and absent (`undefined`) otherwise. */
function dataAttr(value) {
	return value ? "" : void 0;
}
/** True when a keystroke is part of an active IME composition session. */
function isComposing(event) {
	return event.isComposing === true || event.keyCode === 229;
}
// ../../packages/runtime/src/runtime/directives/bind.ts
var COMMENT_NODE = 8;
var TEXT_NODE = 3;
var BG_RE = /^bg-(.+)$/;
/** Resolve strings/condition-objects to a class string. Last write wins per CSS-property family, so `["px-2", {"px-4": on}]` never strands both. */
function classOf(classes) {
	const out = [];
	const keys = [];
	const groupOf = (core) => {
		let match;
		if (core.startsWith("u-")) {
			const cut = core.indexOf("_", 2);
			if (cut > 2) return `u:${core.slice(2, cut)}`;
		}
		if (BG_RE.exec(core) !== null) return "bg";
		if (/^text-(left|center|right|justify|start|end)$/.exec(core) !== null) return "text-align";
		if (/^text-(.+)$/.exec(core) !== null) return "text-color";
		if (/^type-(.+)$/.exec(core) !== null) return "type";
		if (/^opacity-\d+$/.exec(core) !== null) return "opacity";
		if (/^cursor-(.+)$/.exec(core) !== null) return "cursor";
		if (/^-?scale-(.+)$/.exec(core) !== null) return "scale";
		if (/^-?rotate-(.+)$/.exec(core) !== null) return "rotate";
		if (/^shadow(?:-(.+))?$/.exec(core) !== null) return "shadow";
		if (/^rounded(?:-(none|sm|md|lg|xl|2xl|3xl|full))?$/.exec(core) !== null) return "rounded";
		if (/^border(?:-(0|2|4|8))?$/.exec(core) !== null) return "border-width";
		if (/^border-(solid|dashed|dotted|double|none)$/.exec(core) !== null) return "border-style";
		if (/^border-(?!t$|r$|b$|l$|x$|y$|s$|e$|t-|r-|b-|l-|x-|y-|s-|e-)(.+)$/.exec(core) !== null) return "border-color";
		match = /^(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|w|h|min-w|max-w|min-h|max-h|z)-(.+)$/.exec(core);
		if (match !== null) return match[1];
		if (/^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|hidden)$/.exec(core) !== null) return "display";
		if (/^(static|relative|absolute|fixed|sticky)$/.exec(core) !== null) return "position";
		return null;
	};
	const push = (text) => {
		for (const token of text.split(/\s+/)) {
			if (token.length === 0) continue;
			const cut = token.lastIndexOf(":");
			const variant = cut === -1 ? "" : token.slice(0, cut + 1);
			const core = cut === -1 ? token : token.slice(cut + 1);
			const group = groupOf(core);
			if (group === null) {
				out.push(token);
				keys.push(null);
				continue;
			}
			const conflictKey = variant + group;
			const fill = BG_RE.exec(core)?.[1];
			for (let index = out.length - 1; index >= 0; index--) if (keys[index] === conflictKey) {
				if (fill !== void 0 && group === "bg" && (fill === "surface" || fill.startsWith("surface-") || fill === "transparent")) {
					const prevFill = BG_RE.exec(out[index].slice(variant.length))?.[1];
					if (prevFill !== void 0) {
						const inkKey = `${variant}text-on-${prevFill}`;
						const at = out.indexOf(inkKey);
						if (at !== -1) {
							out.splice(at, 1);
							keys.splice(at, 1);
							if (at <= index) index -= 1;
						}
					}
				}
				out.splice(index, 1);
				keys.splice(index, 1);
			}
			out.push(token);
			keys.push(conflictKey);
		}
	};
	const part = (value) => {
		if (typeof value === "string") {
			push(value);
			return;
		}
		if (Array.isArray(value)) {
			for (const item of value) part(item);
			return;
		}
		if (value !== null && typeof value === "object") for (const [name, condition] of Object.entries(value)) {
			if (!condition) continue;
			push(name);
		}
	};
	part(classes);
	return out.join(" ");
}
function bindAttr(el, name, get) {
	let last = Symbol("init");
	effect(() => {
		const v = get();
		if (Object.is(v, last)) return;
		last = v;
		if (v === void 0 || v === null || v === false) el.removeAttribute(name);
		else if (v === true) el.setAttribute(name, "");
		else el.setAttribute(name, String(v));
	});
}
var projectedSlots = /* @__PURE__ */ new WeakMap();
function projectSlots(el) {
	const cached = projectedSlots.get(el);
	if (cached !== void 0) {
		for (const node of [...el.childNodes]) {
			if (node.nodeType === COMMENT_NODE) continue;
			el.removeChild(node);
		}
		return cached;
	}
	const groups = /* @__PURE__ */ new Map();
	for (const node of [...el.childNodes]) {
		if (node.nodeType === COMMENT_NODE) continue;
		const name = node instanceof Element ? node.getAttribute("slot") ?? "" : "";
		const group = groups.get(name);
		if (group !== void 0) group.push(node);
		else groups.set(name, [node]);
		el.removeChild(node);
	}
	for (const [name, list] of groups) if (list.every((node) => node.nodeType === TEXT_NODE && (node.textContent ?? "").trim() === "")) groups.delete(name);
	projectedSlots.set(el, groups);
	return groups;
}
// ../../packages/runtime/src/runtime/component/synthesize.ts
/** Resolve a part style config against active variant predicates using `classOf` eviction. */
function resolvePartStyle(style, variants) {
	if (style === void 0) return void 0;
	const parts = [];
	if (style.base !== void 0) parts.push(style.base);
	if (variants !== void 0) for (const [key, active] of Object.entries(variants)) {
		if (!active) continue;
		const entry = style[key];
		if (entry !== void 0) parts.push(entry);
	}
	if (parts.length === 0) return void 0;
	const resolved = classOf(parts);
	return resolved.length > 0 ? resolved : void 0;
}
function isStyleConfig(value, variantsFn, view) {
	if (!isRecord(value)) return false;
	let variantKeys;
	for (const key of Object.keys(value)) {
		if (key === "base") continue;
		if (variantsFn === void 0) return false;
		if (variantKeys === void 0) try {
			variantKeys = variantsFn(view, void 0);
		} catch {
			return false;
		}
		if (!Object.hasOwn(variantKeys, key)) return false;
	}
	return true;
}
function styleHasVariantKeys(style) {
	for (const key of Object.keys(style)) if (key !== "base") return true;
	return false;
}
function attachPartClass(bag, cls) {
	if (cls === void 0) return bag;
	const existing = typeof bag["class"] === "string" ? bag["class"] : void 0;
	const merged = existing === void 0 ? cls : classOf([existing, cls]);
	if (merged.length === 0) return bag;
	const copy = Object.defineProperties({}, Object.getOwnPropertyDescriptors(bag));
	copy["class"] = merged;
	return copy;
}
/** Host-written predicate carrier: tells a live prop from a coerced default. */
function authoredProps(props) {
	return (name) => {
		const predicate = props()["@@authored"];
		return typeof predicate === "function" ? predicate(name) : false;
	};
}
/** A callback prop, when the host wrote a function for it. */
function pickCallback(props, name) {
	const value = props[name];
	return typeof value === "function" ? value : void 0;
}
function applyContract(svc, fields, props, authored, cursor, send) {
	if (Object.keys(fields).length === 0) return {
		moved: false,
		events: []
	};
	const parsed = props();
	const context = svc.state.context;
	const events = [];
	let moved = false;
	for (const [field, contract] of Object.entries(fields)) {
		const raw = parsed[field];
		if (raw === void 0 || raw === null) continue;
		if (!authored(field)) continue;
		if (Object.is(cursor.get(field), raw)) continue;
		cursor.set(field, raw);
		if (contract.event === void 0) {
			const value = contract.parse === void 0 ? raw : contract.parse(raw);
			if (context[field] !== value) {
				svc.setContext({ [field]: value });
				moved = true;
			}
			continue;
		}
		const event = {
			type: contract.event,
			[field]: raw
		};
		events.push(event);
		moved = true;
		send(event);
	}
	return {
		moved,
		events
	};
}
var sameWatch = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);
/** Bridge for attach-backed components: the attach api is the template surface, unchanged. */
function createAttachBridge(attach, root) {
	let apiCache;
	const apiOf = () => apiCache ??= attach(root());
	return {
		api: new Proxy({}, {
			get: (_target, key) => Reflect.get(apiOf(), key),
			has: (_target, key) => Reflect.has(apiOf(), key),
			ownKeys: () => Reflect.ownKeys(apiOf()),
			getOwnPropertyDescriptor: (_target, key) => {
				const descriptor = Reflect.getOwnPropertyDescriptor(apiOf(), key);
				return descriptor === void 0 ? void 0 : {
					...descriptor,
					configurable: true
				};
			}
		}),
		dispose: () => {}
	};
}
function defineComponent(def) {
	const segments = /* @__PURE__ */ new Map();
	for (const [key, partDef] of Object.entries(def.parts)) segments.set(key, partDef.id ?? key);
	for (const [key, slotDef] of Object.entries(def.slots ?? {})) segments.set(key, slotDef.id ?? key);
	const createBridge = (props, root = () => {
		throw new Error("[spin] bridge needs a root element");
	}, id) => {
		if (def.attach !== void 0) return createAttachBridge(def.attach.attach, root);
		if (def.machine === void 0) throw new Error(`[spin] ${def.name} has no machine`);
		const owner = scope();
		const lastContract = /* @__PURE__ */ new Map();
		const lastWatched = /* @__PURE__ */ new Map();
		const authored = authoredProps(props);
		const names = ids(def.name, id);
		const resolveId = (part, slot) => names(segments.get(part) ?? part, slot);
		const focusPart = focuser(names);
		const measurePart = measurer(names);
		let machine;
		const machineOf = () => {
			if (machine !== void 0) return machine;
			const resolved = resolveTwins(props(), authored);
			const args = def.args === void 0 ? resolved : def.args(resolved);
			machine = def.machine(args, authored);
			return machine;
		};
		const refresh = (svc) => {
			if (def.scalars === void 0 && def.scalarsOf === void 0) return false;
			const parsed = props();
			const writable = svc.state.context;
			const patch = {};
			if (def.scalarsOf !== void 0) {
				const merge = def.scalarsOf(parsed, authored);
				for (const [key, value] of Object.entries(merge)) if (writable[key] !== value) patch[key] = value;
			} else for (const name of def.scalars ?? []) {
				if (parsed[name] === null || parsed[name] === void 0) continue;
				if (writable[name] !== parsed[name]) patch[name] = parsed[name];
			}
			if (Object.keys(patch).length === 0) return false;
			svc.setContext(patch);
			return true;
		};
		const readCallbacks = () => {
			const raw = props();
			const out = {};
			for (const event of Object.values(def.events)) {
				const found = pickCallback(raw, event.prop);
				if (found !== void 0) out[event.prop] = found;
			}
			return out;
		};
		const notify = (svc, callbacks, kind, event, beforeSnapshot, parsed, source) => {
			const context = svc.state.context;
			const state = svc.state.value;
			for (const [name, defEvent] of Object.entries(def.events)) {
				if (defEvent.on === "commit" && kind !== "commit") continue;
				const watched = defEvent.watch(context, state);
				const last = lastWatched.get(name);
				lastWatched.set(name, watched);
				if (defEvent.select !== void 0) {
					const before = beforeSnapshot?.context;
					if (event === void 0 || before === void 0) continue;
					const beforeState = beforeSnapshot?.state ?? state;
					const payload = defEvent.select(event, before, context, {
						was: beforeState,
						is: state
					}, source);
					if (payload !== null) {
						if (Array.isArray(payload)) for (const report of payload) callbacks[defEvent.prop]?.(report);
						else callbacks[defEvent.prop]?.(payload);
					}
					continue;
				}
				if (defEvent.on !== "commit" && last !== void 0 && sameWatch(last, watched)) continue;
				callbacks[defEvent.prop]?.(defEvent.detail(watched, event, parsed, context));
			}
		};
		let service;
		const transmit = (event) => {
			const svc = ensureService();
			refresh(svc);
			const before = {
				context: { ...svc.state.context },
				state: svc.state.value
			};
			svc.send(event);
			def.settled?.({
				event,
				before,
				after: {
					context: svc.state.context,
					state: svc.state.value
				},
				props: props(),
				root,
				id: resolveId,
				focus: focusPart,
				measure: measurePart,
				send: (report) => send(report)
			});
			return {
				svc,
				before
			};
		};
		const kindOf = (type) => def.commitEvents?.includes(type) === true ? "commit" : "move";
		const send = (event) => {
			const { svc, before } = transmit(event);
			notify(svc, readCallbacks(), kindOf(event.type), event, before, props());
		};
		const ensureService = () => {
			if (service !== void 0) return service;
			const startState = typeof def.start === "function" ? def.start(props(), authored) : def.start;
			service = owner.run(() => {
				const svc = interpret(machineOf()).start(startState);
				refresh(svc);
				return svc;
			});
			for (const event of def.establish?.(props(), authored) ?? []) transmit(event);
			notify(service, {}, "move", void 0, void 0, props());
			return service;
		};
		const dispatch = (event) => {
			send(def.dispatch !== void 0 ? def.dispatch(event, props()) : event);
		};
		let disposed = false;
		let api;
		let mounted = false;
		const ensureConnect = () => {
			if (api !== void 0) return api;
			const svc = ensureService();
			const built = {};
			for (const [name, command] of Object.entries(def.commands)) {
				if (command.view !== void 0) {
					const view = command.view;
					built[name] = (...args) => view({
						args,
						id: resolveId,
						focus: focusPart,
						measure: measurePart,
						root
					});
					continue;
				}
				const toEvent = command.event;
				built[name] = (...args) => dispatch(toEvent(args, svc.state.context, resolveId));
			}
			for (const [name, reader] of Object.entries(def.readers ?? {})) Object.defineProperty(built, name, {
				get: () => reader.read(svc.state.context, svc.state.value, props(), root),
				enumerable: true
			});
			if (def.readers?.["state"] === void 0) Object.defineProperty(built, "state", {
				get: () => svc.state.value,
				enumerable: true
			});
			for (const [name, method] of Object.entries(def.methods ?? {})) built[name] = (...args) => method.call(svc.state.context, svc.state.value, args, props(), resolveId);
			const liveProps = new Proxy({}, {
				get: (_target, key) => props()[key],
				has: (_target, key) => typeof key === "string" && key in props()
			});
			const viewFor = (slot) => {
				const view = {
					props: liveProps,
					context: svc.state.context,
					root,
					id: resolveId,
					measure: measurePart,
					send: dispatch,
					attr: dataAttr,
					slot
				};
				Object.defineProperty(view, "state", {
					get: () => svc.state.value,
					enumerable: true
				});
				return view;
			};
			const baseView = viewFor(void 0);
			const zeroArgBags = /* @__PURE__ */ new Map();
			for (const [part, partDef] of Object.entries(def.parts)) {
				const cap = `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}`;
				const segment = partDef.id ?? part;
				const buildPart = (...callArgs) => {
					let raw;
					let style;
					if (callArgs.length >= 2) {
						raw = callArgs[0];
						style = callArgs[1];
					} else if (callArgs.length === 1) {
						const first = callArgs[0];
						if (isStyleConfig(first, partDef.variants, baseView)) style = first;
						else raw = first;
					}
					if (raw === void 0) {
						let cached = zeroArgBags.get(part);
						if (cached === void 0) {
							const run = computed(() => ({
								id: resolveId(part === "root" ? "" : part),
								"data-scope": def.name,
								"data-part": segment,
								...partDef.attrs === void 0 ? {} : partDef.attrs(baseView, void 0)
							}));
							cached = () => run();
							zeroArgBags.set(part, cached);
						}
						const bag = cached();
						if (style === void 0) return bag;
						const variants = partDef.variants !== void 0 && styleHasVariantKeys(style) ? partDef.variants(baseView, void 0) : void 0;
						return attachPartClass(bag, resolvePartStyle(style, variants));
					}
					const stamped = {
						id: resolveId(part === "root" ? "" : part),
						"data-scope": def.name,
						"data-part": segment
					};
					const view = viewFor(raw);
					const bag = partDef.attrs === void 0 ? stamped : {
						...stamped,
						...partDef.attrs(view, raw)
					};
					if (style === void 0) return bag;
					const variants = partDef.variants !== void 0 && styleHasVariantKeys(style) ? partDef.variants(view, raw) : void 0;
					return attachPartClass(bag, resolvePartStyle(style, variants));
				};
				built[cap] = buildPart;
			}
			for (const [slotName, slotDef] of Object.entries(def.slots ?? {})) {
				const cap = `${slotName[0]?.toUpperCase() ?? ""}${slotName.slice(1)}`;
				const segment = slotDef.id ?? slotName;
				const buildSlot = (slot, ...callArgs) => {
					const view = viewFor(slot);
					const argOrStyle = callArgs[0];
					const hasExplicitStyle = callArgs.length >= 2;
					const attrArg = hasExplicitStyle ? argOrStyle : void 0;
					const style = hasExplicitStyle ? callArgs[1] : isStyleConfig(argOrStyle, slotDef.variants, view) ? argOrStyle : void 0;
					const attrs = slotDef.attrs(view, attrArg);
					const bag = slotDef.stamp === false ? attrs : {
						"data-scope": def.name,
						"data-part": segment,
						...attrs
					};
					if (style === void 0) return bag;
					return attachPartClass(bag, resolvePartStyle(style, slotDef.variants !== void 0 && styleHasVariantKeys(style) ? slotDef.variants(view, attrArg) : void 0));
				};
				built[cap] = buildSlot;
				const indexesMemo = computed(() => slotDef.indexes(svc.state.context, props()));
				built[`get${cap}Indexes`] = () => indexesMemo();
			}
			api = built;
			if (!mounted) {
				mounted = true;
				def.mounted?.({
					props: props(),
					root,
					id: resolveId,
					focus: focusPart,
					measure: measurePart
				});
			}
			return api;
		};
		owner.run(() => effect(() => {
			props();
			untrack(() => {
				const svc = ensureService();
				const beforeContext = {
					context: { ...svc.state.context },
					state: svc.state.value
				};
				refresh(svc);
				const syncResult = applyContract(svc, machineOf().fields, props, authored, lastContract, (event) => transmit(event));
				const parsed = props();
				const reconciled = [];
				const derivedMoved = def.reconcile?.({
					context: svc.state.context,
					state: svc.state.value,
					parsed,
					authored,
					send: (event) => {
						const typed = event;
						reconciled.push(typed);
						transmit(typed);
					}
				}) ?? false;
				for (const event of syncResult.events) notify(svc, readCallbacks(), kindOf(event.type), event, beforeContext, props());
				if (reconciled.length > 0) {
					const last = reconciled[reconciled.length - 1];
					if (last !== void 0) notify(svc, readCallbacks(), kindOf(last.type), last, beforeContext, props(), "reconcile");
				}
				if (syncResult.events.length === 0 && reconciled.length === 0 && derivedMoved) notify(svc, readCallbacks(), "commit", void 0, beforeContext, props());
			});
		}));
		return {
			api: new Proxy({}, {
				get: (_target, key) => Reflect.get(ensureConnect(), key),
				has: (_target, key) => Reflect.has(ensureConnect(), key),
				ownKeys: () => Reflect.ownKeys(ensureConnect()),
				getOwnPropertyDescriptor: (_target, key) => {
					const descriptor = Reflect.getOwnPropertyDescriptor(ensureConnect(), key);
					if (descriptor === void 0) return void 0;
					return {
						...descriptor,
						configurable: true
					};
				}
			}),
			dispose: () => {
				if (disposed) return;
				disposed = true;
				service?.stop();
				owner.dispose();
			}
		};
	};
	const events = {};
	for (const [name, event] of Object.entries(def.events)) events[name] = {
		on: event.prop,
		detail: (change) => change
	};
	const fieldSet = new Set(Object.keys(def.elementProps ?? {}));
	for (const event of Object.values(def.events)) fieldSet.add(event.prop);
	const attributes = {};
	for (const [key, parser] of Object.entries(def.elementProps ?? {})) if (parser !== null) attributes[key] = parser;
	const manifest = {
		parts: def.attach?.parts ?? Object.keys(def.parts),
		slots: Object.keys(def.slots ?? {}),
		readers: def.attach !== void 0 ? [...def.attach.readers ?? []] : [...Object.keys(def.readers ?? {}), ...def.readers?.["state"] === void 0 ? ["state"] : []],
		methods: def.attach?.methods ?? Object.keys(def.methods ?? {}),
		commands: def.attach?.commands ?? Object.keys(def.commands ?? {}),
		events: Object.keys(def.events ?? {})
	};
	const component = (_args) => {
		throw new Error(`[spin] ${def.name}() is a <script> binding compiled by spin-components; use ${def.name}.createBridge() for imperative bridges`);
	};
	Object.defineProperty(component, "name", { value: def.name });
	return Object.assign(component, {
		fields: [...fieldSet],
		elementProps: Object.keys(def.elementProps ?? {}),
		attributes,
		createBridge,
		commands: def.attach?.commands ? [...def.attach.commands] : Object.keys(def.commands),
		events,
		manifest
	});
}
// ../../packages/runtime/src/runtime/actions/action.ts
/**
* Wrap an action so its setup does not track reactive reads: whatever the
* action reads at mount must not subscribe the surrounding effect. Params
* still flow through `update`, re-run by `runAction`'s effect.
*/
function createAction(fn) {
	return (node, param) => untrack(() => fn(node, param) ?? void 0);
}
/**
* Attach an action with full lifecycle. The compiler target for
* `use:name={param}` and for bag-carried `use:` entries.
*
* The param is a thunk, not a value: an action that wanted it once would be
* a reaction to a value, and reactive re-params are the whole point. A
* missing thunk runs the action exactly once with `undefined`.
*
* The setup effect is owned by the surrounding scope, so it — and the
* destroy cleanup — release when the component unmounts. An action that
* outlived its element would be a leak nothing else can see; the scope is
* what makes that impossible rather than unlikely.
*
* A non-function is inert rather than fatal: a directive that threw because
* an action was not found would take the tree down, which tells an author
* less than a behavior that simply did not happen.
*/
function runAction(node, action, paramThunk) {
	if (typeof action !== "function") return;
	let result;
	let started = false;
	effect(() => {
		const param = paramThunk === void 0 ? void 0 : paramThunk();
		if (!started) {
			started = true;
			result = action(node, param) ?? void 0;
		} else result?.update?.(param);
	});
	own(() => {
		result?.destroy?.();
	});
}
// ../../packages/runtime/src/runtime/actions/form-control.ts
var formControl = createAction((node, param) => {
	const stops = [];
	let observer;
	const reportFieldset = (fieldset) => {
		param?.onDisabledChange?.(fieldset !== null && fieldset.disabled);
	};
	const onReset = (event) => {
		event.preventDefault();
		param?.onFormReset?.();
	};
	queueMicrotask(() => {
		const fieldset = node.closest("fieldset");
		const form = node.closest("form");
		reportFieldset(fieldset);
		if (fieldset !== null && typeof MutationObserver === "function") {
			observer = new MutationObserver(() => reportFieldset(fieldset));
			observer.observe(fieldset, {
				attributes: true,
				attributeFilter: ["disabled"]
			});
		}
		if (form !== null) {
			form.addEventListener("reset", onReset);
			stops.push(() => form.removeEventListener("reset", onReset));
		}
	});
	return {
		update: (next) => {
			param = next;
		},
		destroy: () => {
			observer?.disconnect();
			for (const stop of stops) stop();
		}
	};
});
// ../../packages/runtime/src/runtime/actions/anchor.ts
var anchor = createAction((node, param) => {
	let current = param;
	let last;
	const resolveAnchor = () => {
		const bound = typeof current?.anchor === "function" ? current.anchor() : current?.anchor;
		return bound instanceof Element ? bound : node.previousElementSibling;
	};
	const resolveHost = () => node instanceof HTMLElement ? node.offsetParent ?? node.parentElement : null;
	const measure = () => {
		const anchorEl = resolveAnchor();
		if (!(anchorEl instanceof HTMLElement)) return;
		if (!(node instanceof HTMLElement)) return;
		const topLayer = (() => {
			try {
				return node.matches(":popover-open");
			} catch {
				return false;
			}
		})();
		const host = topLayer ? null : resolveHost();
		if (!topLayer && host === null) return;
		const gap = current?.offset ?? 8;
		const want = current?.placement ?? "bottom";
		const anchorRect = anchorEl.getBoundingClientRect();
		const hostRect = host?.getBoundingClientRect();
		const hostLeft = hostRect?.left ?? 0;
		const hostTop = hostRect?.top ?? 0;
		const hostBottom = hostRect?.bottom ?? globalThis.innerHeight ?? 0;
		const panelHeight = node.offsetHeight;
		const panelWidth = node.offsetWidth;
		const viewportBottom = Number.isFinite(globalThis.innerHeight) ? globalThis.innerHeight : hostBottom;
		const roomBelow = Math.max(hostBottom - anchorRect.bottom - gap, viewportBottom - anchorRect.bottom - gap);
		const roomAbove = Math.max(anchorRect.top - hostTop - gap, anchorRect.top - gap);
		const hostRight = hostRect?.right ?? globalThis.innerWidth ?? 0;
		const viewportRight = Number.isFinite(globalThis.innerWidth) ? globalThis.innerWidth : hostRight;
		const roomRight = Math.max(hostRight, viewportRight) - anchorRect.right - gap;
		const hostLeftEdge = hostRect?.left ?? 0;
		const viewportLeftRoom = Number.isFinite(globalThis.innerWidth) ? anchorRect.left : 0;
		const roomLeft = Math.max(anchorRect.left - hostLeftEdge, viewportLeftRoom) - gap;
		const horizontal = want === "left" || want === "right";
		const placement = horizontal ? want === "right" ? roomRight < panelWidth && roomLeft > roomRight ? "left" : "right" : roomLeft < panelWidth && roomRight > roomLeft ? "right" : "left" : want === "bottom" ? roomBelow < panelHeight && roomAbove > roomBelow ? "top" : "bottom" : roomAbove < panelHeight && roomBelow > roomAbove ? "bottom" : "top";
		const viewportWidth = globalThis.innerWidth;
		const shiftX = (x) => {
			if (!Number.isFinite(viewportWidth) || !Number.isFinite(panelWidth)) return x;
			const viewX = hostLeft + x;
			const overflowRight = viewX + panelWidth + gap - viewportWidth;
			if (overflowRight > 0) return Math.max(-hostLeft + gap, x - overflowRight);
			const overflowLeft = gap - viewX;
			if (overflowLeft > 0) return x + overflowLeft;
			return x;
		};
		const shiftY = (y) => {
			if (!Number.isFinite(viewportBottom) || !Number.isFinite(panelHeight)) return y;
			const overflowBottom = hostTop + y + panelHeight + gap - viewportBottom;
			if (overflowBottom > 0) y -= overflowBottom;
			const overflowTop = gap - (hostTop + y);
			if (overflowTop > 0) y += overflowTop;
			return y;
		};
		const geometry = horizontal ? {
			x: placement === "right" ? anchorRect.right - hostLeft + gap : anchorRect.left - hostLeft - panelWidth - gap,
			y: shiftY(anchorRect.top - hostTop + (anchorRect.height - panelHeight) / 2),
			w: anchorRect.width,
			h: anchorRect.height,
			placement
		} : {
			x: shiftX(anchorRect.left - hostLeft),
			y: placement === "bottom" ? anchorRect.bottom - hostTop + gap : anchorRect.top - hostTop - panelHeight - gap,
			w: anchorRect.width,
			h: anchorRect.height,
			placement
		};
		const key = `${geometry.x},${geometry.y},${geometry.w},${geometry.h},${panelWidth},${panelHeight},${geometry.placement}`;
		if (key === last) return;
		last = key;
		if (node instanceof HTMLElement) {
			if (node.style.position === "") node.style.position = topLayer ? "fixed" : "absolute";
			node.style.left = `${geometry.x}px`;
			node.style.top = `${geometry.y}px`;
			node.style.minWidth = current?.matchWidth ?? true ? `${geometry.w}px` : "";
		}
		current?.onGeometry?.(geometry);
	};
	const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => measure()) : void 0;
	ro?.observe(node);
	const scrollRoot = node.ownerDocument;
	const onScroll = () => measure();
	const onResize = () => measure();
	const view = scrollRoot.defaultView;
	scrollRoot.addEventListener("scroll", onScroll, {
		capture: true,
		passive: true
	});
	view?.addEventListener("resize", onResize);
	measure();
	const visibly = () => {
		if (!(node instanceof HTMLElement)) return false;
		if (node.hasAttribute("hidden")) return false;
		try {
			if (node.closest("[hidden]") !== null) return false;
		} catch {
			return false;
		}
		return true;
	};
	let shown = visibly();
	const Mutation = (node.ownerDocument?.defaultView)?.MutationObserver ?? (typeof MutationObserver === "function" ? MutationObserver : void 0);
	const watcher = Mutation !== void 0 ? new Mutation(() => {
		const now = visibly();
		if (now && !shown) measure();
		shown = now;
	}) : void 0;
	if (watcher !== void 0 && node instanceof HTMLElement) {
		watcher.observe(node, {
			attributes: true,
			attributeFilter: ["hidden"]
		});
		watcher.observe(node.parentElement ?? node.ownerDocument.documentElement, {
			attributes: true,
			attributeFilter: ["hidden"],
			subtree: true
		});
	}
	return {
		update: (next) => {
			current = next;
			measure();
		},
		destroy: () => {
			ro?.disconnect();
			watcher?.disconnect();
			scrollRoot.removeEventListener("scroll", onScroll, true);
			view?.removeEventListener("resize", onResize);
		}
	};
});
// ../../packages/runtime/src/runtime/actions/drag.ts
/** The handle's direction, read where the gesture is reported: direction
* is platform truth (inherited, settable above the component), so it is
* read at gesture time, never stored, never passed as a prop. */
var directionOf = (node) => {
	try {
		return node.ownerDocument?.defaultView?.getComputedStyle(node).direction === "rtl" ? "rtl" : "ltr";
	} catch {
		return "ltr";
	}
};
/** The handle's box, read where the gesture is reported: a handle that
* measures itself is the action's job, not the caller's. */
var boxOf = (node) => {
	if (typeof node.getBoundingClientRect !== "function") return null;
	try {
		return node.getBoundingClientRect();
	} catch {
		return null;
	}
};
var drag = createAction((node, param) => {
	let originX = 0;
	let originY = 0;
	let pointerId = -1;
	let captured = false;
	let stop;
	const end = (cancelled) => {
		stop?.();
		stop = void 0;
		if (captured) {
			captured = false;
			const release = node.releasePointerCapture;
			if (typeof release === "function") try {
				release.call(node, pointerId);
			} catch {}
		}
		param?.onEnd?.({ cancelled });
	};
	const arm = (event) => {
		if (stop !== void 0) return;
		if (param?.enabled === false) return;
		if (event.button !== 0) return;
		const target = event.target;
		const control = target instanceof Element ? target.closest("button, a, input, select, textarea") : null;
		if (control !== null && control !== node && node.contains(control)) return;
		if (param?.preventDefault !== false) event.preventDefault();
		if (param?.stopPropagation === true) event.stopPropagation();
		originX = event.clientX;
		originY = event.clientY;
		pointerId = event.pointerId;
		const press = {
			altKey: event.altKey,
			shiftKey: event.shiftKey,
			ctrlKey: event.ctrlKey,
			metaKey: event.metaKey,
			x: event.clientX,
			y: event.clientY,
			pointerId: event.pointerId,
			pressure: event.pressure,
			target,
			rect: boxOf(node),
			direction: directionOf(node)
		};
		if (param?.capture !== false) {
			const capture = node.setPointerCapture;
			if (typeof capture === "function") try {
				capture.call(node, event.pointerId);
				captured = true;
			} catch {}
		}
		param?.onStart?.(press);
		const doc = node.ownerDocument;
		const onMove = (moveEvent) => {
			if (param?.preventDefault !== false) moveEvent.preventDefault();
			param?.onMove?.({
				altKey: moveEvent.altKey || press.altKey,
				shiftKey: moveEvent.shiftKey || press.shiftKey,
				x: moveEvent.clientX,
				y: moveEvent.clientY,
				pointerId: moveEvent.pointerId,
				pressure: moveEvent.pressure,
				target: moveEvent.target,
				rect: boxOf(node),
				direction: directionOf(node),
				dx: moveEvent.clientX - originX,
				dy: moveEvent.clientY - originY
			});
		};
		const onUp = () => end(false);
		const onKey = (keyEvent) => {
			if (keyEvent.key !== "Escape") return;
			if (param?.cancelOnEscape === false) return;
			end(true);
		};
		doc.addEventListener("pointermove", onMove);
		doc.addEventListener("pointerup", onUp);
		doc.addEventListener("keydown", onKey);
		stop = () => {
			doc.removeEventListener("pointermove", onMove);
			doc.removeEventListener("pointerup", onUp);
			doc.removeEventListener("keydown", onKey);
		};
	};
	node.addEventListener("pointerdown", arm);
	return {
		update: (next) => {
			param = next;
		},
		destroy: () => {
			end(true);
			node.removeEventListener("pointerdown", arm);
		}
	};
});
// ../../packages/runtime/src/runtime/actions/hover-delay.ts
/** Listen with automatic removal on destroy. Shared with the index's own actions. */
function listen$1(node, type, handler) {
	const listener = (event) => handler(event);
	node.addEventListener(type, listener);
	return () => node.removeEventListener(type, listener);
}
var hoverDelay = createAction((node, param) => {
	let openTimer;
	let closeTimer;
	const clearOpen = () => {
		clearTimeout(openTimer);
		openTimer = void 0;
	};
	const clearClose = () => {
		clearTimeout(closeTimer);
		closeTimer = void 0;
	};
	const enter = (event) => {
		if (event.pointerType === "touch") return;
		clearClose();
		if (openTimer !== void 0 || param?.onOpen === void 0) return;
		const delay = param?.openDelay ?? 150;
		if (delay <= 0) {
			param?.onOpen?.();
			return;
		}
		openTimer = setTimeout(() => {
			openTimer = void 0;
			param?.onOpen?.();
		}, delay);
	};
	const leave = () => {
		clearOpen();
		if (closeTimer !== void 0 || param?.onClose === void 0) return;
		const delay = param?.closeDelay ?? 100;
		if (delay <= 0) {
			param?.onClose?.();
			return;
		}
		closeTimer = setTimeout(() => {
			closeTimer = void 0;
			param?.onClose?.();
		}, delay);
	};
	const stops = [listen$1(node, "pointerenter", enter), listen$1(node, "pointerleave", leave)];
	return {
		update: (next) => {
			param = next;
		},
		destroy: () => {
			clearOpen();
			clearClose();
			for (const stop of stops) stop();
		}
	};
});
// ../../packages/runtime/src/runtime/actions/observe.ts
var observe = createAction((node, param) => {
	if (typeof MutationObserver !== "function") return;
	const filter = param?.attributes ?? [];
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			if (record.type === "attributes") {
				param?.onAttributes?.(node);
				continue;
			}
			for (const removed of record.removedNodes) if (removed instanceof Element) param?.onRemove?.(removed);
		}
	});
	observer.observe(node, {
		childList: true,
		attributes: true,
		attributeFilter: [...filter]
	});
	param?.onAttach?.();
	return { destroy: () => observer.disconnect() };
});
// ../../packages/runtime/src/runtime/actions/scroll-into-view.ts
var scrollIntoView = (_node, param) => {
	let last;
	const reveal = (next) => {
		const id = next?.activeId() ?? "";
		if (id.length === 0) {
			if (last !== void 0) {
				for (const list of _node.querySelectorAll("[role=\"group\"]")) list.scrollTop = 0;
				last = void 0;
			}
			return;
		}
		if (id === last) return;
		last = id;
		if (next?.reveal !== void 0) {
			next.reveal();
			return;
		}
		const target = document.getElementById(id);
		if (!(target instanceof HTMLElement)) return;
		target.scrollIntoView({
			block: next?.edge ?? "nearest",
			inline: "nearest"
		});
	};
	reveal(param);
	return {
		update: (next) => reveal(next),
		destroy: () => {
			last = void 0;
		}
	};
};
// ../../packages/runtime/src/runtime/actions/interact-outside.ts
var FOCUSABLE = "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),details,[tabindex]:not([tabindex=\"-1\"])";
var makeEvent = (type, originalEvent, target) => {
	const event = {
		type,
		detail: {
			originalEvent,
			contextmenu: originalEvent.type === "contextmenu" || originalEvent.button === 2,
			focusable: target instanceof Element && target.matches(FOCUSABLE),
			target
		},
		defaultPrevented: false
	};
	event.preventDefault = () => {
		event.defaultPrevented = true;
	};
	return event;
};
var interactOutside = createAction((node, param) => {
	const excluded = (target) => {
		if (!(target instanceof Element)) return false;
		if (target.getAttribute("aria-controls") === node.id) return true;
		return (param?.exclude?.() ?? []).some((el) => el !== null && (el === target || el.contains(target)));
	};
	const isOutside = (target) => {
		if (!(target instanceof Element)) return false;
		if (!target.isConnected) return false;
		if (node.contains(target)) return false;
		return !excluded(target);
	};
	const report = (type, originalEvent, target) => {
		const event = makeEvent(type, originalEvent, target);
		if (type === "pointerdown") param?.onPointerDownOutside?.(event);
		else param?.onFocusOutside?.(event);
		param?.onInteractOutside?.(event);
	};
	let pointerInFlight = false;
	const onPointerDown = (event) => {
		pointerInFlight = true;
		const release = () => {
			pointerInFlight = false;
		};
		document.addEventListener("pointerup", release, { once: true });
		if (isOutside(event.target)) report("pointerdown", event, event.target);
	};
	const onFocusIn = (event) => {
		if (pointerInFlight) return;
		if (isOutside(event.target)) report("focus", event, event.target);
	};
	const stops = [];
	const arm = () => {
		document.addEventListener("pointerdown", onPointerDown, true);
		document.addEventListener("focusin", onFocusIn, true);
		stops.push(() => document.removeEventListener("pointerdown", onPointerDown, true));
		stops.push(() => document.removeEventListener("focusin", onFocusIn, true));
	};
	const frame = typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => arm()) : null;
	if (frame === null) arm();
	return {
		update: (next) => {
			param = next;
		},
		destroy: () => {
			if (frame !== null) cancelAnimationFrame(frame);
			for (const stop of stops) stop();
		}
	};
});
// ../../packages/runtime/src/runtime/actions/select-options.ts
var selectOptions = createAction((node, param) => {
	if (param === void 0) return;
	const select = node;
	/** The sync, run at mount and again on every param change. */
	const apply = (current) => {
		const wanted = current.rows;
		const existing = [...select.options].map((option) => option.value);
		if (!(existing.length === wanted.length && existing.every((value, index) => value === wanted[index]?.value))) {
			select.replaceChildren();
			for (const row of wanted) {
				const option = document.createElement("option");
				option.value = row.value;
				option.textContent = row.label;
				select.append(option);
			}
		}
		if (current.multiple) for (const option of [...select.options]) option.selected = current.value.includes(option.value);
		else select.value = current.value[0] ?? "";
	};
	apply(param);
	return { update: apply };
});
// ../../packages/runtime/src/runtime/actions/select-focus.ts
var selectFocus = createAction((node, param) => {
	if (param === void 0) return;
	const apply = (current) => {
		if (!current.open) return;
		const active = node.getRootNode() instanceof ShadowRoot ? null : document.activeElement;
		if (active instanceof Node && node.contains(active)) return;
		node.focus?.();
	};
	apply(param);
	return { update: apply };
});
// ../../packages/runtime/src/runtime/actions/date-picker-focus.ts
var datePickerFocus = createAction((node, param) => {
	if (param === void 0) return;
	const apply = (current) => {
		if (!current.open) return;
		const active = document.activeElement;
		if (active instanceof Node && node.contains(active)) return;
		document.getElementById(current.cellId)?.focus?.();
	};
	apply(param);
	return { update: apply };
});
// ../../packages/runtime/src/runtime/actions/infinite-scroll.ts
var infiniteScroll = createAction((node, param) => {
	let intersecting = false;
	let enabled = param?.enabled !== false;
	const report = () => {
		if (!enabled || !intersecting) return;
		param?.onLoadMore?.();
	};
	let stops = [];
	const visibility = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
		intersecting = entries.some((entry) => entry.isIntersecting);
		report();
	}, { threshold: 0 }) : void 0;
	visibility?.observe(node);
	const content = node.parentElement;
	const sizing = typeof ResizeObserver === "function" && content !== null ? new ResizeObserver(() => report()) : void 0;
	if (content !== null) sizing?.observe(content);
	stops = [() => visibility?.disconnect(), () => sizing?.disconnect()];
	return {
		update: (next) => {
			param = next;
			enabled = next?.enabled !== false;
			report();
		},
		destroy: () => {
			for (const stop of stops) stop();
		}
	};
});
// ../../packages/runtime/src/runtime/actions/toast-actions.ts
/** Toast timers as actions, never machine state: dismissal and remove clocks per row. */
var toastTimer = createAction((_node, param) => {
	let armed = false;
	let start = 0;
	let runFor = 0;
	let timer;
	let ready = false;
	const clearClock = () => {
		clearTimeout(timer);
		timer = void 0;
	};
	const arm = (ms) => {
		clearClock();
		start = Date.now();
		runFor = ms;
		armed = true;
		timer = setTimeout(() => {
			timer = void 0;
			armed = false;
			param?.onTimeout();
		}, ms);
	};
	const stop = () => {
		const elapsed = Date.now() - start;
		clearClock();
		armed = false;
		if (runFor > elapsed) param?.onPause(runFor - elapsed);
	};
	const beat = () => {
		if (ready) return;
		ready = true;
		param?.onReady();
	};
	/** The entry beat lands one frame after the row attaches, so the browser
	* has painted the pre-enter state and the transition has something to
	* animate from. An environment with no frame clock beats immediately. */
	const schedule = () => {
		if (typeof requestAnimationFrame === "function") requestAnimationFrame(beat);
		else beat();
	};
	/** A clock that never elapses — a loading toast, or no limit at all. */
	const clockable = (ms) => Number.isFinite(ms) && ms > 0;
	if (param !== void 0) {
		if (param.paused || !clockable(param.remaining)) armed = false;
		else arm(param.remaining);
		schedule();
	}
	return {
		update: (next) => {
			if (next === void 0) return;
			if (next.dismissing) {
				if (armed) stop();
				clearClock();
				timer = setTimeout(() => {
					timer = void 0;
					next.onRemove();
				}, next.removeDelay);
				return;
			}
			if (next.paused) {
				if (armed) stop();
				return;
			}
			if (!clockable(next.remaining)) {
				clearClock();
				armed = false;
				return;
			}
			if (!armed || runFor !== next.remaining) arm(next.remaining);
		},
		destroy: clearClock
	};
});
/**
* The measurement half. A ResizeObserver reports the row's own box, so the
* stack's offsets come from a height the element actually has rather than
* from a measurement the machine guesses.
*/
var toastRow = createAction((node, param) => {
	if (typeof ResizeObserver !== "function") return;
	const measure = () => {
		const height = node.offsetHeight;
		if (height > 0) param?.onHeight(height);
	};
	const observer = new ResizeObserver(measure);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
});
/**
* The region's document reflexes — the `trackHotKeyPress` and
* `trackDocumentVisibility` effects. Both are listeners on the document,
* which is what an action is for: the element it is attached to is the
* region, and the only thing it does with it is focus it.
*/
var toastRegion = createAction((node, param) => {
	const onKeyDown = (event) => {
		const keys = param?.hotkey ?? [];
		if (keys.length === 0) return;
		if (!keys.every((key) => isModifier(key) ? event.getModifierState(key.slice(0, -3)) : event.code === key)) return;
		event.preventDefault();
		if (node instanceof HTMLElement) node.focus();
	};
	const onVisibility = () => {
		param?.onIdleChange(document.visibilityState === "hidden");
	};
	document.addEventListener("keydown", onKeyDown, { capture: true });
	if (param?.pauseOnPageIdle !== false) document.addEventListener("visibilitychange", onVisibility);
	return { destroy: () => {
		document.removeEventListener("keydown", onKeyDown, { capture: true });
		document.removeEventListener("visibilitychange", onVisibility);
	} };
});
/** A hotkey entry is a modifier name when it reads as one. */
function isModifier(key) {
	return key === "altKey" || key === "ctrlKey" || key === "metaKey" || key === "shiftKey";
}
// ../../packages/runtime/src/runtime/actions/index.ts
/** Shipped actions: mutate only the node, write no visual styles, release everything in `destroy`. */
function listen(target, type, handler, capture = false) {
	target.addEventListener(type, handler, { capture });
	return () => target.removeEventListener(type, handler, { capture });
}
/**
* The registry: the `use:` vocabulary. Machines and markup reference
* actions BY NAME from this table; nothing else resolves.
*/
var ACTIONS = {
	anchor,
	drag,
	"hover-delay": hoverDelay,
	dismissable: createAction((node, param) => {
		const outside = (event) => {
			const target = event.target;
			if (target && node.contains(target)) return;
			if (param?.excludeId !== void 0 && target instanceof Element) {
				const excluded = node.ownerDocument.getElementById(param.excludeId);
				if (excluded !== null && excluded.contains(target)) return;
			}
			if (param?.excludeParent === true) {
				const parent = node.parentElement;
				if (parent !== null && target instanceof Element && parent.contains(target)) return;
			}
			param?.onOutside?.(event);
		};
		const escape = (event) => {
			if (event.key === "Escape") param?.onEscape?.();
		};
		let cancelArm = () => {};
		let stopDoc;
		if (param?.armedByFrame === false) stopDoc = listen(document, "pointerdown", outside, true);
		else {
			const raf = requestAnimationFrame(() => {
				stopDoc = listen(document, "pointerdown", outside, true);
			});
			cancelArm = () => cancelAnimationFrame(raf);
		}
		const stopKey = listen(document, "keydown", escape);
		return { destroy: () => {
			cancelArm();
			stopDoc?.();
			stopKey();
		} };
	}),
	autoplay: createAction((_node, param) => {
		let current;
		let interval = 0;
		let timer;
		const clear = () => {
			clearInterval(timer);
			timer = void 0;
		};
		const update = (next) => {
			current = next;
			const pace = next === void 0 || next.enabled === false ? 0 : next.interval ?? 3e3;
			if (pace === interval) return;
			clear();
			interval = pace;
			if (interval > 0) {
				let tick = 0;
				timer = setInterval(() => current?.onTick?.(++tick), interval);
			}
		};
		update(param);
		return {
			update,
			destroy: clear
		};
	}),
	"hover-intent": createAction((node, param) => {
		let timer;
		let opened = false;
		const clear = () => {
			clearTimeout(timer);
			timer = void 0;
		};
		const enter = (event) => {
			if (event.pointerType !== "mouse") return;
			const delay = param?.delay ?? 200;
			if (delay <= 0 || param?.onOpen === void 0) return;
			clear();
			timer = setTimeout(() => {
				timer = void 0;
				opened = true;
				param?.onOpen?.();
			}, delay);
		};
		const leave = () => {
			clear();
			if (!opened) return;
			opened = false;
			param?.onClose?.();
		};
		const stops = [listen(node, "pointerenter", enter), listen(node, "pointerleave", leave)];
		return {
			update: (next) => {
				param = next;
			},
			destroy: () => {
				clear();
				for (const stop of stops) stop();
			}
		};
	}),
	"long-press": createAction((node, param) => {
		let timer;
		const clear = () => {
			clearTimeout(timer);
			timer = void 0;
		};
		const arm = (event) => {
			if (event.pointerType === "mouse") return;
			const delay = param?.delay ?? 700;
			if (delay <= 0 || param?.onPress === void 0) return;
			clear();
			const point = {
				x: event.clientX,
				y: event.clientY
			};
			timer = setTimeout(() => {
				timer = void 0;
				param?.onPress?.(point);
			}, delay);
		};
		const cancel = () => {
			if (timer === void 0) return;
			clear();
			param?.onCancel?.();
		};
		const stops = [
			listen(node, "pointerdown", arm),
			listen(node, "pointerup", cancel),
			listen(node, "pointermove", cancel),
			listen(node, "pointercancel", cancel)
		];
		return {
			update: (next) => {
				param = next;
			},
			destroy: () => {
				clear();
				for (const stop of stops) stop();
			}
		};
	}),
	"drag-scroll": createAction((node, param) => {
		let startX = 0;
		let startScroll = 0;
		let lastX = 0;
		let lastAt = 0;
		let dragging = false;
		const down = (event) => {
			dragging = true;
			startX = lastX = event.clientX;
			startScroll = node.scrollLeft;
			lastAt = performance.now();
			param?.onDragStart?.();
		};
		const move = (event) => {
			if (!dragging) return;
			node.scrollLeft = startScroll - (event.clientX - startX);
			lastX = event.clientX;
			lastAt = performance.now();
		};
		const up = () => {
			if (!dragging) return;
			dragging = false;
			const dt = performance.now() - lastAt;
			param?.onDragEnd?.(dt > 0 ? (lastX - startX) / dt : 0);
		};
		const stops = [
			listen(node, "pointerdown", down),
			listen(document, "pointermove", move),
			listen(document, "pointerup", () => up())
		];
		return { destroy: () => stops.forEach((s) => s()) };
	}),
	intersect: createAction((node, param) => {
		if (typeof IntersectionObserver !== "function") return;
		const observer = new IntersectionObserver((entries) => {
			param?.onVisibility?.(entries.some((entry) => entry.isIntersecting));
		}, { threshold: param?.threshold ?? .5 });
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}),
	"resize-observer": createAction((node, param) => {
		if (typeof ResizeObserver !== "function") return;
		const observer = new ResizeObserver((entries) => {
			const box = entries[0]?.contentRect;
			if (box) param?.onResize?.(box);
		});
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}),
	"form-control": formControl,
	observe,
	"scroll-into-view": scrollIntoView,
	"interact-outside": interactOutside,
	"select-options": selectOptions,
	"select-focus": selectFocus,
	"date-picker-focus": datePickerFocus,
	"infinite-scroll": infiniteScroll,
	"toast-timer": toastTimer,
	"toast-row": toastRow,
	"toast-region": toastRegion
};
// ../../packages/runtime/src/runtime/directives/for.ts
function bindFor(opts) {
	const { anchor, items, key, render } = opts;
	let cells = [];
	let index = /* @__PURE__ */ new Map();
	let last;
	let stopped = false;
	const sync = (list) => {
		if (stopped) return;
		const host = anchor.parentNode;
		if (host === null) return;
		const doc = host.ownerDocument;
		const active = doc?.activeElement ?? null;
		const hadFocus = active !== null && host.contains(active) ? active : null;
		const next = Array.from({ length: list.length });
		for (let i = 0; i < list.length; i++) {
			const item = list[i];
			const k = key(item, i);
			const bucket = index.get(k);
			const hit = bucket !== void 0 && bucket.at < bucket.cells.length ? bucket.cells[bucket.at++] : void 0;
			if (hit !== void 0) {
				hit.item = item;
				next[i] = hit;
			} else {
				const owner = scope();
				const rendered = untrack(() => owner.run(() => render(item, i)));
				const nodes = [...rendered.nodes];
				for (const n of nodes) host.insertBefore(n, anchor);
				next[i] = {
					key: k,
					item,
					rendered,
					nodes,
					owner
				};
			}
		}
		const alive = new Set(next);
		const dead = cells.filter((cell) => !alive.has(cell));
		let cursor = anchor;
		for (let idx = next.length - 1; idx >= 0; idx--) {
			const cell = next[idx];
			if (cell.nodes.length === 0) continue;
			for (let k = cell.nodes.length - 1; k >= 0; k--) {
				const n = cell.nodes[k];
				if (n.parentNode !== host) host.insertBefore(n, cursor);
				else if (n.nextSibling !== cursor) host.insertBefore(n, cursor);
				cursor = n;
			}
		}
		for (let i = 0; i < next.length; i++) {
			const cell = next[i];
			cell.rendered.update?.(cell.item, i);
		}
		cells = next;
		const rebuilt = /* @__PURE__ */ new Map();
		for (const cell of next) {
			const bucket = rebuilt.get(cell.key);
			if (bucket === void 0) rebuilt.set(cell.key, {
				cells: [cell],
				at: 0
			});
			else bucket.cells.push(cell);
		}
		index = rebuilt;
		for (const cell of dead) {
			for (const n of cell.nodes) if (n.parentNode === host) host.removeChild(n);
			cell.rendered.cleanup?.();
			cell.owner.dispose();
		}
		if (hadFocus !== null && doc !== null && doc.activeElement !== hadFocus && hadFocus.isConnected && typeof hadFocus.focus === "function") hadFocus.focus();
	};
	const listOwner = scope();
	listOwner.run(() => effect(() => {
		const v = items();
		if (v !== last) {
			last = v;
			sync(v ?? []);
		}
	}));
	const stop = () => {
		if (stopped) return;
		stopped = true;
		listOwner.dispose();
		for (const cell of cells) {
			for (const n of cell.nodes) if (n.parentNode !== null) n.parentNode.removeChild(n);
			cell.rendered.cleanup?.();
			cell.owner.dispose();
		}
		cells = [];
		index = /* @__PURE__ */ new Map();
		last = void 0;
	};
	try {
		own(stop);
	} catch {}
	return stop;
}
// ../../packages/runtime/src/runtime/core/style.ts
/** Custom properties pass through untouched (case is their name); written to `style` IDL, never the attribute. */
/** `{ backgroundColor: "red" }` → `"background-color:red;"`. */
function toStyleString(style) {
	let out = "";
	for (const key in style) {
		const value = style[key];
		if (value === null || value === void 0) continue;
		if (!key.startsWith("--")) {
			const dashed = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
			out += `${dashed}:${value};`;
			continue;
		}
		out += `${key}:${value};`;
	}
	return out;
}
// ../../packages/runtime/src/runtime/directives/spread.ts
/** Properties written through the IDL rather than as content attributes. */
var ASSIGNABLE = /* @__PURE__ */ new Set([
	"value",
	"checked",
	"selected",
	"tabIndex"
]);
/** DOM spellings lowercasing the bag key misses: `onDoubleClick` never arrives as `ondblclick`. */
var EVENT_ALIASES = { doubleclick: "dblclick" };
var accessorHits = /* @__PURE__ */ new WeakMap();
/**
* Whether the element declares the name as a writable property. A getter-only
* property (the DOM's `form`, say) stays on the attribute path: writing throws.
*/
var hasAccessor = (el, name) => {
	if (accessorHits.get(el)?.has(name)) return true;
	let target = el;
	while (target !== null) {
		const desc = Object.getOwnPropertyDescriptor(target, name);
		if (desc !== void 0) {
			if (typeof desc.set !== "function") return false;
			let hits = accessorHits.get(el);
			if (hits === void 0) accessorHits.set(el, hits = /* @__PURE__ */ new Set());
			hits.add(name);
			return true;
		}
		target = Object.getPrototypeOf(target);
	}
	return false;
};
/**
* One value onto the element: through its accessor when declared, else as an
* attribute. ARIA states render "true"/"false" explicitly — an empty-string
* `aria-selected` parses as unset, not true.
*/
function writeValue(el, name, value, viaAccessor) {
	if (viaAccessor) el[name] = value;
	else if (name.startsWith("aria-") && (value === true || value === false)) el.setAttribute(name, String(value));
	else if (value === void 0 || value === null || value === false) el.removeAttribute(name);
	else if (value === true) el.setAttribute(name, "");
	else el.setAttribute(name, String(value));
}
/**
* Reactive spread application from a live reader. Unlike
* `bindActionProps`, `on*` function values attach as event listeners.
*/
function bindSpread(el, read) {
	const last = Object.create(null);
	const attached = /* @__PURE__ */ new Map();
	const latest = signal({});
	const attachedActions = /* @__PURE__ */ new Set();
	const hostClass = el.getAttribute("class") ?? "";
	let ownsClass = false;
	effect(() => {
		const props = read();
		for (const name of Object.keys(last)) if (!(name in props) && !name.startsWith("on")) {
			delete last[name];
			if (name === "class" && ownsClass) {
				ownsClass = false;
				if (hostClass === "") el.removeAttribute("class");
				else el.setAttribute("class", hostClass);
			} else el.removeAttribute(name);
		}
		const seen = /* @__PURE__ */ new Set();
		for (const [name, value] of Object.entries(props)) {
			if (name.startsWith("on")) {
				if (typeof value !== "function" || name.length <= 2) continue;
				const key = name.slice(2).toLowerCase();
				const type = EVENT_ALIASES[key] ?? key;
				const listener = value;
				seen.add(type);
				if (attached.get(type) !== listener) {
					const prev = attached.get(type);
					if (prev !== void 0) el.removeEventListener(type, prev);
					el.addEventListener(type, listener);
					attached.set(type, listener);
				}
				continue;
			}
			if (name.startsWith("use:")) continue;
			if (isAriaIdrefAttribute(name)) continue;
			if (Object.is(value, last[name])) continue;
			last[name] = value;
			if (name === "class") {
				ownsClass = true;
				const incoming = typeof value === "string" ? value : "";
				const merged = hostClass === "" ? incoming : incoming === "" ? hostClass : classOf([hostClass, incoming]);
				if (merged === "") el.removeAttribute("class");
				else el.setAttribute("class", merged);
			} else if (name === "style") {
				if (typeof value === "string") el.setAttribute("style", value);
				else if (value !== null && typeof value === "object") el.setAttribute("style", toStyleString(value));
				else el.removeAttribute("style");
			} else writeValue(el, name, value, ASSIGNABLE.has(name) || hasAccessor(el, name));
		}
		for (const [type, fn] of attached) if (!seen.has(type)) {
			el.removeEventListener(type, fn);
			attached.delete(type);
		}
		syncAriaRefs(el, props, hostOfPart(el));
		latest(props);
		for (const name of Object.keys(props)) {
			if (!name.startsWith("use:") || name.length <= 4) continue;
			if (attachedActions.has(name)) continue;
			const action = ACTIONS[name.slice(4)];
			if (typeof action !== "function") continue;
			attachedActions.add(name);
			runInElement(el, () => untrack(() => runAction(el, action, () => {
				const entry = latest()[name];
				return typeof entry === "function" ? entry() : entry;
			})));
		}
	});
	return () => {};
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
var inset = (...args) => ({ clip: {
	kind: "inset",
	args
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
var cx = (...parts) => parts.filter((p) => typeof p === "string" && p.length > 0).join(" ");
/** One icon, one class: `ic-<name>-<style>-<size>`. */
function icon(name, opts = {}) {
	return `ic-${name}-${opts.style ?? "outline"}-${opts.size ?? "md"}`;
}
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
// ../../packages/primitives/src/primitives/details.primitive.ts
var chevronSize = div(mul(tokens.icon.md, 3), 8);
var fastTiming = {
	transitionDuration: tokens.motion.duration.fast,
	transitionTimingFunction: tokens.motion.easing.standard
};
var details = defineSlotPrimitive("details", { slots: {
	root: { base: {
		backgroundColor: tokens.color.surface_raised,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border,
		borderRadius: tokens.radius.surface,
		inlineSize: pct(100),
		minInlineSize: 0,
		nest: {
			"&[open] .details-content": {
				gridTemplateRows: [1],
				visibility: "visible"
			},
			summary: {
				display: "flex",
				textStyle: "label",
				flexWrap: "wrap",
				alignItems: "center",
				gap: tokens.spacing[2],
				padding: tokens.spacing[3],
				borderRadius: tokens.radius.surface,
				cursor: "pointer",
				...fastTiming,
				transitionProperty: "colors",
				listStyleType: "none",
				color: tokens.color.text
			},
			"summary:hover": { backgroundColor: tokens.color.surface_sunken },
			"&[open] > summary": {
				borderEndEndRadius: 0,
				borderEndStartRadius: 0
			},
			"summary::-webkit-details-marker": { display: "none" },
			"summary:focus-visible": {
				outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
				outlineOffset: tokens.focus.offset
			},
			"summary::after": {
				content: text(""),
				display: "block",
				...fastTiming,
				borderColor: tokens.color.text_muted,
				flex: "none",
				marginInlineStart: "auto",
				width: chevronSize,
				height: chevronSize,
				borderInlineEnd: side(tokens.border.width, "solid"),
				borderBlockEnd: side(tokens.border.width, "solid"),
				rotate: -45,
				transitionProperty: ["rotate", "border-color"]
			},
			"summary:hover::after": { borderColor: tokens.color.text },
			"&[open] > summary::after": { rotate: 45 }
		}
	} },
	content: { base: {
		display: "grid",
		gridTemplateRows: [0],
		visibility: "hidden",
		transitionProperty: ["grid-template-rows", "visibility"],
		transitionDuration: tokens.motion.duration.slow,
		transitionTimingFunction: tokens.motion.easing.standard
	} },
	inner: { base: {
		overflow: "hidden",
		minHeight: 0,
		paddingInline: tokens.spacing[3],
		paddingBlockStart: tokens.spacing[2],
		paddingBlockEnd: tokens.spacing[3],
		overflowWrap: "anywhere",
		nest: {
			"& > details": { marginBlockEnd: tokens.spacing[2] },
			"& > details:last-child": { marginBlockEnd: tokens.spacing[3] }
		}
	} }
} });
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
var dialog$1 = defineSlotPrimitive("dialog", { slots: {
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
// ../../packages/primitives/src/primitives/hide.primitive.ts
var hide = definePrimitive("hide", {
	base: {
		position: "absolute",
		overflow: "hidden",
		whiteSpace: "nowrap",
		clipPath: inset(pct(50)),
		width: tokens.border.width,
		height: tokens.border.width,
		transitionProperty: "none",
		nest: { "&:focus": {
			position: "static",
			overflow: "visible",
			width: "auto",
			height: "auto",
			clipPath: "none"
		} }
	},
	states: { focusVisible: {
		outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
		outlineOffset: tokens.focus.offset
	} }
});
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
// ../../packages/primitives/src/primitives/meter.primitive.ts
var webkitValue = { WebkitAppearance: "none" };
var mozBar = {
	borderRadius: tokens.radius.full,
	MozAppearance: "none"
};
var meter = definePrimitive("meter", {
	base: {
		display: "block",
		width: "full",
		height: tokens.spacing[2],
		textStyle: "label",
		backgroundColor: tokens.color.field,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border,
		borderRadius: tokens.radius.full,
		overflow: "hidden",
		WebkitAppearance: "none",
		MozAppearance: "none",
		appearance: "none",
		backgroundImage: "none",
		nest: {
			"&::-webkit-meter-bar": {
				backgroundColor: "transparent",
				borderWidth: 0,
				borderRadius: tokens.radius.none,
				height: "full"
			},
			"&::-webkit-meter-optimum-value": {
				backgroundColor: tokens.color.semantic.success,
				...webkitValue
			},
			"&::-webkit-meter-suboptimum-value": {
				backgroundColor: tokens.color.semantic.warning,
				...webkitValue
			},
			"&::-webkit-meter-even-less-good-value": {
				backgroundColor: tokens.color.semantic.error,
				...webkitValue
			},
			"&::-moz-meter-bar": {
				backgroundColor: tokens.color.semantic.success,
				...mozBar
			},
			"&:-moz-meter-sub-optimum::-moz-meter-bar": {
				backgroundColor: tokens.color.semantic.warning,
				...mozBar
			},
			"&:-moz-meter-sub-sub-optimum::-moz-meter-bar": {
				backgroundColor: tokens.color.semantic.error,
				...mozBar
			}
		}
	},
	variants: { size: {
		sm: { height: tokens.spacing[1] },
		md: { height: tokens.spacing[2] },
		lg: { height: tokens.spacing[3] }
	} }
});
// ../../packages/primitives/src/primitives/panel.primitive.ts
var panel = defineSlotPrimitive("panel", { slots: {
	root: { base: {
		display: "block",
		width: "full",
		minWidth: 0,
		backgroundColor: tokens.color.surface_raised,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border,
		borderRadius: tokens.radius.surface,
		boxShadow: tokens.shadow.lg,
		padding: tokens.spacing[2],
		backdropFilter: blur(tokens.surface.blur),
		WebkitBackdropFilter: blur(tokens.surface.blur),
		nest: {
			"&[popover]:not(:popover-open)": { display: "none" },
			"[data-highlighted]:not([data-disabled]), [data-selected]:not([data-disabled]):not([aria-selected=\"true\"])": { backgroundColor: tokens.color.surface },
			hr: { marginBlock: tokens.spacing[1] },
			"[aria-selected=\"true\"]": {
				backgroundColor: tokens.color.surface_sunken,
				fontWeight: tokens.font.style.body_emphasized.weight
			},
			"[data-disabled]": {
				color: tokens.color.text_muted,
				cursor: "not-allowed"
			},
			"[role=\"option\"]": {
				minWidth: 0,
				overflowWrap: "anywhere",
				paddingBlock: tokens.spacing[1],
				paddingInline: tokens.spacing[2],
				borderRadius: tokens.radius.sm
			}
		}
	} },
	list: { base: {
		display: "flex",
		flexDirection: "column",
		gap: tokens.spacing[1],
		minWidth: 0
	} }
} });
// ../../packages/primitives/src/primitives/radio.primitive.ts
var dot = div(sub(tokens.spacing[5], mul(tokens.border.width, 2)), 2);
var smDot = div(sub(tokens.spacing[4], mul(tokens.border.width, 2)), 2);
var lgDot = div(sub(tokens.spacing[6], mul(tokens.border.width, 2)), 2);
var radio = definePrimitive("radio", {
	base: {
		display: "inline-block",
		position: "relative",
		cursor: "pointer",
		minHeight: 0,
		padding: tokens.spacing[0],
		backgroundColor: tokens.color.field,
		borderWidth: tokens.border.width,
		borderStyle: "solid",
		borderColor: tokens.color.border_strong,
		transitionDuration: tokens.motion.duration.fast,
		transitionTimingFunction: tokens.motion.easing.standard,
		appearance: "none",
		verticalAlign: "middle",
		flex: "none",
		width: tokens.spacing[5],
		height: tokens.spacing[5],
		borderRadius: pct(50),
		transitionProperty: ["background-color", "border-color"],
		nest: {
			"&::after": {
				position: "absolute",
				margin: "auto",
				top: tokens.spacing[0],
				right: tokens.spacing[0],
				bottom: tokens.spacing[0],
				left: tokens.spacing[0],
				backgroundColor: tokens.color.primary,
				transitionDuration: tokens.motion.duration.fast,
				transitionTimingFunction: tokens.motion.easing.standard,
				content: text(""),
				borderRadius: pct(50),
				width: dot,
				height: dot,
				scale: 0,
				transitionProperty: ["scale"]
			},
			"&:checked::after": { scale: 1 },
			"&:is(:disabled, [aria-disabled=\"true\"])::after": { backgroundColor: "currentColor" }
		}
	},
	variants: { size: {
		sm: {
			width: tokens.spacing[4],
			height: tokens.spacing[4],
			nest: { "&::after": {
				width: smDot,
				height: smDot
			} }
		},
		md: {
			width: tokens.spacing[5],
			height: tokens.spacing[5],
			nest: { "&::after": {
				width: dot,
				height: dot
			} }
		},
		lg: {
			width: tokens.spacing[6],
			height: tokens.spacing[6],
			nest: { "&::after": {
				width: lgDot,
				height: lgDot
			} }
		}
	} },
	states: {
		checked: { borderColor: tokens.color.primary },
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
// ../../packages/primitives/src/primitives/switch.primitive.ts
var thumb = sub(sub(tokens.spacing[5], mul(tokens.border.width, 2)), div(tokens.spacing[5], 8));
var smThumb = sub(sub(tokens.spacing[4], mul(tokens.border.width, 2)), div(tokens.spacing[4], 8));
var lgThumb = sub(sub(tokens.spacing[6], mul(tokens.border.width, 2)), div(tokens.spacing[6], 8));
var switchInput = definePrimitive("switch", {
	base: {
		backgroundColor: tokens.color.surface_raised,
		appearance: "none",
		display: "inline-grid",
		gridTemplateColumns: [
			0,
			1,
			1
		],
		position: "relative",
		cursor: "pointer",
		verticalAlign: "middle",
		userSelect: "none",
		justifyItems: "center",
		alignItems: "center",
		padding: 0,
		minHeight: 0,
		width: sub(mul(tokens.spacing[5], 2), mul(tokens.border.width, 2)),
		height: tokens.spacing[5],
		border: side(tokens.border.width, "solid", tokens.color.border_control),
		borderRadius: tokens.switch.radius,
		boxShadow: tokens.switch.shadow,
		transitionProperty: [
			"grid-template-columns",
			"background-color",
			"border-color"
		],
		transitionDuration: tokens.motion.duration.fast,
		transitionTimingFunction: tokens.motion.easing.standard,
		nest: {
			"&::before": {
				backgroundColor: tokens.color.text,
				borderRadius: tokens.switch.thumb_radius,
				content: text(""),
				gridColumn: 2,
				gridRow: 1,
				display: "block",
				alignSelf: "center",
				height: thumb,
				width: thumb,
				opacity: tokens.opacity[50],
				transitionProperty: ["background-color"],
				transitionDuration: tokens.motion.duration.fast,
				transitionTimingFunction: tokens.motion.easing.standard
			},
			"&:checked::before": {
				backgroundColor: tokens.color.on_primary,
				opacity: tokens.opacity[100]
			},
			"&:is(:disabled, [aria-disabled=\"true\"])::before": { backgroundColor: "currentColor" }
		}
	},
	variants: { size: {
		sm: {
			width: sub(mul(tokens.spacing[4], 2), mul(tokens.border.width, 2)),
			height: tokens.spacing[4],
			nest: { "&::before": {
				width: smThumb,
				height: smThumb
			} }
		},
		md: {
			width: sub(mul(tokens.spacing[5], 2), mul(tokens.border.width, 2)),
			height: tokens.spacing[5],
			nest: { "&::before": {
				width: thumb,
				height: thumb
			} }
		},
		lg: {
			width: sub(mul(tokens.spacing[6], 2), mul(tokens.border.width, 2)),
			height: tokens.spacing[6],
			nest: { "&::before": {
				width: lgThumb,
				height: lgThumb
			} }
		}
	} },
	states: {
		checked: {
			backgroundColor: tokens.color.primary,
			color: tokens.color.on_primary,
			borderColor: tokens.switch.checked_border,
			gridTemplateColumns: [
				1,
				1,
				0
			]
		},
		indeterminate: { gridTemplateColumns: [
			.5,
			1,
			.5
		] },
		focusVisible: {
			borderColor: tokens.color.focus_ring,
			outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
			outlineOffset: tokens.focus.offset
		},
		disabled: {
			cursor: "not-allowed",
			backgroundColor: tokens.color.disabled,
			color: tokens.color.on_disabled,
			borderColor: tokens.color.on_disabled,
			boxShadow: "none"
		}
	}
});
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
// ../../packages/runtime/src/dialog/dialog.machine.ts
var SCOPE = "dialog";
function panelOf(el) {
	return el.querySelector("dialog");
}
var instanceCounter = 0;
function attachDialog(el) {
	let wired = null;
	const resolvePanel = () => {
		const panel = panelOf(el);
		if (panel !== null && wired !== panel) {
			wired = panel;
			panel.addEventListener("close", () => updateOpen(false));
			panel.addEventListener("click", (event) => {
				if (event.target === panel) hide();
			});
		}
		return panel;
	};
	const readOpen = () => resolvePanel()?.open ?? false;
	const openState = signal(readOpen());
	let reported;
	const emit = (open) => {
		el.dispatchEvent(new CustomEvent("open-change", {
			detail: { open },
			bubbles: true
		}));
	};
	const updateOpen = (next) => {
		openState(next);
		if (reported === next) return;
		reported = next;
		emit(next);
	};
	const isOpen = () => openState();
	function show() {
		const panel = resolvePanel();
		if (panel === null || panel.open) return;
		try {
			panel.showModal();
		} catch {
			if (!panel.open) panel.show();
		}
		updateOpen(true);
	}
	function hide() {
		const panel = resolvePanel();
		if (panel === null || !panel.open) return;
		panel.close();
		updateOpen(false);
	}
	const instance = el.id !== "" ? el.id : `${SCOPE}-${++instanceCounter}`;
	const triggerId = `${instance}:trigger`;
	const panelId = `${instance}:panel`;
	const titleId = `${instance}:title`;
	const trigger = (style) => {
		const open = isOpen();
		return attachPartClass({
			id: triggerId,
			"data-scope": SCOPE,
			"data-part": "trigger",
			"aria-haspopup": "dialog",
			"aria-controls": panelId,
			get ["aria-expanded"]() {
				return isOpen();
			},
			"data-state": open ? "open" : "closed",
			onClick: show
		}, resolvePartStyle(style, {
			open,
			closed: !open
		}));
	};
	const content = (style) => {
		const open = isOpen();
		return attachPartClass({
			id: panelId,
			"data-scope": SCOPE,
			"data-part": "content",
			"aria-modal": "true",
			"aria-labelledby": titleId,
			"data-state": open ? "open" : "closed"
		}, resolvePartStyle(style, {
			open,
			closed: !open
		}));
	};
	const title = (style) => {
		const open = isOpen();
		return attachPartClass({
			id: titleId,
			"data-scope": SCOPE,
			"data-part": "title",
			"data-state": open ? "open" : "closed"
		}, resolvePartStyle(style, {
			open,
			closed: !open
		}));
	};
	const close = (style) => {
		const open = isOpen();
		return attachPartClass({
			type: "button",
			"data-scope": SCOPE,
			"data-part": "close",
			"aria-label": "Close",
			"data-state": open ? "open" : "closed",
			onClick: hide
		}, resolvePartStyle(style, {
			open,
			closed: !open
		}));
	};
	return {
		get open() {
			return isOpen();
		},
		show,
		hide,
		Trigger: trigger,
		Content: content,
		Title: title,
		Close: close
	};
}
var dialog = defineComponent({
	name: SCOPE,
	attach: {
		attach: attachDialog,
		parts: [
			"trigger",
			"content",
			"title",
			"close"
		],
		readers: ["open"],
		methods: ["show", "hide"],
		commands: ["show", "hide"]
	},
	parts: {},
	commands: {},
	events: { "open-change": {
		prop: "onOpenChange",
		watch: () => [],
		detail: () => ({ open: false })
	} }
});
// ../../packages/runtime/src/select/select.state.ts
var parseKeys = (raw) => {
	if (Array.isArray(raw)) return raw.filter((v) => typeof v === "string");
	if (typeof raw !== "string") return [];
	const trimmed = raw.trim();
	if (trimmed === "") return [];
	return trimmed.split(",").map((s) => s.trim()).filter((s) => s.length > 0);
};
var nullableProp = (raw) => typeof raw === "string" && raw.length > 0 ? raw : null;
var rowsOf$1 = (raw) => {
	const rows = [];
	if (typeof raw === "string") {
		const keys = parseKeys(raw);
		for (const k of keys) rows.push({
			value: k,
			label: k
		});
		return rows;
	}
	const arr = Array.isArray(raw) ? raw : [];
	for (const entry of arr) {
		if (typeof entry !== "object" || entry === null) continue;
		const record = entry;
		const value = record["value"];
		if (typeof value !== "string" || value.length === 0) continue;
		const label = record["label"];
		const disabled = record["disabled"];
		rows.push({
			...record,
			value,
			label: typeof label === "string" ? label : value,
			disabled: disabled === true
		});
	}
	return rows;
};
function initial(args, authored = () => false) {
	const written = (field) => authored(field) || authored(defaultTwin(field)) || args[defaultTwin(field)] !== void 0;
	const rows = rowsOf$1(args.items);
	const multiple = args.multiple === true;
	const closeOnSelect = written("closeOnSelect") ? args.closeOnSelect === true : !multiple;
	const loopFocus = args.loopFocus === true;
	return {
		value: parseKeys(args.value),
		highlightedValue: written("highlightedValue") ? nullableProp(args.highlightedValue) : null,
		items: rows,
		order: rows.map((row) => row.value),
		labels: Object.fromEntries(rows.map((row) => [row.value, row.label])),
		multiple,
		closeOnSelect,
		loopFocus,
		disabled: args.disabled === true,
		readOnly: args.readOnly === true,
		required: args.required === true,
		invalid: authored("invalid") ? args.invalid === true : void 0,
		dir: typeof args.dir === "string" && args.dir.length > 0 ? args.dir : "ltr",
		placement: args.placement,
		name: typeof args.name === "string" && args.name.length > 0 ? args.name : void 0,
		form: typeof args.form === "string" && args.form.length > 0 ? args.form : void 0,
		clearTriggerLabel: typeof args.clearTriggerLabel === "string" && args.clearTriggerLabel.length > 0 ? args.clearTriggerLabel : void 0
	};
}
var selectLabel = (ctx) => {
	if (ctx.value.length === 0) return "";
	if (!ctx.multiple) return ctx.labels[ctx.value[0]] ?? "";
	return ctx.value.map((value) => ctx.labels[value] ?? value).join(", ");
};
// ../../packages/runtime/src/select/select.transitions.ts
var setHighlighted = (ctx, event) => {
	if (event.type === "HIGHLIGHTED_VALUE.SET") return { highlightedValue: event.highlightedValue };
	if (event.type === "ITEM.POINTER_MOVE") return { highlightedValue: event.value };
	return { highlightedValue: ctx.highlightedValue };
};
var clearHighlighted = () => ({ highlightedValue: null });
var clearValue = () => ({ value: [] });
var selectClicked = (ctx, event) => {
	if (ctx.multiple) return { value: ctx.value.includes(event.value) ? ctx.value.filter((value) => value !== event.value) : [...ctx.value, event.value] };
	return { value: [event.value] };
};
var highlightFirstOrSelected = (ctx) => {
	const selected = ctx.value.find((value) => ctx.order.includes(value));
	if (selected !== void 0) return { highlightedValue: selected };
	return { highlightedValue: ctx.order[0] ?? null };
};
var highlightFirst = (ctx) => ({ highlightedValue: ctx.order[0] ?? null });
var highlightLast = (ctx) => ({ highlightedValue: ctx.order[ctx.order.length - 1] ?? null });
var single = (ctx) => !ctx.multiple;
var restoreFocus = (_ctx, event) => {
	if (event.type === "CONTROLLED.CLOSE" || event.type === "LAYER.INTERACT_OUTSIDE") return event.restoreFocus !== false;
	return true;
};
// ../../packages/runtime/src/select/select.fsm.ts
function selectMachine(args = {}, authored = () => false) {
	return createMachine({
		id: "select",
		initial: "idle",
		fields: {
			value: { event: "VALUE.SET" },
			items: { parse: rowsOf$1 },
			highlightedValue: { event: "HIGHLIGHTED_VALUE.SET" },
			closeOnSelect: {},
			disabled: {},
			readOnly: {},
			required: {},
			invalid: {},
			dir: {},
			placement: {},
			name: {},
			form: {},
			clearTriggerLabel: {},
			multiple: {},
			loopFocus: {}
		},
		context: initial(args, authored),
		on: {
			"SELECTED_ITEMS.SYNC": { assign: (ctx) => {
				const value = ctx.value.filter((candidate) => ctx.order.includes(candidate));
				const highlighted = (() => {
					if (ctx.highlightedValue !== null && ctx.order.includes(ctx.highlightedValue)) return ctx.highlightedValue;
					return value[0] ?? null;
				})();
				const sameSelection = value.length === ctx.value.length;
				const sameHighlight = highlighted === ctx.highlightedValue;
				if (sameSelection && sameHighlight) return {};
				return {
					value,
					highlightedValue: highlighted
				};
			} },
			"HIGHLIGHTED_VALUE.SET": { assign: setHighlighted },
			"HIGHLIGHTED_VALUE.CLEAR": { assign: clearHighlighted },
			"ITEM.SELECT": { assign: (ctx, event) => {
				if (ctx.multiple) return { value: ctx.value.includes(event.value) ? ctx.value.filter((value) => value !== event.value) : [...ctx.value, event.value] };
				return { value: [event.value] };
			} },
			"ITEM.CLEAR": { assign: clearValue },
			"VALUE.SET": { assign: (_ctx, event) => {
				const raw = event.value;
				return { value: typeof raw === "string" ? [raw] : [...raw] };
			} },
			"VALUE.CLEAR": { assign: clearValue },
			"CLEAR.CLICK": { assign: () => ({
				value: [],
				highlightedValue: null
			}) }
		},
		states: {
			idle: { on: {
				"TRIGGER.FOCUS": { target: "focused" },
				TOGGLE: {
					target: "open",
					assign: highlightFirstOrSelected
				},
				"TRIGGER.CLICK": {
					target: "open",
					assign: highlightFirstOrSelected
				},
				OPEN: {
					target: "open",
					assign: highlightFirstOrSelected
				},
				"CONTROLLED.OPEN": {
					target: "open",
					assign: highlightFirstOrSelected
				}
			} },
			focused: { on: {
				"TRIGGER.BLUR": { target: "idle" },
				"TRIGGER.CLICK": {
					target: "open",
					assign: highlightFirstOrSelected
				},
				TOGGLE: {
					target: "open",
					assign: highlightFirstOrSelected
				},
				OPEN: {
					target: "open",
					assign: highlightFirstOrSelected
				},
				"CONTROLLED.OPEN": {
					target: "open",
					assign: highlightFirstOrSelected
				},
				"TRIGGER.ARROW_DOWN": [{
					target: "open",
					assign: highlightFirst
				}],
				"TRIGGER.ARROW_UP": [{
					target: "open",
					assign: highlightLast
				}],
				"TRIGGER.ENTER": [{
					target: "open",
					assign: highlightFirst
				}],
				"TRIGGER.ARROW_RIGHT": [{
					cond: single,
					assign: (ctx) => {
						const at = ctx.value.length === 0 ? -1 : ctx.order.indexOf(ctx.value[0]);
						const next = ctx.order[at + 1];
						return next === void 0 ? {} : { value: [next] };
					}
				}],
				"TRIGGER.ARROW_LEFT": [{
					cond: single,
					assign: (ctx) => {
						const at = ctx.value.length === 0 ? ctx.order.length : ctx.order.indexOf(ctx.value[0]);
						const previous = ctx.order[at - 1];
						return previous === void 0 ? {} : { value: [previous] };
					}
				}],
				"TRIGGER.HOME": [{
					cond: single,
					assign: (ctx) => ({ value: ctx.order.length === 0 ? ctx.value : [ctx.order[0]] })
				}],
				"TRIGGER.END": [{
					cond: single,
					assign: (ctx) => ({ value: ctx.order.length === 0 ? ctx.value : [ctx.order[ctx.order.length - 1]] })
				}],
				"TRIGGER.TYPEAHEAD": [{
					cond: single,
					assign: (ctx, event) => {
						const value = ctx.order.find((candidate) => (ctx.labels[candidate] ?? candidate).toLowerCase().startsWith(event.value.toLowerCase()));
						return value === void 0 ? {} : { value: [value] };
					}
				}]
			} },
			open: { on: {
				"TRIGGER.CLICK": {
					target: "focused",
					assign: clearHighlighted
				},
				"ITEM.CLICK": [{
					cond: (ctx) => ctx.closeOnSelect,
					target: "focused",
					assign: [selectClicked, clearHighlighted]
				}, { assign: selectClicked }],
				CLOSE: [{
					target: "idle",
					assign: clearHighlighted
				}],
				TOGGLE: [{
					target: "idle",
					assign: clearHighlighted
				}],
				"CONTROLLED.CLOSE": [{
					cond: restoreFocus,
					target: "focused",
					assign: clearHighlighted
				}, {
					target: "idle",
					assign: clearHighlighted
				}],
				"LAYER.ESCAPE": [{
					target: "focused",
					assign: clearHighlighted
				}],
				"LAYER.INTERACT_OUTSIDE": [{
					cond: restoreFocus,
					target: "focused",
					assign: clearHighlighted
				}, {
					target: "idle",
					assign: clearHighlighted
				}],
				"CONTENT.HOME": { assign: highlightFirst },
				"CONTENT.END": { assign: highlightLast },
				"CONTENT.ARROW_DOWN": { assign: (ctx) => {
					const at = ctx.highlightedValue !== null && ctx.order.includes(ctx.highlightedValue) ? ctx.order.indexOf(ctx.highlightedValue) : -1;
					if (at === -1) return { highlightedValue: ctx.order[0] ?? null };
					const next = ctx.order[at + 1];
					if (next === void 0) return ctx.loopFocus ? { highlightedValue: ctx.order[0] ?? null } : {};
					return { highlightedValue: next };
				} },
				"CONTENT.ARROW_UP": { assign: (ctx) => {
					const at = ctx.highlightedValue !== null && ctx.order.includes(ctx.highlightedValue) ? ctx.order.indexOf(ctx.highlightedValue) : -1;
					if (at === -1) return { highlightedValue: ctx.order[ctx.order.length - 1] ?? null };
					const previous = ctx.order[at - 1];
					if (previous === void 0) return ctx.loopFocus ? { highlightedValue: ctx.order[ctx.order.length - 1] ?? null } : {};
					return { highlightedValue: previous };
				} },
				"CONTENT.TYPEAHEAD": { assign: (ctx, event) => {
					const value = ctx.order.find((candidate) => (ctx.labels[candidate] ?? candidate).toLowerCase().startsWith(event.value.toLowerCase()));
					return value === void 0 ? {} : { highlightedValue: value };
				} },
				"ITEM.POINTER_MOVE": { assign: setHighlighted },
				"ITEM.POINTER_LEAVE": { assign: clearHighlighted }
			} }
		}
	});
}
// ../../packages/runtime/src/select/select.machine.ts
var sameKeys = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);
/** Why the panel opened or closed: the prop channel carries no `src`, so
* the event that produced the move names the reason. */
var OPEN_REASON = {
	"TRIGGER.CLICK": "trigger-click",
	"TRIGGER.ENTER": "trigger-enter",
	"TRIGGER.ARROW_DOWN": "arrow-key",
	"TRIGGER.ARROW_UP": "arrow-key",
	OPEN: "script",
	CLOSE: "script",
	"ITEM.CLICK": "item-select",
	"LAYER.ESCAPE": "escape-key",
	"LAYER.INTERACT_OUTSIDE": "interact-outside"
};
var rowsOf = (parsed) => {
	const raw = parsed["items"];
	const arr = Array.isArray(raw) ? raw : [];
	const rows = [];
	for (const entry of arr) {
		if (typeof entry !== "object" || entry === null) continue;
		const record = entry;
		const value = record["value"];
		if (typeof value !== "string" || value.length === 0) continue;
		const label = record["label"];
		const disabled = record["disabled"];
		rows.push({
			...record,
			value,
			label: typeof label === "string" ? label : value,
			disabled: disabled === true
		});
	}
	return rows;
};
var rowsEqual = (a, b) => {
	if (a.value !== b.value || a.label !== b.label || (a.disabled ?? false) !== (b.disabled ?? false)) return false;
	let seen = 0;
	for (const key in a) {
		if (!Object.hasOwn(a, key)) continue;
		seen += 1;
		if (!Object.hasOwn(b, key) || !Object.is(a[key], b[key])) return false;
	}
	let total = 0;
	for (const key in b) if (Object.hasOwn(b, key)) total += 1;
	return seen === total;
};
/** The only thing `dir` changes is the arrow mapping. */
var resolveKey = (event, dir) => {
	if (dir !== "rtl") return event.key;
	if (event.key === "ArrowLeft") return "ArrowRight";
	if (event.key === "ArrowRight") return "ArrowLeft";
	return event.key;
};
var rowHandlersByBridge = /* @__PURE__ */ new WeakMap();
var rowHandlers = (scope, row) => {
	let byRow = rowHandlersByBridge.get(scope.send);
	if (byRow === void 0) {
		byRow = /* @__PURE__ */ new WeakMap();
		rowHandlersByBridge.set(scope.send, byRow);
	}
	const hit = byRow.get(row);
	if (hit !== void 0) return hit;
	const made = {
		onPointerMove: () => {
			if (row.disabled === true) return;
			scope.send({
				type: "ITEM.POINTER_MOVE",
				value: row.value
			});
		},
		onPointerLeave: () => {
			scope.send({ type: "ITEM.POINTER_LEAVE" });
		},
		onClick: () => {
			if (row.disabled === true) return;
			scope.send({
				type: "ITEM.CLICK",
				value: row.value
			});
		}
	};
	byRow.set(row, made);
	return made;
};
var itemStateFrom = (context, row) => ({
	selected: context.value.includes(row.value),
	highlighted: context.highlightedValue === row.value,
	disabled: row.disabled === true
});
var itemStateOf = (scope, row) => itemStateFrom(scope.context, row);
var onTriggerKeydown = (scope, event) => {
	if (isComposing(event) || event.defaultPrevented) return;
	if (scope.context.disabled === true || scope.context.readOnly === true) return;
	const dir = scope.context.dir;
	const key = resolveKey(event, typeof dir === "string" ? dir : "ltr");
	const open = scope.state === "open";
	switch (key) {
		case "ArrowDown":
			event.preventDefault();
			scope.send({ type: "TRIGGER.ARROW_DOWN" });
			break;
		case "ArrowUp":
			event.preventDefault();
			scope.send({ type: "TRIGGER.ARROW_UP" });
			break;
		case "ArrowLeft":
			if (open) return;
			event.preventDefault();
			scope.send({ type: "TRIGGER.ARROW_LEFT" });
			break;
		case "ArrowRight":
			if (open) return;
			event.preventDefault();
			scope.send({ type: "TRIGGER.ARROW_RIGHT" });
			break;
		case "Home":
			if (open) return;
			event.preventDefault();
			scope.send({ type: "TRIGGER.HOME" });
			break;
		case "End":
			if (open) return;
			event.preventDefault();
			scope.send({ type: "TRIGGER.END" });
			break;
		case "Enter":
			event.preventDefault();
			scope.send({ type: "TRIGGER.ENTER" });
			break;
		default: if (key.length === 1 && /\S/.test(key)) scope.send({
			type: "TRIGGER.TYPEAHEAD",
			value: key
		});
	}
};
var onContentKeydown = (scope, event) => {
	if (isComposing(event) || event.defaultPrevented) return;
	if (scope.context.disabled === true || scope.context.readOnly === true) return;
	const dir = scope.context.dir;
	const key = resolveKey(event, typeof dir === "string" ? dir : "ltr");
	switch (key) {
		case "ArrowDown":
			event.preventDefault();
			scope.send({ type: "CONTENT.ARROW_DOWN" });
			break;
		case "ArrowUp":
			event.preventDefault();
			scope.send({ type: "CONTENT.ARROW_UP" });
			break;
		case "Home":
			event.preventDefault();
			scope.send({ type: "CONTENT.HOME" });
			break;
		case "End":
			event.preventDefault();
			scope.send({ type: "CONTENT.END" });
			break;
		case "Enter": {
			event.preventDefault();
			const picked = scope.context.highlightedValue;
			if (picked !== null) scope.send({
				type: "ITEM.CLICK",
				value: picked
			});
			break;
		}
		default: if (key.length === 1 && /\S/.test(key)) scope.send({
			type: "CONTENT.TYPEAHEAD",
			value: key
		});
	}
};
var select = defineComponent({
	name: "select",
	elementProps: {
		clearTriggerLabel: coerceAttrValue,
		closeOnSelect: attrParsers.bool,
		defaultCloseOnSelect: attrParsers.bool,
		dir: coerceAttrValue,
		disabled: attrParsers.bool,
		form: coerceAttrValue,
		highlightedValue: coerceAttrValue,
		invalid: attrParsers.bool,
		items: attrParsers["object[]"],
		loopFocus: attrParsers.bool,
		multiple: attrParsers.bool,
		name: coerceAttrValue,
		placement: coerceAttrValue,
		readOnly: attrParsers.bool,
		required: attrParsers.bool,
		value: coerceAttrValue
	},
	machine: (args, authored) => selectMachine(args, authored),
	start: (props, authored) => {
		if (authored("open")) return props["open"] === true ? "open" : "idle";
		return props["defaultOpen"] === true ? "open" : "idle";
	},
	settled: ({ before, after, focus }) => {
		if (before.state === "open" && after.state === "focused") focus("trigger");
	},
	reconcile: ({ context, parsed, send }) => {
		const ctx = context;
		const nextItems = rowsOf(parsed);
		const itemsChanged = nextItems.length !== ctx.items.length || nextItems.some((row, index) => {
			const current = ctx.items[index];
			return current === void 0 || !rowsEqual(current, row);
		});
		let moved = itemsChanged;
		if (itemsChanged) ctx.items = nextItems;
		const order = nextItems.map((row) => row.value);
		const orderChanged = !sameKeys(ctx.order, order);
		if (orderChanged) {
			ctx.order = order;
			ctx.labels = Object.fromEntries(nextItems.map((row) => [row.value, row.label]));
			send({ type: "SELECTED_ITEMS.SYNC" });
		}
		return moved || orderChanged;
	},
	parts: {
		root: {
			variants: (scope) => ({
				closed: scope.state !== "open",
				open: scope.state === "open",
				focused: scope.state !== "idle",
				readonly: scope.context.readOnly === true,
				invalid: scope.context.invalid === true,
				disabled: scope.context.disabled === true
			}),
			attrs: (scope) => {
				const open = scope.state === "open";
				return {
					dir: scope.context.dir,
					"data-state": open ? "open" : "closed",
					"data-disabled": scope.attr(scope.context.disabled === true),
					"data-placeholder": scope.attr(scope.context.value.length === 0)
				};
			}
		},
		label: {
			variants: (scope) => ({ disabled: scope.context.disabled === true }),
			attrs: (scope) => ({
				dir: scope.context.dir,
				for: scope.id("trigger"),
				"data-state": scope.state === "open" ? "open" : "closed",
				"data-disabled": scope.attr(scope.context.disabled === true)
			})
		},
		control: { attrs: (scope) => ({
			dir: scope.context.dir,
			"data-state": scope.state === "open" ? "open" : "closed",
			"data-disabled": scope.attr(scope.context.disabled === true)
		}) },
		trigger: {
			variants: (scope) => ({
				closed: scope.state !== "open",
				open: scope.state === "open",
				focused: scope.state !== "idle",
				invalid: scope.context.invalid === true,
				disabled: scope.context.disabled === true
			}),
			attrs: (scope) => {
				const open = scope.state === "open";
				return {
					type: "button",
					dir: scope.context.dir,
					role: "combobox",
					...disclosureTrigger(scope, {
						expanded: open,
						hasPopup: "listbox",
						controls: { part: "content" }
					}),
					...ariaLabelledBy(scope, { parts: [{ part: "label" }, { part: "valueText" }] }),
					...ariaRequired(ariaFlag(scope.context.required)),
					...ariaInvalid(ariaFlag(scope.context.invalid)),
					disabled: scope.context.disabled || scope.context.readOnly,
					"data-state": open ? "open" : "closed",
					"data-disabled": scope.attr(scope.context.disabled === true),
					"aria-owns": scope.id("list"),
					onFocus: () => scope.send({ type: "TRIGGER.FOCUS" }),
					onBlur: () => scope.send({ type: "TRIGGER.BLUR" }),
					onClick: () => scope.send({ type: "TRIGGER.CLICK" }),
					onKeyDown: (event) => onTriggerKeydown(scope, event)
				};
			}
		},
		triggerIndicator: {
			variants: (scope) => ({
				closed: scope.state !== "open",
				open: scope.state === "open",
				disabled: scope.context.disabled === true
			}),
			attrs: (scope) => ({
				...ariaHidden(true),
				"data-state": scope.state === "open" ? "open" : "closed",
				"data-disabled": scope.attr(scope.context.disabled === true)
			})
		},
		clearTrigger: {
			variants: (scope) => ({
				visible: scope.context.value.length > 0,
				hidden: scope.context.value.length === 0,
				disabled: scope.context.disabled || scope.context.readOnly
			}),
			attrs: (scope) => {
				const has = scope.context.value.length > 0;
				return {
					type: "button",
					"aria-label": scope.context.clearTriggerLabel ?? "Clear selection",
					disabled: scope.context.disabled || scope.context.readOnly,
					hidden: !has,
					"data-state": has ? "visible" : "hidden",
					onClick: (event) => {
						event.stopPropagation();
						scope.send({ type: "CLEAR.CLICK" });
						focuser(scope.id)("trigger");
					}
				};
			}
		},
		valueText: {
			id: "value-text",
			variants: (scope) => ({
				placeholder: scope.context.value.length === 0,
				disabled: scope.context.disabled === true,
				invalid: scope.context.invalid === true
			})
		},
		positioner: {
			variants: (scope) => ({
				closed: scope.state !== "open",
				open: scope.state === "open"
			}),
			attrs: (scope) => {
				const open = scope.state === "open";
				return {
					dir: scope.context.dir,
					"data-state": open ? "open" : "closed",
					hidden: !open,
					"data-placement": scope.context.placement
				};
			}
		},
		content: { attrs: (scope) => {
			const ctx = scope.context;
			const open = scope.state === "open";
			return {
				dir: scope.context.dir,
				role: "listbox",
				...listSurface(scope, {
					labelledBy: { part: "label" },
					activeDescendant: ctx.highlightedValue === null ? void 0 : {
						part: "item",
						slot: ctx.highlightedValue
					},
					multiSelectable: ariaFlag(scope.context.multiple),
					required: ariaFlag(scope.context.required),
					readOnly: ariaFlag(scope.context.readOnly)
				}),
				hidden: !open,
				tabIndex: 0,
				"data-state": open ? "open" : "closed",
				onKeyDown: (event) => onContentKeydown(scope, event),
				"use:dismissable": {
					onOutside: (event) => {
						const target = event.target;
						if (target instanceof Element && target.closest(`[id="${scope.id("trigger")}"]`) !== null) return;
						const focusable = target instanceof Element && target.closest("button, [href], input, select, textarea") !== null;
						scope.send({
							type: "LAYER.INTERACT_OUTSIDE",
							restoreFocus: !(focusable || event.button === 2)
						});
					},
					onEscape: () => scope.send({ type: "LAYER.ESCAPE" })
				},
				"use:select-focus": { open },
				"use:scroll-into-view": { activeId: () => {
					const highlighted = scope.context.highlightedValue;
					return highlighted === null ? "" : scope.id("item", highlighted);
				} }
			};
		} },
		list: { attrs: (scope) => ({
			dir: scope.context.dir,
			role: "group",
			"data-state": scope.state === "open" ? "open" : "closed"
		}) },
		hiddenSelect: {
			id: "hidden",
			attrs: (scope) => ({
				...ariaHidden(true),
				tabIndex: -1,
				name: scope.context.name || void 0,
				form: scope.context.form || void 0,
				disabled: scope.context.disabled,
				required: scope.context.required,
				multiple: scope.context.multiple === true,
				"data-state": "hidden",
				"use:select-options": {
					rows: scope.context.items,
					value: [...scope.context.value],
					multiple: scope.context.multiple === true
				},
				"use:form-control": { onDisabledChange: () => {} }
			})
		}
	},
	slots: {
		item: {
			id: "item",
			indexes: (context) => context.items,
			variants: (scope) => {
				const state = itemStateOf(scope, scope.slot);
				return {
					highlighted: state.highlighted,
					selected: state.selected,
					disabled: state.disabled
				};
			},
			attrs: (scope) => {
				const row = scope.slot;
				const state = itemStateOf(scope, row);
				return {
					id: scope.id("item", row.value),
					role: "option",
					...optionRow({ selected: state.selected }),
					"data-state": state.highlighted ? "highlighted" : "idle",
					"data-selected": scope.attr(state.selected),
					"data-highlighted": scope.attr(state.highlighted),
					"data-disabled": scope.attr(state.disabled),
					"aria-owns": scope.id("list"),
					...rowHandlers(scope, row)
				};
			}
		},
		itemText: {
			indexes: (context) => context.items,
			variants: (scope) => {
				const state = itemStateOf(scope, scope.slot);
				return {
					highlighted: state.highlighted,
					selected: state.selected
				};
			},
			attrs: (scope) => {
				const state = itemStateOf(scope, scope.slot);
				const row = scope.slot;
				return {
					id: scope.id("itemText", row.value),
					"data-state": state.highlighted ? "highlighted" : "idle",
					"data-selected": scope.attr(state.selected)
				};
			}
		},
		itemIndicator: {
			indexes: (context) => context.items,
			variants: (scope) => ({ selected: itemStateOf(scope, scope.slot).selected }),
			attrs: (scope) => {
				const selected = itemStateOf(scope, scope.slot).selected;
				return {
					...ariaHidden(true),
					"data-selected": scope.attr(selected)
				};
			}
		}
	},
	commands: {
		syncSelectedItems: { event: () => ({ type: "SELECTED_ITEMS.SYNC" }) },
		selectValue: { event: ([value]) => ({
			type: "ITEM.SELECT",
			value
		}) },
		setValue: { event: ([value]) => ({
			type: "VALUE.SET",
			value: [...value]
		}) },
		clearValue: { event: () => ({ type: "VALUE.CLEAR" }) },
		setHighlightValue: { event: ([value]) => ({
			type: "HIGHLIGHTED_VALUE.SET",
			highlightedValue: value
		}) },
		clearHighlightValue: { event: () => ({ type: "HIGHLIGHTED_VALUE.CLEAR" }) },
		setOpen: { event: ([open]) => ({ type: open ? "OPEN" : "CLOSE" }) },
		close: { event: () => ({ type: "CLOSE" }) },
		toggle: { event: () => ({ type: "TOGGLE" }) },
		focus: { event: () => ({ type: "TRIGGER.FOCUS" }) }
	},
	readers: {
		open: { read: (_context, state) => state === "open" },
		focused: { read: (_context, state) => state !== "idle" },
		value: { read: (context) => [...context.value] },
		valueAsString: { read: (context) => selectLabel(context) },
		hasSelectedItems: { read: (context) => context.value.length > 0 },
		highlightedValue: { read: (context) => context.highlightedValue },
		highlightedItem: { read: (context) => {
			const highlighted = context.highlightedValue;
			if (highlighted === null) return null;
			return context.items.find((row) => row.value === highlighted) ?? null;
		} },
		selectedItems: { read: (context) => {
			const rows = context.items;
			return context.value.map((value) => rows.find((row) => row.value === value)).filter((row) => row !== void 0);
		} },
		multiple: { read: (context) => context.multiple },
		disabled: { read: (context) => context.disabled },
		empty: { read: (context) => context.items.length === 0 }
	},
	methods: {
		getRows: { call: (context) => [...context.items] },
		getSelectedRows: { call: (context) => {
			return context.value.map((value) => context.items.find((row) => row.value === value)).filter((row) => row !== void 0);
		} },
		getItemState: { call: (context, _state, [row]) => itemStateFrom(context, row) }
	},
	events: {
		"value-change": {
			prop: "onValueChange",
			watch: (context) => [...context.value],
			detail: (watched, _event, _props, context) => {
				const rows = context === void 0 ? [] : context.items;
				return {
					value: [...watched],
					items: watched.map((item) => rows.find((row) => row.value === item)).filter((row) => row !== void 0)
				};
			}
		},
		"highlight-change": {
			prop: "onHighlightChange",
			watch: (context) => [context.highlightedValue],
			detail: (watched, _event, _props, context) => {
				const highlighted = watched[0];
				const items = context === void 0 ? [] : context.items;
				return {
					highlightedValue: highlighted,
					highlightedItem: highlighted === null ? null : items.find((row) => row.value === highlighted) ?? null
				};
			}
		},
		"open-change": {
			prop: "onOpenChange",
			watch: (_context, state) => [state === "open"],
			detail: (watched, event) => ({
				open: watched[0],
				reason: (event !== void 0 ? OPEN_REASON[event.type] : void 0) ?? "script"
			})
		},
		select: {
			prop: "onSelect",
			watch: (context) => [...context.value],
			detail: (watched) => ({
				value: [...watched],
				itemValue: ""
			}),
			select: (event, before, after) => {
				if (event.type !== "ITEM.SELECT" && event.type !== "ITEM.CLICK") return null;
				const beforeCtx = before;
				const afterCtx = after;
				let outcome = null;
				let itemValue;
				if (event.type === "ITEM.SELECT") {
					const v = event["value"];
					if (typeof v !== "string") return null;
					itemValue = v;
					outcome = beforeCtx.multiple ? beforeCtx.value.includes(itemValue) ? beforeCtx.value.filter((value) => value !== itemValue) : [...beforeCtx.value, itemValue] : [itemValue];
				} else {
					const highlighted = beforeCtx.highlightedValue;
					if (highlighted === null || !beforeCtx.order.includes(highlighted)) return null;
					itemValue = highlighted;
					outcome = beforeCtx.multiple ? beforeCtx.value.includes(highlighted) ? beforeCtx.value.filter((value) => value !== highlighted) : [...beforeCtx.value, highlighted] : [highlighted];
				}
				if (outcome === null || !sameKeys(outcome, afterCtx.value)) return null;
				return {
					value: [...outcome],
					itemValue
				};
			}
		}
	}
});
// examples/shared/capacity.primitive.ts
var capacity = definePrimitive("capacity", {
	base: {
		display: "inline-flex",
		alignItems: "center",
		gap: tokens.spacing[1],
		borderRadius: tokens.radius.full,
		paddingInline: tokens.spacing[2],
		paddingBlock: tokens.spacing[0],
		textStyle: "caption-emphasized"
	},
	variants: { tone: {
		ok: {
			backgroundColor: tokens.color.semantic.success,
			color: tokens.color.on_semantic_success
		},
		warn: {
			backgroundColor: tokens.color.semantic.warning,
			color: tokens.color.on_semantic_warning
		},
		bad: {
			backgroundColor: tokens.color.semantic.error,
			color: tokens.color.on_semantic_error
		}
	} },
	defaultVariants: { tone: "ok" }
});
// public/examples/components/capacity-meter.gen.js
var actions$2 = { ...ACTIONS };
function create$2(actions, values, _host) {
	const parts = [];
	const frag = document.createDocumentFragment();
	{
		const e0 = document.createElement("div");
		bindAttr(e0, "class", () => values.ui({
			display: "flex",
			flexDirection: "column",
			gap: values.tokens.spacing[1]
		}));
		{
			const e1 = document.createElement("div");
			bindAttr(e1, "class", () => values.ui({
				display: "flex",
				alignItems: "center",
				justifyContent: "between",
				gap: values.tokens.spacing[2]
			}));
			{
				const e2 = document.createElement("span");
				{
					const t3 = document.createTextNode("");
					const t3Fresh = signal(0);
					effect(() => {
						t3Fresh();
						t3.data = String(values.view.label ?? "");
					});
					parts.push(() => t3Fresh(t3Fresh() + 1));
					e2.appendChild(t3);
				}
				e1.appendChild(e2);
			}
			{
				const e4 = document.createElement("span");
				bindAttr(e4, "class", () => values.capacity({ tone: values.view.tone }));
				{
					const t5 = document.createTextNode("");
					const t5Fresh = signal(0);
					effect(() => {
						t5Fresh();
						t5.data = String(values.view.value ?? "") + "%";
					});
					parts.push(() => t5Fresh(t5Fresh() + 1));
					e4.appendChild(t5);
				}
				e1.appendChild(e4);
			}
			e0.appendChild(e1);
		}
		{
			const e6 = document.createElement("meter");
			bindAttr(e6, "class", () => values.meter());
			bindAttr(e6, "value", () => values.view.value);
			bindAttr(e6, "min", () => 0);
			bindAttr(e6, "max", () => 100);
			bindAttr(e6, "low", () => 75);
			bindAttr(e6, "high", () => 90);
			bindAttr(e6, "optimum", () => 50);
			bindAttr(e6, "aria-label", () => values.view.label);
			e0.appendChild(e6);
		}
		frag.appendChild(e0);
	}
	for (const u of parts) u();
	return {
		nodes: [...frag.childNodes],
		update() {
			for (const u of parts) u();
		}
	};
}
define("playground-capacity-meter", {
	props: [.../* @__PURE__ */ new Set([...[
		"label",
		"value",
		"tone"
	]])],
	attributes: Object.assign({}, {
		"label": attrParsers["string"],
		"value": attrParsers["int"],
		"tone": attrParsers["string"]
	}),
	build({ el, props: hostProps, watch, consume, authored, scope }) {
		const values = {};
		values["view"] = resolveSfcProps([
			{
				"name": "label",
				"type": "string"
			},
			{
				"name": "value",
				"type": "number"
			},
			{
				"name": "tone",
				"type": "string"
			}
		], {
			label: "Quota",
			value: 0,
			tone: "ok"
		}, () => hostProps);
		values["ui"] = ui;
		values["tokens"] = tokens;
		values["capacity"] = capacity;
		values["meter"] = meter;
		values["@@slots"] = projectSlots(el);
		const { nodes } = create$2(actions$2, values, el);
		for (const node of nodes) el.appendChild(node);
	}
});
// public/examples/components/dialog.gen.js
var actions$1 = { ...ACTIONS };
var bridgeId$1 = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);
function create$1(actions, values, _host) {
	const parts = [];
	const frag = document.createDocumentFragment();
	{
		const e0 = document.createElement("button");
		parts.push(bindSpread(e0, () => values.ctl.Trigger({ base: values.button({ tone: "danger" }) })));
		{
			const t1 = document.createTextNode("");
			const t1Fresh = signal(0);
			effect(() => {
				t1Fresh();
				t1.data = String(values.view.trigger ?? "");
			});
			parts.push(() => t1Fresh(t1Fresh() + 1));
			e0.appendChild(t1);
		}
		frag.appendChild(e0);
	}
	{
		const e2 = document.createElement("dialog");
		parts.push(bindSpread(e2, () => values.ctl.Content({ base: values.dialogPrimitive().root })));
		{
			const e3 = document.createElement("div");
			bindAttr(e3, "class", () => values.dialogPrimitive().header);
			{
				const e4 = document.createElement("h2");
				parts.push(bindSpread(e4, () => values.ctl.Title({ base: values.dialogPrimitive().title })));
				{
					const t5 = document.createTextNode("");
					const t5Fresh = signal(0);
					effect(() => {
						t5Fresh();
						t5.data = String(values.view.title ?? "");
					});
					parts.push(() => t5Fresh(t5Fresh() + 1));
					e4.appendChild(t5);
				}
				e3.appendChild(e4);
			}
			{
				const e6 = document.createElement("span");
				bindAttr(e6, "class", () => values.dialogPrimitive().action);
				{
					const e7 = document.createElement("button");
					parts.push(bindSpread(e7, () => values.ctl.Close({ base: values.button({
						tone: "ghost",
						size: "icon"
					}) })));
					{
						const e8 = document.createElement("span");
						e8.setAttribute("aria-hidden", "true");
						bindAttr(e8, "class", () => values.icon("close"));
						e7.appendChild(e8);
					}
					e6.appendChild(e7);
				}
				e3.appendChild(e6);
			}
			e2.appendChild(e3);
		}
		{
			const e9 = document.createElement("div");
			bindAttr(e9, "class", () => values.dialogPrimitive().content);
			{
				const e10 = document.createElement("p");
				bindAttr(e10, "class", () => values.dialogPrimitive().description);
				{
					const t11 = document.createTextNode("");
					const t11Fresh = signal(0);
					effect(() => {
						t11Fresh();
						t11.data = String(values.view.description ?? "");
					});
					parts.push(() => t11Fresh(t11Fresh() + 1));
					e10.appendChild(t11);
				}
				e9.appendChild(e10);
			}
			e2.appendChild(e9);
		}
		{
			const e12 = document.createElement("form");
			e12.setAttribute("method", "dialog");
			bindAttr(e12, "class", () => values.dialogPrimitive().footer);
			{
				const e13 = document.createElement("button");
				e13.setAttribute("type", "submit");
				e13.setAttribute("value", "cancel");
				bindAttr(e13, "class", () => values.button({ tone: "secondary" }));
				{
					const t = document.createTextNode("Cancel");
					e13.appendChild(t);
				}
				e12.appendChild(e13);
			}
			{
				const e14 = document.createElement("button");
				e14.setAttribute("type", "submit");
				e14.setAttribute("value", "confirm");
				bindAttr(e14, "class", () => values.button({ tone: "danger" }));
				{
					const t15 = document.createTextNode("");
					const t15Fresh = signal(0);
					effect(() => {
						t15Fresh();
						t15.data = String(values.view.confirm ?? "");
					});
					parts.push(() => t15Fresh(t15Fresh() + 1));
					e14.appendChild(t15);
				}
				e12.appendChild(e14);
			}
			e2.appendChild(e12);
		}
		frag.appendChild(e2);
	}
	for (const u of parts) u();
	return {
		nodes: [...frag.childNodes],
		update() {
			for (const u of parts) u();
		}
	};
}
define("playground-dialog", {
	props: [.../* @__PURE__ */ new Set([...dialog.fields ?? [], ...[
		"title",
		"description",
		"trigger",
		"confirm"
	]])],
	attributes: Object.assign({}, dialog.attributes ?? {}, {
		"title": attrParsers["string"],
		"description": attrParsers["string"],
		"trigger": attrParsers["string"],
		"confirm": attrParsers["string"]
	}),
	build({ el, props: hostProps, watch, consume, authored, scope }) {
		const values = {};
		values["view"] = resolveSfcProps([
			{
				"name": "title",
				"type": "string"
			},
			{
				"name": "description",
				"type": "string"
			},
			{
				"name": "trigger",
				"type": "string"
			},
			{
				"name": "confirm",
				"type": "string"
			}
		], {
			title: "Delete this workspace?",
			description: "Deployments and settings are removed permanently.",
			trigger: "Delete workspace",
			confirm: "Delete workspace"
		}, () => hostProps);
		const ctlBridgeEvents = Object.fromEntries(Object.entries(dialog.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => {
			el.dispatchEvent(new CustomEvent(eventName, {
				detail: contract.detail(details),
				bubbles: true
			}));
		}]));
		const ctlBridgeScript = {};
		const ctlBridgeProps = () => {
			const p = { ...ctlBridgeScript };
			for (const k of dialog.elementProps ?? []) {
				const v = hostProps[k];
				if (v !== void 0) p[k] = v;
			}
			Object.assign(p, ctlBridgeEvents);
			delete p["@@resolve"];
			delete p["@@slots"];
			p["@@authored"] = (name) => authored(name) || name in ctlBridgeScript;
			return p;
		};
		const ctlBridge = watch(dialog, () => dialog.createBridge(ctlBridgeProps, () => el, bridgeId$1(el, "playground-dialog", "ctl")), "ctl");
		values["ctl"] = ctlBridge.api;
		for (const command of dialog.commands ?? []) el[command] = (...args) => ctlBridge.api[command](...args);
		values["icon"] = icon;
		values["button"] = button;
		values["dialogPrimitive"] = dialog$1;
		values["dialog"] = dialog;
		values["@@slots"] = projectSlots(el);
		const { nodes } = create$1(actions$1, values, el);
		for (const node of nodes) el.appendChild(node);
	}
});
// public/examples/components/select.gen.js
var actions = { ...ACTIONS };
var bridgeId = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);
function create(actions, values, _host) {
	const parts = [];
	const frag = document.createDocumentFragment();
	{
		const e0 = document.createElement("div");
		parts.push(bindSpread(e0, () => values.s.Root({ base: values.ui({
			position: "relative",
			width: "full",
			maxWidth: "full"
		}) })));
		{
			const e1 = document.createElement("label");
			parts.push(bindSpread(e1, () => values.s.Label({
				base: `${values.label()} ${values.ui({
					display: "block",
					transitionProperty: ["opacity"],
					transitionDuration: values.tokens.motion.duration.fast,
					transitionTimingFunction: values.tokens.motion.easing.decelerate
				})}`,
				disabled: values.ui({ opacity: .5 })
			})));
			{
				const t2 = document.createTextNode("");
				const t2Fresh = signal(0);
				effect(() => {
					t2Fresh();
					t2.data = String(values.view.label ?? "");
				});
				parts.push(() => t2Fresh(t2Fresh() + 1));
				e1.appendChild(t2);
			}
			e0.appendChild(e1);
		}
		{
			const e3 = document.createElement("div");
			parts.push(bindSpread(e3, () => values.s.Control({ base: values.ui({
				display: "flex",
				alignItems: "center",
				gap: values.tokens.spacing[1]
			}) })));
			{
				const e4 = document.createElement("button");
				parts.push(bindSpread(e4, () => values.s.Trigger({
					base: values.cx(values.field(), values.ui({
						display: "flex",
						flex: 1,
						alignItems: "center",
						gap: values.tokens.spacing[2],
						cursor: "pointer"
					})),
					open: values.ui({ borderColor: values.tokens.color.focus_ring }),
					disabled: values.ui({
						opacity: .5,
						cursor: "not-allowed"
					})
				})));
				{
					const e5 = document.createElement("span");
					parts.push(bindSpread(e5, () => values.s.ValueText({
						base: values.ui({
							minWidth: 0,
							flex: 1,
							overflowWrap: "anywhere",
							textAlign: "start"
						}),
						placeholder: values.ui({ color: values.tokens.color.text_muted })
					})));
					{
						const t6 = document.createTextNode("");
						const t6Fresh = signal(0);
						effect(() => {
							t6Fresh();
							t6.data = String((values.s.valueAsString || "Choose a region") ?? "");
						});
						parts.push(() => t6Fresh(t6Fresh() + 1));
						e5.appendChild(t6);
					}
					e4.appendChild(e5);
				}
				{
					const e7 = document.createElement("span");
					parts.push(bindSpread(e7, () => values.s.TriggerIndicator({
						base: values.ui({
							flexShrink: 0,
							color: values.tokens.color.text_muted,
							transitionProperty: ["transform"],
							transitionDuration: values.tokens.motion.duration.fast,
							transitionTimingFunction: values.tokens.motion.easing.decelerate
						}),
						open: values.ui({ rotate: 180 })
					})));
					{
						const e8 = document.createElement("span");
						bindAttr(e8, "class", () => `${values.icon("chevron-down", { size: "sm" })} ${values.ui({ textStyle: "caption" })}`);
						e8.setAttribute("aria-hidden", "true");
						e7.appendChild(e8);
					}
					e4.appendChild(e7);
				}
				e3.appendChild(e4);
			}
			{
				const e9 = document.createElement("button");
				parts.push(bindSpread(e9, () => values.s.ClearTrigger({ base: values.cx(values.button({
					tone: "ghost",
					size: "sm"
				}), values.ui({
					width: values.tokens.height.control_sm,
					flexShrink: 0,
					paddingInline: 0,
					color: values.tokens.color.text_muted
				})) })));
				{
					const e10 = document.createElement("span");
					bindAttr(e10, "class", () => values.icon("close", { size: "sm" }));
					e10.setAttribute("aria-hidden", "true");
					e9.appendChild(e10);
				}
				e3.appendChild(e9);
			}
			e0.appendChild(e3);
		}
		{
			const e11 = document.createElement("div");
			parts.push(bindSpread(e11, () => values.s.Positioner({ base: values.ui({
				position: "absolute",
				zIndex: values.tokens.z_index.dropdown,
				insetInlineStart: 0,
				insetBlockStart: values.pct(100),
				marginTop: values.tokens.spacing[1],
				width: "full"
			}) })));
			{
				const e12 = document.createElement("div");
				parts.push(bindSpread(e12, () => values.s.Content({ base: values.cx(values.panel().root, values.ui({
					maxHeight: values.min(values.tokens.spacing[56], values.vh(50)),
					overflowY: "auto",
					overscrollBehavior: "contain"
				})) })));
				{
					const e13 = document.createElement("div");
					parts.push(bindSpread(e13, () => values.s.List({ base: values.panel().list })));
					{
						const l14 = document.createComment("for");
						e13.appendChild(l14);
						bindFor({
							anchor: l14,
							items: () => values.s.getRows() ?? [],
							key: (item, i) => item.value,
							render: (item, i) => {
								let row = item;
								const rowParts = [];
								const frag = document.createDocumentFragment();
								{
									const e15 = document.createElement("div");
									rowParts.push(bindSpread(e15, () => values.s.Item(row, {
										base: values.ui({
											display: "flex",
											cursor: "default",
											alignItems: "center",
											gap: values.tokens.spacing[2],
											textStyle: "body-sm"
										}),
										disabled: values.ui({ opacity: .5 })
									})));
									{
										const e16 = document.createElement("span");
										rowParts.push(bindSpread(e16, () => values.s.ItemText(row, { base: values.ui({
											minWidth: 0,
											flex: 1
										}) })));
										{
											const t17 = document.createTextNode("");
											const t17Fresh = signal(0);
											effect(() => {
												t17Fresh();
												t17.data = String(row.label ?? "");
											});
											rowParts.push(() => t17Fresh(t17Fresh() + 1));
											e16.appendChild(t17);
										}
										e15.appendChild(e16);
									}
									{
										const e18 = document.createElement("span");
										rowParts.push(bindSpread(e18, () => values.s.ItemIndicator(row, {
											base: values.ui({
												flexShrink: 0,
												color: values.tokens.color.primary,
												opacity: 0,
												transitionProperty: ["opacity"],
												transitionDuration: values.tokens.motion.duration.fast,
												transitionTimingFunction: values.tokens.motion.easing.decelerate
											}),
											selected: values.ui({ opacity: 1 })
										})));
										{
											const e19 = document.createElement("span");
											bindAttr(e19, "class", () => `${values.icon("check", { size: "sm" })} ${values.ui({ textStyle: "caption" })}`);
											e19.setAttribute("aria-hidden", "true");
											e18.appendChild(e19);
										}
										e15.appendChild(e18);
									}
									frag.appendChild(e15);
								}
								return {
									nodes: [...frag.childNodes],
									update(item) {
										row = item;
										for (const u of rowParts) u();
									}
								};
							}
						});
					}
					e12.appendChild(e13);
				}
				e11.appendChild(e12);
			}
			e0.appendChild(e11);
		}
		{
			const e20 = document.createElement("select");
			e20.setAttribute("aria-hidden", "true");
			parts.push(bindSpread(e20, () => values.s.HiddenSelect({ base: values.hide() })));
			e0.appendChild(e20);
		}
		frag.appendChild(e0);
	}
	for (const u of parts) u();
	return {
		nodes: [...frag.childNodes],
		update() {
			for (const u of parts) u();
		}
	};
}
define("playground-select", {
	props: [.../* @__PURE__ */ new Set([...select.fields ?? [], ...["label"]])],
	attributes: Object.assign({}, select.attributes ?? {}, { "label": attrParsers["string"] }),
	build({ el, props: hostProps, watch, consume, authored, scope }) {
		const values = {};
		values["view"] = resolveSfcProps([{
			"name": "label",
			"type": "string"
		}], { label: "Region" }, () => hostProps);
		const sBridgeEvents = Object.fromEntries(Object.entries(select.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => {
			el.dispatchEvent(new CustomEvent(eventName, {
				detail: contract.detail(details),
				bubbles: true
			}));
		}]));
		const sBridgeScript = { items: [
			{
				value: "eu-west-1",
				label: "eu-west-1"
			},
			{
				value: "us-east-1",
				label: "us-east-1"
			},
			{
				value: "ap-south-1",
				label: "ap-south-1"
			}
		] };
		const sBridgeProps = () => {
			const p = { ...sBridgeScript };
			for (const k of select.elementProps ?? []) {
				const v = hostProps[k];
				if (v !== void 0) p[k] = v;
			}
			Object.assign(p, sBridgeEvents);
			delete p["@@resolve"];
			delete p["@@slots"];
			p["@@authored"] = (name) => authored(name) || name in sBridgeScript;
			return p;
		};
		const sBridge = watch(select, () => select.createBridge(sBridgeProps, () => el, bridgeId(el, "playground-select", "s")), "s");
		values["s"] = sBridge.api;
		for (const command of select.commands ?? []) el[command] = (...args) => sBridge.api[command](...args);
		values["icon"] = icon;
		values["button"] = button;
		values["field"] = field;
		values["hide"] = hide;
		values["label"] = label;
		values["panel"] = panel;
		values["cx"] = cx;
		values["min"] = min;
		values["pct"] = pct;
		values["ui"] = ui;
		values["vh"] = vh;
		values["tokens"] = tokens;
		values["select"] = select;
		values["@@slots"] = projectSlots(el);
		const { nodes } = create(actions, values, el);
		for (const node of nodes) el.appendChild(node);
	}
});
// examples/solid/subjects/Showcase.tsx
var _tmpl$ = /*#__PURE__*/ template(`<main><header><div><span><i></i></span><div><div>Acme Workspace</div><div>Production · all regions healthy</div></div></div><div><button type=button aria-label=Search><i></i></button><button type=button aria-label=Alerts><i></i></button><button type=button><i></i>New deployment</button></div></header><section><div><div>Active users</div><div>12,480</div><div>+8.2%</div><div>vs last week</div></div><div><div>p95 latency</div><div>214 ms</div><div>-18 ms</div><div>vs previous 7 days</div></div><div><div>Error rate</div><div>0.42%</div><div>-0.11%</div><div>vs previous 24 hours</div></div></section><section><article><div><div><h3>Recent deployments</h3><p>Latest releases across regions</p></div><div><badge>Live</badge></div></div><div><table><thead><tr><th>Version</th><th>Region</th><th>Status</th><th>Age</th></tr></thead><tbody></tbody></table></div></article><div><div role=status><div><p>Canary analysis passes. Promote when ready.</p></div></div><details><summary>Release notes</summary><div><div><p>Rolled out at 09:14 UTC. 12 of 12 health checks passed in 48 seconds.</p></div></div></details><article><div><div><h3>Capacity</h3><p>Quota usage per region</p></div></div><div><div></div></div></article></div></section><article><div><div><h3>Release settings</h3><p>How new builds reach production</p></div></div><div><div><div><label for=ws-name>Workspace name</label><input id=ws-name type=text value=Acme></div><playground-select label="Primary region"></playground-select><label><input type=checkbox role=switch checked>Auto-deploy on green checks</label><div><span>Rollout strategy</span><label><input type=radio name=rollout checked> Canary first</label><label><input type=radio name=rollout> All regions at once</label></div><label><input type=checkbox checked> Notify #releases on promotion</label><div><label for=ws-desc>Description</label><input id=ws-desc type=text aria-invalid=true value="Acme Inc (duplicate)"><span>That name is taken.</span></div><div><button type=button>Save changes</button><button type=button>Reset</button><playground-dialog></playground-dialog></div></div></div></article><footer><span>Badge tones</span><badge>Primary</badge><badge>Secondary</badge><badge>Neutral</badge><badge>Accent</badge><badge>Success</badge><badge>Warning</badge><badge>Danger</badge><span><i></i><i></i><i>`, true, false, false);
var _tmpl$2 = /*#__PURE__*/ template(`<tr><td></td><td></td><td><badge></badge></td><td>`);
var _tmpl$3 = /*#__PURE__*/ template(`<playground-capacity-meter>`, true, false, false);
var DEPLOYMENTS = [
	[
		"v2.4.0",
		"eu-west-1",
		"Healthy",
		"12m ago"
	],
	[
		"v2.3.9",
		"us-east-1",
		"Healthy",
		"2h ago"
	],
	[
		"v2.3.8",
		"ap-south-1",
		"Paused",
		"1d ago"
	],
	[
		"v2.3.7",
		"eu-west-1",
		"Healthy",
		"2d ago"
	]
];
var REGIONS = [
	[
		"eu-west-1",
		82,
		"ok"
	],
	[
		"us-east-1",
		91,
		"warn"
	],
	[
		"ap-south-1",
		97,
		"bad"
	]
];
function App() {
	return (() => {
		var _el$ = _tmpl$(), _el$2 = _el$.firstChild, _el$3 = _el$2.firstChild, _el$4 = _el$3.firstChild, _el$5 = _el$4.firstChild, _el$7 = _el$4.nextSibling.firstChild, _el$8 = _el$7.nextSibling, _el$9 = _el$3.nextSibling, _el$0 = _el$9.firstChild, _el$1 = _el$0.firstChild, _el$10 = _el$0.nextSibling, _el$11 = _el$10.firstChild, _el$12 = _el$10.nextSibling, _el$13 = _el$12.firstChild, _el$14 = _el$2.nextSibling, _el$15 = _el$14.firstChild, _el$16 = _el$15.firstChild, _el$17 = _el$16.nextSibling, _el$18 = _el$17.nextSibling, _el$19 = _el$18.nextSibling, _el$20 = _el$15.nextSibling, _el$21 = _el$20.firstChild, _el$22 = _el$21.nextSibling, _el$23 = _el$22.nextSibling, _el$24 = _el$23.nextSibling, _el$25 = _el$20.nextSibling, _el$26 = _el$25.firstChild, _el$27 = _el$26.nextSibling, _el$28 = _el$27.nextSibling, _el$29 = _el$28.nextSibling, _el$30 = _el$14.nextSibling, _el$31 = _el$30.firstChild, _el$32 = _el$31.firstChild, _el$33 = _el$32.firstChild, _el$34 = _el$33.firstChild, _el$35 = _el$34.nextSibling, _el$36 = _el$33.nextSibling, _el$37 = _el$36.firstChild, _el$38 = _el$32.nextSibling, _el$39 = _el$38.firstChild, _el$41 = _el$39.firstChild.nextSibling, _el$42 = _el$31.nextSibling, _el$43 = _el$42.firstChild, _el$44 = _el$43.firstChild, _el$45 = _el$44.firstChild, _el$46 = _el$43.nextSibling, _el$48 = _el$46.firstChild.nextSibling, _el$49 = _el$48.firstChild, _el$50 = _el$49.firstChild, _el$51 = _el$46.nextSibling, _el$52 = _el$51.firstChild, _el$54 = _el$52.firstChild.firstChild, _el$55 = _el$54.nextSibling, _el$56 = _el$52.nextSibling, _el$57 = _el$56.firstChild, _el$58 = _el$30.nextSibling, _el$59 = _el$58.firstChild, _el$61 = _el$59.firstChild.firstChild, _el$62 = _el$61.nextSibling, _el$63 = _el$59.nextSibling, _el$64 = _el$63.firstChild, _el$65 = _el$64.firstChild, _el$67 = _el$65.firstChild.nextSibling, _el$68 = _el$65.nextSibling, _el$69 = _el$68.nextSibling, _el$70 = _el$69.firstChild, _el$71 = _el$69.nextSibling, _el$73 = _el$71.firstChild.nextSibling, _el$74 = _el$73.firstChild, _el$75 = _el$73.nextSibling, _el$76 = _el$75.firstChild, _el$77 = _el$71.nextSibling, _el$78 = _el$77.firstChild, _el$79 = _el$77.nextSibling, _el$81 = _el$79.firstChild.nextSibling, _el$82 = _el$81.nextSibling, _el$83 = _el$79.nextSibling, _el$84 = _el$83.firstChild, _el$85 = _el$84.nextSibling, _el$86 = _el$85.nextSibling, _el$87 = _el$58.nextSibling, _el$88 = _el$87.firstChild, _el$89 = _el$88.nextSibling, _el$90 = _el$89.nextSibling, _el$91 = _el$90.nextSibling, _el$92 = _el$91.nextSibling, _el$93 = _el$92.nextSibling, _el$94 = _el$93.nextSibling, _el$95 = _el$94.nextSibling, _el$96 = _el$95.nextSibling, _el$97 = _el$96.firstChild, _el$98 = _el$97.nextSibling, _el$99 = _el$98.nextSibling;
		insert(_el$41, createComponent(For, {
			each: DEPLOYMENTS,
			children: ([version, region, status, age]) => (() => {
				var _el$100 = _tmpl$2(), _el$101 = _el$100.firstChild, _el$102 = _el$101.nextSibling, _el$103 = _el$102.nextSibling, _el$104 = _el$103.firstChild, _el$105 = _el$103.nextSibling;
				insert(_el$101, version);
				insert(_el$102, region);
				insert(_el$104, status);
				insert(_el$105, age);
				createRenderEffect(() => className(_el$104, badge({ tone: status === "Healthy" ? "success" : "warning" })));
				return _el$100;
			})()
		}));
		insert(_el$57, createComponent(For, {
			each: REGIONS,
			children: ([region, usage, tone]) => (() => {
				var _el$106 = _tmpl$3();
				_el$106.label = region;
				_el$106.value = usage;
				_el$106.tone = tone;
				_el$106._$owner = getOwner();
				return _el$106;
			})()
		}));
		_el$68._$owner = getOwner();
		_el$86._$owner = getOwner();
		createRenderEffect((_p$) => {
			var _v$ = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[6],
				padding: tokens.spacing[6],
				backgroundColor: tokens.color.surface,
				color: tokens.color.text,
				minWidth: 0
			}), _v$2 = ui({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				justifyContent: "between",
				gap: tokens.spacing[3]
			}), _v$3 = ui({
				display: "flex",
				alignItems: "center",
				gap: tokens.spacing[3],
				minWidth: 0
			}), _v$4 = ui({
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				backgroundColor: tokens.color.primary,
				color: tokens.color.on_primary,
				borderRadius: tokens.radius.md,
				padding: tokens.spacing[2]
			}), _v$5 = icon("settings", { size: "sm" }), _v$6 = ui({ textStyle: "title" }), _v$7 = ui({
				color: tokens.color.text_muted,
				textStyle: "caption"
			}), _v$8 = ui({
				display: "flex",
				alignItems: "center",
				gap: tokens.spacing[2]
			}), _v$9 = button({ tone: "ghost" }), _v$0 = icon("search", { size: "sm" }), _v$1 = button({ tone: "ghost" }), _v$10 = icon("check", { size: "sm" }), _v$11 = button({ tone: "primary" }), _v$12 = icon("plus", { size: "sm" }), _v$13 = ui({
				display: "flex",
				flexWrap: "wrap",
				gap: tokens.spacing[6]
			}), _v$14 = stat().root, _v$15 = stat().title, _v$16 = stat().value, _v$17 = stat({ tone: "success" }).delta, _v$18 = stat().desc, _v$19 = stat().root, _v$20 = stat().title, _v$21 = stat().value, _v$22 = stat({ tone: "success" }).delta, _v$23 = stat().desc, _v$24 = stat().root, _v$25 = stat().title, _v$26 = stat().value, _v$27 = stat({ tone: "success" }).delta, _v$28 = stat().desc, _v$29 = ui({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "start",
				gap: tokens.spacing[6]
			}), _v$30 = `${card().root} ${ui({
				flexGrow: 1,
				flexBasis: "30rem",
				minWidth: 0
			})}`, _v$31 = card().header, _v$32 = card().title, _v$33 = card().description, _v$34 = card().action, _v$35 = badge({ tone: "success" }), _v$36 = card().content, _v$37 = table({ wrap: "true" }), _v$38 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[4],
				flexGrow: 1,
				flexBasis: "20rem",
				minWidth: 0
			}), _v$39 = alert({ tone: "accent" }).root, _v$40 = alert({}).body, _v$41 = alert({}).description, _v$42 = details().root, _v$43 = details().content, _v$44 = details().inner, _v$45 = ui({ textStyle: "body" }), _v$46 = card().root, _v$47 = card().header, _v$48 = card().title, _v$49 = card().description, _v$50 = card().content, _v$51 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[4]
			}), _v$52 = card({ width: "narrow" }).root, _v$53 = card().header, _v$54 = card().title, _v$55 = card().description, _v$56 = card().content, _v$57 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[4]
			}), _v$58 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[1]
			}), _v$59 = field(), _v$60 = label({}), _v$61 = switchInput({}), _v$62 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[1]
			}), _v$63 = label({}), _v$64 = radio({}), _v$65 = label({}), _v$66 = radio({}), _v$67 = label({}), _v$68 = checkbox({}), _v$69 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[1]
			}), _v$70 = `${field()} ${ui({ borderColor: tokens.color.semantic.error })}`, _v$71 = ui({
				color: tokens.color.semantic.error,
				textStyle: "caption"
			}), _v$72 = ui({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				gap: tokens.spacing[2]
			}), _v$73 = button({ tone: "primary" }), _v$74 = button({ tone: "ghost" }), _v$75 = ui({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				gap: tokens.spacing[2]
			}), _v$76 = ui({
				color: tokens.color.text_muted,
				textStyle: "caption"
			}), _v$77 = badge({ tone: "primary" }), _v$78 = badge({ tone: "secondary" }), _v$79 = badge({ tone: "neutral" }), _v$80 = badge({ tone: "accent" }), _v$81 = badge({ tone: "success" }), _v$82 = badge({ tone: "warning" }), _v$83 = badge({ tone: "danger" }), _v$84 = ui({
				display: "flex",
				alignItems: "center",
				gap: tokens.spacing[3],
				marginInlineStart: tokens.spacing[4],
				color: tokens.color.text_muted
			}), _v$85 = icon("search", { size: "sm" }), _v$86 = icon("search", { size: "md" }), _v$87 = icon("search", { size: "lg" });
			_v$ !== _p$.e && className(_el$, _p$.e = _v$);
			_v$2 !== _p$.t && className(_el$2, _p$.t = _v$2);
			_v$3 !== _p$.a && className(_el$3, _p$.a = _v$3);
			_v$4 !== _p$.o && className(_el$4, _p$.o = _v$4);
			_v$5 !== _p$.i && className(_el$5, _p$.i = _v$5);
			_v$6 !== _p$.n && className(_el$7, _p$.n = _v$6);
			_v$7 !== _p$.s && className(_el$8, _p$.s = _v$7);
			_v$8 !== _p$.h && className(_el$9, _p$.h = _v$8);
			_v$9 !== _p$.r && className(_el$0, _p$.r = _v$9);
			_v$0 !== _p$.d && className(_el$1, _p$.d = _v$0);
			_v$1 !== _p$.l && className(_el$10, _p$.l = _v$1);
			_v$10 !== _p$.u && className(_el$11, _p$.u = _v$10);
			_v$11 !== _p$.c && className(_el$12, _p$.c = _v$11);
			_v$12 !== _p$.w && className(_el$13, _p$.w = _v$12);
			_v$13 !== _p$.m && className(_el$14, _p$.m = _v$13);
			_v$14 !== _p$.f && className(_el$15, _p$.f = _v$14);
			_v$15 !== _p$.y && className(_el$16, _p$.y = _v$15);
			_v$16 !== _p$.g && className(_el$17, _p$.g = _v$16);
			_v$17 !== _p$.p && className(_el$18, _p$.p = _v$17);
			_v$18 !== _p$.b && className(_el$19, _p$.b = _v$18);
			_v$19 !== _p$.T && className(_el$20, _p$.T = _v$19);
			_v$20 !== _p$.A && className(_el$21, _p$.A = _v$20);
			_v$21 !== _p$.O && className(_el$22, _p$.O = _v$21);
			_v$22 !== _p$.I && className(_el$23, _p$.I = _v$22);
			_v$23 !== _p$.S && className(_el$24, _p$.S = _v$23);
			_v$24 !== _p$.W && className(_el$25, _p$.W = _v$24);
			_v$25 !== _p$.C && className(_el$26, _p$.C = _v$25);
			_v$26 !== _p$.B && className(_el$27, _p$.B = _v$26);
			_v$27 !== _p$.v && className(_el$28, _p$.v = _v$27);
			_v$28 !== _p$.k && className(_el$29, _p$.k = _v$28);
			_v$29 !== _p$.x && className(_el$30, _p$.x = _v$29);
			_v$30 !== _p$.j && className(_el$31, _p$.j = _v$30);
			_v$31 !== _p$.q && className(_el$32, _p$.q = _v$31);
			_v$32 !== _p$.z && className(_el$34, _p$.z = _v$32);
			_v$33 !== _p$.P && className(_el$35, _p$.P = _v$33);
			_v$34 !== _p$.H && className(_el$36, _p$.H = _v$34);
			_v$35 !== _p$.F && className(_el$37, _p$.F = _v$35);
			_v$36 !== _p$.M && className(_el$38, _p$.M = _v$36);
			_v$37 !== _p$.D && className(_el$39, _p$.D = _v$37);
			_v$38 !== _p$.R && className(_el$42, _p$.R = _v$38);
			_v$39 !== _p$.E && className(_el$43, _p$.E = _v$39);
			_v$40 !== _p$.L && className(_el$44, _p$.L = _v$40);
			_v$41 !== _p$.N && className(_el$45, _p$.N = _v$41);
			_v$42 !== _p$.G && className(_el$46, _p$.G = _v$42);
			_v$43 !== _p$.U && className(_el$48, _p$.U = _v$43);
			_v$44 !== _p$.K && className(_el$49, _p$.K = _v$44);
			_v$45 !== _p$.V && className(_el$50, _p$.V = _v$45);
			_v$46 !== _p$.Y && className(_el$51, _p$.Y = _v$46);
			_v$47 !== _p$.J && className(_el$52, _p$.J = _v$47);
			_v$48 !== _p$.Q && className(_el$54, _p$.Q = _v$48);
			_v$49 !== _p$.Z && className(_el$55, _p$.Z = _v$49);
			_v$50 !== _p$.X && className(_el$56, _p$.X = _v$50);
			_v$51 !== _p$._ && className(_el$57, _p$._ = _v$51);
			_v$52 !== _p$.$ && className(_el$58, _p$.$ = _v$52);
			_v$53 !== _p$.te && className(_el$59, _p$.te = _v$53);
			_v$54 !== _p$.tt && className(_el$61, _p$.tt = _v$54);
			_v$55 !== _p$.ta && className(_el$62, _p$.ta = _v$55);
			_v$56 !== _p$.to && className(_el$63, _p$.to = _v$56);
			_v$57 !== _p$.ti && className(_el$64, _p$.ti = _v$57);
			_v$58 !== _p$.tn && className(_el$65, _p$.tn = _v$58);
			_v$59 !== _p$.ts && className(_el$67, _p$.ts = _v$59);
			_v$60 !== _p$.th && className(_el$69, _p$.th = _v$60);
			_v$61 !== _p$.tr && className(_el$70, _p$.tr = _v$61);
			_v$62 !== _p$.td && className(_el$71, _p$.td = _v$62);
			_v$63 !== _p$.tl && className(_el$73, _p$.tl = _v$63);
			_v$64 !== _p$.tu && className(_el$74, _p$.tu = _v$64);
			_v$65 !== _p$.tc && className(_el$75, _p$.tc = _v$65);
			_v$66 !== _p$.tw && className(_el$76, _p$.tw = _v$66);
			_v$67 !== _p$.tm && className(_el$77, _p$.tm = _v$67);
			_v$68 !== _p$.tf && className(_el$78, _p$.tf = _v$68);
			_v$69 !== _p$.ty && className(_el$79, _p$.ty = _v$69);
			_v$70 !== _p$.tg && className(_el$81, _p$.tg = _v$70);
			_v$71 !== _p$.tp && className(_el$82, _p$.tp = _v$71);
			_v$72 !== _p$.tb && className(_el$83, _p$.tb = _v$72);
			_v$73 !== _p$.tT && className(_el$84, _p$.tT = _v$73);
			_v$74 !== _p$.tA && className(_el$85, _p$.tA = _v$74);
			_v$75 !== _p$.tO && className(_el$87, _p$.tO = _v$75);
			_v$76 !== _p$.tI && className(_el$88, _p$.tI = _v$76);
			_v$77 !== _p$.tS && className(_el$89, _p$.tS = _v$77);
			_v$78 !== _p$.tW && className(_el$90, _p$.tW = _v$78);
			_v$79 !== _p$.tC && className(_el$91, _p$.tC = _v$79);
			_v$80 !== _p$.tB && className(_el$92, _p$.tB = _v$80);
			_v$81 !== _p$.tv && className(_el$93, _p$.tv = _v$81);
			_v$82 !== _p$.tk && className(_el$94, _p$.tk = _v$82);
			_v$83 !== _p$.tx && className(_el$95, _p$.tx = _v$83);
			_v$84 !== _p$.tj && className(_el$96, _p$.tj = _v$84);
			_v$85 !== _p$.tq && className(_el$97, _p$.tq = _v$85);
			_v$86 !== _p$.tz && className(_el$98, _p$.tz = _v$86);
			_v$87 !== _p$.tP && className(_el$99, _p$.tP = _v$87);
			return _p$;
		}, {
			e: void 0,
			t: void 0,
			a: void 0,
			o: void 0,
			i: void 0,
			n: void 0,
			s: void 0,
			h: void 0,
			r: void 0,
			d: void 0,
			l: void 0,
			u: void 0,
			c: void 0,
			w: void 0,
			m: void 0,
			f: void 0,
			y: void 0,
			g: void 0,
			p: void 0,
			b: void 0,
			T: void 0,
			A: void 0,
			O: void 0,
			I: void 0,
			S: void 0,
			W: void 0,
			C: void 0,
			B: void 0,
			v: void 0,
			k: void 0,
			x: void 0,
			j: void 0,
			q: void 0,
			z: void 0,
			P: void 0,
			H: void 0,
			F: void 0,
			M: void 0,
			D: void 0,
			R: void 0,
			E: void 0,
			L: void 0,
			N: void 0,
			G: void 0,
			U: void 0,
			K: void 0,
			V: void 0,
			Y: void 0,
			J: void 0,
			Q: void 0,
			Z: void 0,
			X: void 0,
			_: void 0,
			$: void 0,
			te: void 0,
			tt: void 0,
			ta: void 0,
			to: void 0,
			ti: void 0,
			tn: void 0,
			ts: void 0,
			th: void 0,
			tr: void 0,
			td: void 0,
			tl: void 0,
			tu: void 0,
			tc: void 0,
			tw: void 0,
			tm: void 0,
			tf: void 0,
			ty: void 0,
			tg: void 0,
			tp: void 0,
			tb: void 0,
			tT: void 0,
			tA: void 0,
			tO: void 0,
			tI: void 0,
			tS: void 0,
			tW: void 0,
			tC: void 0,
			tB: void 0,
			tv: void 0,
			tk: void 0,
			tx: void 0,
			tj: void 0,
			tq: void 0,
			tz: void 0,
			tP: void 0
		});
		return _el$;
	})();
}
// examples/solid/main.tsx
function mount(root) {
	root.replaceChildren();
	return render(() => createComponent(App, {}), root);
}
export { mount };
