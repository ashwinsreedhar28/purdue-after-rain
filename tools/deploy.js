import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const domains = [
  'https://purdueafterrain.com',
  'https://purdue-after-rain.kim3649.workers.dev',
];
const legacy = 'wrangler.legacy.jsonc';
const primary = 'wrangler.jsonc';

function wrangler(config, args, json = false) {
  const output = execFileSync('npx', ['--yes', 'wrangler@4.170.0', ...args, '--config', config],
    { stdio: json ? ['ignore', 'pipe', 'inherit'] : 'inherit', encoding: 'utf8' });
  if (json) return JSON.parse(output);
}

const html = await readFile('dist/index.html', 'utf8');
const bundle = html.match(/\b(?:src|href)="\.\/(assets\/main-[\w-]+\.js)"/)?.[1];
assert.ok(bundle, 'The tested build needs a fingerprinted entry bundle.');
const expected = await readFile(`dist/${bundle}`);

// Only update the Worker that owns the room when its deployed code or config differs.
const roomSources = [
  'server', legacy, 'src/chat-rules.js', 'src/climate.js', 'src/emotes.js',
  'src/majors.js', 'src/world-effects-rules.js', 'src/im-rules.js',
];
const legacyTree = execFileSync('git', ['ls-tree', 'HEAD', ...roomSources], { encoding: 'utf8' });
const legacyTag = `room-${execFileSync('git', ['hash-object', '--stdin'], {
  input: legacyTree, encoding: 'utf8',
}).trim()}`;
const { versions } = wrangler(legacy, ['deployments', 'status', '--json'], true);
const active = versions.length === 1 && versions[0].percentage === 100
  ? wrangler(legacy, ['versions', 'view', versions[0].version_id, '--json'], true)
  : null;
if (active?.annotations?.['workers/tag'] !== legacyTag) {
  wrangler(legacy, ['deploy', '--tag', legacyTag]);
}
wrangler(primary, ['deploy']);

async function verifyDomain(domain) {
  const page = await fetch(domain, { signal: AbortSignal.timeout(10000) });
  assert.ok(page.ok, `${domain} returned ${page.status}`);
  assert.ok((await page.text()).includes(bundle), `${domain} is serving a different build`);
  const asset = await fetch(new URL(bundle, domain), { signal: AbortSignal.timeout(10000) });
  assert.ok(asset.ok, `${domain} bundle returned ${asset.status}`);
  assert.ok(Buffer.from(await asset.arrayBuffer()).equals(expected), `${domain} bundle differs from the tested build`);
}

for (let attempt = 0; ; attempt++) {
  try {
    await Promise.all(domains.map(verifyDomain));
    console.log('Both production domains serve the tested bundle.');
    break;
  } catch (error) {
    if (attempt === 11) throw error;
    console.log(`Waiting for production to update (${error.message})`);
    await sleep(5000);
  }
}
