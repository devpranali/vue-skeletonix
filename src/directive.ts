import { watch, type ComponentInternalInstance, type Directive, type Ref, type WatchStopHandle } from 'vue';
import { resolveOptions, type ResolvedSkeletonOptions, type SkeletonOptions } from './options';
import { SKELETON_OPTIONS } from './context';
import { ElementPainter, loadingProps } from './utils/paint';

/** `v-skeleton="loading"`, or `v-skeleton="{ loading, variant: 'pulse', … }"`. */
export type SkeletonDirectiveValue = boolean | null | undefined | (SkeletonOptions & { loading: boolean });

interface State {
  painter: ElementPainter;
  /** What the element was last decorated for, to decorate again only when it changes. */
  key: string;
  options: ResolvedSkeletonOptions | null;
  visible: boolean;
  /** Latest binding, to repaint when the inherited theme changes. */
  value: SkeletonDirectiveValue;
  instance: unknown;
  /** Stops watching the inherited theme. */
  stop: WatchStopHandle | null;
}

const states = new WeakMap<HTMLElement, State>();
/** Marks elements whose skeleton props were rendered on the server (see getSSRProps). */
const SSR_MARKER = 'class,style,attribute';

function parse(value: SkeletonDirectiveValue): { loading: boolean; own: SkeletonOptions } {
  if (value && typeof value === 'object') {
    const { loading, ...own } = value;
    return { loading: !!loading, own };
  }
  return { loading: !!value, own: {} };
}

/**
 * Defaults from the nearest <SkeletonTheme> (or the plugin) above the component that
 * uses the directive. A directive cannot inject(), so it reads that component's provides.
 */
function themeOf(instance: unknown): Ref<SkeletonOptions> | undefined {
  const internal = (instance as { $?: ComponentInternalInstance } | null)?.$ as (ComponentInternalInstance & { provides?: Record<symbol, unknown> }) | undefined;
  return internal?.provides?.[SKELETON_OPTIONS as symbol] as Ref<SkeletonOptions> | undefined;
}

const inherited = (instance: unknown): SkeletonOptions | undefined => themeOf(instance)?.value;

function update(el: HTMLElement, value: SkeletonDirectiveValue, instance: unknown) {
  let s = states.get(el);
  if (!s) {
    s = { painter: new ElementPainter(el), key: '', options: null, visible: false, value, instance, stop: null };
    states.set(el, s);
    // The theme can change without the component that uses the directive re-rendering
    // (e.g. a toolbar switching the variant): repaint when it does.
    const theme = themeOf(instance);
    if (theme) {
      s.stop = watch(theme, () => {
        const current = states.get(el);
        if (current) update(el, current.value, current.instance);
      }, { deep: true });
    }
    // Hydrating server-rendered HTML: the server put the skeleton classes, variables and
    // attributes on the element (getSSRProps). Remove them so the painter adds them
    // again and therefore also removes them when loading ends.
    if (el.getAttribute('data-allow-mismatch') === SSR_MARKER) {
      el.removeAttribute('data-allow-mismatch');
      Array.from(el.classList).filter((c) => c.startsWith('skx-')).forEach((c) => el.classList.remove(c));
      Array.from(el.style).filter((p) => p.startsWith('--skx-')).forEach((p) => el.style.removeProperty(p));
      if (!el.getAttribute('style')) el.removeAttribute('style');
      el.removeAttribute('aria-busy');
      el.removeAttribute('inert');
    }
  }
  s.value = value;
  s.instance = instance;
  const { loading, own } = parse(value);
  if (!loading) {
    if (s.options) s.painter.clear();
    s.options = null;
    s.key = '';
    return;
  }
  const o = resolveOptions(inherited(instance), own);
  const key = JSON.stringify(o);
  const state = s;
  const changed = key !== s.key;
  if (changed) {
    s.key = key;
    s.options = o;
    s.visible = false;
  }
  // Also when unchanged: Vue may have rewritten the element's class (cheap).
  s.painter.paint(o, o.animate && (!o.lazy || s.visible));
  if (changed) {
    s.painter.decorate(o, (_i, on) => {
      state.visible = on;
      state.painter.setAnimated(o.animate && on);
    });
  }
}

/**
 * Marks one element as a skeleton while loading:
 *
 *   <article v-skeleton="loading">…</article>
 *   <article v-skeleton="{ loading, variant: 'pulse', surfaces: 'outlined' }">…</article>
 */
export const vSkeleton: Directive<HTMLElement, SkeletonDirectiveValue> = {
  mounted: (el, binding) => update(el, binding.value, binding.instance),
  updated: (el, binding) => update(el, binding.value, binding.instance),
  beforeUnmount: (el) => {
    const s = states.get(el);
    s?.stop?.();
    s?.painter.clear();
    states.delete(el);
  },
  // Server rendering: the root classes are in the HTML, so the first paint is a skeleton.
  getSSRProps(binding) {
    const { loading, own } = parse(binding.value);
    if (!loading) return {};
    const o = resolveOptions(inherited(binding.instance), own);
    const props = loadingProps(o, 0, o.animate && !o.lazy);
    // The client render does not have these props until the directive runs.
    return { ...props, class: props.class.join(' '), 'data-allow-mismatch': SSR_MARKER };
  },
};
