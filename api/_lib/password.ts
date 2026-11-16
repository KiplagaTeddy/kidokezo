import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

function scryptAsync(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (err, key) => (err ? reject(err) : resolve(key)))
  })
}

const KEY_LENGTH = 64

// Stored as "s1$<salt>$<hash>". The "s1" prefix is a version tag, so if we ever
// change the algorithm, old and new hashes can be told apart.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await scryptAsync(password, salt, KEY_LENGTH)
  return `s1$${salt.toString('hex')}$${hash.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [version, saltHex, hashHex] = stored.split('$')
  if (version !== 's1' || !saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length)
  // timingSafeEqual takes the same time however many bytes match, so an
  // attacker can't learn a hash byte by byte from response timings.
  return timingSafeEqual(actual, expected)
}