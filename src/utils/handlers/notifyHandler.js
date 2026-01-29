import { ref } from 'vue'

const notifiesList = ref([])
/** Выводит уведомление
 * @param {object} options Настройки уведомления
 * @param {string} options.color Цвет уведомления
 * @param {string} options.content Текстовое содержание уведомление
 * @param {number} options.timeout Задержка перед скрытием уведомления
 */
function notify(options) {
  let timeoutHandler = 0
  if (options.timeout) {
    timeoutHandler = setTimeout(() => {
      hideMessage(timeoutHandler)
    }, options.timeout)
  } else {
    timeoutHandler = setTimeout(() => {
      hideMessage(timeoutHandler)
    }, 3000)
  }
  notifiesList.value.push({ id: timeoutHandler, ...options, isShow: true })
  return timeoutHandler
}

function hideMessage(id) {
  const index = notifiesList.value.findIndex((x) => x.id === id)
  notifiesList.value.splice(index, 1)
}

export default notify

export { notify, notifiesList, hideMessage }
