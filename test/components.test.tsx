// The hooks and components as an app renders them, on React Native's jest preset (its own Linking mock), each call
// made to a stand-in API on 127.0.0.1.
import { StrictMode, useState } from 'react'
import type { ReactNode } from 'react'
import { Linking, Pressable, Text } from 'react-native'
import * as ReactNative from 'react-native'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import {
  BestPlans,
  BestPlansList,
  DatacircleClient,
  DatacircleCredit,
  DatacircleProvider,
  useDatacircleApis,
  useDatacircleBest,
  useDatacircleClient,
  useDatacirclePlans,
  useDatacircleProvider,
} from '../src/index'
import type { DatacircleBest, DatacircleError } from '../src/index'
import { standIn } from './standin'
import type { StandIn } from './standin'
import bestFixture from './fixtures/best-email-finder.json'

const best = bestFixture as unknown as DatacircleBest
let api: StandIn
const problems: string[] = []
const consoleError = console.error

beforeAll(async () => {
  api = await standIn()
  console.error = (...args: unknown[]) => {
    problems.push(args.map(String).join(' '))
    consoleError(...args)
  }
})
afterAll(async () => {
  console.error = consoleError
  await api.close()
})
beforeEach(() => {
  api.seen.length = 0
  api.delay = 0
  problems.length = 0
  jest.mocked(Linking.openURL).mockClear()
})
afterEach(() => {
  expect(problems).toEqual([])
})

// Each test its own provider, so its own cache.
function Wrap({ children, strict = false }: { children: ReactNode, strict?: boolean }) {
  const tree = <DatacircleProvider baseUrl={api.base}>{children}</DatacircleProvider>
  return strict ? <StrictMode>{tree}</StrictMode> : tree
}

function Best({ slug, limit, id = 'best', initialData }: { slug: string | null, limit?: number, id?: string, initialData?: DatacircleBest }) {
  const { data, error, isLoading } = useDatacircleBest(slug, { limit }, { initialData })
  return (
    <Text testID={id}>
      {isLoading ? 'loading ' : ''}
      {data ? `${data.api}: ${data.plans[0]!.provider}` : ''}
      {error ? `error ${(error as DatacircleError).status} ${error.message}` : ''}
    </Text>
  )
}

const paths = () => api.seen.map(s => s.path)
const text = (id: string) => {
  const children = screen.getByTestId(id).props.children
  return (Array.isArray(children) ? children : [children]).join('')
}
const pause = (ms: number) => act(() => new Promise<void>(resolve => setTimeout(resolve, ms)))

