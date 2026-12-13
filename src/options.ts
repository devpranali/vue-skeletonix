import type { PropType } from 'vue';
import type { HtmlTagGroup } from './constants/tags';

export type SkeletonVariant = 'shimmer' | 'pulse' | 'wave' | 'blink' | 'none';
export type SkeletonColorScheme = 'light' | 'dark' | 'auto';
export type SkeletonSurfaces = 'hidden' | 'outlined' | 'visible';

/** Options shared by <Skeleton>, v-skeleton, <SkeletonTheme> and the plugin. Same names and defaults as react-skeletonix. */
export interface SkeletonOptions {
  /** Animation length in seconds. Default `1.5`. */
  duration?: number;
  /** Set `false` for static blocks. Default `true`. */
  animate?: boolean;
  /** Animation style. Default `'shimmer'`. */
  variant?: SkeletonVariant;
  /** Colour of the skeleton blocks. */
  baseColor?: string;
  /** Colour of the moving highlight (shimmer / wave). */
  highlightColor?: string;
  /** Corner radius of text blocks, e.g. `8` or `'0.5rem'`. Default `4px`. */
  borderRadius?: string | number;
  /** Default colours for light or dark UIs; `'auto'` follows the OS. Default `'light'`. */
  colorScheme?: SkeletonColorScheme;
  /**
   * Cards, panels and other containers while loading: `'hidden'` (default)
   * shows only the content blocks, `'outlined'` keeps their borders,
   * `'visible'` keeps their background, border and shadow.
   */
  surfaces?: SkeletonSurfaces;
  /** Render every block as a circle. */
  circle?: boolean;
  /** Render each skeleton root as one solid block. */
  container?: boolean;
  /** Vary the width of text lines, optionally within `[min, max]` percent. */
  randomWidth?: boolean | [number, number];
  /** Show a line for empty text elements (e.g. `<h3>{{ user?.name }}</h3>` before data arrives). Default `true`. */
  fillEmpty?: boolean;
  /**
   * Only draw content that is still waiting for data. Text that is already there
   * while loading (labels, legends, headings, button captions), icons and images with
   * a source stay visible; empty bindings, form fields, charts and media without a
   * source become skeleton. Mark placeholder text with `data-skeleton="dynamic"`.
   * List copies (`:data` with a scoped slot) are always fully drawn unless their own
   * `dynamic` prop is set. Default `false` (everything is drawn), the same as react-skeletonix.
   */
  dynamic?: boolean;
  /** Delay between copies in seconds (`true` = 0.1s). Default `true`. */
  stagger?: boolean | number;
  /** Only animate the copies that are in the viewport. */
  lazy?: boolean;
  /** Elements matching this selector are hidden (space is kept) while loading. */
  excludeSelector?: string;
  /** Tags shown as-is (not masked) while loading, e.g. `['button']`. */
  exceptTags?: string[];
  /** Tag groups shown as-is while loading, e.g. `['MEDIA_TAGS']`. */
  exceptTagGroups?: HtmlTagGroup[];
}

export type ResolvedSkeletonOptions = SkeletonOptions &
  Required<Pick<SkeletonOptions, 'animate' | 'variant' | 'colorScheme' | 'surfaces' | 'fillEmpty' | 'dynamic' | 'stagger' | 'lazy'>>;

export const SKELETON_DEFAULTS: ResolvedSkeletonOptions = {
  animate: true,
  variant: 'shimmer',
  colorScheme: 'light',
  surfaces: 'hidden',
  fillEmpty: true,
  dynamic: false,
  stagger: true,
  lazy: false,
};

/** Copies only the keys that are set, so `undefined` never overrides an inherited value. */
export function definedOnly<O extends object>(obj: O | null | undefined): Partial<O> {
  const out: Partial<O> = {};
  if (!obj) return out;
  (Object.keys(obj) as (keyof O)[]).forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
}

/** Inherited defaults merged with per-skeleton options. */
export function resolveOptions(inherited: SkeletonOptions | null | undefined, own: SkeletonOptions | null | undefined): ResolvedSkeletonOptions {
  return { ...SKELETON_DEFAULTS, ...definedOnly(inherited), ...definedOnly(own) };
}

// `default: undefined` everywhere: an option that is not set must stay undefined (Vue
// would turn a missing Boolean prop into `false`), so the inherited default applies.
const optional = <T>(type: PropType<T>) => ({ type, default: undefined });

/** Every option as a component prop (kebab-case in templates: `fill-empty`, `random-width`…). */
export const optionProps = {
  duration: optional(Number),
  animate: optional(Boolean),
  variant: optional(String as PropType<SkeletonVariant>),
  baseColor: optional(String),
  highlightColor: optional(String),
  borderRadius: optional([String, Number] as PropType<string | number>),
  colorScheme: optional(String as PropType<SkeletonColorScheme>),
  surfaces: optional(String as PropType<SkeletonSurfaces>),
  circle: optional(Boolean),
  container: optional(Boolean),
  randomWidth: optional([Boolean, Array] as PropType<boolean | [number, number]>),
  fillEmpty: optional(Boolean),
  dynamic: optional(Boolean),
  stagger: optional([Boolean, Number] as PropType<boolean | number>),
  lazy: optional(Boolean),
  excludeSelector: optional(String),
  exceptTags: optional(Array as PropType<string[]>),
  exceptTagGroups: optional(Array as PropType<HtmlTagGroup[]>),
} as const;

export const OPTION_KEYS = Object.keys(optionProps) as (keyof SkeletonOptions)[];

/** The options set on a component's props. */
export function pickOptions(props: Partial<Record<keyof SkeletonOptions, unknown>>): SkeletonOptions {
  const out: Record<string, unknown> = {};
  for (const key of OPTION_KEYS) if (props[key] !== undefined) out[key] = props[key];
  return out as SkeletonOptions;
}
