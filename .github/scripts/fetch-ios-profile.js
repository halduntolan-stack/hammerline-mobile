const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const keyId = process.env.APP_STORE_CONNECT_KEY_ID;
const issuerId = process.env.APP_STORE_CONNECT_ISSUER_ID;
const keyP8 = process.env.APP_STORE_CONNECT_KEY_P8;
const profileName = process.env.PROFILE_NAME || 'Hammerline App Store Push';

if (!keyId || !issuerId || !keyP8) {
  throw new Error('App Store Connect API credentials are missing.');
}

const key = keyP8.includes('BEGIN PRIVATE KEY')
  ? keyP8
  : Buffer.from(keyP8, 'base64').toString('utf8');
console.log(`ASC key: id=${keyId} issuer=${issuerId.slice(0, 8)}… keyLength=${key.length} profile=${profileName}`);
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const header = b64({ alg: 'ES256', kid: keyId, typ: 'JWT' });
const payload = b64({ iss: issuerId, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
const signature = crypto.sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
const jwt = `${header}.${payload}.${signature}`;

async function api(pathname) {
  const response = await fetch(`https://api.appstoreconnect.apple.com${pathname}`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (!response.ok) throw new Error(`App Store Connect ${response.status}: ${await response.text()}`);
  return response.json();
}

(async () => {
  const encoded = encodeURIComponent(profileName);
  const result = await api(`/v1/profiles?filter[name]=${encoded}&limit=10`);
  const profile = (result.data || []).find((item) => item.attributes?.profileState === 'ACTIVE');
  if (!profile) {
    const names = (result.data || []).map((item) => `${item.attributes?.name} (${item.attributes?.profileState})`);
    throw new Error(`No active provisioning profile named "${profileName}" was found. Available: ${names.join(', ') || 'none'}`);
  }
  const content = Buffer.from(profile.attributes.profileContent, 'base64');
  const targetDir = path.join(process.env.HOME, 'Library/MobileDevice/Provisioning Profiles');
  fs.mkdirSync(targetDir, { recursive: true });
  const target = path.join(targetDir, 'Hammerline.mobileprovision');
  fs.writeFileSync(target, content);
  console.log(`Installed provisioning profile ${profile.id} (${profileName}) at ${target}`);
})();