describe('the hooks', () => {
  it('give an API\'s best plans after one call', async () => {
    await render(<Wrap><Best slug="email-finder" limit={3} /></Wrap>)
    await waitFor(() => expect(text('best')).toBe('Employee email: GetProspect'))
    expect(paths()).toEqual(['/apis/email-finder/best?limit=3'])
  })

  it('share one call between components, and make one under StrictMode', async () => {
    await render(<Wrap strict><Best slug="email-finder" id="a" /><Best slug="email-finder" id="b" /></Wrap>)
    await waitFor(() => expect(text('b')).toBe('Employee email: GetProspect'))
    expect(text('a')).toBe('Employee email: GetProspect')
    expect(paths()).toEqual(['/apis/email-finder/best'])
  })

  it('call again when a parameter changes, and keep each answer', async () => {
    function Pick() {
      const [slug, setSlug] = useState('email-finder')
      return (
        <>
          <Best slug={slug} />
          <Pressable onPress={() => setSlug(slug === 'email-finder' ? 'phone-finder' : 'email-finder')}><Text>swap</Text></Pressable>
        </>
      )
    }
    await render(<Wrap><Pick /></Wrap>)
    await waitFor(() => expect(text('best')).toBe('Employee email: GetProspect'))
    await fireEvent.press(screen.getByText('swap'))
    await waitFor(() => expect(text('best')).toBe('Employee phone: MillionPhones'))
    await fireEvent.press(screen.getByText('swap'))
    expect(text('best')).toBe('Employee email: GetProspect')
    expect(paths()).toEqual(['/apis/email-finder/best', '/apis/phone-finder/best'])
  })

  it('make no call for an empty slug', async () => {
    await render(<Wrap><Best slug="" id="a" /><Best slug={null} id="b" /></Wrap>)
    await pause(100)
    expect([text('a'), text('b')]).toEqual(['', ''])
    expect(paths()).toEqual([])
  })

  it('show initialData with no call', async () => {
    await render(<Wrap><Best slug="email-finder" limit={3} initialData={best} /></Wrap>)
    expect(text('best')).toBe('Employee email: GetProspect')
    await pause(100)
    expect(paths()).toEqual([])
  })

  it('give the API\'s status and words on an error', async () => {
    await render(<Wrap><Best slug="nope" /></Wrap>)
    await waitFor(() => expect(text('best')).toBe('error 404 no API has the slug nope'))
  })

  it('cancel a call no component waits for any more', async () => {
    api.delay = 400
    await render(<Wrap><Best slug="email-finder" /></Wrap>)
    await waitFor(() => expect(api.seen).toHaveLength(1))
    await screen.unmount()
    await new Promise(resolve => setTimeout(resolve, 600))
    expect(api.seen[0]!.closed).toBe(true)
  })

  it('call again on refetch, keeping the answer meanwhile, and wait for a 429 once', async () => {
    api.limited.set('/apis', 1)
    let refetch: () => Promise<void> = async () => {}
    const states: string[] = []
    function Apis() {
      const result = useDatacircleApis()
      refetch = result.refetch
      states.push(`${result.isLoading} ${result.data?.length ?? '-'}`)
      return null
    }
    await render(<Wrap><Apis /></Wrap>)
    await waitFor(() => expect(states.at(-1)).toBe('false 4'), { timeout: 3000 })
    await act(() => refetch())
    expect(paths()).toEqual(['/apis', '/apis', '/apis'])
    expect(states).toContain('true 4')
    expect(states.at(-1)).toBe('false 4')
  })

  it('make the plans and provider calls with their parameters', async () => {
    function Calls() {
      const plans = useDatacirclePlans({ api: 'email-finder', sort: 'price', limit: 2 })
      const provider = useDatacircleProvider('bright-data', { plans: 'best' })
      const none = useDatacircleProvider('nope')
      return (
        <Text testID="calls">
          {plans.data ? `${plans.data.total} ` : ''}{provider.data ? `${provider.data.provider} ` : ''}{none.error ? none.error.message.slice(0, 30) : ''}
        </Text>
      )
    }
    await render(<Wrap><Calls /></Wrap>)
    await waitFor(() => expect(text('calls')).toMatch(/^\d+ Bright Data no provider has the slug nope:$/))
    expect(paths().sort()).toEqual(['/plans?api=email-finder&sort=price&limit=2', '/providers/bright-data?plans=best', '/providers/nope'])
  })

  it('call through the provider\'s client, which useDatacircleClient gives', async () => {
    const own = new DatacircleClient({ baseUrl: api.base })
    let given: DatacircleClient | undefined
    function Read() {
      given = useDatacircleClient()
      return null
    }
    await render(<DatacircleProvider client={own}><Read /></DatacircleProvider>)
    expect(given).toBe(own)
    await render(<Read />)
    expect(given?.baseUrl).toBe('https://api.datacircle.dev/v1')
  })
})

