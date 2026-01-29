import { notify, hideMessage } from './notifyHandler'
import { ref } from 'vue'

const wsUrl = window._env_?.WS_URL_BASE

const connectionsMap = {}
const globalActionsMap = {}

//Хранит реактивные состояния ws каналов, как ключ знаение
const wsConnectionStatus = ref({ base: 'reconnect' })

/** Промежуточная функция обработччик входящих сообщений */
function globalWSInterseptor(query, events, socketName) {
  // _query = {type: '', data: ''}
  const _query = JSON.parse(query.data)
  if (typeof globalActionsMap[socketName] === 'object') {
    // Массив действие с одним и тем же type
    const func = globalActionsMap[socketName][_query.type]
    if (typeof func === 'function') {
      func(_query.data)
    } else {
      console.error(`Не найдено обработчика для события "${_query.type}"`)
    }
  }
}

/** Обработчик ошибок */
function globalWSErrorHandler(err) {
  console.error(err)
}

/** Промежуточный класс наследующий `WebSocket`
 * Экземпляры которого хранят `#events` события исполняемые `.onmessage` `WS`
 */
class WebSocketModified extends WebSocket {
  constructor(url, options) {
    super(url)
    this.onerror = globalWSErrorHandler(this, options.token)
  }
}
export default class WebSocketHandler {
  socket
  #socketName
  #socketUrl
  #timeoutId
  events = {}
  #onOpen = []
  #isAccessApproved
  /** Класс экземпляры которого ищят или создают
   *  при иницилизации новое ws соеденение
   * @param {string} [socketName='base']  default = `base`
   * @param {object} options Дополнительный настройки
   * @param {string} options.envPathName Указывает какой путь брать из `.env` файла default = `VUE_APP_WS_URL_BASE`
   * @param {string} options.path Указывает какой путь /v1/ws
   * @param {string} [options.сreateConnection=true] Указывает надо ли создавать соединие при создании экземпляра
   */
  constructor(socketName = 'base', options = {}) {
    if (!wsUrl) return
    const token = localStorage.getItem('token')
    options.сreateConnection ??= true
    this.#socketName = socketName
    let _wsUrl = wsUrl
    if (options?.envPathName) {
      _wsUrl = window._env_[options?.envPathName]
    }
    if (!_wsUrl) return
    if (options?.path) _wsUrl += options?.path
    this.#socketUrl = _wsUrl
    globalActionsMap[this.#socketName] ??= {}
    if (!options?.сreateConnection) return
    if (socketName && !connectionsMap?.[socketName]?.soket) {
      try {
        const ws = new WebSocketModified(this.#socketUrl, { token })
        this.socket = ws
        this.initDefaultWSHandlers()

        connectionsMap[socketName] = this
      } catch (err) {
        err
      }
    } else {
      this.socket = connectionsMap?.[socketName].socket
      this.events = Object.assign(
        this.events,
        connectionsMap?.[socketName].events
      )
    }
  }
  /** Оправляет сообщение
   * @param {any} message Данные сообщения
   */
  send(message) {
    this.socket.send(JSON.stringify(message))
  }

  initDefaultWSHandlers(isWithoutError) {
    if (!isWithoutError) {
      this.socket.onclose = () => {
        wsConnectionStatus.value[this.#socketName] = 'closed'
        setTimeout(() => {
          if (this) this.reconnect()
        }, 5000)
      }
    } else {
      this.socket.onclose = () => {
        wsConnectionStatus.value[this.#socketName] = 'closed'
      }
    }
    this.socket.onopen = () => {
      console.log('open')
      if (this) this.authOnOpen()
    }
    this.socket.onmessage = (query) => {
      globalWSInterseptor(query, this.events, this.#socketName)
    }
  }

  // updateEntity() {
  //   this.socket = connectionsMap?.[this.#socketName].socket
  //   this.events = Object.assign(
  //     this.events,
  //     connectionsMap?.[this.#socketName].socket
  //   )
  // }

  /** Переподключение к каналу, выполняется только
   *  если соединенеие не было установлено, или внезвапно разорвалось
   */
  reconnect(isHard) {
    const token = localStorage.getItem('token')
    if (!isHard && (this.#isAccessApproved !== true || !token)) return
    // connectionsMap[this.#socketName].destroy()
    wsConnectionStatus.value[this.#socketName] = 'reconnect'
    const _wsNew = new WebSocketModified(this.#socketUrl, {
      token,
    })
    this.socket = _wsNew
    connectionsMap[this.#socketName] = this
    this.initDefaultWSHandlers(this.#isAccessApproved !== true || !token)
  }

  // Кидает запрос на авторизацию при открытии канала
  authOnOpen() {
    if (!wsUrl) return
    clearTimeout(this.#timeoutId)
    wsConnectionStatus.value[this.#socketName] = true
      ? 'open'
      : 'closed'
    this.#isAccessApproved = true
    
  }

  /** Вызов функции после успешной авторизации
   * @param {(data: Record<string,any>) => {}} callback Функция, вызывающиеся после авторизации
   */
  onAuth(callback) {
    if (!wsUrl) return
    globalActionsMap[this.#socketName]['onauth'] = callback
  }

  /** Подписка на сообщение "type": event
   * @param {string} event Тип сообщения
   * @param {(data: Record<string,any>) => {}} callback Функция, вызывающиеся на этот event
   */
  subscribe(event, callback) {
    if (!wsUrl) return
    globalActionsMap[this.#socketName][event] = callback
  }

  /** Закрывает канал соединения, очищает класс */
  destroy() {
    if (!this.socket) return
    this.socket.onclose = null
    this.socket.close(1000)
    this.socket = null
    // connectionsMap?.[this.#socketName].socket.close()
    // delete connectionsMap?.[this.#socketName]
  }
}

function destroyFull() {
  for (const ws in connectionsMap) {
    wsConnectionStatus.value[ws] = 'closed'
    connectionsMap[ws].destroy()
  }
}
function reconnectAll() {
  for (const ws in connectionsMap) {
    connectionsMap[ws].reconnect()
  }
}

export { connectionsMap, wsConnectionStatus, destroyFull, reconnectAll }

// Счеттчик сколько автор пожалел что пишет на классах: 2
