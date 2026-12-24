import { createApp } from "vue"
import { createToast } from "../../src"
import App from "./App.vue"
import "./style.css"

createApp(App).use(createToast()).mount("#app")
