<script setup lang="ts">
import { computed, ref } from "vue"
import {
  type GanttScale,
  type GanttTask,
  type GanttTaskChangePayload,
  TactGanttChart
} from "../../../src/gantt"
import { releasePlanDependencies, releasePlanTasks } from "../ganttSample"

const props = defineProps<{
  options: Record<string, unknown>
}>()

const tasks = ref<GanttTask[]>(structuredClone(releasePlanTasks))
const scale = ref<GanttScale>("day")
const expandedIds = ref<string[]>(["phase-design", "phase-build"])

const bindings = computed(() => {
  const { tasks: _t, dependencies: _d, scale: _s, expandedIds: _e, ...rest } = props.options
  return {
    ...rest,
    todayDate: "2026-04-12"
  }
})

const handleTaskChange = ({ task }: GanttTaskChangePayload) => {
  tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
}
</script>

<template>
  <div class="w-full min-w-0">
    <tact-gantt-chart
      v-model:scale="scale"
      v-model:expanded-ids="expandedIds"
      v-bind="bindings"
      :tasks="tasks"
      :dependencies="releasePlanDependencies"
      @task-change="handleTaskChange"
    />
  </div>
</template>
