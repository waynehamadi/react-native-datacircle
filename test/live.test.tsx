// The four calls on the live API, https://api.datacircle.dev/v1, through the client and through the components:
// run by `npm run test:live` (DATACIRCLE_LIVE=1).
import { Linking, Text } from 'react-native'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { BestPlans, DatacircleClient, DatacircleError, useDatacircleApis, useDatacirclePlans, useDatacircleProvider } from '../src/index'

const live = process.env.DATACIRCLE_LIVE === '1'
const client = new DatacircleClient()
const describeLive = live ? describe : describe.skip

describeLive('the live API', () => {
  it('lists every API', async () => {
    const apis = await client.apis()
    expect(apis.length).toBeGreaterThan(50)
    expect(apis.find(a => a.slug === 'email-finder')?.bestPage).toBe('https://datacircle.dev/best-email-finder-api')
  })

  it('gives an API\'s best plans, ranked', async () => {
    const best = await client.best('email-finder', { limit: 3 })
    expect(best.plans.map(p => p.rank)).toEqual([1, 2, 3])
  })

  it('searches the plans', async () => {
    const found = await client.plans({ api: 'email-finder', query: 'getprospect', sort: 'price', limit: 2 })
    expect(found.plans.length).toBeGreaterThan(0)
    expect(found.plans.every(p => p.provider === 'GetProspect')).toBe(true)
    const prices = found.plans.map(p => p.perThousand ?? Infinity)
    expect([...prices].sort((a, b) => a - b)).toEqual(prices)
  })

  it('gives a provider on every API it sells', async () => {
    const provider = await client.provider('bright-data', { plans: 'none' })
    expect(provider.provider).toBe('Bright Data')
    expect(provider.apis.length).toBeGreaterThan(10)
    expect(provider.apis.every(a => a.plans === undefined && a.planCount > 0)).toBe(true)
  })

  it('gives the API\'s words on a refusal', async () => {
    const missing = await client.best('nope').catch(e => e)
    expect(missing).toBeInstanceOf(DatacircleError)
    expect([missing.status, missing.message]).toEqual([404, 'no API has the slug nope'])
    const bad = await client.plans({ limit: 99 }).catch(e => e)
    expect([bad.status, bad.message]).toEqual([400, 'limit must be 1 or more and 50 or less'])
  })

  it('shows an API\'s best plans and makes the other calls through the components', async () => {
    function Others() {
      const apis = useDatacircleApis()
      const plans = useDatacirclePlans({ query: 'bright data', limit: 2 })
      const provider = useDatacircleProvider('bright-data', { plans: 'best' })
      return (
        <Text testID="others">
          {apis.data ? `${apis.data.length} APIs; ` : ''}
          {plans.data ? `${plans.data.plans[0]?.provider}; ` : ''}
          {provider.data ? `${provider.data.provider} on ${provider.data.apis.length}` : ''}
        </Text>
      )
    }
    await render(<><BestPlans api="email-finder" limit={3} /><Others /></>)
    await waitFor(() => expect(screen.getByRole('header').props.children).toBe('Best Employee email plans'), { timeout: 30000 })
    expect(screen.getAllByRole('link').filter(link => link.props.accessibilityLabel)).toHaveLength(3)
    await waitFor(() => expect([screen.getByTestId('others').props.children].flat().join('')).toMatch(/^\d+ APIs; Bright Data; Bright Data on \d+$/), { timeout: 30000 })
    await fireEvent.press(screen.getByText('Data from Datacircle'))
    expect(Linking.openURL).toHaveBeenLastCalledWith('https://datacircle.dev/best-email-finder-api')
  })
})
