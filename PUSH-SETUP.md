# Hammerline mobile — push notifications

## Status
The app and API code are integrated:

- iOS: native APNs device token registered with `POST /api/push/register`; the API sends directly to APNs.
- Android: Expo push token registered with the same endpoint; delivery uses the Expo push service.
- Outbid and won events send push + in-app notifications.
- Tapping a push opens the lot (`outbid` / `won`) or the notification centre.
- Tokens are removed on sign-out to prevent the next user receiving the previous user's alerts.

## Server configuration
Environment (`/opt/hammerline-api/ecosystem.config.js`):

```
PUSH_NOTIFICATIONS_ENABLED=1
APNS_KEY_PATH=/opt/hammerline-api/secrets/AuthKey_X9VQA42BYF.p8
APNS_KEY_ID=X9VQA42BYF
APNS_TEAM_ID=NFAYYR89AZ
APNS_TOPIC=com.hammerline.app
APNS_ENV=production
```

The APNs key is valid: a test request with a fake device token returned
`BadDeviceToken` (expected), confirming JWT signing and Apple connectivity.

## Native build requirements
- iOS: the App ID `com.hammerline.app` must have **Push Notifications** enabled and
  the App Store provisioning profile must include `aps-environment`.
- The native binary must be rebuilt: `buildNumber` **22**.
- Android: the EAS/Firebase project needs FCM credentials (`google-services.json`)
  for Expo push delivery.

## Build
Run the Codemagic `ios-release` workflow after the App ID capability and
provisioning profile are updated. Confirm the archive entitlement contains:

```
<key>aps-environment</key>
<string>production</string>
```
