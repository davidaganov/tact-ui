<script setup lang="ts">
import { computed, ref } from "vue"
import { Bell, CheckCircle2, Clock, FolderOpen, Layers, Package, Plus, Users } from "@lucide/vue"
import {
  BaseAttachmentPreview,
  BaseBreadcrumb,
  BaseCollapse,
  BaseDetailHeader,
  BaseDetailSection,
  BaseEntityAvatar,
  BaseFilterBar,
  BaseImagesPanel,
  BasePageHeader,
  BasePagination,
  BaseResourceCard,
  BaseSearchField,
  BaseSectionHeader,
  BaseStatGroup,
  type BreadcrumbItem,
  type MediaManagerFile,
  type MediaManagerItem,
  type StatGroupItem,
  UiButton,
  UiCard,
  useMediaUpload,
  useToast
} from "../../../src"

type ProjectStatKey = "all" | "active" | "pending"

const toast = useToast()

const breadcrumbs: BreadcrumbItem[] = [
  { label: "Dashboard", to: "#dashboard" },
  { label: "Workspaces", to: "#workspaces" },
  { label: "Northwind Studio" }
]

const collapseOpen = ref(false)
const searchQuery = ref("")
const activeStat = ref<ProjectStatKey>("all")
const page = ref(1)

const stats: StatGroupItem<ProjectStatKey>[] = [
  {
    key: "all",
    label: "All Items",
    icon: Package,
    count: 128,
    iconBg: "bg-primary-50",
    iconColor: "text-primary-500"
  },
  {
    key: "active",
    label: "Active",
    icon: CheckCircle2,
    count: 94,
    iconBg: "bg-success-light",
    iconColor: "text-success"
  },
  {
    key: "pending",
    label: "Pending",
    icon: Clock,
    count: 34,
    iconBg: "bg-warning-50",
    iconColor: "text-warning"
  }
]

const mediaValue = ref<MediaManagerFile[]>([
  {
    name: "cover-preview.svg",
    url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='160'><rect width='240' height='160' fill='%238e74c4'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' fill='white' font-family='sans-serif' font-size='20'>UI Kit</text></svg>"
  }
])

const {
  items,
  errorMessage,
  canAddMore,
  dragState,
  handleDrag,
  handleAdd,
  handleEdit,
  removeItem
} = useMediaUpload<MediaManagerFile>({
  modelValue: mediaValue,
  multiple: true,
  accept: "image/*",
  dragAcceptTypes: ["image/*"],
  disabled: false,
  parseModelValue: (value) => (Array.isArray(value) ? (value as MediaManagerFile[]) : []),
  validateFile: () => null,
  upload: async (file) => ({
    name: file.name,
    url: URL.createObjectURL(file)
  }),
  uploadErrorFallback: "Upload failed",
  onUpdate: (next) => {
    mediaValue.value = Array.isArray(next) ? next : next ? [next] : []
  }
})

const typedItems = computed(() => items.value as MediaManagerItem<MediaManagerFile>[])

const triggerSuccessToast = () => {
  toast.success("Workspace settings saved successfully.", {
    position: "top-right",
    showProgress: true
  })
}

const triggerActionToast = () => {
  toast.warning("Unsaved filter presets detected.", {
    position: "bottom",
    timeout: -1,
    actions: [
      {
        text: "Dismiss",
        handler: (id) => toast.close(id)
      }
    ]
  })
}
</script>

<template>
  <section class="space-y-8">
    <ui-card class="space-y-4">
      <base-breadcrumb :items="breadcrumbs" />

      <base-page-header
        title="Workspace overview"
        subtitle="Breadcrumbs, page headers, stats and pagination."
      >
        <template #actions>
          <ui-button
            :prepend-icon="Plus"
            size="sm"
            @click="triggerSuccessToast"
          >
            Success Toast
          </ui-button>
          <ui-button
            variant="outline"
            :prepend-icon="Bell"
            size="sm"
            @click="triggerActionToast"
          >
            Pinned Toast
          </ui-button>
        </template>
      </base-page-header>

      <base-detail-header
        title="Northwind Studio"
        subtitle="Workspace #42 · Europe"
      >
        <template #leading>
          <base-entity-avatar
            label="Northwind Studio"
            size="md"
          />
        </template>
      </base-detail-header>
    </ui-card>

    <base-detail-section
      title="Filters and summary"
      subtitle="Search, status filters and pagination."
      :icon="Layers"
    >
      <div class="space-y-4">
        <base-filter-bar :padded="false">
          <base-search-field
            v-model="searchQuery"
            size="sm"
            class="w-full sm:w-64"
          />
          <template #trailing>
            <span class="text-body-sm text-fg-500">Query: "{{ searchQuery }}"</span>
          </template>
        </base-filter-bar>

        <base-stat-group
          :items="stats"
          :active-key="activeStat"
          all-key="all"
          :columns="3"
          @update:active-key="(key) => (activeStat = key)"
        />

        <div class="grid gap-4 sm:grid-cols-2">
          <base-resource-card
            title="Catalog Items"
            key-label="catalog_items"
            description="Manage product entries, pricing tiers, and attached documents."
            :icon="FolderOpen"
            to="#catalog"
          />
          <div class="space-y-3">
            <base-section-header
              title="Team"
              :icon="Users"
              :count="14"
            />
            <base-collapse
              v-model="collapseOpen"
              summary="Advanced SLA Rules"
            >
              <p class="text-body-sm text-fg-500">
                Escalates unassigned priority tickets after 30 minutes.
              </p>
            </base-collapse>
          </div>
        </div>

        <base-pagination
          :page="page"
          :page-size="10"
          :total="35"
          @update:page="(next) => (page = next)"
        />
      </div>
    </base-detail-section>

    <ui-card class="space-y-4 border-border-200 bg-surface shadow-sm">
      <h2 class="text-h4 text-fg-900">Media and attachments</h2>
      <base-images-panel
        :items="typedItems"
        :can-add-more="canAddMore"
        :error="errorMessage ?? undefined"
        :is-dragging="dragState.isDragging"
        @add="handleAdd"
        @edit="handleEdit"
        @remove="removeItem"
        @dragenter="handleDrag.enter"
        @dragleave="handleDrag.leave"
        @dragover="handleDrag.over"
        @drop="handleDrag.drop"
      />

      <div class="flex flex-wrap items-center gap-3">
        <base-attachment-preview
          name="quarterly-report.pdf"
          url="https://example.com/quarterly-report.pdf"
          removable
        />
      </div>
    </ui-card>
  </section>
</template>
