import { useCallback, useEffect, useRef, useState } from 'react'

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?]+[.!?]*/g) ?? [text]
  return parts.map((s) => s.trim()).filter((s) => s.length > 0)
}

// Reads sentences aloud one at a time. `current` is the index of the sentence
// being spoken, or null when silent. Sentence by sentence (not one long text)
// is what lets us highlight, and it avoids a Chrome bug where long speech cuts off.
export function useReadAloud(sentences: string[], rate: number) {
  const [current, setCurrent] = useState<number | null>(null)
  const runId = useRef(0)
  const keepAlive = useRef<SpeechSynthesisUtterance | null>(null)

  const stop = useCallback(() => {
    runId.current++ // invalidates every callback from the previous run
    if (speechSupported) window.speechSynthesis.cancel()
    setCurrent(null)
  }, [])

  const listen = useCallback(() => {
    if (!speechSupported) return
    window.speechSynthesis.cancel()
    // Each press of Listen gets a ticket number. Callbacks from an older ticket
    // do nothing, so pressing Stop (or Listen again) can never leave a second
    // voice running or a stale highlight behind.
    const ticket = ++runId.current

    const speak = (i: number) => {
      if (ticket !== runId.current) return
      if (i >= sentences.length) {
        setCurrent(null)
        return
      }
      setCurrent(i)
      const utterance = new SpeechSynthesisUtterance(sentences[i])
      utterance.rate = rate
      utterance.onend = () => speak(i + 1)
      utterance.onerror = () => {
        if (ticket === runId.current) setCurrent(null)
      }
      // Chrome can garbage-collect an utterance mid-speech and never fire onend.
      keepAlive.current = utterance
      window.speechSynthesis.speak(utterance)
    }

    speak(0)
  }, [sentences, rate])

  // Leaving the screen must silence the speech.
  useEffect(
    () => () => {
      runId.current++
      if (speechSupported) window.speechSynthesis.cancel()
    },
    [],
  )

  return { current, listen, stop }
}