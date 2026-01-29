import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import HostView from '@/views/HostView.vue'
import WorkerView from '@/views/WorkerView.vue'

const router = createRouter({
  history: createWebHistory(''),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      name: 'host',
      path: '/host',
      component: HostView,
    },
    {
      path: '/worker',
      name: 'worker',
      component: WorkerView,
    },
  ],
})

export default router
