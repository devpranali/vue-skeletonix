import { decorateSubtrees, tagsSelector, validSelector } from './marks';
import type { ResolvedSkeletonOptions } from '../options';

/** Classes every root of a loading skeleton gets (same as react-skeletonix). */
export function rootClasses(o: ResolvedSkeletonOptions): string[] {
  return [
    'skx-loading',
    `skx-v-${o.variant}`,
    o.circle ? 'skx-circle' : '',
    o.container ? 'skx-container' : '',
    o.randomWidth ? 'skx-random' : '',
    o.colorScheme !== 'light' ? `skx-scheme-${o.colorScheme}` : '',
    o.surfaces !== 'hidden' ? `skx-surfaces-${o.surfaces}` : '',
    o.fillEmpty ? '' : 'skx-no-fill',
  ].filter(Boolean);
}

/** CSS variables for options that are not classes. */
function baseVars(o: ResolvedSkeletonOptions): Record<string, string> {
  const vars: Record<string, string> = {};
  if (o.duration !== undefined) vars['--skx-duration'] = `${o.duration}s`;
  if (o.baseColor) vars['--skx-base-color'] = o.baseColor;
  if (o.highlightColor) vars['--skx-highlight-color'] = o.highlightColor;
  if (o.borderRadius !== undefined) {
    vars['--skx-border-radius'] = typeof o.borderRadius === 'number' ? `${o.borderRadius}px` : o.borderRadius;
  }
  return vars;
}

// Deterministic "random" widths: stable across re-renders and SSR/hydration.
function widthVars(randomWidth: ResolvedSkeletonOptions['randomWidth'], index: number): Record<string, string> {
  if (!randomWidth) return {};
  const [min, max] = Array.isArray(randomWidth) ? randomWidth : [60, 100];
  const pick = (n: number) => {
    const x = Math.sin((index + 1) * 9301 + n * 49297) * 233280;
    return `${Math.round(min + (x - Math.floor(x)) * (max - min))}%`;
  };
  return { '--skx-w1': pick(1), '--skx-w2': pick(2), '--skx-w3': pick(3) };
}

/** Variables for copy `index` of a skeleton: base variables, random widths and the stagger delay. */
export function copyVars(o: ResolvedSkeletonOptions, index: number): Record<string, string> {
  const step = o.stagger === false ? 0 : typeof o.stagger === 'number' ? o.stagger : 0.1;
  return { ...baseVars(o), ...widthVars(o.randomWidth, index), '--skx-delay': `${+(step * index).toFixed(3)}s` };
}

/**
 * Props that make an element a loading root, for Vue to render (so server-rendered
 * HTML already has them and hydration matches).
 */
export function loadingProps(o: ResolvedSkeletonOptions, index: number, animated: boolean, extraClasses: string[] = []) {
  return {
    class: [...rootClasses(o), ...extraClasses, animated ? 'skx-animate' : ''].filter(Boolean),
    style: copyVars(o, index),
    'aria-busy': 'true',
    inert: true,
  };
}

export const DOCS_URL = 'https://doc.react-skeletonix.devpranali.com/vue';
let stylesheetChecked = false;

/**
 * The most common setup mistake is forgetting the stylesheet: the skeleton then does
 * nothing visible. Every loading root gets internal variables from style.css, so check
 * once per page and explain the fix.
 */
function warnIfStylesheetMissing(root: Element): void {
  if (stylesheetChecked || typeof getComputedStyle === 'undefined') return;
  stylesheetChecked = true;
  if (getComputedStyle(root).getPropertyValue('--skx-_duration').trim()) return;
  console.warn(
    "[vue-skeletonix] The stylesheet is not loaded, so skeletons are not visible. Import it once: import 'vue-skeletonix/style.css' " +
      `(Nuxt: css: ['vue-skeletonix/style.css'] in nuxt.config.ts). See ${DOCS_URL}/quick-start`,
  );
}

