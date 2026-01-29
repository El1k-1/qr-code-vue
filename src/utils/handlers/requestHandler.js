import router from '@/router'
import { v4 as uuidv4 } from 'uuid'
import axios from 'axios'
import Qs from 'qs'
import codeHandler from './codeHandler'
import notify from './notifyHandler'
const instance = axios.create({
  withCredentials: false,
  timeout: window._env_?.API_TIMEOUT
    ? 1000 * parseInt(window._env_?.API_TIMEOUT, 10)
    : undefined,
})
instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  config.headers.Authorization = `Bearer ${token}`
  config.paramsSerializer = (params) =>
    Qs.stringify(params, {
      arrayFormat: 'brackets',
      encode: false,
    })
  return config
})

let refresh
const requestArray = []

const request = ({
  id= '',
  url,
  method = 'get',
  body = {},
  params = {},
  code = {},
  headers = {},
}) => {
  return new Promise((resolve, reject) => {
    ;(async () => {
      try {
        const controller = new AbortController()
        const additionalData = {
          id: id ?? uuidv4(),
          controller,
          url,
          method,
          body,
          params,
          code,
          headers,
        }
        const requestParams = {
          signal: controller.signal,
          additionalData,
          headers,
        }

        if (params.uniqueKey) {
          const delIndex = requestArray.findIndex(
            (x) => x.params.uniqueKey === params.uniqueKey
          )
          if (delIndex !== -1) {
            requestArray[delIndex].controller.abort()
            console.error('Запрос отменен: ', url)
            requestArray.splice(delIndex, 1)
          }
        }

        if (!requestArray.some((x) => x.id === additionalData.id))
          requestArray.push(additionalData)

        let baseURL = window._env_.API_URL
        if (headers?.hasOwnProperty('Content-Type') && !params?.useAPI)
          baseURL = window._env_.STORE_LOAD
        const response = await instance[method](
          `${baseURL}/${url}`,
          body,
          requestParams
        )
        requestArray.splice(
          requestArray.findIndex((x) => x.id === additionalData.id),
          1
        )
        if (response.data.code && code) {
          codeHandler({
            response: response.data,
            code,
            context: params.context,
          })
        }
        resolve(response.data)
      } catch (error) {
        if (error.code === 'ERR_CANCELED' && refresh) {
          await refresh
          return await request(error.config.additionalData)
        } else if (error.response?.status === 404) {
          notify({
            color: 'error',
            content: 'Указанного запроса не существует (404)',
            timeout: 1000,
          })
        } else if (error.response?.status === 403) {
          if (router.currentRoute.path !== '/login') {
            notify({
              color: 'error',
              content: 'Авторизуйтесь',
              timeout: 1000,
            })
            router.push('/login')
          }
          const errorIndex = requestArray.findIndex(
            (x) => x.id === error.config.additionalData.id
          )
          requestArray.forEach((item, index) => {
            if (index <= errorIndex) return
            item.controller.abort()
            requestArray.splice(index, 1)
          })
        } else if (error.response?.status === 401) {
          // if (!refresh) {
          //   refresh = await request({
          //     url: 'v1/auth/refresh',
          //     method: 'put',
          //     body: { is_refresh: false },
          //   })
          //   // refresh = await instance.put(
          //   //   `${window._env_.API_URL}/v1/auth/refresh`,
          //   //   {
          //   //     is_refresh: false,
          //   //   }
          //   // )
          //   const errorIndex = requestArray.findIndex(
          //     (x) => x.id === error.config.additionalData.id
          //   )
          //   requestArray.forEach((item, index) => {
          //     if (index <= errorIndex) return
          //     item.controller.abort()
          //   })
          // }
          // const refreshResponse = await refresh
          // localStorage.setItem('token', refreshResponse.data.access_token)
          // refresh = null
          // return await request(error.config.additionalData)
          if (router.currentRoute.path !== '/login') {
            notify({
              color: 'error',
              content: 'Авторизуйтесь',
              timeout: 1000,
            })
            router.push('/login')
          }
        } else if (error.code !== 'ERR_CANCELED') {
          console.error(error)
        }
        reject(error)
      }
    })()
  })
}

export const getList = async (body) => {
  return await request({
    method: 'post',
    url: 'get/lists',
    body,
  })
}

export default request

// Пример тела запроса
// {
//   url: 'get/pagination_pivot/request_chigik_personal',
//   method: 'post', get/post/put/delete
//   body: {
//     countRows: 20,
//     currentPage: 1,
//     filter: [],
//     searchColumns: [],
//     searchGlobal: '',
//     sorts: [],
//   },
//   params: {
//     uniqueKey: 'request_chigik_personal',  Уникальный ключ, прерывает запрос с таким же ключом
//     context: {  Контекст для передачи в обработчик кодов
//       zxc: 'zxc',
//     },
//   },
//   headers: {
//     refresh: 'xcv',
//   },
//   code: {  Если "code: {}" обработчик включен
//     1: (ctx) => `${ctx.zxc}|111`,
//     2: {
//       content: (ctx) => `${ctx.zxc}|111`,
//       color: 'warning',
//       timeout: '1000',
//     },
//     3: {
//       color: 'primary',
//     },
//     4: 'zxc',
//     5: {
//       content: (ctx) =>
//         defineComponent({
//           template: `<template><p>Сотрудник уже ${ctx.zxc} есть в системе</p></template>`,
//           props: {
//             data: {
//               type: Object,
//               default: () => {},
//             },
//           },
//           setup(props, ctx) {
//             return {}
//           },
//         }),
//       color: 'warning',
//     },
//   },
// }
