import type { ComponentInternalInstance, Directive, Ref } from 'vue';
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
}

const states = new WeakMap<HTMLElement, State>();

function parse(value: SkeletonDirectiveValue): { loading: boolean; own: SkeletonOptions } {
  if (value && typeof value === 'object') {
    const { loading, ...own } = value;
    return { loading: !!loading, own };
  }
  return { loading: !!value, own: {} };
}

/** Defaults from the nearest <SkeletonTheme> or the plugin, through the component that uses the directive. */
function inherited(instance: unknown): SkeletonOptions | undefined {
  const internal = (instance as { $?: ComponentInternalInstance } | null)?.$ as (ComponentInternalInstance & { provides?: Record<symbol, unknown> }) | undefined;
  const provided = internal?.provides?.[SKELETON_OPTIONS as symbol] as Ref<SkeletonOptions> | undefined;
  return provided?.value;
}

function update(el: HTMLElement, value: SkeletonDirectiveValue, instance: unknown) {
  let s = states.get(el);
  if (!s) {
    s = { painter: new ElementPainter(el), key: '', options: null, visible: false };
    states.set(el, s);
    // Set by getSSRProps for hydration only; the directive owns these props from now on.
    if (el.getAttribute('data-allow-mismatch') === 'class,style,attribute') el.removeAttribute('data-allow-mismatch');
  }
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
    states.get(el)?.painter.clear();
    states.delete(el);
  },
  // Server rendering: the root classes are in the HTML, so the first paint is a skeleton.
  getSSRProps(binding) {
    const { loading, own } = parse(binding.value);
    if (!loading) return {};
    const o = resolveOptions(inherited(binding.instance), own);
    const props = loadingProps(o, 0, o.animate && !o.lazy);
    // The client render does not have these props until the directive runs.
    return { ...props, class: props.class.join(' '), 'data-allow-mismatch': 'class,style,attribute' };
  },
};
