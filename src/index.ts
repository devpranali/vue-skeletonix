/* Public API of vue-skeletonix. */
import { Skeleton } from './skeleton';
import { SkeletonIgnore, SkeletonKeep, SkeletonScope, SkeletonTheme, SkeletonUnite } from './components/controls';
import { vSkeleton } from './directive';

export { Skeleton } from './skeleton';
export type { SkeletonSlotProps } from './skeleton';
export { SkeletonTheme, SkeletonKeep, SkeletonIgnore, SkeletonUnite, SkeletonScope } from './components/controls';
export { vSkeleton } from './directive';
export type { SkeletonDirectiveValue } from './directive';
export { SkeletonPlugin } from './plugin';
export { useSkeleton, SKELETON_OPTIONS, SKELETON_STATE } from './context';
export type { SkeletonState } from './context';
export { SKELETON_DEFAULTS } from './options';
export type {
  SkeletonOptions, ResolvedSkeletonOptions, SkeletonVariant, SkeletonColorScheme, SkeletonSurfaces,
} from './options';
export type { HtmlTagGroup } from './constants/tags';

export default Skeleton;

// Type the globally registered components and directive (app.use(SkeletonPlugin)) in templates.
declare module 'vue' {
  export interface GlobalComponents {
    Skeleton: typeof Skeleton;
    SkeletonTheme: typeof SkeletonTheme;
    SkeletonKeep: typeof SkeletonKeep;
    SkeletonIgnore: typeof SkeletonIgnore;
    SkeletonUnite: typeof SkeletonUnite;
    SkeletonScope: typeof SkeletonScope;
  }
  export interface GlobalDirectives {
    vSkeleton: typeof vSkeleton;
  }
}
