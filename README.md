# Datacircle for React Native

Find the best GTM APIs. We benchmark all the GTM APIs and we put the results on our website.

Our website: https://datacircle.dev

This package gives your React Native or Expo app four hooks and a few components. They call Datacircle's open API, https://api.datacircle.dev/v1. You need no key and no account. The package works on Android, on iOS and on the web.

| Hook | What you get | Call |
| --- | --- | --- |
| `useDatacircleApis()` | Every GTM API on Datacircle, with the API's slug, number of plans, number of providers and best plan | `GET /apis` |
| `useDatacircleBest(slug, { limit })` | One API's plans, sorted by score out of 100, best first. Each plan comes with a rank | `GET /apis/{slug}/best` |
| `useDatacirclePlans({ api, query, sort, limit, offset })` | Search plans by API, provider name or plan name. You can sort them by score, provider or price | `GET /plans` |
| `useDatacircleProvider(slug, { plans })` | The APIs a provider sells, and the provider's rank and plans on each API | `GET /providers/{slug}` |

## Install

```bash
npx expo install @datacircle/react-native
```

Or, in an app without Expo:

```bash
npm install @datacircle/react-native
```

The package needs React Native 0.74 or later and React 18.2 or later. The package works in Expo Go. The package has no native code. You skip the native rebuild.

## Show the best plans

`BestPlans` shows an API's best plans as a list:

```tsx
import { BestPlans } from '@datacircle/react-native'

export function EmailFinders() {
  return <BestPlans api="email-finder" limit={5} />
}
```

Each row shows a plan's rank, provider, name, score and price for 1,000 results. Press a row and the phone's browser opens the plan's page on datacircle.dev. A credit line under the list links to the page of the API's best plans.

While the API call runs, the list shows "Loading…". After a failed call, the list shows the error message from our API and a "Try again" button.

The colors follow the phone's light or dark mode. To change the colors, pass `colors`, like `colors={{ link: '#0a7d32' }}`. To run your own code on a row press, pass `onPressPlan`.

`BestPlansList` shows a list of best plans from data in your app, like `<BestPlansList best={best} />`.

## Use the hooks

```tsx
import { FlatList, Text } from 'react-native'
import { useDatacircleBest } from '@datacircle/react-native'

export function Best() {
  const { data, error, isLoading } = useDatacircleBest('email-finder', { limit: 5 })
  if (isLoading) return <Text>Loading…</Text>
  if (error) return <Text>{error.message}</Text>
  return (
    <FlatList
      data={data?.plans}
      keyExtractor={plan => plan.page}
      renderItem={({ item }) => (
        <Text>{item.provider} {item.plan}: {item.score}/100, ${item.perThousand} per 1,000</Text>
      )}
    />
  )
}
```

Each hook returns `data`, `error`, `isLoading` and `refetch`.

- **useDatacircleApis()** lists every API on our sheet, with the best plan for each.
- **useDatacircleBest(slug, { limit })** gives one API's plans, best first. Set `slug` to an API's slug, like `email-finder`. Set `limit` from 1 to 50 plans. Leave `limit` out and you get 10.
- **useDatacirclePlans({ api, query, sort, limit, offset })** searches every plan. Set `api` to an API's slug or name. Set `query` to words that must all be in the provider name or the plan name, like `bright data`. Sort by `score`, `provider` or `price`. Set `limit` from 1 to 50. Leave `limit` out and you get 10. Set `offset` to the number of plans to skip.
- **useDatacircleProvider(slug, { plans })** gives one provider, like `bright-data`, with the provider's rank on each API. Set `plans` to `all` for every plan on each API. Set `plans` to `best` for the best plan alone. Set `plans` to `none` for no plans.

Change a parameter and the hook calls the API again. The hook makes no call for an empty slug.

Components that ask for the same call share one call. The hook keeps the answer in memory until the app closes. Ask again from another screen and the hook shows the answer at once. `refetch()` calls the API again. Call `refetch()` when the user pulls to refresh. A call stops when no component waits for the answer any more.

Pass an answer from your own store to a hook as `initialData`. The hook shows that answer and makes no call.

## The client

`DatacircleClient` has four methods, one for each API call. Use the client in event handlers, in Expo Router's API routes or in Node:

```ts
import { DatacircleClient } from '@datacircle/react-native'

const datacircle = new DatacircleClient()
const cheapest = await datacircle.plans({ api: 'email-finder', sort: 'price', limit: 5 })
```

The client's methods are `apis()`, `best(slug, { limit })`, `plans({ api, query, sort, limit, offset })` and `provider(slug, { plans })`. Each method's last argument takes the options of `fetch`, like `signal`. In a component, `useDatacircleClient()` returns the same client as the hooks.

## Credit

The API's data is under the CC BY 4.0 license. `<DatacircleCredit />` gives the credit: a link to https://datacircle.dev that says "Data from Datacircle". Set `href` to the data's source page, like `best.bestPage`. To change the link text, put your words between the tags.

## Types

Each answer from the API has a TypeScript type. You can import the types:

```ts
import type { DatacircleApi, DatacirclePlan, DatacircleProvider } from '@datacircle/react-native'
```

Each plan comes with `provider`, `plan`, `rank`, `score` and `perThousand`, the price of 1,000 results in dollars. Plans hold `pay`, the price of the plan, and `currency`, the currency of `pay`. The `page` field holds the link to the plan's page on datacircle.dev. The `pricingPage` and `docs` fields link the provider's pages. Read what each key means at https://datacircle.dev/fields.

## Errors

On a refused call, the hook's `error` is a `DatacircleError`. `error.status` holds the status, like 404. `error.message` holds the API's words, like `no API has the slug nope`. The client's methods throw the same error. On a failed connection to the API, `error.status` is 0.

## Network

Each call is one HTTPS GET request to https://api.datacircle.dev/v1. The request holds only the call's parameters, and no key. Each answer comes compressed. Android, iOS and the browser unpack each answer. The API takes up to 60 calls a minute from one IP address. After a 429, the client waits for the delay in the API's answer. The client waits 30 seconds at most. Then the client calls again once. A call fails after 30 seconds without an answer. The package stores nothing outside the app's memory.

To call the API through a proxy, wrap your app in `<DatacircleProvider baseUrl="https://your-proxy.example/v1">`. To use your own client, pass your client to the provider as the `client` prop.

## Links

- Datacircle: https://datacircle.dev
- The API: https://datacircle.dev/api
- The API's spec: https://api.datacircle.dev/v1/openapi.json
- What each key means: https://datacircle.dev/fields

MIT license.
