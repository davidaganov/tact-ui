<script setup lang="ts">
const rating = ref(4)
const point = ref({ x: 50, y: 50 })
const years = ref({ start: "2024", end: "2026" })
const color = ref("#7251b5")
</script>

<template>
  <TactProvider preset="soft">
    <main class="mx-auto max-w-xl space-y-6 p-6">
      <h1 class="text-xl font-semibold">TactUI · Nuxt 4 Module</h1>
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
      <TactCarousel
        label="Slides"
        :items="['First', 'Second']"
      >
        <template #slide="{ item }">{{ item }}</template>
      </TactCarousel>
      <TactButton>Continue</TactButton>
    </main>
    <TactToastContainer />
  </TactProvider>
</template>
