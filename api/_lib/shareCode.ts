import { randomInt } from 'node:crypto'
import { ALPHABET, CODE_LENGTH } from '../../shared/shareCode.js'

// Reading and showing codes is shared with the app.
export { formatCode, normalizeCode } from '../../shared/shareCode.js'

// Only the server makes codes, and `randomInt` is cryptographically secure.
export function generateCode(): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)]
  }
  return code
}