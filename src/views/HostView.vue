<template>
  <div class="about">
    <h1>Планшет на объекте</h1>
    <div v-if="isShowCamera" class="d-flex flex-column w-100" style="position: relative;">
      <div class="qr-wrapper">
        <img src="../assets/image/qr.png" alt="">
      </div>
      <div class="success-indicator">
        <div v-if="isSuccess">
          <div class="success-indicator-container pa-2">
            <v-icon size="120" color="success">mdi-check</v-icon>
          </div>
        </div>
        <div v-if="isLoading">
          <div class="success-indicator-container pa-2">
            <v-progress-circular size="120" width="12" color="blue" :indeterminate="true" />
          </div>
        </div>
      </div>
    </div>
    <div v-else class="camera-wrapper">
      <qrcode-stream @detect="readQr" indeterminate></qrcode-stream>
    </div>
    Device UMAI: {{ injectedData.umai }}
  </div>
</template>

<script setup>
import request from '@/utils/handlers/requestHandler';
import WebSocketHandler from '@/utils/handlers/webSocketHandler';
import { onMounted, ref } from 'vue';

const isShowCamera = ref(false)
const isLoading = ref(false)
const isSuccess = ref(false)
const qrURI = ref('')
const injectedData = ref({})

function getWindow() {
  return window
}

async function readQr(data) {
  const qrData = JSON.parse(data[0].rawValue)
  console.log(qrData)
  const result = await request({
    url: 'endauth',
    method: 'post',
    body: {
      object_id: 1488,
      staff_id: qrData.staff_id
    }
  })
  isLoading.value = false
  isShowCamera.value = false
  setTimeout(() => {
    isSuccess.value = false
  }, 1000)
}

const ws = new WebSocketHandler()
onMounted(() => {
  if (window.ReactNativeWebView)
    injectedData.value = JSON.parse(window.ReactNativeWebView.injectedObjectJson())

  ws.subscribe('status', (data) => {
    if (data.hasOwnProperty('open_camera')) {
      isLoading.value = false
      isSuccess.value = true
      setTimeout(() => {
        isShowCamera.value = true
      }, 1000)
    }
    if (data.hasOwnProperty('is_loading')) {
      isLoading.value = data['is_loading']
    }
  })
  ws.subscribe('object_qr', (data) => {
    const arrayBuffer = new Uint8Array(data.data)
    const blob = new Blob([arrayBuffer], { type: 'image/speg' })
    qrURI.value = URL.createObjectURL(blob)
  })
})
</script>

<style lang="scss">
.about {
  display: flex;
  align-items: center;
}

.success-indicator {
  pointer-events: none;
  position: absolute;
  display: flex;
  justify-content: center;
  width: 100%;
  height: 100%;
  align-items: center;
  z-index: 2;
  // background-color: aqua;

  &-container {
    opacity: 1;
    transition: opacity 2s linear;
    border-radius: 50%;
    background-color: color-mix(in oklab, black, transparent 50%);
  }
}

.camera {

  &-wrapper {
    display: flex;
    width: 100%;
    flex-direction: column;
  }

  &-container {
    position: relative;
    display: flex;
    width: 100%;
    flex-direction: column;
  }
}

.qr-wrapper {
  display: flex;
  // width: 80%;
  justify-content: center;

  >img {
    width: 100%;
    height: auto;
    /* filter: invert(); */
  }
}
</style>