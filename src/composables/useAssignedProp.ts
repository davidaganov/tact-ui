import { getCurrentInstance } from "vue"

/**
 * Tells whether the parent passes a prop at all, even when its value is still empty.
 * Call it while rendering: the answer comes from the current vnode, not from reactive state.
 */
export const useAssignedProp = () => {
  const instance = getCurrentInstance()
  return (name: string) => name in (instance?.vnode.props ?? {})
}
