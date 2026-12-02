// An API's best plans as a list, from an answer you have: each row whole, its plan's page opened when pressed.
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { useDatacircleColors } from './colors.js'
import type { DatacircleColors } from './colors.js'
import { DatacircleCredit } from './credit.js'
import { formatPerThousand } from './format.js'
import { openPage } from './open.js'
import type { DatacircleBest, DatacirclePlan } from './types.js'

export interface BestPlansListProps {
  /** The answer of `best()` or `useDatacircleBest`. */
  best: DatacircleBest
  /** The list's title: "Best <API> plans" when left out, none when null. */
  title?: ReactNode
  /** Your style for the list's box, over ours. */
  style?: StyleProp<ViewStyle>
  /** Your colors, over the phone's light or dark ones. */
  colors?: Partial<DatacircleColors>
  /** What a press on a plan does instead of opening its page on datacircle.dev. */
  onPressPlan?: (plan: DatacirclePlan) => void
  testID?: string
}

function key(plan: DatacirclePlan, index: number): string {
  return `${plan.page || `${plan.provider} ${plan.plan}`} ${index}`
}

/** What a screen reader says of a row: every value it shows. */
function spoken(plan: DatacirclePlan): string {
  const rank = plan.rank === null || plan.rank === undefined ? 'No rank' : `Rank ${plan.rank}`
  const score = plan.score === null || plan.score === undefined ? 'no score' : `score ${plan.score} out of 100`
  return `${rank}. ${plan.provider}, ${plan.plan}: ${score}, ${formatPerThousand(plan.perThousand)} per 1,000`
}

/**
 * The plans of `best`, best first, each row its rank, provider, plan, score out of 100 and dollars for 1,000; a press on
 * a row opens the plan's page on datacircle.dev. Below them, the credit linking the API's best page.
 */
export function BestPlansList({ best, title, style, colors, onPressPlan, testID }: BestPlansListProps) {
  const color = useDatacircleColors(colors)
  const heading = title === undefined ? `Best ${best.api} plans` : title
  return (
    <View style={[styles.box, style]} testID={testID}>
      {heading !== null && (
        typeof heading === 'string'
          ? <Text accessibilityRole="header" style={[styles.title, { color: color.text }]}>{heading}</Text>
          : heading
      )}
      {best.plans.map((plan, index) => {
        const cells = (
          <>
            <Text style={[styles.rank, { color: color.text }]}>{plan.rank ?? '–'}</Text>
            <View style={styles.names}>
              <Text style={[styles.provider, { color: color.text }]}>{plan.provider}</Text>
              <Text style={[styles.plan, plan.page ? { color: color.link, textDecorationLine: 'underline' } : { color: color.text }]}>
                {plan.plan}
              </Text>
            </View>
            <View style={styles.numbers}>
              <Text style={[styles.number, { color: color.text }]}>
                {plan.score ?? '–'}<Text style={{ color: color.muted }}> /100</Text>
              </Text>
              <Text style={[styles.number, { color: color.text }]}>
                {formatPerThousand(plan.perThousand)}<Text style={{ color: color.muted }}> per 1,000</Text>
              </Text>
            </View>
          </>
        )
        const rowStyle = [styles.row, { borderTopColor: color.line }]
        if (!plan.page && !onPressPlan) {
          return <View key={key(plan, index)} accessible accessibilityLabel={spoken(plan)} style={rowStyle}>{cells}</View>
        }
        return (
          <Pressable
            key={key(plan, index)}
            accessibilityRole="link"
            accessibilityLabel={spoken(plan)}
            accessibilityHint="Opens the plan's page on datacircle.dev"
            onPress={() => (onPressPlan ? onPressPlan(plan) : openPage(plan.page))}
            style={rowStyle}
          >
            {cells}
          </Pressable>
        )
      })}
      <View style={[styles.foot, { borderTopColor: color.line }]}>
        <DatacircleCredit href={best.bestPage} colors={colors} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { borderRadius: 0 },
  title: { fontSize: 17, fontWeight: '600', paddingBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    minHeight: 48,
  },
  rank: { width: 32, fontSize: 15, fontVariant: ['tabular-nums'] },
  names: { flex: 1, paddingRight: 12 },
  provider: { fontSize: 15, fontWeight: '600' },
  plan: { fontSize: 14, marginTop: 2 },
  numbers: { alignItems: 'flex-end' },
  number: { fontSize: 14, fontVariant: ['tabular-nums'] },
  foot: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
})
