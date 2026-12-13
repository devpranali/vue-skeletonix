import {
  cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, inject, onBeforeUnmount, onMounted, provide, ref, Text, watch,
  type PropType, type SlotsType, type VNode,
} from 'vue';
import { optionProps, pickOptions, resolveOptions, type ResolvedSkeletonOptions } from './options';
import { SKELETON_OPTIONS, SKELETON_STATE, type SkeletonState } from './context';
import { Decorator, loadingProps } from './utils/paint';

/** Props of the default slot. */
export interface SkeletonSlotProps<T = any> {
  /** The item; while loading the `placeholder-data` (default `null`). Undefined without `data`. */
  item: T;
  index: number;
  /** `true` while this copy is a skeleton. */
  loading: boolean;
}

const WRAPPER_STYLE = { display: 'contents' };

/**
 * Shows its content as a skeleton while `loading` is true. Wraps any content,
 * including your own components; the wrapper has no box (display: contents).
 *
 *   <Skeleton :loading="isLoading">
 *     <ProfileCard :user="user" />
 *   </Skeleton>
 *
 * Lists: pass `data` and use the slot's `item`. While loading, `count` copies are
 * rendered with `placeholder-data` (default `null`); afterwards one per item, with
 * no wrapper element (valid inside <tbody>, <ul>…):
 *
 *   <Skeleton :loading="isLoading" :data="users" :count="5" v-slot="{ item }">
 *     <tr><td>{{ item?.name }}</td></tr>
 *   </Skeleton>
 */
export const Skeleton = defineComponent({
  name: 'Skeleton',
  inheritAttrs: false,
  props: {
    /** Shows the skeleton while `true`. */
    loading: { type: Boolean, default: false },
    /** Items once loaded (array or a single item). Binding it (even to `undefined` while loading) turns on list mode. */
    data: { type: null as unknown as PropType<any>, required: false },
    /** Number of skeleton copies while loading. Default `1`. */
    count: { type: Number, default: 1 },
    /** Item passed to the slot while loading. Default `null`. */
    placeholderData: { type: null as unknown as PropType<any>, default: null },
    /**
     * Wrap the content in a `display: contents` element (default). Set `false` inside
     * <tbody>, <ul> or <select>: the skeleton is then applied to the root elements of
     * the content itself. List mode (`data`) never adds a wrapper.
     */
    showWrapper: { type: Boolean, default: true },
    ...optionProps,
  },
  slots: Object as SlotsType<{ default: SkeletonSlotProps }>,
  setup(props, { slots, attrs }) {
    const inherited = inject(SKELETON_OPTIONS, null);
    const parent = inject(SKELETON_STATE, null);
    // List mode when `data` is bound at all: it is usually still undefined while loading.
    const bound = getCurrentInstance()?.vnode.props;
    const isList = computed(() => !!bound && Object.prototype.hasOwnProperty.call(bound, 'data'));

    const options = computed<ResolvedSkeletonOptions>(() => {
      const own = pickOptions(props);
      const resolved = resolveOptions(inherited?.value, own);
      // List copies are drawn from data (or the placeholder), so everything in them is
      // data: static-content detection only applies when this skeleton asks for it.
      return isList.value && own.dynamic === undefined ? { ...resolved, dynamic: false } : resolved;
    });

    const state: SkeletonState = {
      active: computed(() => props.loading || (parent?.active.value ?? false)),
      activeOptions: computed(() => (props.loading ? options.value : (parent?.activeOptions.value ?? null))),
    };
    provide(SKELETON_STATE, state);

    // Copies in the viewport (lazy); re-rendering adds their animation class.
    const visible = ref(new Set<number>());
    const decorator = new Decorator();
    const wrappers: (Element | null)[] = [];
    let rendered: VNode[][] = [];

    const items = computed<unknown[]>(() => {
      if (props.loading) return Array.from({ length: Math.max(0, Math.floor(props.count || 0)) }, () => props.placeholderData);
      if (!isList.value) return [undefined];
      const d = props.data;
      return d === null || d === undefined ? [] : Array.isArray(d) ? d : [d];
    });

    const animated = (i: number) => options.value.animate && (!options.value.lazy || visible.value.has(i));
    const useWrapper = () => props.showWrapper && !isList.value;

    /** Root elements of the rendered copies (after render). */
    function roots(): Element[] {
      if (useWrapper()) return wrappers.filter((el): el is Element => !!el);
      return rendered.flat().flatMap(elementsOf).filter((el) => el.classList.contains('skx-loading'));
    }

    function redecorate() {
      decorator.clear();
      if (!props.loading) {
        visible.value = new Set();
        return;
      }
      decorator.decorate(roots(), options.value, (i, on) => {
        if (visible.value.has(i) === on) return;
        const next = new Set(visible.value);
        if (on) next.add(i);
        else next.delete(i);
        visible.value = next;
      });
    }

    onMounted(redecorate);
    watch(() => [props.loading, options.value, items.value, props.showWrapper], redecorate, { flush: 'post' });
    onBeforeUnmount(() => decorator.clear());

    return () => {
      const o = options.value;
      const list = items.value;
      wrappers.length = list.length;
      rendered = [];
      return list.map((item, i) => {
        const content = slots.default?.({ item, index: i, loading: props.loading }) ?? [];
        if (useWrapper()) {
          const own = props.loading ? loadingProps(o, i, animated(i), ['skx-wrapper']) : {};
          return h(
            'div',
            { ...(i === 0 ? attrs : {}), ...own, key: i, ref: (el: unknown) => (wrappers[i] = el as Element | null), style: [WRAPPER_STYLE, (own as { style?: object }).style] },
            content,
          );
        }
        const nodes = props.loading ? withProps(content, loadingProps(o, i, animated(i))) : content;
        rendered.push(nodes);
        return h(Fragment, { key: i }, nodes);
      });
    };
  },
});

/** Adds `props` to every root element or component of a slot's content. */
function withProps(nodes: VNode[], props: Record<string, unknown>): VNode[] {
  return nodes.map((n) => {
    if (n.type === Comment || n.type === Text) return n;
    if (n.type === Fragment) return h(Fragment, { key: n.key ?? undefined }, withProps((n.children as VNode[]) ?? [], props));
    return cloneVNode(n, props, true);
  });
}

/** DOM elements a rendered vnode produced at its top level. */
function elementsOf(n: VNode): Element[] {
  if (n.type === Fragment) return ((n.children as VNode[]) ?? []).flatMap(elementsOf);
  if (n.component) return elementsOf(n.component.subTree);
  return n.el && (n.el as Node).nodeType === 1 ? [n.el as Element] : [];
}
