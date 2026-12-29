import { useEffect, useState } from 'react'

const synth = window.speechSynthesis

export function useVoices() {
  const [voices, setVoices] = useState([])
  useEffect(() => {
    if (!synth) return
    function load() {
      const rank = (v) => (/premium|enhanced|natural|neural/i.test(v.name) ? 0 : v.default ? 1 : 2)
      setVoices(
        synth
          .getVoices()
          .filter((v) => v.localService && /^en\b/i.test(v.lang))
          .sort((a, b) => rank(a) - rank(b)),
      )
    }
    load()
    synth.addEventListener('voiceschanged', load)
    return () => synth.removeEventListener('voiceschanged', load)
  }, [])
  return voices
}

export function spoken(text) {
  return text.replace(
    /\b([a-h])([1-8])\b/g,
    (_, file, rank) => (file === 'a' ? 'ay' : file.toUpperCase()) + ' ' + rank,
  )
}

// The caption sets a minimum reading time. A slower voice gets to finish its sentence.
export function useNarration(cue, voice, advance) {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!cue) return
    const duration = Math.max(3100, cue.text.split(' ').length * 390)
    const start = performance.now()
    let utterance, timer
    function finish(error) {
      clearTimeout(timer)
      if (error) setFailed(true)
      timer = setTimeout(advance, Math.max(550, duration - (performance.now() - start)))
    }
    if (voice) {
      setFailed(false)
      utterance = new SpeechSynthesisUtterance(spoken(cue.text))
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.rate = 0.94
      utterance.onend = () => finish(false)
      utterance.onerror = () => finish(true)
      // Some browsers drop a blocked utterance without firing either event.
      timer = setTimeout(() => finish(true), duration * 2 + 1500)
      synth.speak(utterance)
    } else finish(false)
    return () => {
      clearTimeout(timer)
      if (utterance) {
        utterance.onend = utterance.onerror = null
        synth.cancel()
      }
    }
  }, [cue, voice])
  return failed
}
