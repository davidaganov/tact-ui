<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { Columns3, FileText, SearchX, Table2 } from "@lucide/vue"
import {
  type TabStripOption,
  TactButton,
  TactCard,
  TactDataTable,
  TactDrawer,
  TactInput,
  TactMenubar,
  TactMobileTabBar,
  TactSearchField,
  TactSelect,
  TactSplitter,
  TactStatusBadge,
  TactTabStrip,
  TactTagsInput,
  TactToastContainer,
  TactToolbar,
  TactTree,
  useToast
} from "../../../../src"
import { type KanbanColumn, TactKanbanBoard } from "../../../../src/kanban"
import { TactMarkdown } from "../../../../src/markdown"

const props = withDefaults(defineProps<{ lang?: "en" | "ru" }>(), { lang: "en" })
const ru = computed(() => props.lang === "ru")

const toast = useToast()

const selectedNode = ref("sprint-14")
const query = ref("")
const view = ref<"table" | "board" | "docs">("table")
const drawerOpen = ref(false)
const newIssueTitle = ref("")
const newIssuePriority = ref("Medium")
const newIssueTags = ref(["UI", "Theme"])

const copy = computed(() =>
  ru.value
    ? {
        workspace: "Пространство",
        table: "Таблица",
        board: "Доска",
        docs: "Документы",
        newIssue: "Новая задача",
        searchIssues: "Поиск задач",
        cycleEnds: "Спринт до 31 дек",
        issuesCount: "задач",
        tracked: "задач · 2 документа",
        id: "ID",
        issue: "Задача",
        status: "Статус",
        owner: "Исполнитель",
        priority: "Приоритет",
        updated: "Обновлено",
        emptyTitle: "Ничего не найдено",
        emptyDesc: "Попробуйте изменить запрос или сбросить фильтр",
        clearFilter: "Сбросить поиск",
        titleLabel: "Название",
        titlePlaceholder: "Краткое описание изменения",
        labels: "Метки",
        addLabel: "Добавить метку",
        cancel: "Отмена",
        create: "Создать",
        created: "Создана задача",
        projectLabel: "Раздел",
        high: "Высокий",
        medium: "Средний",
        low: "Низкий",
        todo: "К работе",
        inProgress: "В работе",
        review: "Ревью",
        done: "Готово"
      }
    : {
        workspace: "Workspace",
        table: "Table",
        board: "Board",
        docs: "Docs",
        newIssue: "New issue",
        searchIssues: "Search issues",
        cycleEnds: "Cycle ends Dec 31",
        issuesCount: "issues",
        tracked: "tracked · 2 docs",
        id: "ID",
        issue: "Issue",
        status: "Status",
        owner: "Owner",
        priority: "Priority",
        updated: "Updated",
        emptyTitle: "No matching issues",
        emptyDesc: "Try another keyword or clear the search filter",
        clearFilter: "Clear filter",
        titleLabel: "Title",
        titlePlaceholder: "Short summary of the change",
        labels: "Labels",
        addLabel: "Add label",
        cancel: "Cancel",
        create: "Create",
        created: "Created",
        projectLabel: "Section",
        high: "High",
        medium: "Medium",
        low: "Low",
        todo: "Todo",
        inProgress: "In progress",
        review: "Review",
        done: "Done"
      }
)

const viewOptions = computed<TabStripOption[]>(() => [
  { value: "table", label: copy.value.table },
  { value: "board", label: copy.value.board },
  { value: "docs", label: copy.value.docs }
])

const mobileNavItems = computed(() => [
  { key: "table", label: copy.value.table, icon: Table2, active: view.value === "table" },
  { key: "board", label: copy.value.board, icon: Columns3, active: view.value === "board" },
  { key: "docs", label: copy.value.docs, icon: FileText, active: view.value === "docs" }
])

const handleViewChange = (value: string) => {
  if (value === "table" || value === "board" || value === "docs") view.value = value
}

