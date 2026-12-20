'use client'

import { useEffect, useRef } from 'react'
import { useVoice, type VoiceCommandDef } from './voice-provider'

type CommandShape = {
  id: string
  label: string
  phrases: string[]
  enabled: boolean
  sensitive: boolean
}

/**
 * Registers context-aware voice commands for the current screen.
 * Handlers always call the latest render's closure, so they never go stale.
 */
export function useVoiceCommands(commands: VoiceCommandDef[]) {
  const { registerCommands } = useVoice()
  const latest = useRef(commands)
  latest.current = commands

  const signature = JSON.stringify(
    commands.map((command) => ({
      id: command.id,
      label: command.label,
      phrases: command.phrases,
      enabled: command.enabled !== false,
      sensitive: Boolean(command.sensitive),
    })),
  )

  useEffect(() => {
    const shapes = JSON.parse(signature) as CommandShape[]
    const entries: VoiceCommandDef[] = shapes.map((shape) => ({
      id: shape.id,
      label: shape.label,
      phrases: shape.phrases,
      enabled: shape.enabled,
      sensitive: shape.sensitive,
      handler: () => {
        latest.current.find((command) => command.id === shape.id)?.handler()
      },
    }))
    return registerCommands(entries)
  }, [signature, registerCommands])
}