/** For tests: check for the stylesheet again. */
export function resetStylesheetCheck(): void {
  stylesheetChecked = false;
}

/**
 * Classifies the content of loading roots (browser only, after render) and, with
 * `lazy`, reports which roots are in the viewport. Removes everything it added on clear().
 */
export class Decorator {
  private undo: (() => void) | null = null;
  private observer: IntersectionObserver | null = null;

  /** `onVisible(i, visible)` is called for root `i` when `lazy` is on. */
  decorate(roots: Element[], o: ResolvedSkeletonOptions, onVisible?: (index: number, visible: boolean) => void): void {
    this.clear();
    if (!roots.length) return;
    warnIfStylesheetMissing(roots[0]);
    this.undo = decorateSubtrees(
      roots,
      [
        [validSelector(o.excludeSelector), 'ignore'],
        [validSelector(tagsSelector(o.exceptTags, o.exceptTagGroups)), 'keep'],
      ],
      { fill: o.fillEmpty, dynamic: o.dynamic },
    );
    if (!(o.animate && o.lazy && onVisible)) return;
    if (typeof IntersectionObserver === 'undefined') {
      roots.forEach((_, i) => onVisible(i, true));
      return;
    }
    // Wrapper roots are display:contents (no box), so watch their children.
    const watched = new Map<Element, number>();
    roots.forEach((root, i) => {
      const targets = getComputedStyle(root).display === 'contents' && root.children.length ? Array.from(root.children) : [root];
      targets.forEach((t) => watched.set(t, i));
    });
    this.observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        const i = watched.get(e.target);
        if (i !== undefined) onVisible(i, e.isIntersecting);
      }),
      { threshold: 0.01 },
    );
    watched.forEach((_, el) => this.observer!.observe(el));
  }

  clear(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.undo?.();
    this.undo = null;
  }
}

/**
 * Paints one element the directive does not render itself (v-skeleton): adds the
 * root classes, variables and attributes with the DOM API, and removes exactly
 * what it added on clear().
 */
export class ElementPainter {
  private classes: string[] = [];
  private vars: string[] = [];
  private attrs: string[] = [];
  private readonly decorator = new Decorator();

  constructor(private readonly el: HTMLElement) {}

  /** Root classes and attributes. Safe to call again after Vue re-rendered the element's class. */
  paint(o: ResolvedSkeletonOptions, animated: boolean): void {
    this.unpaint();
    const props = loadingProps(o, 0, animated);
    for (const c of props.class) {
      if (!this.el.classList.contains(c)) {
        this.el.classList.add(c);
        this.classes.push(c);
      }
    }
    for (const [name, value] of Object.entries(props.style)) {
      this.el.style.setProperty(name, value);
      this.vars.push(name);
    }
    for (const [name, value] of [['aria-busy', 'true'], ['inert', '']] as const) {
      if (!this.el.hasAttribute(name)) {
        this.el.setAttribute(name, value);
        this.attrs.push(name);
      }
    }
  }

  decorate(o: ResolvedSkeletonOptions, onVisible?: (index: number, visible: boolean) => void): void {
    this.decorator.decorate([this.el], o, onVisible);
  }

  setAnimated(on: boolean): void {
    if (on && !this.el.classList.contains('skx-animate')) {
      this.el.classList.add('skx-animate');
      this.classes.push('skx-animate');
    } else if (!on && this.classes.includes('skx-animate')) {
      this.el.classList.remove('skx-animate');
      this.classes = this.classes.filter((c) => c !== 'skx-animate');
    }
  }

  clear(): void {
    this.decorator.clear();
    this.unpaint();
  }

  private unpaint(): void {
    this.classes.forEach((c) => this.el.classList.remove(c));
    this.vars.forEach((name) => this.el.style.removeProperty(name));
    this.attrs.forEach((name) => this.el.removeAttribute(name));
    this.classes = [];
    this.vars = [];
    this.attrs = [];
  }
}
