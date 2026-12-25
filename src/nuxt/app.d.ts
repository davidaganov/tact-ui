// `#app` exists only inside a Nuxt app, so this declares the part of it that the toast plugin uses
declare module "#app" {
  export const defineNuxtPlugin: <T>(plugin: T) => T
}
