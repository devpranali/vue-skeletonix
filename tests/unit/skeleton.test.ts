import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, nextTick, ref, type Ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  Skeleton, SkeletonIgnore, SkeletonKeep, SkeletonPlugin, SkeletonScope, SkeletonTheme, SkeletonUnite, useSkeleton, vSkeleton,
} from '../../src';
import { resetStylesheetCheck } from '../../src/utils/paint';

const mounted: VueWrapper[] = [];
function render(component: ReturnType<typeof defineComponent>, options: Parameters<typeof mount>[1] = {}) {
  const w = mount(component, { attachTo: document.body, ...options });
  mounted.push(w);
  return w;
}
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount());
  document.body.innerHTML = '';
});

interface User { name: string; bio: string }

/** A normal component that knows nothing about skeletons. */
const UserCard = defineComponent({
  props: { user: { type: Object as () => User | undefined, default: undefined } },
  setup(props) {
    return () => h('div', { class: 'card' }, [
      h('label', 'Name'),
      h('h3', { class: 'name' }, props.user?.name),
      h('p', { class: 'bio' }, props.user?.bio),
      h('button', 'Follow'),
    ]);
  },
});

function cardApp(loading: Ref<boolean>, extra: Record<string, unknown> = {}) {
  return defineComponent({
    setup: () => () =>
      h(Skeleton, { loading: loading.value, ...extra }, () => h(UserCard, { user: loading.value ? undefined : { name: 'Ada', bio: 'Engineer' } })),
  });
}

describe('<Skeleton>', () => {
  it('wraps a component in a display: contents root and marks it loading', () => {
    const w = render(cardApp(ref(true)));
    const root = w.element.ownerDocument.querySelector('.skx-loading') as HTMLElement;
    expect(root).not.toBeNull();
    expect(root.classList).toContain('skx-wrapper');
    expect(root.classList).toContain('skx-v-shimmer');
    expect(root.classList).toContain('skx-animate');
    expect(root.style.display).toBe('contents');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.hasAttribute('inert')).toBe(true);
    expect(root.querySelector('.card')).not.toBeNull();
  });

  it('dynamic: true keeps static UI visible and draws the values', () => {
    render(cardApp(ref(true), { dynamic: true }));
    expect(document.querySelector('.name')!.getAttribute('data-skx')).toBeTruthy();
    expect(document.querySelector('.bio')!.getAttribute('data-skx')).toBeTruthy();
    expect(document.querySelector('label')!.getAttribute('data-skeleton')).toBe('keep');
    expect(document.querySelector('button')!.getAttribute('data-skeleton')).toBe('keep');
  });

  it('by default (dynamic: false, like react-skeletonix) draws static UI too', () => {
    render(cardApp(ref(true)));
    expect(document.querySelector('button')!.getAttribute('data-skx')).toBe('b');
    expect(document.querySelector('label')!.getAttribute('data-skeleton')).toBeNull();
  });

  it('removes everything it added when loading ends, and keeps the component mounted', async () => {
    const loading = ref(true);
    let mounts = 0;
    const Counter = defineComponent({ setup: () => { mounts++; return () => h('p', 'x'); } });
    render(defineComponent({ setup: () => () => h(Skeleton, { loading: loading.value }, () => [h(UserCard), h(Counter)]) }));
    loading.value = false;
    await nextTick();
    await nextTick();
    expect(document.querySelector('.skx-loading, [data-skx], [data-skeleton], [inert], [aria-busy]')).toBeNull();
    expect(mounts).toBe(1);
    loading.value = true;
    await nextTick();
    await nextTick();
    expect(document.querySelector('.skx-loading')).not.toBeNull();
    expect(document.querySelector('.name')!.hasAttribute('data-skx')).toBe(true);
  });

  it('applies options as classes and CSS variables', () => {
    render(cardApp(ref(true), {
      variant: 'pulse', surfaces: 'outlined', colorScheme: 'dark', circle: true, randomWidth: true, duration: 2, borderRadius: 8, baseColor: '#123456',
    }));
    const root = document.querySelector('.skx-loading') as HTMLElement;
    for (const c of ['skx-v-pulse', 'skx-surfaces-outlined', 'skx-scheme-dark', 'skx-circle', 'skx-random']) expect(root.classList).toContain(c);
    expect(root.style.getPropertyValue('--skx-duration')).toBe('2s');
    expect(root.style.getPropertyValue('--skx-border-radius')).toBe('8px');
    expect(root.style.getPropertyValue('--skx-base-color')).toBe('#123456');
    expect(root.style.getPropertyValue('--skx-w1')).toMatch(/%$/);
  });

  it('animate: false renders static blocks', () => {
    render(cardApp(ref(true), { animate: false }));
    expect(document.querySelector('.skx-loading')!.classList).not.toContain('skx-animate');
  });

  it('excludeSelector and exceptTags', () => {
    render(cardApp(ref(true), { excludeSelector: '.bio', exceptTags: ['h3'] }));
    expect(document.querySelector('.bio')!.getAttribute('data-skeleton')).toBe('ignore');
    expect(document.querySelector('.name')!.getAttribute('data-skeleton')).toBe('keep');
  });
});

