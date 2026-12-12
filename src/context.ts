import { computed, inject, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { ResolvedSkeletonOptions, SkeletonOptions } from './options';

/** Default options for every skeleton below the component (or app) that provides them. */
export const SKELETON_OPTIONS: InjectionKey<Readonly<Ref<SkeletonOptions>>> = Symbol('skeletonix:options');

/** Provided by every skeleton to the content inside it. */
export interface SkeletonState {
  /** `true` while this content is inside a loading skeleton. */
  readonly active: Readonly<Ref<boolean>>;
  /** Options of the nearest loading skeleton (used by <SkeletonScope>). */
  readonly activeOptions: Readonly<Ref<ResolvedSkeletonOptions | null>>;
}

export const SKELETON_STATE: InjectionKey<SkeletonState> = Symbol('skeletonix:state');

/**
 * Tells a component whether it is rendered inside a loading skeleton, like
 * react-skeletonix's useSkeleton():
 *
 *   const { loading } = useSkeleton();
 *   // template: {{ loading ? 'Placeholder name' : user.name }}
 */
export function useSkeleton(): { loading: ComputedRef<boolean> } {
  const state = inject(SKELETON_STATE, null);
  return { loading: computed(() => state?.active.value ?? false) };
}
