// What the client sends from Android and iOS (navigator.product "ReactNative"), from a server (Node, no window) and from
// Expo's web build (a browser): our User-Agent from the first two, none from a browser, where it would add a preflight.
import { standIn } from './standin'

type Client = typeof import('../src/client')

async function userAgent(globals: { navigator?: object, window?: unknown }): Promise<string | undefined> {
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
  }
  let loaded: Client | undefined
  jest.isolateModules(() => {
    loaded = require('../src/client') as Client
  })
  const api = await standIn()
  try {
    await new loaded!.DatacircleClient({ baseUrl: api.base }).apis()
    return api.seen[0]!.headers['user-agent']
  } finally {
    await api.close()
  }
}

const before = { navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), window: Object.getOwnPropertyDescriptor(globalThis, 'window') }
afterEach(() => {
  for (const [name, descriptor] of Object.entries(before)) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete (globalThis as Record<string, unknown>)[name]
  }
})

it('names itself from Android and iOS', async () => {
  expect(await userAgent({ navigator: { product: 'ReactNative' }, window: globalThis })).toMatch(/^datacircle-react-native\/\d+\.\d+\.\d+$/)
})

it('names itself from a server', async () => {
  expect(await userAgent({ navigator: { userAgent: 'Node.js/24' }, window: undefined })).toMatch(/^datacircle-react-native\/\d+\.\d+\.\d+$/)
})

it('sends no User-Agent of its own from a browser', async () => {
  expect(await userAgent({ navigator: { product: 'Gecko', userAgent: 'Mozilla/5.0' }, window: globalThis })).not.toMatch(/datacircle/)
})