describe('<Skeleton> lists (data + scoped slot)', () => {
  const rows = (loading: Ref<boolean>, users: Ref<User[] | undefined>) =>
    defineComponent({
      setup: () => () =>
        h('table', [
          h('tbody', [
            h(Skeleton, { loading: loading.value, data: users.value, count: 3 }, {
              default: ({ item }: { item: User | null }) => h('tr', [h('td', { class: 'name' }, item?.name), h('td', 'Static')]),
            }),
          ]),
        ]),
    });

  it('renders count copies while loading, without wrappers, with staggered delays', () => {
    render(rows(ref(true), ref(undefined)));
    const trs = Array.from(document.querySelectorAll('tbody > *')) as HTMLElement[];
    expect(trs.map((t) => t.tagName)).toEqual(['TR', 'TR', 'TR']);
    expect(trs.every((t) => t.classList.contains('skx-loading'))).toBe(true);
    expect(trs.map((t) => t.style.getPropertyValue('--skx-delay'))).toEqual(['0s', '0.1s', '0.2s']);
  });

  it('list copies are fully drawn (dynamic does not apply to placeholder rows)', () => {
    render(rows(ref(true), ref(undefined)));
    const cells = document.querySelectorAll('tbody tr:first-child td');
    expect(cells[1].getAttribute('data-skeleton')).not.toBe('keep');
    expect(cells[1].hasAttribute('data-skx')).toBe(true);
  });

  it('renders one row per item once loaded, with nothing left behind', async () => {
    const loading = ref(true);
    const users = ref<User[] | undefined>(undefined);
    render(rows(loading, users));
    users.value = [{ name: 'Ada', bio: '' }, { name: 'Grace', bio: '' }];
    loading.value = false;
    await nextTick();
    await nextTick();
    const trs = document.querySelectorAll('tbody > tr');
    expect(trs).toHaveLength(2);
    expect(trs[1].textContent).toContain('Grace');
    expect(document.querySelector('.skx-loading, [data-skx], [inert]')).toBeNull();
  });

  it('passes placeholder-data to the slot while loading', () => {
    render(defineComponent({
      setup: () => () => h(Skeleton, { loading: true, data: [], count: 2, placeholderData: { name: 'Placeholder name' } }, {
        default: ({ item }: { item: User }) => h('p', item.name),
      }),
    }));
    expect(Array.from(document.querySelectorAll('p')).map((p) => p.textContent)).toEqual(['Placeholder name', 'Placeholder name']);
  });
});

