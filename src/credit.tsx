// A link to datacircle.dev, the credit the API's data asks for (CC BY 4.0).
import type { ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { useDatacircleColors } from './colors.js'
import type { DatacircleColors } from './colors.js'
import { HOME } from './constants.js'
import { openPage } from './open.js'

export interface DatacircleCreditProps {
  /** The page the link opens, like an answer's `bestPage`: https://datacircle.dev when left out or null. */
  href?: string | null
  /** The link's words: "Data from Datacircle" when left out. */
  children?: ReactNode
  /** Your style, over ours. */
  style?: StyleProp<TextStyle>
  /** Your colors, over the phone's light or dark ones. */
  colors?: Partial<DatacircleColors>
  /** What a press does instead of opening the page, given its address. */
  onPress?: (url: string) => void
  testID?: string
}

/** A link to https://datacircle.dev that says "Data from Datacircle", opened in the browser when pressed. */
export function DatacircleCredit({ href, children, style, colors, onPress, testID }: DatacircleCreditProps) {
  const color = useDatacircleColors(colors)
  const url = href || HOME
  return (
    <Text
      accessibilityRole="link"
      onPress={() => (onPress ?? openPage)(url)}
      style={[styles.credit, { color: color.link }, style]}
      testID={testID}
    >
      {children ?? 'Data from Datacircle'}
    </Text>
  )
}

const styles = StyleSheet.create({
  credit: { fontSize: 13, textDecorationLine: 'underline' },
})
