import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sodium = require('tweetsodium');

const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const cfToken = process.env.CLOUDFLARE_API_TOKEN;
const ghPat = process.env.GH_PAT;
const base = 'https://api.cloudflare.com/client/v4';
const script = 'daily-news-generator';

if (!account || !cfToken || !ghPat) throw new Error('missing secrets');

const runKey = crypto.randomBytes(24).toString('hex');

async function setGithubSecret(name, value) {
  const h = {
    Authorization: 'Bearer ' + ghPat,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };
  const pkRes = await fetch('https://api.github.com/repos/MC-Creator-Jerry/daily-news/actions/secrets/public-key', { headers: h });
  if (!pkRes.ok) throw new Error('gh public-key ' + pkRes.status + ' ' + await pkRes.text());
  const pk = await pkRes.json();
  const key = Uint8Array.from(Buffer.from(pk.key, 'base64'));
  const encrypted = Buffer.from(sodium.seal(new TextEncoder().encode(String(value)), key)).toString('base64');
  const put = await fetch('https://api.github.com/repos/MC-Creator-Jerry/daily-news/actions/secrets/' + name, {
    method: 'PUT', headers: h,
    body: JSON.stringify({ encrypted_value: encrypted, key_id: pk.key_id })
  });
  if (!put.ok && put.status !== 201 && put.status !== 204) throw new Error('gh put ' + name + ' ' + put.status + ' ' + await put.text());
  console.log('github secret ' + name + ': ok');
}

async function setWorkerSecret(name, text) {
  const res = await fetch(base + '/accounts/' + account + '/workers/scripts/' + script + '/secrets', {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + cfToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, text, type: 'secret_text' })
  });
  if (!res.ok) throw new Error('cf secret ' + name + ' ' + res.status + ' ' + (await res.text()).slice(0, 300));
  console.log('worker secret ' + name + ': ok');
}

await setWorkerSecret('RUN_KEY', runKey);
await setWorkerSecret('GITHUB_TOKEN', ghPat);
await setGithubSecret('NEWS_RUN_KEY', runKey);
console.log('INIT_SECRETS_DONE');
