export const optionsFor = (values: readonly string[]) =>
  values.map((value) => ({
    value,
    label: value.length <= 3 ? value.toUpperCase() : value.charAt(0).toUpperCase() + value.slice(1)
  }))
