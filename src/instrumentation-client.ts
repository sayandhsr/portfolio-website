/* eslint-disable @typescript-eslint/no-explicit-any */
// Lightweight ES runtime polyfills for older Smart TV browsers (WebOS, Tizen,
// Android TV WebView, Fire TV Silk — Chromium 68–98) loaded before hydration.

(function installSmartTvPolyfills() {
  if (typeof window === "undefined") return;

  // globalThis (Chrome < 71)
  if (typeof (window as any).globalThis === "undefined") {
    (window as any).globalThis = window;
  }

  // Object.hasOwn (Chrome < 93)
  if (typeof (Object as any).hasOwn !== "function") {
    (Object as any).hasOwn = function hasOwn(obj: object, prop: PropertyKey) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }

  // Array.prototype.at (Chrome < 92)
  if (typeof (Array.prototype as any).at !== "function") {
    (Array.prototype as any).at = function at(this: unknown[], index: number) {
      const len = this.length;
      const n = Math.trunc(index) || 0;
      const k = n >= 0 ? n : len + n;
      if (k < 0 || k >= len) return undefined;
      return this[k];
    };
  }

  // String.prototype.at (Chrome < 92)
  if (typeof (String.prototype as any).at !== "function") {
    (String.prototype as any).at = function at(this: string, index: number) {
      const len = this.length;
      const n = Math.trunc(index) || 0;
      const k = n >= 0 ? n : len + n;
      if (k < 0 || k >= len) return undefined;
      return this.charAt(k);
    };
  }

  // String.prototype.replaceAll (Chrome < 85)
  if (typeof (String.prototype as any).replaceAll !== "function") {
    (String.prototype as any).replaceAll = function replaceAll(
      this: string,
      search: string | RegExp,
      replacement: string | ((substring: string, ...args: any[]) => string)
    ) {
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError("replaceAll must be called with a global RegExp");
        }
        return this.replace(search, replacement as any);
      }
      return this.split(String(search)).join(String(replacement));
    };
  }

  // Promise.allSettled (Chrome < 76)
  if (typeof (Promise as any).allSettled !== "function") {
    (Promise as any).allSettled = function allSettled(promises: Iterable<any>) {
      return Promise.all(
        Array.from(promises).map((p) =>
          Promise.resolve(p).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
  }

  // Array.prototype.flat / flatMap (Chrome < 69)
  if (typeof (Array.prototype as any).flat !== "function") {
    (Array.prototype as any).flat = function flat(this: any[], depth = 1) {
      const result: any[] = [];
      const flatten = (arr: any[], d: number) => {
        for (let i = 0; i < arr.length; i++) {
          const item = arr[i];
          if (Array.isArray(item) && d > 0) flatten(item, d - 1);
          else result.push(item);
        }
      };
      flatten(this, depth);
      return result;
    };
  }
})();

export {};
