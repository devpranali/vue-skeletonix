# vue-skeletonix

[![npm version](https://img.shields.io/npm/v/vue-skeletonix.svg?style=flat-square)](https://www.npmjs.com/package/vue-skeletonix)
[![npm downloads](https://img.shields.io/npm/dm/vue-skeletonix.svg?style=flat-square)](https://www.npmjs.com/package/vue-skeletonix)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Vue](https://img.shields.io/badge/Vue-3.3%2B-42b883.svg?style=flat-square)](https://vuejs.org)

**Automatic skeleton loaders for Vue 3 and Nuxt.** Wrap any component in `<Skeleton>` and, while your data loads, it is shown as a grey placeholder with exactly the same layout: text becomes lines, images and buttons become blocks. You never draw a skeleton by hand.

**📖 Documentation: [doc.react-skeletonix.devpranali.com/vue](https://doc.react-skeletonix.devpranali.com/vue)**
&nbsp;·&nbsp; [Quick Start](https://doc.react-skeletonix.devpranali.com/vue/quick-start)
&nbsp;·&nbsp; [Guides](https://doc.react-skeletonix.devpranali.com/vue/guides)
&nbsp;·&nbsp; [13 Examples](https://doc.react-skeletonix.devpranali.com/vue/examples)
&nbsp;·&nbsp; [API Reference](https://doc.react-skeletonix.devpranali.com/vue/api)
&nbsp;·&nbsp; [For AI assistants](#for-ai-assistants-and-llms)

```vue
<Skeleton :loading="loading">
  <UserCard :user="user" />   <!-- your normal component, unchanged -->
</Skeleton>
```

- ✅ **No extra work**: no placeholder components to build or keep in sync with your real UI
- ✅ **Your layout stays the same**: nothing jumps when the data arrives
- ✅ **Smart (optional)**: with `dynamic`, labels, headings and buttons stay readable and only the values that are still loading become grey
- ✅ **TypeScript and JavaScript**: typed in templates, or use it from plain JavaScript and even a `<script>` tag
- ✅ **Vue 3.3+, Nuxt and SSR**, lists and tables, charts, dark mode, accessible, no dependencies besides Vue

---

## Contents

1. [Install and set up (1 minute)](#1-install-and-set-up-1-minute)
2. [Wrap a component](#2-wrap-a-component)
3. [Load data from an API](#3-load-data-from-an-api)
4. [Lists and tables](#4-lists-and-tables)
5. [One element: `v-skeleton`](#5-one-element-v-skeleton)
6. [What stays visible (`dynamic`)](#6-what-stays-visible-dynamic)
7. [Options and themes](#7-options-and-themes)
8. [More features](#8-more-features)
9. [Common problems](#9-common-problems)
10. [API at a glance](#10-api-at-a-glance)
11. [TypeScript, JavaScript and Nuxt](#11-typescript-javascript-and-nuxt)
12. [For AI assistants and LLMs](#for-ai-assistants-and-llms)

---

## 1. Install and set up (1 minute)

```bash
npm install vue-skeletonix
```

Import the stylesheet **once**, in `main.ts` or `main.js`. Without it the skeletons are invisible (the library warns in the console if you forget):

```js
import 'vue-skeletonix/style.css';
```

Optional: register everything globally and choose app-wide defaults:

```js
import { createApp } from 'vue';
import { SkeletonPlugin } from 'vue-skeletonix';
import 'vue-skeletonix/style.css';
import App from './App.vue';

createApp(App).use(SkeletonPlugin, { variant: 'pulse' }).mount('#app');
```

Without the plugin, import what you use in each component: `import { Skeleton } from 'vue-skeletonix'`.

📖 More: [Quick Start](https://doc.react-skeletonix.devpranali.com/vue/quick-start) (also for Nuxt and for use without a build step)

## 2. Wrap a component

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Skeleton } from 'vue-skeletonix';
import UserCard from './UserCard.vue';

const loading = ref(true);
const user = ref<{ name: string; email: string }>();   // undefined while loading
</script>

<template>
  <Skeleton :loading="loading">
    <UserCard :user="user" />
  </Skeleton>
</template>
```

`UserCard` is a normal component that knows nothing about skeletons:

```vue
<script setup lang="ts">
defineProps<{ user?: { name: string; email: string } }>();
</script>

<template>
  <article class="card">
    <h3>{{ user?.name }}</h3>          <!-- empty while loading: drawn as a grey line -->
    <p>{{ user?.email }}</p>
    <button type="button">Follow</button>   <!-- grey too; with `dynamic` it stays visible -->
  </article>
</template>
```

How it works, in three sentences:

1. While `loading` is `true`, your component is rendered as usual, but with `user` still `undefined`, so its values are empty.
2. vue-skeletonix draws every empty value, image and field as a grey block in its real position and size.
3. When `loading` becomes `false`, everything it added is removed. Your component stays mounted and keeps its state.

JavaScript is the same without the types (`<script setup>`, `ref()` instead of `ref<…>()`).

📖 More: [Wrapping components](https://doc.react-skeletonix.devpranali.com/vue/guides#wrapping-components)

## 3. Load data from an API

Two rules: **`loading` follows the request**, and **pass the data as it is** (it is `undefined` until it arrives).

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
    loading.value = false;   // also on errors: show your error message, not an endless skeleton
  }
});
</script>

<template>
  <Skeleton :loading="loading">
    <ProductView :product="product" />
  </Skeleton>
</template>
```

| You use | Bind `loading` to |
| :--- | :--- |
| `fetch` / axios | your own `loading` ref (as above) |
| Nuxt `useFetch` / `useAsyncData` | `status === 'pending'` |
| TanStack Query (Vue Query) | `isPending` (not `isFetching`, so a background refresh keeps the real data on screen) |
| Pinia store | the store's `loading` state |

📖 More: [Load data from an API](https://doc.react-skeletonix.devpranali.com/vue/guides#api-data) (fetch, a reusable composable, Nuxt, Vue Query, Pinia)

## 4. Lists and tables

Bind the array to `data` and use the slot's `item`. While loading, `count` placeholder copies are shown; afterwards one per item. No extra element is added, so it works directly inside `<tbody>`, `<ul>` and `<select>`:

```vue
<tbody>
  <Skeleton :loading="loading" :data="users" :count="5" v-slot="{ item }">
    <tr>
      <td>{{ item?.name }}</td>
      <td>{{ item?.email }}</td>
    </tr>
  </Skeleton>
</tbody>
```

- `item` is `null` while loading (use `item?.name`), or pass `:placeholder-data="{ name: 'Loading name' }"` to give the lines a realistic width.
- The slot also gives you `index` and `loading`.

📖 More: [Lists and tables](https://doc.react-skeletonix.devpranali.com/vue/guides#lists-and-tables)

## 5. One element: `v-skeleton`

For a single element in your own template, the directive is shorter:

```vue
<script setup>
import { vSkeleton } from 'vue-skeletonix';   // not needed with the plugin
</script>

<template>
  <article class="card" v-skeleton="loading">
    <img :src="profile?.avatar" alt="" />
    <h3>{{ profile?.name }}</h3>
  </article>

  <!-- with options -->
  <article v-skeleton="{ loading, variant: 'pulse' }">…</article>
</template>
```

`<Skeleton>` or `v-skeleton`? Use `<Skeleton>` to wrap components, lists, or when child components call `useSkeleton()`; use `v-skeleton` for one element in your own template.

## 6. What stays visible (`dynamic`)

Off by default, exactly like react-skeletonix: everything inside a loading skeleton turns grey. Add `dynamic` and only content that is still waiting for data turns grey; labels, headings, legends and button captions are already there while loading, so they stay readable:

```vue
<form v-skeleton="{ loading, dynamic: true }">
  <label>First name <input :value="profile?.firstName ?? ''" /></label>   <!-- label visible, input grey -->
  <button type="submit">Save</button>                                   <!-- visible -->
</form>
```

- Text that is placeholder data, or mixes data with fixed words (`{{ count }} reviews`), needs `data-skeleton="dynamic"` to be drawn grey.
- Turn it on for a whole area or app with `<SkeletonTheme dynamic>` or `app.use(SkeletonPlugin, { dynamic: true })`.

📖 More: [Static UI and dynamic content](https://doc.react-skeletonix.devpranali.com/vue/guides#static-and-dynamic)

## 7. Options and themes

Every option is a prop (kebab-case in templates):

```vue
<Skeleton :loading="loading" variant="wave" surfaces="outlined" color-scheme="auto" :random-width="[50, 95]">
  <ProductCard :product="product" />
</Skeleton>
```

Set defaults for a whole area, or the whole app, with `<SkeletonTheme>` (or the plugin options):

```vue
<SkeletonTheme variant="pulse" color-scheme="auto">
  <RouterView />
</SkeletonTheme>
```

| Option | Default | What it does |
| :--- | :--- | :--- |
| `variant` | `'shimmer'` | Animation: `'shimmer'`, `'pulse'`, `'wave'`, `'blink'` or `'none'` |
| `surfaces` | `'hidden'` | Cards and panels: `'hidden'`, keep their border (`'outlined'`), or keep the whole card (`'visible'`) |
| `color-scheme` | `'light'` | `'light'`, `'dark'`, or `'auto'` (follows the system) |
| `dynamic` | `false` | `true`: keep fixed text visible; only loading values turn grey |
| `animate` | `true` | `false` for static grey blocks |
| `duration` | `1.5` | Animation length in seconds |
| `random-width` | `false` | Vary line widths: `true` or `[min, max]` percent |
| `fill-empty` | `true` | Draw a line for empty text elements |
| `lazy` | `false` | Only animate copies on screen (long lists) |
| `stagger` | `true` | Delay between list copies (`true` = 0.1 s) |
| `border-radius` | `4px` | Corner radius of text lines |
| `circle` / `container` | `false` | Every block round / the whole thing one block |
| `base-color` / `highlight-color` | | Your own colours |
| `exclude-selector` | | Hide matching elements while loading (space kept) |
| `except-tags` / `except-tag-groups` | | Tags shown as they are, e.g. `['button']` |

📖 More: [Options, themes and defaults](https://doc.react-skeletonix.devpranali.com/vue/guides#defaults) · [all options](https://doc.react-skeletonix.devpranali.com/vue/api#options) · [dark mode](https://doc.react-skeletonix.devpranali.com/vue/guides#dark-mode)

## 8. More features

| Feature | How | Docs |
| :--- | :--- | :--- |
| Keep / hide / merge parts | `<SkeletonKeep>`, `<SkeletonIgnore>`, `<SkeletonUnite>`, or `data-skeleton="keep \| ignore \| unite"` | [Controlling what is drawn](https://doc.react-skeletonix.devpranali.com/vue/guides#controlling) |
| Placeholder text in a child | `const { loading } = useSkeleton()` | [useSkeleton()](https://doc.react-skeletonix.devpranali.com/vue/guides#placeholder-text) |
| Menus and dialogs in `<Teleport>` | wrap their content in `<SkeletonScope>` | [Teleport](https://doc.react-skeletonix.devpranali.com/vue/guides#teleport) |
| Coloured cards and charts | `surfaces="visible"`; SVG charts keep their bars | [Surfaces and charts](https://doc.react-skeletonix.devpranali.com/vue/guides#surfaces-and-charts) |
| Long lists | `lazy` | [Lists and tables](https://doc.react-skeletonix.devpranali.com/vue/guides#lists-and-tables) |
| Nested skeletons | a `<Skeleton>` inside a `<Skeleton>` can load on its own | [Examples](https://doc.react-skeletonix.devpranali.com/vue/examples#nested) |
| Accessibility | loading content is `inert` and `aria-busy`; respects reduced motion | [Accessibility](https://doc.react-skeletonix.devpranali.com/vue/guides#accessibility) |

## 9. Common problems

| Problem | Why | Fix |
| :--- | :--- | :--- |
| Nothing turns grey, and the console says the stylesheet is not loaded | `style.css` is not imported | `import 'vue-skeletonix/style.css'` once (Nuxt: `css: ['vue-skeletonix/style.css']`) |
| An empty `<span>` or `<strong>` is invisible while loading | an empty inline element has no size | use a block element (`<p>`, `<h3>`, `<div>`), or give it placeholder text with `data-skeleton="dynamic"` |
| Labels or buttons should stay visible | by default everything turns grey (like react-skeletonix) | add `dynamic` |
| Placeholder text stays visible instead of turning grey | with `dynamic`, text that is already there counts as fixed | add `data-skeleton="dynamic"` to it |
| `<div>` inside `<tbody>` warning / broken table | a wrapper element in a table | use list mode (`:data`), or `:show-wrapper="false"` |
| `useSkeleton()` is always `false` | it was used inside `v-skeleton` | a directive cannot share state with children: use `<Skeleton>` there |
| A teleported menu or dialog is not grey | it renders outside the skeleton | wrap its content in `<SkeletonScope>` |
| The skeleton never ends after an error | `loading` was not reset | set `loading` to `false` in `finally` and show your error |
| A list row component gets no skeleton | the component has several root elements | give it one root element |

Still stuck? Read the [Guides](https://doc.react-skeletonix.devpranali.com/vue/guides) or [open an issue](https://github.com/devpranali/vue-skeletonix/issues).

## 10. API at a glance

| Export | What it is |
| :--- | :--- |
| `Skeleton` (also the default export) | Component: wraps content, or renders a list with `data` |
| `vSkeleton` | Directive: `v-skeleton="loading"` or `v-skeleton="{ loading, ...options }"` |
| `SkeletonTheme` | Component: default options for everything inside it |
| `SkeletonPlugin` | Plugin: `app.use(SkeletonPlugin, options)` registers everything and sets defaults |
| `useSkeleton()` | Composable: `{ loading }`, `true` inside a loading `<Skeleton>` |
| `SkeletonKeep`, `SkeletonIgnore`, `SkeletonUnite` | Components: show as is / hide (keep space) / one block |
| `SkeletonScope` | Component: applies the skeleton to `<Teleport>` content |

`<Skeleton>` props: `loading`, `data`, `count` (default `1`), `placeholder-data` (default `null`), `show-wrapper` (default `true`), plus every option. Slot: `{ item, index, loading }`.

📖 Full reference: [API Reference](https://doc.react-skeletonix.devpranali.com/vue/api)

## 11. TypeScript, JavaScript and Nuxt

- **TypeScript**: types are included. Props, the list slot and the `v-skeleton` value are checked in templates by Volar / `vue-tsc`, also when registered globally by the plugin. Types: `SkeletonOptions`, `SkeletonSlotProps`, `SkeletonDirectiveValue`, `SkeletonVariant`, `SkeletonSurfaces`, `SkeletonColorScheme`.
- **JavaScript**: works the same with ES modules or `require('vue-skeletonix')`. Without a build step, load the UMD build after Vue; it exposes `window.VueSkeletonix`:

```html
<link rel="stylesheet" href="https://unpkg.com/vue-skeletonix@1/dist/style.css" />
<script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
<script src="https://unpkg.com/vue-skeletonix@1/dist/vue-skeletonix.umd.js"></script>
<script>
  Vue.createApp({ /* … */ }).use(VueSkeletonix.SkeletonPlugin).mount('#app');
</script>
```

- **Nuxt / SSR**: the skeleton is rendered into the server HTML and hydrates without warnings.

```ts
// nuxt.config.ts
export default defineNuxtConfig({ css: ['vue-skeletonix/style.css'] });
```

```ts
// plugins/skeleton.ts
import { SkeletonPlugin } from 'vue-skeletonix';

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(SkeletonPlugin);
});
```

📖 More: [TypeScript and JavaScript](https://doc.react-skeletonix.devpranali.com/vue/guides#typescript-javascript) · [SSR and Nuxt](https://doc.react-skeletonix.devpranali.com/vue/guides#ssr)

---

## For AI assistants and LLMs

The full documentation is available as plain Markdown:

- All frameworks, one file: [llms-full.txt](https://doc.react-skeletonix.devpranali.com/llms-full.txt) · index: [llms.txt](https://doc.react-skeletonix.devpranali.com/llms.txt)
- Vue pages: [vue.md](https://doc.react-skeletonix.devpranali.com/vue.md) · [quick-start.md](https://doc.react-skeletonix.devpranali.com/vue/quick-start.md) · [guides.md](https://doc.react-skeletonix.devpranali.com/vue/guides.md) · [examples.md](https://doc.react-skeletonix.devpranali.com/vue/examples.md) · [api.md](https://doc.react-skeletonix.devpranali.com/vue/api.md)

Key facts for generating correct code:

1. Install `vue-skeletonix` and `import 'vue-skeletonix/style.css'` once; without the stylesheet nothing is visible.
2. Wrap components: `<Skeleton :loading="loading"><MyComponent :data="data" /></Skeleton>`, with `data` `undefined` while loading. The components need no changes.
3. Lists: `<Skeleton :loading :data="items" :count="5" v-slot="{ item }">`; `item` is `null` (or `placeholder-data`) while loading. No wrapper element is added.
4. One element: `v-skeleton="loading"` or `v-skeleton="{ loading, ...options }"`.
5. Options are props in kebab-case (`random-width`, `color-scheme`) and camelCase in objects (`randomWidth`). Defaults: `variant: 'shimmer'`, `surfaces: 'hidden'`, `dynamic: false` (all the same as react-skeletonix).
6. `useSkeleton()` and `<SkeletonScope>` need a `<Skeleton>` component above them, not `v-skeleton`.
7. Same engine and options as [react-skeletonix](https://www.npmjs.com/package/react-skeletonix) and [angular-skeletonix](https://www.npmjs.com/package/angular-skeletonix).

---

## Coming from react-skeletonix or angular-skeletonix

| react-skeletonix | angular-skeletonix | vue-skeletonix |
| :--- | :--- | :--- |
| `<Skeleton loading>` | `<skx-skeleton [loading]>` / `[skeleton]` | `<Skeleton :loading>` / `v-skeleton` |
| `<Skeleton data count>{(item) => …}` | `*skeletonFor` | `<Skeleton :data :count v-slot="{ item }">` |
| `<SkeletonTheme>` | `provideSkeleton()` | `<SkeletonTheme>` / `SkeletonPlugin` |
| `useSkeleton()` | `injectSkeletonState()` | `useSkeleton()` |
| `SkeletonScope` | `<skx-skeleton-scope>` | `<SkeletonScope>` |

Options, CSS classes, `data-skeleton` attributes and CSS variables (`--skx-base-color`, `--skx-highlight-color`, `--skx-duration`, `--skx-border-radius`, `--skx-line-gap`) are the same in all three.

## Browser support

All evergreen browsers. Per-line text bars need the CSS `lh` unit (Chrome 109+, Safari 16.4+, Firefox 120+); older browsers show one block per paragraph. Text next to form fields uses the CSS Custom Highlight API (Chrome 105+, Safari 17.2+, Firefox 140+).

## Contributing

```bash
npm install
npm run check   # lint + typecheck + unit tests
npm run build   # dist/: ES module, CommonJS, UMD, types and style.css
```

`src/utils/marks.ts`, `src/utils/highlights.ts`, `src/constants/tags.ts` and `src/style.css` are shared with [react-skeletonix](https://github.com/devpranali/react-skeletonix) and must stay identical to it (apart from the log prefix).

Issues and pull requests: [github.com/devpranali/vue-skeletonix](https://github.com/devpranali/vue-skeletonix)

## License

MIT © Amit Kumar