watch(selectedNode, (node) => {
  if (node === "changelog" || node === "a11y") view.value = "docs"
  else if (view.value === "docs") view.value = "table"
})

const treeItems = computed(() =>
  ru.value
    ? [
        {
          value: "workspace",
          label: "Ядро",
          children: [
            { value: "sprint-14", label: "Спринт 14" },
            { value: "design-tokens", label: "Токены дизайна" },
            { value: "mobile-shell", label: "Мобильная оболочка" }
          ]
        },
        {
          value: "platform",
          label: "Платформа",
          children: [
            { value: "changelog", label: "CHANGELOG.md" },
            { value: "a11y", label: "ACCESSIBILITY.md" }
          ]
        }
      ]
    : [
        {
          value: "workspace",
          label: "Core",
          children: [
            { value: "sprint-14", label: "Sprint 14" },
            { value: "design-tokens", label: "Design tokens" },
            { value: "mobile-shell", label: "Mobile shell" }
          ]
        },
        {
          value: "platform",
          label: "Platform",
          children: [
            { value: "changelog", label: "CHANGELOG.md" },
            { value: "a11y", label: "ACCESSIBILITY.md" }
          ]
        }
      ]
)

const mobileNodeOptions = computed(() =>
  treeItems.value.flatMap((group) =>
    group.children.map((child) => ({
      value: child.value,
      label: `${group.label} · ${child.label}`
    }))
  )
)

const activeTitle = computed(() => {
  for (const group of treeItems.value) {
    if (group.value === selectedNode.value) return group.label
    const child = group.children.find((item) => item.value === selectedNode.value)
    if (child) return child.label
  }
  return ru.value ? "Спринт 14" : "Sprint 14"
})

const activeMarkdown = computed(() => {
  if (ru.value) {
    return selectedNode.value === "a11y"
      ? `# Контракт доступности

## Клавиатура и фокус

- Все всплывающие элементы Reka UI подключают \`preventPointerCloseAutoFocus\` и отслеживают модальность ввода.
- Иконочные кнопки всегда имеют явный \`aria-label\` или \`title\`.
- Текстовые поля используют \`ios-field-text\`, чтобы Safari на iPhone не масштабировал страницу при фокусе.

## Чеклист проверки

- [x] \`pnpm test:ui\` — 280+ комбинаций пресетов, радиусов и плотностей на 100/100
- [x] \`pnpm test:a11y\` — ноль нарушений \`axe-core\` по всем примитивам
- [x] \`prefers-reduced-motion: reduce\` отключает анимации линз и переходов
`
      : `# Релиз v1.4 — Оптика и стабильность вёрстки

## Главное

- **Постоянная геометрия рамок:** кнопки, бейджи, инпуты и табы всегда держат рамку \`1px\` во всех вариантах (\`solid\`, \`soft\`, \`outline\`, \`ghost\`), поэтому элементы больше не скачут на 2px при переключении.
- **Разделение слоёв Liquid Glass:** контентные карточки остаются чёткими, а оптическое преломление применяется к плавающим порталам (\`dropdown\`, \`popover\`, \`tooltip\`, \`drawer\`) и движущимся индикаторам.
- **Упрощённая студия тем:** остались 3 сфокусированные вкладки — Дашборд, Приложение и Токены.

## Пример подключения

\`\`\`ts
import { resolveUiTheme } from "${"tact-ui"}"

export const theme = resolveUiTheme({
  preset: "minimal",
  radius: "md",
  density: "normal"
})
\`\`\`

| Метрика | Было | Стало |
| --- | --- | --- |
| Базовый вход (Brotli) | 2.84 kB | **2.75 kB** |
| Матрица контракта | 100/100 | **100/100** |
| Скачок при переключении | 2px | **0px** |

> Все пресеты проверены в светлой и тёмной темах по контрасту WCAG 2.2 AA и APCA.
`
  }

  return selectedNode.value === "a11y"
    ? `# Accessibility Contract

## Keyboard & Focus

- Every Reka UI popup wires \`preventPointerCloseAutoFocus\` and initializes pointer modality on open.
- Icon-only buttons expose an explicit \`aria-label\` or \`title\`.
- Text inputs include \`ios-field-text\` to prevent Safari viewport zoom on focus.

## Verification Checklist

- [x] \`pnpm test:ui\` — 280+ preset × radius × density combinations at 100/100
- [x] \`pnpm test:a11y\` — zero \`axe-core\` violations across primitives
- [x] \`prefers-reduced-motion: reduce\` disables lens scaling and crossfade transitions
`
    : `# Release v1.4 — Optical & Layout Polish

## Highlights

- **Constant border geometry:** all interactive buttons, badges, inputs, and tab strips keep a 1px border across \`solid\`, \`soft\`, \`outline\`, and \`ghost\` states so controls never shift by 2px on toggle.
- **Liquid Glass layer separation:** content surfaces stay crisp while floating portals (\`dropdown\`, \`popover\`, \`tooltip\`, \`drawer\`) and travelling indicators apply optical refraction.
- **Theme Studio consolidation:** streamlined into Dashboard, Application, and Tokens with a unified sidebar across all pages.

## Migration notes

\`\`\`ts
import { resolveUiTheme } from "${"tact-ui"}"

export const theme = resolveUiTheme({
  preset: "minimal",
  radius: "md",
  density: "normal"
})
\`\`\`

| Metric | Before | After |
| --- | --- | --- |
| Core entry (Brotli) | 2.84 kB | **2.75 kB** |
| Design contract matrix | 100/100 | **100/100** |
| Layout shift on toggle | 2px | **0px** |

> All presets are verified in light and dark schemes against WCAG 2.2 AA and APCA contrast pairs.
`
})

