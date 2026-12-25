import { createApp } from "vue"
import { createToast } from "../../../src"
import "../style.css"
import E2eFixture from "./E2eFixture.vue"

createApp(E2eFixture).use(createToast()).mount("#app")
