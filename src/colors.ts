// The components' colors: light or dark as the phone is set, each one yours to change by a component's `colors`.
import { useColorScheme } from 'react-native'

export interface DatacircleColors {
  /** Names and numbers. */
  text: string
  /** Labels, like "/100" and "per 1,000". */
  muted: string
  /** Links: a plan's name and the credit. */
  link: string
  /** The 1 px lines between rows. */
  line: string
  /** An error's words. */
  error: string
}

export const LIGHT: DatacircleColors = { text: '#1f1f1f', muted: '#5f6368', link: '#0563c1', line: '#d4d4d4', error: '#b3261e' }
export const DARK: DatacircleColors = { text: '#f1f1f1', muted: '#b0b0b0', link: '#7cb4ff', line: '#4a4a4a', error: '#ff8a80' }

/** The phone's colors, light or dark, with yours over them. */
export function useDatacircleColors(colors?: Partial<DatacircleColors>): DatacircleColors {
  const scheme = useColorScheme()
  const base = scheme === 'dark' ? DARK : LIGHT
  return colors ? { ...base, ...colors } : base
}
