import { defineUiKitConfig } from "../../src"

export default defineUiKitConfig({
  tooltipDelayDuration: 1000,
  components: {
    Button: { size: "md", variant: "solid", color: "primary" },
    Input: { variant: "outlined" },
    Dialog: { backdrop: "blur" }
  }
})
