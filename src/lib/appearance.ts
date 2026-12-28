import type { UiColor } from "../types"

// Static utilities keep all palettes discoverable by Tailwind in consuming apps.
export const colorClasses: Record<UiColor, string> = {
  primary:
    "[--tone:var(--ui-primary)] [--on:var(--ui-primary-on)] [--soft:var(--ui-primary-50)] [--ink:var(--ui-primary-500)]",
  secondary:
    "[--tone:var(--ui-secondary)] [--on:var(--ui-secondary-on)] [--soft:var(--ui-secondary-light)] [--ink:var(--ui-secondary-ink)]",
  neutral:
    // Nearly black or white already, so on hover it can only move towards its text
    "[--tone:var(--ui-fg)] [--on:var(--ui-surface)] [--hover-mix:var(--ui-surface)] [--soft:var(--ui-surface-200)] [--ink:var(--ui-fg-700)] [--outline-border:var(--ui-border-200)]",
  success:
    "[--tone:var(--ui-success)] [--on:var(--ui-success-solid-on)] [--soft:var(--ui-success-light)] [--ink:var(--ui-success-ink)]",
  warning:
    "[--tone:var(--ui-warning)] [--on:var(--ui-warning-solid-on)] [--soft:var(--ui-warning-50)] [--ink:var(--ui-warning-ink)]",
  danger:
    "[--tone:var(--ui-danger)] [--on:var(--ui-danger-solid-on)] [--soft:var(--ui-danger-light)] [--ink:var(--ui-danger-ink)]",
  info: "[--tone:var(--ui-info)] [--on:var(--ui-info-on)] [--soft:var(--ui-info-50)] [--ink:var(--ui-info-ink)]"
}

export const toneStyle = (color: string) => {
  if (Object.hasOwn(colorClasses, color) || !/^[a-z][a-z0-9-]{0,30}$/.test(color)) return undefined
  const key = "--ui-custom-" + color
  return {
    "--tone": "var(" + key + ",var(--ui-primary))",
    "--on": "var(" + key + "-on,var(--ui-primary-on))",
    "--soft": "var(" + key + "-light,var(--ui-primary-50))",
    "--ink": "var(" + key + "-ink,var(--ui-primary-500))"
  }
}
