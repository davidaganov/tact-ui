import "./style.css"
import { createToast } from "tact-ui"
import { createApp } from "vue"
import App from "./App.vue"

createApp(App).use(createToast()).mount("#app")
