import { computed, defineComponent, h, inject, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue';
import { definedOnly, optionProps, pickOptions } from '../options';
import { SKELETON_OPTIONS, SKELETON_STATE } from '../context';
import { Decorator, loadingProps } from '../utils/paint';

/**
 * Default options for every skeleton inside it, like react-skeletonix's
 * <SkeletonTheme>. Themes can be nested; options on a skeleton win.
 *
 *   <SkeletonTheme variant="pulse" color-scheme="auto">
 *     <App />
 *   </SkeletonTheme>
 */
export const SkeletonTheme = defineComponent({
  name: 'SkeletonTheme',
  props: optionProps,
  setup(props, { slots }) {
    const parent = inject(SKELETON_OPTIONS, null);
    provide(SKELETON_OPTIONS, computed(() => ({ ...definedOnly(parent?.value), ...pickOptions(props) })));
    return () => slots.default?.();
  },
});

// Marker elements recognised by the stylesheet through their tag name and
// data-skeleton attribute. They render as display: contents (no box).
function marker(name: string, tag: string, kind: string) {
  return defineComponent({
    name,
    setup(_, { slots }) {
      return () => h(tag, { 'data-skeleton': kind }, slots.default?.());
    },
  });
}

/** Shown exactly as it is while loading. */
export const SkeletonKeep = marker('SkeletonKeep', 'skx-keep', 'keep');
/** Hidden while loading, but keeps its space (no layout shift). */
export const SkeletonIgnore = marker('SkeletonIgnore', 'skx-ignore', 'ignore');
/** Each direct child becomes one solid skeleton block. */
export const SkeletonUnite = marker('SkeletonUnite', 'skx-unite', 'unite');

/**
 * Applies the nearest loading skeleton to content rendered elsewhere in the DOM,
 * such as a <Teleport> to body (menus, dialogs, tooltips). Renders its content
 * unchanged when nothing is loading.
 *
 *   <Teleport to="body"><SkeletonScope><MenuItems /></SkeletonScope></Teleport>
 */
export const SkeletonScope = defineComponent({
  name: 'SkeletonScope',
  setup(_, { slots }) {
    const state = inject(SKELETON_STATE, null);
    const options = computed(() => state?.activeOptions.value ?? null);
    const el = ref<Element | null>(null);
    const decorator = new Decorator();
    const visible = ref(false);

    function redecorate() {
      decorator.clear();
      if (!options.value || !el.value) return;
      decorator.decorate([el.value], options.value, (_i, on) => (visible.value = on));
    }
    onMounted(redecorate);
    watch(options, redecorate, { flush: 'post' });
    onBeforeUnmount(() => decorator.clear());

    return () => {
      const o = options.value;
      const own = o ? loadingProps(o, 0, o.animate && (!o.lazy || visible.value), ['skx-wrapper']) : {};
      return h('div', { ...own, ref: el, style: [{ display: 'contents' }, (own as { style?: object }).style] }, slots.default?.());
    };
  },
});