const menus = computed(() =>
  ru.value
    ? [
        {
          value: "file",
          label: "Файл",
          items: [
            { value: "new", label: "Новая задача" },
            { value: "export", label: "Экспорт CSV" }
          ]
        },
        {
          value: "view",
          label: "Вид",
          items: [
            { value: "table", label: "Таблица" },
            { value: "board", label: "Канбан-доска" },
            { value: "docs", label: "Документация" }
          ]
        },
        {
          value: "cycle",
          label: "Спринт",
          items: [
            { value: "current", label: "Спринт 14" },
            { value: "backlog", label: "Бэклог" }
          ]
        }
      ]
    : [
        {
          value: "file",
          label: "File",
          items: [
            { value: "new", label: "New issue" },
            { value: "export", label: "Export CSV" }
          ]
        },
        {
          value: "view",
          label: "View",
          items: [
            { value: "table", label: "Table view" },
            { value: "board", label: "Kanban board" },
            { value: "docs", label: "Markdown docs" }
          ]
        },
        {
          value: "cycle",
          label: "Cycle",
          items: [
            { value: "current", label: "Sprint 14" },
            { value: "backlog", label: "Backlog" }
          ]
        }
      ]
)

const toolbarItems = computed(() =>
  ru.value
    ? [
        { value: "filter", label: "Фильтр" },
        { value: "group", label: "Группы" },
        { value: "sort", label: "Сортировка" }
      ]
    : [
        { value: "filter", label: "Filter" },
        { value: "group", label: "Group" },
        { value: "sort", label: "Sort" }
      ]
)

