import { getCurrentInstance } from "vue"

/** True during `setup()` of a component that takes over server-rendered markup and has to match it. */
export const isHydrating = () => Boolean(getCurrentInstance()?.vnode.el)
