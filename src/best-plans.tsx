// An API's best plans, called from the app.
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { useDatacircleColors } from './colors.js'
import type { DatacircleColors } from './colors.js'
import { useDatacircleBest } from './hooks.js'
import { BestPlansList } from './list.js'
import type { DatacircleBest, DatacirclePlan } from './types.js'

export interface BestPlansProps {
  /** The API's slug, like "email-finder". */
  api: string
  /** How many plans to show, 1 to 50: 5 when left out. */
  limit?: number
  /** An answer you already have for the same API and limit: shown at once, no call made. */
  initialData?: DatacircleBest
  /** The list's title: "Best <API> plans" when left out, none when null. */
  title?: ReactNode
  /** Your style for the list's box, over ours. */
  style?: StyleProp<ViewStyle>
  /** Your colors, over the phone's light or dark ones. */
  colors?: Partial<DatacircleColors>
  /** What a press on a plan does instead of opening its page on datacircle.dev. */
  onPressPlan?: (plan: DatacirclePlan) => void
  /** What shows while the call is under way: "Loading…" when left out. */
  fallback?: ReactNode
  testID?: string
}

/**
 * An API's best plans, called with `useDatacircleBest`, shown as `BestPlansList`. A failed call shows the API's words
 * and a button to call again.
 */
export function BestPlans({ api, limit = 5, initialData, title, style, colors, onPressPlan, fallback, testID }: BestPlansProps) {
  const color = useDatacircleColors(colors)
  const { data, error, isLoading, refetch } = useDatacircleBest(api, { limit }, { initialData })
  if (data) return <BestPlansList best={data} title={title} style={style} colors={colors} onPressPlan={onPressPlan} testID={testID} />
  // A key for each state's box: Android keeps a view's "busy" read out once its state is gone, so the error's box is a
  // view of its own, never the loading one changed.
  if (error) {
    return (
      <View key="error" style={style} testID={testID}>
        <Text accessibilityRole="alert" style={[styles.words, { color: color.error }]}>{error.message}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: isLoading, disabled: isLoading }}
          disabled={isLoading}
          onPress={() => void refetch()}
          style={[styles.again, { borderColor: color.line }]}
        >
          <Text style={{ color: color.text }}>{isLoading ? 'Calling again…' : 'Try again'}</Text>
        </Pressable>
      </View>
    )
  }
  return (
    <View key="loading" style={style} testID={testID} accessibilityState={{ busy: true }}>
      {fallback ?? <Text style={[styles.words, { color: color.muted }]}>Loading…</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  words: { fontSize: 14 },
  again: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 0, marginTop: 8, minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
})
