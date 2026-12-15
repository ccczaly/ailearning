<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './AppHeader.vue';
import AiTutor from './AiTutor.vue';
import CourseCatalog from './CourseCatalog.vue';
import MemorySettings from './MemorySettings.vue';

const route = useRoute();
const dialog = ref<'catalog' | 'settings'>();
const tutor = useTemplateRef<InstanceType<typeof AiTutor>>('tutor');
// Read the active view's reactive context so leaving a page also drops its lesson or draft.
type TutorContext = InstanceType<typeof AiTutor>['$props'];
const page = useTemplateRef<{ tutorContext?: TutorContext }>('page');

watch(() => route.path, () => { dialog.value = undefined; });
</script>

<template>
  <AppHeader
    :tutor-disabled="!page || page.tutorContext?.contextReady === false"
    @catalog="dialog = 'catalog'"
    @settings="dialog = 'settings'"
    @tutor="tutor?.open()"
  />
  <RouterView v-slot="{ Component }">
    <component :is="Component" ref="page" @open-plan="tutor?.openPlan()" />
  </RouterView>
  <CourseCatalog v-if="dialog === 'catalog'" @close="dialog = undefined" />
  <MemorySettings v-if="dialog === 'settings'" @close="dialog = undefined" />
  <AiTutor v-if="page" ref="tutor" v-bind="page.tutorContext" />
</template>