describe('<SkeletonTheme> and the plugin', () => {
  it('sets defaults that per-skeleton options override', () => {
    render(defineComponent({
      setup: () => () => h(SkeletonTheme, { variant: 'wave', surfaces: 'visible' }, () => [
        h(Skeleton, { loading: true, id: 'a' }, () => h('p', 'x')),
        h(Skeleton, { loading: true, id: 'b', variant: 'blink' }, () => h('p', 'y')),
      ]),
    }));
    expect(document.getElementById('a')!.classList).toContain('skx-v-wave');
    expect(document.getElementById('a')!.classList).toContain('skx-surfaces-visible');
    expect(document.getElementById('b')!.classList).toContain('skx-v-blink');
  });

  it('nested themes merge', () => {
    render(defineComponent({
      setup: () => () => h(SkeletonTheme, { variant: 'pulse' }, () =>
        h(SkeletonTheme, { colorScheme: 'dark' }, () => h(Skeleton, { loading: true }, () => h('p', 'x')))),
    }));
    const root = document.querySelector('.skx-loading')!;
    expect(root.classList).toContain('skx-v-pulse');
    expect(root.classList).toContain('skx-scheme-dark');
  });

  it('the plugin registers the components and directive and sets app-wide defaults', () => {
    const App = defineComponent({ template: '<Skeleton :loading="true"><p>x</p></Skeleton><div v-skeleton="true" id="d"><p>y</p></div>' });
    render(App, { global: { plugins: [[SkeletonPlugin, { variant: 'pulse' }]] } });
    expect(document.querySelector('.skx-wrapper')!.classList).toContain('skx-v-pulse');
    expect(document.getElementById('d')!.classList).toContain('skx-v-pulse');
  });
});

describe('v-skeleton', () => {
  it('marks one element, applies options and cleans up', async () => {
    const loading = ref(true);
    render(defineComponent({
      directives: { skeleton: vSkeleton },
      setup: () => ({ loading }),
      template: '<article class="card" v-skeleton="{ loading, variant: \'pulse\' }"><h3></h3><button>Save</button></article>',
    }));
    const el = document.querySelector('article')!;
    expect(el.classList).toContain('skx-loading');
    expect(el.classList).toContain('skx-v-pulse');
    expect(el.classList).toContain('card');
    expect(el.querySelector('h3')!.hasAttribute('data-skx')).toBe(true);
    loading.value = false;
    await nextTick();
    expect(el.className).toBe('card');
    expect(document.querySelector('[data-skx], [inert], [aria-busy]')).toBeNull();
  });

  it('follows <SkeletonTheme> changes without its own component re-rendering', async () => {
    const variant = ref<'shimmer' | 'wave'>('shimmer');
    // The directive's component does not depend on `variant`, so it never re-renders.
    const Card = defineComponent({ directives: { skeleton: vSkeleton }, template: '<article v-skeleton="true"><p></p></article>' });
    render(defineComponent({ setup: () => () => h(SkeletonTheme, { variant: variant.value }, () => h(Card)) }));
    const el = document.querySelector('article')!;
    expect(el.classList).toContain('skx-v-shimmer');
    variant.value = 'wave';
    await nextTick();
    expect(el.classList).toContain('skx-v-wave');
    expect(el.classList).not.toContain('skx-v-shimmer');
  });

  it('keeps its classes when Vue re-renders the element class', async () => {
    const active = ref(false);
    render(defineComponent({
      directives: { skeleton: vSkeleton },
      setup: () => ({ active }),
      template: '<article :class="{ active }" v-skeleton="true"><p></p></article>',
    }));
    active.value = true;
    await nextTick();
    const el = document.querySelector('article')!;
    expect(el.classList).toContain('active');
    expect(el.classList).toContain('skx-loading');
  });
});