const issues = ref([
  {
    id: "ENG-412",
    title: "Align nested modal z-index across drawers and dialogs",
    titleRu: "Выровнять z-index вложенных модалок и дроверов",
    status: "in-progress",
    owner: "Elena Rostova",
    ownerRu: "Елена Ростова",
    priority: "High",
    updated: "12m",
    updatedRu: "12м"
  },
  {
    id: "ENG-415",
    title: "Add RTL keyboard navigation to range date pickers",
    titleRu: "Добавить RTL-навигацию с клавиатуры в выбор диапазона дат",
    status: "review",
    owner: "Marcus Chen",
    ownerRu: "Маркус Чен",
    priority: "Medium",
    updated: "48m",
    updatedRu: "48м"
  },
  {
    id: "ENG-419",
    title: "Virtualize 10k options in searchable select menus",
    titleRu: "Виртуализировать 10k опций в поиске по селекту",
    status: "in-progress",
    owner: "Tomasz Kowalski",
    ownerRu: "Томаш Ковальский",
    priority: "High",
    updated: "2h",
    updatedRu: "2ч"
  },
  {
    id: "ENG-421",
    title: "Tighten dark-mode hairline border contrast on flat cards",
    titleRu: "Уточнить контраст тонких рамок карточек в тёмной теме",
    status: "todo",
    owner: "Claire Moreau",
    ownerRu: "Клэр Моро",
    priority: "Low",
    updated: "4h",
    updatedRu: "4ч"
  },
  {
    id: "ENG-424",
    title: "Preserve focus modality when closing popovers on touch",
    titleRu: "Сохранять модальность фокуса при закрытии поповеров на touch",
    status: "review",
    owner: "Devon Brooks",
    ownerRu: "Девон Брукс",
    priority: "High",
    updated: "6h",
    updatedRu: "6ч"
  },
  {
    id: "ENG-428",
    title: "Emit tabular-nums utility on metric and table cells",
    titleRu: "Включить tabular-nums для метрик и ячеек таблиц",
    status: "done",
    owner: "Elena Rostova",
    ownerRu: "Елена Ростова",
    priority: "Low",
    updated: "1d",
    updatedRu: "1д"
  },
  {
    id: "ENG-431",
    title: "Audit APCA contrast pairs for muted status ink tokens",
    titleRu: "Проверить APCA-контраст приглушённых статусных токенов",
    status: "todo",
    owner: "Marcus Chen",
    ownerRu: "Маркус Чен",
    priority: "Medium",
    updated: "2d",
    updatedRu: "2д"
  }
])

const statusLabel = (code: string) => {
  if (code === "todo") return copy.value.todo
  if (code === "in-progress") return copy.value.inProgress
  if (code === "review") return copy.value.review
  return copy.value.done
}

const priorityLabel = (level: string) => {
  if (level === "High") return copy.value.high
  if (level === "Medium") return copy.value.medium
  return copy.value.low
}

const localizedRows = computed(() =>
  issues.value.map((row) => ({
    id: row.id,
    title: ru.value ? row.titleRu : row.title,
    status: statusLabel(row.status),
    owner: ru.value ? row.ownerRu : row.owner,
    priority: row.priority,
    updated: ru.value ? row.updatedRu : row.updated
  }))
)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return localizedRows.value.filter(
    (row) =>
      !q ||
      row.title.toLowerCase().includes(q) ||
      row.id.toLowerCase().includes(q) ||
      row.owner.toLowerCase().includes(q)
  )
})

const kanbanColumns = ref<KanbanColumn[]>([
  {
    id: "todo",
    title: "Todo",
    color: "neutral",
    cards: [
      {
        id: "ENG-421",
        title: "Tighten dark-mode hairline border contrast on flat cards",
        priority: "low",
        assignee: "Claire Moreau",
        tags: ["Design"]
      },
      {
        id: "ENG-431",
        title: "Audit APCA contrast pairs for muted status ink tokens",
        priority: "medium",
        assignee: "Marcus Chen",
        tags: ["A11y"]
      }
    ]
  },
  {
    id: "in-progress",
    title: "In progress",
    color: "primary",
    cards: [
      {
        id: "ENG-412",
        title: "Align nested modal z-index across drawers and dialogs",
        priority: "high",
        assignee: "Elena Rostova",
        tags: ["Overlays"]
      },
      {
        id: "ENG-419",
        title: "Virtualize 10k options in searchable select menus",
        priority: "high",
        assignee: "Tomasz Kowalski",
        tags: ["Perf"]
      }
    ]
  },
  {
    id: "review",
    title: "Review",
    color: "warning",
    cards: [
      {
        id: "ENG-415",
        title: "Add RTL keyboard navigation to range date pickers",
        priority: "medium",
        assignee: "Marcus Chen",
        tags: ["i18n"]
      },
      {
        id: "ENG-424",
        title: "Preserve focus modality when closing popovers on touch",
        priority: "high",
        assignee: "Devon Brooks",
        tags: ["Mobile"]
      }
    ]
  },
  {
    id: "done",
    title: "Done",
    color: "success",
    cards: [
      {
        id: "ENG-428",
        title: "Emit tabular-nums utility on metric and table cells",
        priority: "low",
        assignee: "Elena Rostova",
        tags: ["Typography"]
      }
    ]
  }
])

