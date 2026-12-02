# Hammerline mobile — push notification setup

The app code is ready:

- outbid push trigger + in-app notification record
- won push trigger + in-app notification record
- in-app notification centre at `/notifications`
- bell with unread badge on every tab
- push tap deep links to `/lot/:id` or `/notifications`
- `hammerline://` scheme already configured in `app.json`

## EAS project

The app is linked to the Expo project `@hammerlinebid/hammerline`:

`218db496-de64-4c1c-b655-361c3fc67c14`

This is already stored in `app.json` under `extra.eas.projectId`. The environment variable below remains a fallback for builds that do not read `app.json`:

```bash
EXPO_PUBLIC_EAS_PROJECT_ID=218db496-de64-4c1c-b655-361c3fc67c14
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


## APNs production

- Key ID: `X9VQA42BYF`
- Team ID: `NFAYYR89AZ`
- Bundle: `com.hammerline.app`
- Environment: Production
- Server key path: `/opt/hammerline-api/secrets/AuthKey_X9VQA42BYF.p8`
- iOS uses `getDevicePushTokenAsync()` and the API sends directly to APNs; Expo push credentials are not required for iOS.
