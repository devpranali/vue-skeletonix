# Changelog

## 1.0.1 (2026-12-17)

### Fixed
- Documentation links (README, package homepage and the missing-stylesheet console warning) point to the new site, https://docs.skeletonix.devpranali.com/vue.

## 1.0.0 (2026-12-15)

First release, with the same engine and stylesheet as react-skeletonix and angular-skeletonix.

### Added
- `<Skeleton>`: wraps any content, including your own components, in a `display: contents` root; the components stay mounted when loading ends.
- Lists: bind `data` and use the slot's `item`; `count` copies with `placeholder-data` while loading, no wrapper elements (valid inside `<tbody>`).
- `v-skeleton` directive for a single element (`v-skeleton="loading"` or `v-skeleton="{ loading, ...options }"`).
- `<SkeletonTheme>` and `SkeletonPlugin` (`app.use(SkeletonPlugin, options)`) for app-wide defaults; global registration with typed templates.
- `useSkeleton()`, `<SkeletonKeep>`, `<SkeletonIgnore>`, `<SkeletonUnite>` and `<SkeletonScope>` (for `<Teleport>` content).
- Options: `variant`, `animate`, `duration`, `stagger`, `lazy`, `fillEmpty`, `dynamic`, `baseColor`, `highlightColor`, `colorScheme`,
  `surfaces`, `borderRadius`, `circle`, `container`, `randomWidth`, `excludeSelector`, `exceptTags`, `exceptTagGroups`.
- `dynamic` (default `false`, like react-skeletonix): when `true`, only content waiting for data becomes skeleton; labels, headings and button captions stay visible.
- Adaptive colours on coloured surfaces, SVG chart skeletons, gaps between touching blocks.
- Server rendering (Vue SSR, Nuxt): the skeleton is in the server HTML and hydrates without mismatches; `v-skeleton` takes over the server-rendered marks, so they are removed when loading ends.
- A console warning, with the fix and a docs link, when the stylesheet is not loaded (the most common setup mistake).
- ES module, CommonJS and UMD builds with TypeScript declarations; works from TypeScript and plain JavaScript.
