<script setup lang="ts">
import { ref, useTemplateRef } from "vue"
import { TactButton, TactChatMessage } from "../../../src"
import {
  type MarkdownHeading,
  TactMarkdown,
  TactMarkdownNavigation,
  TactStreamingMarkdown
} from "../../../src/markdown"

const props = defineProps<{
  source: string
  streaming: boolean
  standalone: boolean
  primary: boolean
  options: Omit<InstanceType<typeof TactMarkdown>["$props"], "source">
}>()
const player = useTemplateRef("player")
const headings = ref<MarkdownHeading[]>([])
</script>
<template>
  <div class="w-full min-w-0 space-y-4">
    <div
      v-if="standalone"
      class="grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)]"
    >
      <aside>
        <tact-markdown-navigation
          v-bind="props.options"
          :headings="headings"
        />
      </aside>
      <tact-markdown
        :heading-prefix="primary ? 'guide-' : undefined"
        :source="source"
        @headings="headings = $event"
      />
    </div>
    <template v-else-if="streaming">
      <tact-chat-message role="assistant">
        <tact-streaming-markdown
          v-bind="props.options"
          ref="player"
          :source="source"
          :finished="props.options.finished ?? true"
        />
      </tact-chat-message>
      <div class="flex flex-wrap gap-2">
        <tact-button
          size="sm"
          @click="player?.replay()"
        >
          Replay response
        </tact-button>
        <template v-if="player && player.state !== 'idle'">
          <tact-button
            size="sm"
            variant="outline"
            @click="player.state === 'playing' ? player.pause() : player.resume()"
          >
            {{ player.state === "playing" ? "Pause" : "Resume" }}
          </tact-button>
          <tact-button
            size="sm"
            variant="outline"
            @click="player.finish()"
          >
            Finish
          </tact-button>
        </template>
      </div>
    </template>
    <tact-markdown
      v-else
      v-bind="props.options"
      :source="props.source"
    />
  </div>
</template>
