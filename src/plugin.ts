import { computed, type App, type Plugin } from 'vue';
import { definedOnly, type SkeletonOptions } from './options';
import { SKELETON_OPTIONS } from './context';
import { Skeleton } from './skeleton';
import { SkeletonIgnore, SkeletonKeep, SkeletonScope, SkeletonTheme, SkeletonUnite } from './components/controls';
import { vSkeleton } from './directive';

/**
 * Registers every component and the v-skeleton directive globally, and sets
 * app-wide default options (like a <SkeletonTheme> around the whole app):
 *
 *   app.use(SkeletonPlugin, { variant: 'pulse', colorScheme: 'auto' });
 *
 * Optional: every component and the directive can also be imported where used.
 */
export const SkeletonPlugin: Plugin<[SkeletonOptions?]> = {
  install(app: App, options: SkeletonOptions = {}) {
    app.provide(SKELETON_OPTIONS, computed(() => definedOnly(options)));
    app.component('Skeleton', Skeleton);
    app.component('SkeletonTheme', SkeletonTheme);
    app.component('SkeletonKeep', SkeletonKeep);
    app.component('SkeletonIgnore', SkeletonIgnore);
    app.component('SkeletonUnite', SkeletonUnite);
    app.component('SkeletonScope', SkeletonScope);
    app.directive('skeleton', vSkeleton);
  },
};
