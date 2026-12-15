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
	return () => untrack(() => cleanNode(root));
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
function untrack(fn) {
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
	if (node.suspense && untrack(node.suspense.inFallback)) return node.suspense.effects.push(node);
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
		return untrack(() => {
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
			const r = untrack(() => Comp(props || {}));
			setHydrateContext(c);
			return r;
		}
	}
	return untrack(() => Comp(props || {}));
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
var $$EVENTS = "_$DX_DELEGATE";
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
	const fn = isImportNode ? () => untrack(() => document.importNode(node || (node = create()), true)) : () => (node || (node = create())).cloneNode(true);
	fn.cloneNode = fn;
	return fn;
}
function delegateEvents(eventNames, document = window.document) {
	const e = document[$$EVENTS] || (document[$$EVENTS] = /* @__PURE__ */ new Set());
	for (let i = 0, l = eventNames.length; i < l; i++) {
		const name = eventNames[i];
		if (!e.has(name)) {
			e.add(name);
			document.addEventListener(name, eventHandler);
		}
	}
}
function className(node, value) {
	if (isHydrating(node)) return;
	if (value == null) node.removeAttribute("class");
	else node.className = value;
}
function use(fn, element, arg) {
	return untrack(() => fn(element, arg));
}
function insert(parent, accessor, marker, initial) {
	if (marker !== void 0 && !initial) initial = [];
	if (typeof accessor !== "function") return insertExpression(parent, accessor, initial, marker);
	createRenderEffect((current) => insertExpression(parent, accessor(), current, marker), initial);
}
function isHydrating(node) {
	return !!sharedConfig.context && !sharedConfig.done && (!node || node.isConnected);
}
function eventHandler(e) {
	if (sharedConfig.registry && sharedConfig.events) {
		if (sharedConfig.events.find(([el, ev]) => ev === e)) return;
	}
	let node = e.target;
	const key = `$$${e.type}`;
	const oriTarget = e.target;
	const oriCurrentTarget = e.currentTarget;
	const retarget = (value) => Object.defineProperty(e, "target", {
		configurable: true,
		value
	});
	const handleNode = () => {
		const handler = node[key];
		if (handler && !node.disabled) {
			const data = node[`${key}Data`];
			data !== void 0 ? handler.call(node, data, e) : handler.call(node, e);
			if (e.cancelBubble) return;
		}
		node.host && typeof node.host !== "string" && !node.host._$host && node.contains(e.target) && retarget(node.host);
		return true;
	};
	const walkUpTree = () => {
		while (handleNode() && (node = node._$host || node.parentNode || node.host));
	};
	Object.defineProperty(e, "currentTarget", {
		configurable: true,
		get() {
			return node || document;
		}
	});
	if (sharedConfig.registry && !sharedConfig.done) sharedConfig.done = _$HY.done = true;
	try {
		if (e.composedPath) {
			const path = e.composedPath();
			retarget(path[0]);
			for (let i = 0; i < path.length - 2; i++) {
				node = path[i];
				if (!handleNode()) break;
				if (node._$host) {
					node = node._$host;
					walkUpTree();
					break;
				}
				if (node.parentNode === oriCurrentTarget) break;
			}
		} else walkUpTree();
		retarget(oriTarget);
	} finally {
		e = node = null;
	}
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
// examples/solid/subjects.tsx
var _tmpl$ = /*#__PURE__*/ template(`<fieldset><legend>Invite a teammate</legend><p>Workspace members can edit themes and deploy previews.</p><div><label for=guest>Work email</label><input id=guest type=email placeholder=ada@acme.dev></div><label><input type=checkbox> Grant admin access</label><div role=status><div><p>Invites expire after 7 days.</p></div></div><div><button type=button>Send invite</button><button type=button>Copy link</button></div><badge>Admin`);
var _tmpl$2 = /*#__PURE__*/ template(`<table><thead><tr><th>Token</th><th>Sample</th></tr></thead><tbody>`);
var _tmpl$3 = /*#__PURE__*/ template(`<tr><td></td><td>`);
var _tmpl$4 = /*#__PURE__*/ template(`<fieldset><legend>Release to production</legend><p>Native dialog styled by Spin tokens; Escape or Cancel closes it.</p><button type=button>Open dialog</button><dialog><header><h2>Confirm deployment</h2></header><p>Promote build 2.4.0 to all production regions?</p><footer><button>Cancel</button><button>Deploy now`);
var _tmpl$5 = /*#__PURE__*/ template(`<section><div><div><div>Active users</div><div>12,480</div><div>+8.2%</div><div>vs last week</div></div><div><div>p95 latency</div><div>214 ms</div><div>-18 ms</div><div>vs previous 7 days</div></div></div><article><div><div><h3>Release health</h3><p>Rolling 24 hours</p></div><div><badge>Healthy</badge></div></div><div><div><div>Error rate</div><div>0.42%</div><div>-0.11%</div><div>vs previous 24 hours`);
function FieldsetSubject() {
	return (() => {
		var _el$ = _tmpl$(), _el$3 = _el$.firstChild.nextSibling, _el$4 = _el$3.nextSibling, _el$6 = _el$4.firstChild.nextSibling, _el$7 = _el$4.nextSibling, _el$8 = _el$7.firstChild, _el$9 = _el$7.nextSibling, _el$0 = _el$9.firstChild, _el$1 = _el$0.firstChild, _el$10 = _el$9.nextSibling, _el$11 = _el$10.firstChild, _el$12 = _el$11.nextSibling, _el$13 = _el$10.nextSibling;
		createRenderEffect((_p$) => {
			var _v$ = fieldset(), _v$2 = ui({ color: tokens.color.text_muted }), _v$3 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[1]
			}), _v$4 = field(), _v$5 = label({}), _v$6 = checkbox({}), _v$7 = alert({ tone: "accent" }).root, _v$8 = alert({}).body, _v$9 = alert({}).description, _v$0 = ui({
				display: "flex",
				flexWrap: "wrap",
				gap: tokens.spacing[2]
			}), _v$1 = button({ tone: "primary" }), _v$10 = button({ tone: "secondary" }), _v$11 = badge({ tone: "primary" });
			_v$ !== _p$.e && className(_el$, _p$.e = _v$);
			_v$2 !== _p$.t && className(_el$3, _p$.t = _v$2);
			_v$3 !== _p$.a && className(_el$4, _p$.a = _v$3);
			_v$4 !== _p$.o && className(_el$6, _p$.o = _v$4);
			_v$5 !== _p$.i && className(_el$7, _p$.i = _v$5);
			_v$6 !== _p$.n && className(_el$8, _p$.n = _v$6);
			_v$7 !== _p$.s && className(_el$9, _p$.s = _v$7);
			_v$8 !== _p$.h && className(_el$0, _p$.h = _v$8);
			_v$9 !== _p$.r && className(_el$1, _p$.r = _v$9);
			_v$0 !== _p$.d && className(_el$10, _p$.d = _v$0);
			_v$1 !== _p$.l && className(_el$11, _p$.l = _v$1);
			_v$10 !== _p$.u && className(_el$12, _p$.u = _v$10);
			_v$11 !== _p$.c && className(_el$13, _p$.c = _v$11);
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
			c: void 0
		});
		return _el$;
	})();
}
var TOKEN_ROWS = [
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
function TokensSubject() {
	return (() => {
		var _el$14 = _tmpl$2();
		insert(_el$14.firstChild.nextSibling, createComponent(For, {
			each: TOKEN_ROWS,
			children: ([name, cls]) => (() => {
				var _el$17 = _tmpl$3(), _el$18 = _el$17.firstChild, _el$19 = _el$18.nextSibling;
				insert(_el$18, name);
				className(_el$19, cls);
				insert(_el$19, name);
				return _el$17;
			})()
		}));
		createRenderEffect(() => className(_el$14, table({ wrap: "true" })));
		return _el$14;
	})();
}
function DialogSubject() {
	let dialogEl;
	return (() => {
		var _el$20 = _tmpl$4(), _el$22 = _el$20.firstChild.nextSibling, _el$23 = _el$22.nextSibling, _el$24 = _el$23.nextSibling, _el$26 = _el$24.firstChild.nextSibling, _el$28 = _el$26.nextSibling.firstChild, _el$29 = _el$28.nextSibling;
		_el$23.$$click = () => dialogEl?.showModal();
		use((el) => dialogEl = el, _el$24);
		_el$28.$$click = () => dialogEl?.close();
		_el$29.$$click = () => dialogEl?.close();
		createRenderEffect((_p$) => {
			var _v$12 = fieldset(), _v$13 = ui({ color: tokens.color.text_muted }), _v$14 = button({ tone: "primary" }), _v$15 = dialog({}).root, _v$16 = dialog().description, _v$17 = button({ tone: "ghost" }), _v$18 = button({ tone: "primary" });
			_v$12 !== _p$.e && className(_el$20, _p$.e = _v$12);
			_v$13 !== _p$.t && className(_el$22, _p$.t = _v$13);
			_v$14 !== _p$.a && className(_el$23, _p$.a = _v$14);
			_v$15 !== _p$.o && className(_el$24, _p$.o = _v$15);
			_v$16 !== _p$.i && className(_el$26, _p$.i = _v$16);
			_v$17 !== _p$.n && className(_el$28, _p$.n = _v$17);
			_v$18 !== _p$.s && className(_el$29, _p$.s = _v$18);
			return _p$;
		}, {
			e: void 0,
			t: void 0,
			a: void 0,
			o: void 0,
			i: void 0,
			n: void 0,
			s: void 0
		});
		return _el$20;
	})();
}
function StatsSubject() {
	return (() => {
		var _el$30 = _tmpl$5(), _el$31 = _el$30.firstChild, _el$32 = _el$31.firstChild, _el$33 = _el$32.firstChild, _el$34 = _el$33.nextSibling, _el$35 = _el$34.nextSibling, _el$36 = _el$35.nextSibling, _el$37 = _el$32.nextSibling, _el$38 = _el$37.firstChild, _el$39 = _el$38.nextSibling, _el$40 = _el$39.nextSibling, _el$41 = _el$40.nextSibling, _el$42 = _el$31.nextSibling, _el$43 = _el$42.firstChild, _el$44 = _el$43.firstChild, _el$45 = _el$44.firstChild, _el$46 = _el$45.nextSibling, _el$47 = _el$44.nextSibling, _el$48 = _el$47.firstChild, _el$49 = _el$43.nextSibling, _el$50 = _el$49.firstChild, _el$51 = _el$50.firstChild, _el$52 = _el$51.nextSibling, _el$53 = _el$52.nextSibling, _el$54 = _el$53.nextSibling;
		createRenderEffect((_p$) => {
			var _v$19 = ui({
				display: "flex",
				flexDirection: "column",
				gap: tokens.spacing[6]
			}), _v$20 = ui({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "start",
				gap: tokens.spacing[6]
			}), _v$21 = stat().root, _v$22 = stat().title, _v$23 = stat().value, _v$24 = stat({ tone: "success" }).delta, _v$25 = stat().desc, _v$26 = stat().root, _v$27 = stat().title, _v$28 = stat().value, _v$29 = stat({ tone: "success" }).delta, _v$30 = stat().desc, _v$31 = card({ width: "narrow" }).root, _v$32 = card().header, _v$33 = card().title, _v$34 = card().description, _v$35 = card().action, _v$36 = badge({ tone: "success" }), _v$37 = card().content, _v$38 = stat().root, _v$39 = stat().title, _v$40 = stat().value, _v$41 = stat({ tone: "success" }).delta, _v$42 = stat().desc;
			_v$19 !== _p$.e && className(_el$30, _p$.e = _v$19);
			_v$20 !== _p$.t && className(_el$31, _p$.t = _v$20);
			_v$21 !== _p$.a && className(_el$32, _p$.a = _v$21);
			_v$22 !== _p$.o && className(_el$33, _p$.o = _v$22);
			_v$23 !== _p$.i && className(_el$34, _p$.i = _v$23);
			_v$24 !== _p$.n && className(_el$35, _p$.n = _v$24);
			_v$25 !== _p$.s && className(_el$36, _p$.s = _v$25);
			_v$26 !== _p$.h && className(_el$37, _p$.h = _v$26);
			_v$27 !== _p$.r && className(_el$38, _p$.r = _v$27);
			_v$28 !== _p$.d && className(_el$39, _p$.d = _v$28);
			_v$29 !== _p$.l && className(_el$40, _p$.l = _v$29);
			_v$30 !== _p$.u && className(_el$41, _p$.u = _v$30);
			_v$31 !== _p$.c && className(_el$42, _p$.c = _v$31);
			_v$32 !== _p$.w && className(_el$43, _p$.w = _v$32);
			_v$33 !== _p$.m && className(_el$45, _p$.m = _v$33);
			_v$34 !== _p$.f && className(_el$46, _p$.f = _v$34);
			_v$35 !== _p$.y && className(_el$47, _p$.y = _v$35);
			_v$36 !== _p$.g && className(_el$48, _p$.g = _v$36);
			_v$37 !== _p$.p && className(_el$49, _p$.p = _v$37);
			_v$38 !== _p$.b && className(_el$50, _p$.b = _v$38);
			_v$39 !== _p$.T && className(_el$51, _p$.T = _v$39);
			_v$40 !== _p$.A && className(_el$52, _p$.A = _v$40);
			_v$41 !== _p$.O && className(_el$53, _p$.O = _v$41);
			_v$42 !== _p$.I && className(_el$54, _p$.I = _v$42);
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
			I: void 0
		});
		return _el$30;
	})();
}
delegateEvents(["click"]);
// examples/solid/main.tsx
var COMPONENTS = {
	fieldset: FieldsetSubject,
	tokens: TokensSubject,
	dialog: DialogSubject,
	stats: StatsSubject
};
function mount(root, subject = "fieldset") {
	const SubjectComponent = COMPONENTS[subject];
	return render(() => createComponent(SubjectComponent, {}), root);
}
export { mount };
