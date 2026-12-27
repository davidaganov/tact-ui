<script setup lang="ts">
import { useToast } from "tact-ui"
import { ref } from "vue"

const toast = useToast()
const seats = ref(4)
const rating = ref(4)
const point = ref({ x: 50, y: 50 })
const years = ref({ start: "2024", end: "2026" })
const color = ref("#7251b5")

const handleSave = () => {
  toast.success("Saved settings")
}
</script>

<template>
  <TactProvider preset="soft">
    <main class="mx-auto max-w-xl space-y-6 p-6">
      <h1 class="text-xl font-semibold">TactUI · Vue 3 + Vite + Resolver</h1>
      <TactFormField label="Seats">
        <TactNumberField
          v-model="seats"
          :min="1"
          :max="20"
        />
      </TactFormField>
      <TactRating
        v-model="rating"
        label="Quality"
      />
      <TactSliderArea
        v-model="point"
        label="Focal point"
      />
      <TactYearRangePicker
        v-model="years"
        label="Fiscal years"
      />
      <TactColorArea
        v-model="color"
        label="Color plane"
      />
      <TactColorSlider
        v-model="color"
        label="Hue"
      />
      <TactButton @click="handleSave">Save</TactButton>
    </main>
    <TactToastContainer />
  </TactProvider>
</template>