watch(
  ru,
  (isRu) => {
    const titles: Record<string, string> = isRu
      ? { todo: "К работе", "in-progress": "В работе", review: "Ревью", done: "Готово" }
      : { todo: "Todo", "in-progress": "In progress", review: "Review", done: "Done" }
    for (const col of kanbanColumns.value) {
      if (titles[col.id]) col.title = titles[col.id]!
    }
  },
  { immediate: true }
)

const priorityOptions = computed(() => [
  { value: "Low", label: copy.value.low },
  { value: "Medium", label: copy.value.medium },
  { value: "High", label: copy.value.high }
])

const handleCreateIssue = () => {
  const title = newIssueTitle.value.trim()
  if (!title) return
  const nextId = `ENG-${432 + issues.value.length}`
  issues.value.unshift({
    id: nextId,
    title,
    titleRu: title,
    status: "todo",
    owner: "Elena Rostova",
    ownerRu: "Елена Ростова",
    priority: newIssuePriority.value,
    updated: "now",
    updatedRu: "сейчас"
  })
  kanbanColumns.value[0]?.cards.unshift({
    id: nextId,
    title,
    priority: newIssuePriority.value.toLowerCase() as "low" | "medium" | "high",
    assignee: ru.value ? "Елена Ростова" : "Elena Rostova",
    tags: [...newIssueTags.value]
  })
  newIssueTitle.value = ""
  drawerOpen.value = false
  toast.success(`${copy.value.created} ${nextId}`, { variant: "surface" })
}
</script>

