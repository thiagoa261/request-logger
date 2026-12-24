export interface FormattedBody {
  text: string
  language: string
  formatted: boolean
}

const LANGUAGES: [pattern: RegExp, language: string][] = [
  [/json/i, 'json'],
  [/html/i, 'html'],
  [/xml/i, 'xml'],
  [/javascript/i, 'javascript'],
  [/css/i, 'css']
]

const isJson = (content: string) => {
  try {
    JSON.parse(content)
    return true
  } catch {
    return false
  }
}

/** Reindenta sem reescrever valores: `JSON.stringify` arredondaria números grandes. */
function indentJson(json: string): string {
  const tokens = json.match(/"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\]:,]|[^\s{}[\]:,"]+/g) ?? []
  const output: string[] = []
  let depth = 0
  const newLine = () => `\n${'  '.repeat(depth)}`

  tokens.forEach((token, index) => {
    const isEmpty = /^[{[]$/.test(tokens[index - 1] ?? '')
    if (token === '{' || token === '[') {
      depth++
      output.push(token)
      if (!/^[}\]]$/.test(tokens[index + 1] ?? '')) output.push(newLine())
    } else if (token === '}' || token === ']') {
      depth--
      if (!isEmpty) output.push(newLine())
      output.push(token)
    } else if (token === ',') {
      output.push(token, newLine())
    } else if (token === ':') {
      output.push(': ')
    } else {
      output.push(token)
    }
  })
  return output.join('')
}

export function formatBody(content: string, contentType = ''): FormattedBody {
  const language = LANGUAGES.find(([pattern]) => pattern.test(contentType))?.[1]
  const looksLikeJson = language === 'json' || (!language && /^\s*[{[]/.test(content))

  if (looksLikeJson && isJson(content)) {
    return { text: indentJson(content), language: 'json', formatted: true }
  }
  return { text: content, language: language ?? 'plaintext', formatted: false }
}