describe('BestPlansList', () => {
  it('shows every row whole, opens a plan\'s page and the best page', async () => {
    await render(<BestPlansList best={best} testID="list" />)
    expect(screen.getByRole('header').props.children).toBe('Best Employee email plans')
    const rows = screen.getAllByRole('link').filter(link => link.props.accessibilityLabel)
    expect(rows.map(row => row.props.accessibilityLabel)).toEqual([
      'Rank 1. GetProspect, Growth 50k: score 84.1 out of 100, $7.98 per 1,000',
      'Rank 2. GetProspect, Growth 20k: score 82.2 out of 100, $9.95 per 1,000',
      'Rank 3. WizLeads, Kingpin: score 78.2 out of 100, $4.99 per 1,000',
    ])
    for (const shown of ['GetProspect', 'Growth 50k', 'Growth 20k', 'WizLeads', 'Kingpin', '$7.98', '$9.95', '$4.99']) {
      expect(screen.getAllByText(shown, { exact: false }).length).toBeGreaterThan(0)
    }
    await fireEvent.press(screen.getByText('Kingpin'))
    expect(Linking.openURL).toHaveBeenLastCalledWith(best.plans[2]!.page)
    await fireEvent.press(screen.getByText('Data from Datacircle'))
    expect(Linking.openURL).toHaveBeenLastCalledWith('https://datacircle.dev/best-email-finder-api')
  })

  it('takes a title of yours or none, a press of yours, and shows a plan with no page or rank as text', async () => {
    const pressed: string[] = []
    const odd = { ...best, plans: [{ ...best.plans[0]!, page: '', rank: null, score: null, perThousand: null }] }
    await render(<BestPlansList best={odd} title={null} />)
    expect(screen.queryByRole('header')).toBeNull()
    expect(screen.getByLabelText('No rank. GetProspect, Growth 50k: no score, – per 1,000')).toBeTruthy()
    await fireEvent.press(screen.getByText('Growth 50k'))
    expect(Linking.openURL).not.toHaveBeenCalled()
    await render(<BestPlansList best={best} title="Who finds emails best" onPressPlan={plan => pressed.push(plan.plan)} />)
    expect(screen.getByRole('header').props.children).toBe('Who finds emails best')
    await fireEvent.press(screen.getByText('Growth 20k'))
    expect(pressed).toEqual(['Growth 20k'])
    expect(Linking.openURL).not.toHaveBeenCalled()
  })

  it('takes the phone\'s dark colors, and yours over them', async () => {
    const scheme = jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark')
    try {
      await render(<BestPlansList best={best} colors={{ link: '#00ff00' }} />)
      const flat = (style: unknown) => Object.assign({}, ...[style].flat(3).filter(Boolean))
      expect(flat(screen.getByRole('header').props.style).color).toBe('#f1f1f1')
      expect(flat(screen.getByText('Kingpin').props.style).color).toBe('#00ff00')
    } finally {
      scheme.mockRestore()
    }
  })
})

describe('BestPlans', () => {
  it('shows Loading…, then the list, from one call', async () => {
    await render(<Wrap><BestPlans api="email-finder" limit={3} /></Wrap>)
    expect(screen.getByText('Loading…')).toBeTruthy()
    await waitFor(() => expect(screen.getByRole('header').props.children).toBe('Best Employee email plans'))
    expect(screen.getByText('Kingpin')).toBeTruthy()
    expect(paths()).toEqual(['/apis/email-finder/best?limit=3'])
  })

  it('shows the API\'s words on an error and calls again on Try again', async () => {
    await render(<Wrap><BestPlans api="nope" fallback={<Text>wait</Text>} /></Wrap>)
    expect(screen.getByText('wait')).toBeTruthy()
    await waitFor(() => expect(screen.getByRole('alert').props.children).toBe('no API has the slug nope'))
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(paths()).toEqual(['/apis/nope/best?limit=5', '/apis/nope/best?limit=5']))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy())
  })
})

describe('DatacircleCredit', () => {
  it('opens datacircle.dev, or the page and words given', async () => {
    await render(<><DatacircleCredit testID="home" /><DatacircleCredit href="https://datacircle.dev/best-phone-finder-api">Ranks by Datacircle</DatacircleCredit></>)
    await fireEvent.press(screen.getByTestId('home'))
    expect(Linking.openURL).toHaveBeenLastCalledWith('https://datacircle.dev')
    await fireEvent.press(screen.getByText('Ranks by Datacircle'))
    expect(Linking.openURL).toHaveBeenLastCalledWith('https://datacircle.dev/best-phone-finder-api')
  })
})
