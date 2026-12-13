# vue-skeletonix

[![npm version](https://img.shields.io/npm/v/vue-skeletonix.svg?style=flat-square)](https://www.npmjs.com/package/vue-skeletonix)
[![npm downloads](https://img.shields.io/npm/dm/vue-skeletonix.svg?style=flat-square)](https://www.npmjs.com/package/vue-skeletonix)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Vue](https://img.shields.io/badge/Vue-3.3%2B-42b883.svg?style=flat-square)](https://vuejs.org)

**[👉 Full Documentation & Live Examples](https://doc.react-skeletonix.devpranali.com/vue)**

**Wrap any component and get its skeleton automatically.** `vue-skeletonix` masks your *real* UI while it loads: text becomes grey lines, images, buttons and inputs become blocks, and the layout stays exactly the same. No separate skeleton components to design or keep in sync.

- 🧠 **Automatic**: works on plain HTML, your own components, nested components and third-party components
- 🏷️ **Static UI stays visible**: labels, headings and buttons stay readable; only the values waiting for data become skeleton (`dynamic`, on by default)
- 🧩 **Built for complex UIs**: paragraphs become separate lines, empty fields still show a line, tables, forms, SVG and canvas charts, `<Teleport>` menus and nested skeletons
- 📐 **Layout-safe**: no size or display changes; the wrapper is `display: contents`, and lists add no wrapper at all, so `<tbody>` stays valid
- 🎨 **Themeable**: shimmer, pulse, wave, blink or static; light/dark/auto colours; coloured surfaces get matching skeleton colours
- ♿ **Accessible**: loading content is `inert` and `aria-busy`, and respects `prefers-reduced-motion`
- 🟦 **TypeScript and JavaScript**: typed props and slots (also for global registration), ES module, CommonJS and a `<script>` tag build; Vue 3.3+, Nuxt and SSR ready, no dependencies besides Vue

Same engine and stylesheet as [react-skeletonix](https://www.npmjs.com/package/react-skeletonix) and [angular-skeletonix](https://www.npmjs.com/package/angular-skeletonix), so a screen looks the same in all three.

## Installation

```bash
npm install vue-skeletonix
```

Import the stylesheet once, e.g. in `main.ts` / `main.js`:

```js
import 'vue-skeletonix/style.css';
```

Optionally register everything globally and set app-wide defaults:

```js
import { createApp } from 'vue';
import { SkeletonPlugin } from 'vue-skeletonix';
import 'vue-skeletonix/style.css';
import App from './App.vue';

createApp(App).use(SkeletonPlugin, { variant: 'pulse' }).mount('#app');
```

Without the plugin, import what you use: `import { Skeleton, vSkeleton } from 'vue-skeletonix'`.

## Quick start: wrap your components

TypeScript:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Skeleton } from 'vue-skeletonix';
import UserCard from './UserCard.vue';

const loading = ref(true);
const user = ref<User>();   // undefined while loading
</script>

<template>
  <Skeleton :loading="loading">
    <UserCard :user="user" />
  </Skeleton>
</template>
```

JavaScript (identical, without types):

```vue
<script setup>
import { ref } from 'vue';
import { Skeleton } from 'vue-skeletonix';
import UserCard from './UserCard.vue';

const loading = ref(true);
const user = ref();
</script>

<template>
  <Skeleton :loading="loading">
    <UserCard :user="user" />
  </Skeleton>
</template>
```

While `loading` is `true`, `UserCard` is rendered with its real layout and every value becomes a skeleton block. Your component needs no changes: it renders empty bindings such as `{{ user?.name }}` while the data is `undefined`, and each empty value still gets a line. When `loading` is `false`, everything the skeleton added is removed and the component stays mounted (no remount, state kept).

### One element: `v-skeleton`

```vue
<article class="card" v-skeleton="loading">
  <img :src="user?.avatar" alt="" />
  <h3>{{ user?.name }}</h3>
  <button type="button">Follow</button>
</article>

<!-- with options -->
<article v-skeleton="{ loading, variant: 'pulse', surfaces: 'outlined' }">…</article>
```

Use `import { vSkeleton } from 'vue-skeletonix'` in `<script setup>`, or the plugin.

> **Tip:** an element with no text and no size has nothing to show. Empty text elements (`h1`–`h6`, `p`, `td`, `li`…) get a line automatically (`fillEmpty`); give empty inline elements (`<span>`, `<strong>`) placeholder text or a size.

## Data from an API

Bind `loading` to the request state and pass the data as it is (`undefined` while loading):

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Skeleton } from 'vue-skeletonix';

const product = ref<Product>();
const loading = ref(true);
onMounted(async () => {
  try {
    product.value = await fetch('/api/products/42').then((r) => r.json());
  } finally {
    loading.value = false;   // also on errors: show your error UI, not an endless skeleton
  }
});
</script>

<template>
  <Skeleton :loading="loading">
    <ProductView :product="product" />
  </Skeleton>
</template>
```

With Nuxt: `const { data, status } = await useFetch('/api/products/42')` and `:loading="status === 'pending'"`. With TanStack Query: `const { data, isPending } = useQuery(…)` and `:loading="isPending"`.

## Lists and tables

Bind `data` and use the slot's `item`. While loading, `count` copies are rendered with `placeholder-data` (or `null`); afterwards one per item. No wrapper element is added, so it is valid inside `<tbody>`, `<ul>` and `<select>`:

```vue
<tbody>
  <Skeleton :loading="loading" :data="users" :count="6" v-slot="{ item }">
    <tr>
      <td>{{ item?.name }}</td>
      <td>{{ item?.email }}</td>
    </tr>
  </Skeleton>
</tbody>
```

The slot also gets `index` and `loading`. A row that is a component needs a single root element (it receives the skeleton classes). List copies are drawn from placeholder data, so they are always fully skeleton (`dynamic` does not apply unless set on this skeleton).

## Static UI stays visible: `dynamic`

On by default. While loading, your bindings render empty, so vue-skeletonix can tell what is static: labels, legends, headings, button captions, icons and images with a source stay visible; empty values, form fields, toggles, charts and images without a source become skeleton.

```vue
<form v-skeleton="loading">
  <label>First name <input :value="profile?.firstName ?? ''" /></label>   <!-- label visible, input skeleton -->
  <h3>{{ profile?.title }}</h3>                                         <!-- empty: skeleton line -->
  <button type="submit">Save changes</button>                           <!-- visible -->
</form>
```

- Text that is placeholder data, or mixes data with fixed words (`{{ count }} reviews`), needs `data-skeleton="dynamic"`.
- `:dynamic="false"` draws everything, including static text (like react-skeletonix 2.x).

## How blocks are chosen

| Element | While loading |
| :--- | :--- |
| Text: `p`, `h1`–`h6`, `label`, and any element that only contains text | One rounded bar per line of text |
| Text mixed with inline elements: `<span>$<b>9</b>.99</span>` | One text line |
| Text next to form fields or blocks: `<label>Name <input/></label>` | A bar behind the text only; the field gets its own shape |
| Empty text while data is undefined: `<h3>{{ user?.name }}</h3>`, `<td></td>` | Still one line (see `fillEmpty`) |
| `img`, `svg`, `input`, `textarea`, `select`, `button` | A block of the same size and shape |
| `video`, `canvas`, `iframe`, checkboxes, radios, sliders, `progress`, `meter` | A solid block covering the element |
| Large SVG charts | Bars, lines and labels keep their geometry in the skeleton colour |
| Blocks that touch each other (menu items, segmented buttons) | Separate blocks with a small gap; layout unchanged |
| Layout containers (cards, rows, grids, tables) | Invisible background/border; layout unchanged (see `surfaces`) |

### Card surfaces

```vue
<Skeleton :loading="loading" surfaces="visible">   <!-- 'hidden' | 'outlined' | 'visible' -->
  <KanbanBoard />
</Skeleton>
```

| `surfaces` | Cards, panels and other containers while loading |
| :--- | :--- |
| `'hidden'` (default) | Invisible: only the content blocks show |
| `'outlined'` | Borders kept, backgrounds and shadows hidden (a wireframe look) |
| `'visible'` | Background, border and shadow kept; coloured surfaces get matching skeleton colours |

## Controlling the output

```vue
<Skeleton :loading="loading">
  <SkeletonKeep><AppLogo /></SkeletonKeep>          <!-- shown as is -->
  <SkeletonIgnore><AppBadge /></SkeletonIgnore>     <!-- invisible, keeps its space -->
  <SkeletonUnite><AppChart /></SkeletonUnite>       <!-- one solid block -->
  <h2>Dashboard</h2>
</Skeleton>
```

The same works on any element:

| Attribute / class | Effect |
| :--- | :--- |
| `data-skeleton="keep"` or `.not-skeleton` | Shown as is, including its children |
| `data-skeleton="ignore"` | Hidden while loading, space kept |
| `data-skeleton="unite"` | One solid block |
| `data-skeleton="dynamic"` | Always drawn as skeleton (placeholder or mixed text) |
| `data-skeleton="block"` / `.sk-block`, `data-skeleton="line"` / `.sk-line` | Force a block or a text line |
| `.sk-circle`, `.sk-pill`, `.sk-rect` | Force a shape |

Or by selector: `<Skeleton :loading="loading" :except-tags="['button']" exclude-selector=".badge">`.

## Complex UIs

**Know you are inside a skeleton.** `useSkeleton()` returns `{ loading }`, `true` while the nearest skeleton is loading:

```vue
<script setup>
import { useSkeleton } from 'vue-skeletonix';
const props = defineProps({ value: Number });
const { loading } = useSkeleton();
</script>

<template><strong>{{ loading ? '$00.00' : '$' + props.value }}</strong></template>
```

**Teleport, menus and dialogs** render outside the skeleton's DOM. Wrap their content in `<SkeletonScope>` to join the nearest loading skeleton:

```vue
<Teleport to="body">
  <SkeletonScope><MenuItems /></SkeletonScope>
</Teleport>
```

**Long lists.** For hundreds of rows use `lazy`: only the rows on screen animate. `<Skeleton :loading :data :count="200" lazy v-slot="{ item }">`.

**Nested skeletons.** A skeleton inside a loading skeleton is masked by the outer one, can load on its own, and `useSkeleton()` reports `true` inside either.

## API

| Export | Kind | Description |
| :--- | :--- | :--- |
| `Skeleton` (also the default export) | component | Wraps any content, or renders a list with `data`. Every option is a prop. |
| `vSkeleton` | directive | `v-skeleton="loading"` or `v-skeleton="{ loading, ...options }"` on one element. |
| `SkeletonTheme` | component | Default options for everything inside it (nestable). |
| `SkeletonKeep`, `SkeletonIgnore`, `SkeletonUnite` | components | Control how their content is drawn. |
| `SkeletonScope` | component | Content rendered elsewhere (`<Teleport>`) joins the nearest skeleton. |
| `SkeletonPlugin` | plugin | `app.use(SkeletonPlugin, options)`: global registration and app-wide defaults. |
| `useSkeleton()` | composable | `{ loading: ComputedRef<boolean> }`. |
| `SKELETON_DEFAULTS`, `SKELETON_OPTIONS`, `SKELETON_STATE` | constants / keys | Library defaults and the injection keys. |

### `<Skeleton>` props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| **`loading`** | `boolean` | `false` | Show the skeleton or the real content. |
| `data` | `any[] \| any` | | Items once loaded. Binding it turns on list mode (slot `item`). |
| `count` | `number` | `1` | Number of skeleton copies while loading. |
| `placeholder-data` | `any` | `null` | Item passed to the slot while loading. |
| `show-wrapper` | `boolean` | `true` | `false`: no wrapper; the content's root elements become the skeleton roots. |

### Options

Props of `<Skeleton>` and `<SkeletonTheme>`, keys of `v-skeleton="{ … }"` and of the plugin options (kebab-case in templates).

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `variant` | `'shimmer' \| 'pulse' \| 'wave' \| 'blink' \| 'none'` | `'shimmer'` | Animation style. |
| `animate` | `boolean` | `true` | `false` renders static blocks. |
| `duration` | `number` | `1.5` | Animation length in seconds. |
| `stagger` | `boolean \| number` | `true` | Delay between copies (`true` = `0.1`s). |
| `lazy` | `boolean` | `false` | Only animate copies in the viewport. |
| `dynamic` | `boolean` | `true` | Only draw content waiting for data; static labels and captions stay visible. |
| `fill-empty` | `boolean` | `true` | Show a line for empty text elements. |
| `base-color` | `string` | `#f0f0f0` | Block colour. |
| `highlight-color` | `string` | `#fcfcfc` | Shimmer/wave highlight colour. |
| `color-scheme` | `'light' \| 'dark' \| 'auto'` | `'light'` | Default colours; `auto` follows the OS. |
| `surfaces` | `'hidden' \| 'outlined' \| 'visible'` | `'hidden'` | Keep the borders or the whole surface of cards and panels. |
| `border-radius` | `number \| string` | `4px` | Radius of text lines. |
| `circle` | `boolean` | `false` | Render every block as a circle. |
| `container` | `boolean` | `false` | Render each root as one solid block. |
| `random-width` | `boolean \| [min, max]` | `false` | Vary text line widths (stable between renders and SSR). |
| `exclude-selector` | `string` | | Elements hidden while loading (space kept). |
| `except-tags` | `string[]` | | Tags shown as is, e.g. `['button']`. |
| `except-tag-groups` | `HtmlTagGroup[]` | | Groups shown as is, e.g. `['MEDIA_TAGS']`. |

## TypeScript and JavaScript

Types ship with the package. Props, the slot (`item`, `index`, `loading`) and the directive value are typed in templates (Volar / `vue-tsc`), including components registered globally by the plugin.

```ts
import type {
  SkeletonOptions, SkeletonVariant, SkeletonColorScheme, SkeletonSurfaces,
  SkeletonSlotProps, SkeletonDirectiveValue, SkeletonState, HtmlTagGroup,
} from 'vue-skeletonix';
```

JavaScript works the same way (ES modules or `require('vue-skeletonix')`). Without a build step, use the UMD build after Vue's global build; it exposes `window.VueSkeletonix`:

```html
<link rel="stylesheet" href="https://unpkg.com/vue-skeletonix@1/dist/style.css" />
<script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
<script src="https://unpkg.com/vue-skeletonix@1/dist/vue-skeletonix.umd.js"></script>
<script>
  Vue.createApp({ /* … */ }).use(VueSkeletonix.SkeletonPlugin).mount('#app');
</script>
```

## Theming

```vue
<SkeletonTheme color-scheme="auto" variant="wave" :duration="2">
  <RouterView />
</SkeletonTheme>
```

Or app-wide with `app.use(SkeletonPlugin, { … })`, or CSS variables:

```css
:root {
  --skx-base-color: #e5e7eb;
  --skx-highlight-color: #f3f4f6;
  --skx-duration: 1.2s;
  --skx-border-radius: 6px;
  --skx-line-gap: 0.2em;
}
```

## SSR and Nuxt

The skeleton classes and attributes are rendered on the server (also by `v-skeleton`), so the first HTML already shows the skeleton; the per-element pass runs in the browser after hydration, and `random-width` is deterministic, so there are no hydration mismatches. In Nuxt, add the stylesheet to `css` in `nuxt.config.ts` and register the plugin in `plugins/skeleton.ts`:

```ts
// nuxt.config.ts
export default defineNuxtConfig({ css: ['vue-skeletonix/style.css'] });

// plugins/skeleton.ts
import { SkeletonPlugin } from 'vue-skeletonix';
export default defineNuxtPlugin((nuxtApp) => nuxtApp.vueApp.use(SkeletonPlugin));
```

## Accessibility

While loading, every skeleton root gets `aria-busy="true"` and `inert`: placeholder text is not announced, and nothing inside can be focused or clicked. Animations stop when the user prefers reduced motion.

## Browser support

All evergreen browsers. Per-line text bars need the `lh` unit (Chrome 109+, Safari 16.4+, Firefox 120+); older browsers show one block per paragraph. Text next to form fields is drawn with the CSS Custom Highlight API (Chrome 105+, Safari 17.2+, Firefox 140+); older browsers leave that text blank.

**Known limitations**
- Text next to form fields or blocks is drawn as a static bar: it does not shimmer.
- Content kept with `<SkeletonKeep>` is visible but not interactive while loading (the skeleton is `inert`).
- In list mode, a row component with several root elements does not receive the skeleton classes; give it one root.
- `v-skeleton` takes its defaults from `<SkeletonTheme>` components *above* the component that uses it (a theme rendered in the same template does not apply to it), and it follows theme changes.
- A directive cannot provide anything to child components: `useSkeleton()` and `<SkeletonScope>` see the nearest `<Skeleton>` component, not `v-skeleton`. Use `<Skeleton>` when children need to know.

## Coming from react-skeletonix or angular-skeletonix

| react-skeletonix | angular-skeletonix | vue-skeletonix |
| :--- | :--- | :--- |
| `<Skeleton loading>` | `<skx-skeleton [loading]>` / `[skeleton]` | `<Skeleton :loading>` / `v-skeleton` |
| `<Skeleton data count>{(item) => …}` | `*skeletonFor` | `<Skeleton :data :count v-slot="{ item }">` |
| `<SkeletonTheme>` | `provideSkeleton()` | `<SkeletonTheme>` / `SkeletonPlugin` |
| `useSkeleton()` | `injectSkeletonState()` | `useSkeleton()` |
| `SkeletonScope` | `<skx-skeleton-scope>` | `<SkeletonScope>` |

Options, CSS classes, `data-skeleton` attributes and CSS variables are the same in all three.

## Development

```bash
npm install
npm run check   # lint + typecheck + unit tests
npm run build   # dist/: ESM, CommonJS, UMD, types and style.css
```

`src/utils/marks.ts`, `src/utils/highlights.ts`, `src/constants/tags.ts` and `src/style.css` are shared with [react-skeletonix](https://github.com/devpranali/react-skeletonix) and must stay identical to it (apart from the log prefix). Change them there first, then copy them here.

## License

MIT © Amit Kumar
