<template>
  <NuxtPwaManifest />
  <div class="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-6 pt-[env(safe-area-inset-top)] sm:px-6">
    <header class="relative z-20 flex h-12 items-center justify-between lg:h-16">
      <NuxtLink to="/" class="flex items-center gap-2 text-base font-extrabold tracking-tight lg:text-lg">
        <img src="/icon.svg" alt="" class="size-7 lg:size-9">
        Statusly
      </NuxtLink>
      <!-- details/summary: opens without JS, and the links stay in the HTML for search crawlers -->
      <details ref="menu" class="group relative">
        <summary class="glass flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-full px-3.5 text-sm text-zinc-200 [&::-webkit-details-marker]:hidden">
          Post makers
          <svg viewBox="0 0 24 24" class="size-4 transition group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <nav aria-label="Post makers" class="glass-panel absolute right-0 top-11 w-72 rounded-3xl p-2">
          <NuxtLink v-for="p in PRESETS" :key="p.slug" :to="`/${p.slug}`" class="block rounded-2xl px-3 py-2.5 text-sm text-zinc-300 transition hover:bg-white/[0.06] hover:text-white" active-class="bg-white/[0.08] text-white" @click="close">{{ p.h1 }}</NuxtLink>
        </nav>
      </details>
    </header>

    <main class="flex-1"><NuxtPage /></main>

    <footer class="mt-16 border-t border-white/[0.06] pt-8">
      <ol class="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
        <li v-for="(step, i) in STEPS" :key="step[0]">
          <h2 class="font-bold text-white"><span class="text-lime-300">{{ i + 1 }}.</span> {{ step[0] }}</h2>
          <p class="mt-1 text-zinc-400">{{ step[1] }}</p>
        </li>
      </ol>
      <div class="mt-8 flex flex-col gap-3 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ new Date().getFullYear() }} Statusly · Free, no sign-up, made on your device · A <a href="https://kreativekorna.com" class="text-zinc-400 hover:text-lime-300">KreativeKorna</a> app</p>
        <nav aria-label="More from KreativeKorna" class="flex gap-4">
          <a v-for="a in APPS" :key="a.url" :href="a.url" :title="a.what" class="text-zinc-400 transition hover:text-lime-300">{{ a.name }}</a>
        </nav>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { PRESETS } from '~~/shared/presets'

const menu = ref<HTMLDetailsElement>()
const close = () => { if (menu.value) menu.value.open = false }
// close the menu on a tap outside it
onMounted(() => document.addEventListener('click', e => { if (menu.value && !menu.value.contains(e.target as Node)) close() }))

const STEPS = [
  ['Type it', 'A quote, an announcement, a birthday wish. The text sizes itself and stays readable on any background.'],
  ['Shuffle it', 'Gradients, grain, patterns, glass, shapes or big-type posters. Lock what you like and shuffle the rest.'],
  ['Share it', 'Share opens WhatsApp, Facebook and Instagram. Or copy the image, or download the PNG.'],
] as const

const APPS = [
  { name: 'SaaQuiz', what: 'Quick quizzes against the clock', url: 'https://saaquiz.kreativekorna.com' },
  { name: 'Fillie', what: 'Fill forms from one profile', url: 'https://fillie.kreativekorna.com' },
  { name: 'Passalong', what: 'Team work, sorted and closed', url: 'https://passalong.kreativekorna.com' },
]
</script>
