import notify from './notifyHandler'

const codeHandler = ({ response, code, context }) => {
  if (code[response.code] === null) return
  const defaultColor = response.code === 1 ? 'success' : 'error'
  const defaultContent =
    response.code === 1
      ? 'Успешно'
      : response.code === 2
      ? 'Ошибка сервера'
      : response.code === 3
      ? 'Невалидное тело запроса'
      : response.code === 4
      ? 'Нет доступа'
      : `Ошибка (code: ${response.code})`

  let content
  if (typeof code[response.code] === 'object')
    content = code[response.code].content
  else content = code[response.code]

  if (typeof content === 'function') {
    const ctx = {
      ...context,
      store: store.state.user,
      response,
    }
    content = content(ctx)
  }

  notify({
    color: code[response.code]?.color ?? defaultColor,
    [typeof content === 'object' ? 'component' : 'content']:
      content ?? defaultContent,
    timeout: code[response.code]?.timeout ?? 3000,
  })
}

export default codeHandler
