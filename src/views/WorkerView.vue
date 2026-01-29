<script setup lang="ts">
import request from '@/utils/handlers/requestHandler';
// import WebSocketHandler from '@/utils/handlers/webSocketHandler';
import { onMounted, ref } from 'vue';

const phone = ref('')
const isShowQR = ref(false)
// const ws = new WebSocketHandler()


const urlParams = new URLSearchParams(window.location.search);
const objectId = urlParams.get('object_id');

async function authorizeChurka() {
  const result = await request({
    url: 'auth',
    method: 'post',
    body: {
      object_id: objectId,
      phone_number: phone.value,
    },
  });
  isShowQR.value = true
}

onMounted(async () => {
  if (objectId) {
    const result = await request({
      url: 'setloading',
      method: 'post',
      body: {
        object_id: 1488123
      }
    })
  }
  // ws.send({ type: 'process_started', date: true })
})
// })
</script>
<template>
  <div class="about">
    <h1 class="">Телефон сотрудника</h1>
    <div class="camera-wrapper">
      Вход на объект: {{ objectId }}
    </div>
    <div v-if="isShowQR" class="qr-wrapper">
      <img src="../assets/image/staff_qr.png" alt="">
    </div>
    <div v-else class="d-flex flex-column justify-center" style="width: 300px;">
      <v-text-field v-model="phone" label="Ваш номер телефона" small clearable rounded outlined></v-text-field>
      <v-btn color="green" @click="authorizeChurka">Подтвердить</v-btn>
    </div>
  </div>
</template>

<style lang="scss">
.about {
  display: flex;
  width: 100%;
  flex-direction: column;
  flex-grow: 1;
  align-items: center;
  row-gap: 8px;
}

.qr-wrapper {
  display: flex;
  width: 100%;
  justify-content: center;

  >img {
    width: 100%;
    height: auto;
    /* filter: invert(); */
  }
}
</style>
