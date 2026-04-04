<template>
  <RouterView />
</template>

<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'

// Initialize theme on app start (applies data-theme to <html>)
useTheme()
</script>
