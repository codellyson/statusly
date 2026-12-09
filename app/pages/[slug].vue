<script setup lang="ts">
import { PRESETS } from '~~/shared/presets'

const route = useRoute()
const p = PRESETS.find(x => x.slug === route.params.slug)
if (!p) throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })

const site = useRuntimeConfig().public.siteUrl
const url = `${site}/${p.slug}`
useSeoMeta({ title: p.title, description: p.description, ogTitle: p.title, ogDescription: p.description, ogType: 'website', ogUrl: url, twitterCard: 'summary_large_image' })
useHead({ link: [{ rel: 'canonical', href: url }] })

const preset = { style: p.style, size: p.size, font: p.font, text: p.text, colors: [...paletteOf(p.palette).colors] }
</script>

<template>
  <div>
    <section class="flex items-baseline gap-3 pb-3 lg:pb-4">
      <h1 class="truncate text-base font-bold tracking-tight lg:shrink-0 lg:text-lg">{{ p!.h1 }}</h1>
      <p class="hidden truncate text-sm text-zinc-500 lg:block">{{ p!.intro }}</p>
    </section>
    <Editor :preset="preset" />
  </div>
</template>