<template>
  <div class="flex min-h-full flex-col p-0 sm:min-h-[680px] sm:p-6">
    <tact-card
      data-inspect-component="Card"
      :padding="false"
      class="flex flex-1 flex-col overflow-hidden max-sm:rounded-none max-sm:border-0 max-sm:shadow-none"
    >
      <div
        class="border-border-200 hidden flex-wrap items-center justify-between gap-2 border-b px-4 py-2 md:flex"
      >
        <tact-menubar
          data-inspect-component="Menubar"
          label="Application menu"
          :menus="menus"
        />
        <tact-toolbar
          data-inspect-component="Toolbar"
          label="Quick actions"
          :items="toolbarItems"
        />
      </div>

      <div class="border-border-200 border-b px-3.5 py-2.5 md:hidden">
        <tact-select
          v-model="selectedNode"
          size="sm"
          width="w-full"
          hide-label
          :label="copy.projectLabel"
          :options="mobileNodeOptions"
        />
      </div>

      <div class="flex flex-1 flex-col md:hidden">
        <div class="flex flex-1 flex-col space-y-3.5 p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-baseline gap-2.5">
              <h1 class="text-h4 text-fg-900 font-medium">{{ activeTitle }}</h1>
              <span class="text-fg-500 font-mono text-xs tabular-nums">
                {{ view === "docs" ? "Markdown" : `${filtered.length} ${copy.issuesCount}` }}
              </span>
            </div>
            <tact-button
              data-inspect-component="Button"
              size="sm"
              @click="drawerOpen = true"
            >
              {{ copy.newIssue }}
            </tact-button>
          </div>

          <template v-if="view === 'table'">
            <tact-search-field
              v-model="query"
              data-inspect-component="SearchField"
              size="sm"
              :placeholder="copy.searchIssues"
            />
            <tact-data-table
              data-inspect-component="DataTable"
              :rows="filtered"
              :empty-icon="SearchX"
              :empty-title="copy.emptyTitle"
              :empty-description="copy.emptyDesc"
              :columns="[
                { key: 'id', label: copy.id },
                { key: 'title', label: copy.issue },
                { key: 'status', label: copy.status },
                { key: 'owner', label: copy.owner },
                { key: 'priority', label: copy.priority },
                { key: 'updated', label: copy.updated }
              ]"
            >
              <template #cell-id="{ value }">
                <span class="text-fg-500 font-mono text-xs tabular-nums">{{ value }}</span>
              </template>
              <template #cell-status="{ value }">
                <span class="text-fg-700 text-xs">{{ value }}</span>
              </template>
              <template #cell-priority="{ value }">
                <tact-status-badge
                  data-inspect-component="StatusBadge"
                  size="xxs"
                  variant="soft"
                  :color="value === 'High' ? 'danger' : value === 'Medium' ? 'warning' : 'neutral'"
                  :label="priorityLabel(String(value))"
                />
              </template>
              <template #cell-updated="{ value }">
                <span class="text-fg-500 font-mono text-xs tabular-nums">{{ value }}</span>
              </template>
              <template
                v-if="query"
                #empty-action
              >
                <tact-button
                  size="sm"
                  variant="outline"
                  color="neutral"
                  @click="query = ''"
                >
                  {{ copy.clearFilter }}
                </tact-button>
              </template>
            </tact-data-table>
          </template>

          <tact-kanban-board
            v-else-if="view === 'board'"
            v-model="kanbanColumns"
            :show-toolbar="false"
            :allow-add-column="false"
            :aria-label="activeTitle"
          />

          <div
            v-else
            class="pb-4"
          >
            <tact-markdown
              :source="activeMarkdown"
              size="sm"
            />
          </div>
        </div>
      </div>

      <div class="hidden min-h-0 flex-1 md:flex">
        <tact-splitter
          data-inspect-component="Splitter"
          label="Resize explorer"
          :default-size="24"
          :ui="{ root: 'flex-1 rounded-none border-0 bg-transparent' }"
          collapsible
        >
          <template #first>
            <div class="flex h-full flex-col justify-between gap-6 p-4">
              <div class="space-y-3">
                <div class="flex items-baseline justify-between px-1">
                  <span class="text-fg-900 text-xs font-medium">{{ copy.workspace }}</span>
                  <span class="text-fg-500 font-mono text-xs tabular-nums">v2.4</span>
                </div>
                <tact-tree
                  v-model="selectedNode"
                  data-inspect-component="Tree"
                  label="Projects"
                  :ui="{ root: 'rounded-none border-0 bg-transparent p-0' }"
                  :items="treeItems"
                />
              </div>

              <div
                class="border-border-200 text-fg-500 border-t pt-3 font-mono text-xs tabular-nums"
              >
                {{ issues.length }} {{ copy.tracked }}
              </div>
            </div>
          </template>

          <template #second>
            <div class="flex h-full flex-col space-y-4 p-6">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-baseline gap-3">
                  <h1 class="text-h4 text-fg-900 font-medium">{{ activeTitle }}</h1>
                  <span class="text-fg-500 font-mono text-xs tabular-nums">
                    {{ view === "docs" ? "Markdown" : `${filtered.length} ${copy.issuesCount}` }}
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <tact-tab-strip
                    :model-value="view"
                    :options="viewOptions"
                    variant="segmented"
                    size="sm"
                    aria-label="Issue view"
                    @update:model-value="handleViewChange"
                  />
                  <tact-button
                    data-inspect-component="Button"
                    size="sm"
                    @click="drawerOpen = true"
                  >
                    {{ copy.newIssue }}
                  </tact-button>
                </div>
              </div>

              <template v-if="view === 'table'">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="w-full max-w-xs">
                    <tact-search-field
                      v-model="query"
                      data-inspect-component="SearchField"
                      size="sm"
                      :placeholder="copy.searchIssues"
                    />
                  </div>
                  <span class="text-fg-500 font-mono text-xs tabular-nums">
                    {{ copy.cycleEnds }}
                  </span>
                </div>

                <tact-data-table
                  data-inspect-component="DataTable"
                  :rows="filtered"
                  :empty-icon="SearchX"
                  :empty-title="copy.emptyTitle"
                  :empty-description="copy.emptyDesc"
                  :columns="[
                    { key: 'id', label: copy.id },
                    { key: 'title', label: copy.issue },
                    { key: 'status', label: copy.status },
                    { key: 'owner', label: copy.owner },
                    { key: 'priority', label: copy.priority },
                    { key: 'updated', label: copy.updated }
                  ]"
                >
                  <template #cell-id="{ value }">
                    <span class="text-fg-500 font-mono text-xs tabular-nums">{{ value }}</span>
                  </template>
                  <template #cell-status="{ value }">
                    <span class="text-fg-700 text-xs">{{ value }}</span>
                  </template>
                  <template #cell-priority="{ value }">
                    <tact-status-badge
                      data-inspect-component="StatusBadge"
                      size="xxs"
                      variant="soft"
                      :color="
                        value === 'High' ? 'danger' : value === 'Medium' ? 'warning' : 'neutral'
                      "
                      :label="priorityLabel(String(value))"
                    />
                  </template>
                  <template #cell-updated="{ value }">
                    <span class="text-fg-500 font-mono text-xs tabular-nums">{{ value }}</span>
                  </template>
                  <template
                    v-if="query"
                    #empty-action
                  >
                    <tact-button
                      size="sm"
                      variant="outline"
                      color="neutral"
                      @click="query = ''"
                    >
                      {{ copy.clearFilter }}
                    </tact-button>
                  </template>
                </tact-data-table>
              </template>

              <tact-kanban-board
                v-else-if="view === 'board'"
                v-model="kanbanColumns"
                :show-toolbar="false"
                :allow-add-column="false"
                :aria-label="activeTitle"
              />

              <div
                v-else
                class="max-w-3xl pb-4"
              >
                <tact-markdown
                  :source="activeMarkdown"
                  size="sm"
                />
              </div>
            </div>
          </template>
        </tact-splitter>
      </div>
    </tact-card>

    <tact-mobile-tab-bar
      class="sticky bottom-0 md:hidden"
      :items="mobileNavItems"
      @select="(item) => handleViewChange(item.key)"
    />

    <tact-drawer
      v-model="drawerOpen"
      :title="copy.newIssue"
    >
      <form
        class="space-y-4"
        @submit.prevent="handleCreateIssue"
      >
        <tact-input
          v-model="newIssueTitle"
          :label="copy.titleLabel"
          :placeholder="copy.titlePlaceholder"
        />
        <tact-select
          v-model="newIssuePriority"
          width="w-full"
          :label="copy.priority"
          :options="priorityOptions"
        />
        <tact-tags-input
          v-model="newIssueTags"
          :aria-label="copy.labels"
          :placeholder="copy.addLabel"
        />
        <div class="flex justify-end gap-2 pt-2">
          <tact-button
            type="button"
            variant="outline"
            color="neutral"
            @click="drawerOpen = false"
          >
            {{ copy.cancel }}
          </tact-button>
          <tact-button
            type="submit"
            :disabled="!newIssueTitle.trim()"
          >
            {{ copy.create }}
          </tact-button>
        </div>
      </form>
    </tact-drawer>
    <tact-toast-container />
  </div>
</template>
