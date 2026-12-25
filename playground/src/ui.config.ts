import { defineUiKitConfig } from "../../src"

export default defineUiKitConfig({
  components: {
    Button: { size: "md", variant: "solid", color: "primary" },
    Input: { variant: "outlined" },
    Dialog: { backdrop: "blur" }
  }
})