describe('useSkeleton() and markers', () => {
  it('is true inside a loading skeleton, false outside', async () => {
    const Probe = defineComponent({ setup() { const { loading } = useSkeleton(); return () => h('span', { class: 'probe' }, String(loading.value)); } });
    const loading = ref(true);
    render(defineComponent({ setup: () => () => [h(Skeleton, { loading: loading.value }, () => h(Probe)), h(Probe)] }));
    const probes = () => Array.from(document.querySelectorAll('.probe')).map((p) => p.textContent);
    expect(probes()).toEqual(['true', 'false']);
    loading.value = false;
    await nextTick();
    expect(probes()).toEqual(['false', 'false']);
  });

  it('renders marker elements the stylesheet recognises', () => {
    render(defineComponent({ setup: () => () => [h(SkeletonKeep, () => 'a'), h(SkeletonIgnore, () => 'b'), h(SkeletonUnite, () => 'c')] }));
    expect(document.querySelector('skx-keep')!.getAttribute('data-skeleton')).toBe('keep');
    expect(document.querySelector('skx-ignore')!.getAttribute('data-skeleton')).toBe('ignore');
    expect(document.querySelector('skx-unite')!.getAttribute('data-skeleton')).toBe('unite');
  });

  it('<SkeletonScope> in a Teleport joins the nearest loading skeleton', async () => {
    const loading = ref(true);
    const Menu = defineComponent({ setup: () => () => h('teleport' as never, { to: 'body' }, [h(SkeletonScope, () => h('ul', { class: 'menu' }, [h('li', [h('button', 'Rename')])]))]) });
    render(defineComponent({ setup: () => () => h(Skeleton, { loading: loading.value }, () => [h('p', 'x'), h(Menu)]) }));
    const scope = () => document.querySelector('.menu')!.parentElement!;
    expect(scope().classList).toContain('skx-loading');
    loading.value = false;
    await nextTick();
    expect(scope().classList).not.toContain('skx-loading');
  });
});

describe('setup help', () => {
  it('warns once, with the fix, when the stylesheet is not loaded', async () => {
    resetStylesheetCheck();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(cardApp(ref(true)));
    render(cardApp(ref(true)));
    const calls = warn.mock.calls.filter(([m]) => String(m).includes('stylesheet'));
    expect(calls).toHaveLength(1);
    expect(String(calls[0][0])).toContain("import 'vue-skeletonix/style.css'");
    expect(String(calls[0][0])).toContain('https://doc.react-skeletonix.devpranali.com/vue/quick-start');
    warn.mockRestore();
  });

  it('does not warn when the stylesheet is loaded', () => {
    resetStylesheetCheck();
    const style = document.createElement('style');
    style.textContent = '.skx-loading { --skx-_duration: 1.5s; }';
    document.head.appendChild(style);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(cardApp(ref(true)));
    expect(warn.mock.calls.filter(([m]) => String(m).includes('stylesheet'))).toHaveLength(0);
    warn.mockRestore();
    style.remove();
  });
});

describe('server rendering', () => {
  it('renders the skeleton into the HTML (component and directive)', async () => {
    const app = createSSRApp({
      directives: { skeleton: vSkeleton },
      components: { Skeleton },
      template: '<Skeleton :loading="true" variant="pulse"><h3></h3></Skeleton><article v-skeleton="true"><p></p></article>',
    });
    const html = await renderToString(app);
    expect(html).toMatch(/<div[^>]*class="skx-loading skx-v-pulse skx-wrapper skx-animate"[^>]*aria-busy="true"[^>]*inert/);
    expect(html).toMatch(/<article[^>]*class="skx-loading skx-v-shimmer skx-animate"/);
  });

  it('after hydration, v-skeleton removes the server-rendered skeleton when loading ends', async () => {
    const loading = ref(true);
    const options = {
      directives: { skeleton: vSkeleton },
      components: { Skeleton },
      setup: () => ({ loading }),
      template: '<article class="card" v-skeleton="loading"><h3></h3></article><Skeleton :loading="loading"><p></p></Skeleton>',
    };
    const container = document.createElement('div');
    container.innerHTML = await renderToString(createSSRApp(options));
    document.body.appendChild(container);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createSSRApp(options).mount(container); // hydrate
    const mismatches = warn.mock.calls.filter(([m]) => String(m).includes('mismatch'));
    warn.mockRestore();
    expect(mismatches).toHaveLength(0);
    const el = container.querySelector('article')!;
    expect(el.classList).toContain('skx-loading');
    expect(el.hasAttribute('data-allow-mismatch')).toBe(false);
    loading.value = false;
    await nextTick();
    await nextTick();
    expect(el.className).toBe('card');
    expect(container.querySelector('.skx-loading, [data-skx], [inert], [aria-busy]')).toBeNull();
  });
});
