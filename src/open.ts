// Opens a page of datacircle.dev in the phone's browser; on the web, in a new tab.
import { Linking } from 'react-native'

export function openPage(url: string): void {
  try {
    // Wrapped, as React Native's jest mock of openURL gives no promise, and an app's own tests press our links.
    Promise.resolve(Linking.openURL(url)).catch(() => {})
  } catch {
    // No app can open it (a device with no browser): nothing to show the visitor that they can act on.
  }
}
