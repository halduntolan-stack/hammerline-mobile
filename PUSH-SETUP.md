# Hammerline mobile — push notification setup

The app code is ready:

- outbid push trigger + in-app notification record
- won push trigger + in-app notification record
- in-app notification centre at `/notifications`
- bell with unread badge on every tab
- push tap deep links to `/lot/:id` or `/notifications`
- `hammerline://` scheme already configured in `app.json`

## One external value still required

Expo push tokens need an EAS project ID. Add it to the build environment:

```bash
EXPO_PUBLIC_EAS_PROJECT_ID=00000000-0000-0000-0000-000000000000
```

The code reads it in `src/lib/push.ts`:

```ts
Constants?.expoConfig?.extra?.eas?.projectId ??
(Constants as any)?.easConfig?.projectId ??
process.env.EXPO_PUBLIC_EAS_PROJECT_ID
```

Create/select the project once:

```bash
npx eas-cli login
npx eas-cli init
```

Then add the same project ID to the Codemagic `ios_secrets` group as
`EXPO_PUBLIC_EAS_PROJECT_ID`.

## APNs

For iOS production push, upload the APNs auth key in Expo/EAS credentials:

```bash
npx eas-cli credentials -p ios
```

Do not commit the `.p8` key.

## Test

1. Build a native preview/TestFlight build with the project ID set.
2. Sign in on a physical device and allow notifications.
3. Place a bid, then outbid it from another account; “Teklifiniz geçildi” should arrive.
4. Close a lot with a winning bid; “Lot kazandınız” should arrive.
5. Open the bell → `/notifications`; unread count clears after opening.
