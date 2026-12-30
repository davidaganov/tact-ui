import registry from "./addons.json" with { type: "json" }

export const addons = registry.map(({ id, peers, css = [], includes = [] }) => ({
  id,
  dir: id,
  group: id.split("/")[0],
  pkg: "tact-ui/" + id,
  peers,
  css,
  includes,
  style: "tact-ui/" + id + "/style.css"
}))
