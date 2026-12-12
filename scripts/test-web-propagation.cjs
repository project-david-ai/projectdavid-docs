const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const yaml = fs.readFileSync(path.join(__dirname, '../.github/workflows/deploy.yml'), 'utf8');
const block = yaml.match(/      - name: Propose Documentation deployment\r?\n[\s\S]*?          script: \|\r?\n([\s\S]*?)(?=\r?\n      - name:)/);
assert.ok(block, 'Cannot locate propagation script');
const run = new (Object.getPrototypeOf(async function () {}).constructor)(
  'github', 'core', 'process', block[1]
);
const old = 'sha256:' + 'a'.repeat(64);
const next = 'sha256:' + 'b'.repeat(64);
const landing = 'sha256:' + 'c'.repeat(64);
const compose = `services:\n  landing:\n    image: \${LANDING_IMAGE:-thanosprime/projectdavid-landing@${landing}}\n  docs:\n    image: \${DOCS_IMAGE:-thanosprime/projectdavid-docs@${old}}\n`;

function fixture({ digest = next, existing = false, previous = false, reused = false, advanced = false, source = compose } = {}) {
  const calls = [];
  let reads = 0;
  const response = data => ({ data });
  const mock = (name, data) => async args => { calls.push([name, args]); return response(data); };
  const github = { rest: {
    git: {
      getRef: async ({ ref }) => {
        if (ref === 'heads/dev') return response({ object: { sha: advanced && ++reads > 1 ? 'new-base' : 'base' } });
        assert.equal(ref, 'heads/automation/web-docs');
        if (!previous) throw Object.assign(new Error('missing ref'), { status: 404 });
        return response({ object: { sha: 'previous' } });
      },
      getCommit: async ({ commit_sha }) => response(commit_sha === 'base'
        ? { tree: { sha: 'base-tree' } }
        : { tree: { sha: reused ? 'candidate-tree' : 'previous-tree' }, parents: [{ sha: 'base' }] }),
      createTree: mock('tree', { sha: 'candidate-tree' }),
      createCommit: mock('commit', { sha: 'candidate' }),
      updateRef: mock('updateRef', {}),
      createRef: mock('createRef', {})
    },
    repos: { getContent: async () => response({ type: 'file', encoding: 'base64', content: Buffer.from(source).toString('base64') }) },
    pulls: {
      list: async () => response(existing ? [{ number: 42, html_url: 'fixture' }] : []),
      create: mock('createPR', { number: 42, html_url: 'fixture' }),
      update: mock('updatePR', {}),
      requestReviewers: mock('review', {})
    }
  }};
  const execute = () => run(github, { info() {} }, { env: { RELEASE_VERSION: '1.0.2', RELEASE_SHA: 'd'.repeat(40), IMAGE_DIGEST: digest } });
  return { calls, execute };
}
const names = f => f.calls.map(([name]) => name);

test('new release changes only Documentation and opens a dev PR', async () => {
  const f = fixture(); await f.execute();
  assert.deepEqual(names(f), ['tree', 'commit', 'createRef', 'createPR', 'review']);
  assert.deepEqual(f.calls[0][1].tree, [{ path: 'compose.prod.yml', mode: '100644', type: 'blob', content: compose.replace(old, next) }]);
  assert.equal(f.calls[3][1].base, 'dev');
  assert.equal(f.calls[3][1].head, 'automation/web-docs');
});
test('retry reuses existing branch and PR', async () => {
  const f = fixture({ existing: true, previous: true, reused: true }); await f.execute();
  assert.deepEqual(names(f), ['tree', 'updatePR']);
});
test('subsequent release updates branch without force', async () => {
  const f = fixture({ existing: true, previous: true }); await f.execute();
  assert.deepEqual(names(f), ['tree', 'commit', 'updateRef', 'updatePR']);
  assert.equal(f.calls[2][1].force, false);
  assert.deepEqual(f.calls[1][1].parents, ['base', 'previous']);
});
test('already present digest creates no branch or PR', async () => {
  const f = fixture({ digest: old }); await f.execute(); assert.deepEqual(names(f), []);
});
test('invalid digest or duplicate pin fails before writes', async () => {
  for (const options of [{ digest: 'latest' }, { source: compose + compose }]) {
    const f = fixture(options); await assert.rejects(f.execute()); assert.deepEqual(names(f), []);
  }
});
test('advancing dev blocks branch and PR mutation', async () => {
  const f = fixture({ advanced: true }); await assert.rejects(f.execute(), /dev advanced/);
  assert.deepEqual(names(f), ['tree', 'commit']);
});

// Static contract checks for the release workflow; no live registry or GitHub calls.
test('versioned publication is conditional and source is detached to a stable tag', () => {
  assert.match(yaml, /name: Build and publish missing image\s+if: steps\.image\.outputs\.exists == 'false'/);
  assert.match(yaml, /git checkout --detach "\$tag"/);
  assert.doesNotMatch(yaml, /uses: docker\/metadata-action/);
});
test('provenance and alias verification precede the downstream proposal', () => {
  const positions = ['Published image provenance does not match', 'docker buildx imagetools create', 'echo "digest=$digest"', 'Verify release is still authoritative', 'Mint Web Infrastructure updater token', 'Propose Documentation deployment'].map(value => yaml.indexOf(value));
  assert.ok(positions.every((pos, index) => pos >= 0 && (!index || pos > positions[index - 1])));
});
test('docs commits qualify for patch releases without losing breaking-change major releases', () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../.releaserc.json'), 'utf8'));
  const analyzer = config.plugins.find(p => Array.isArray(p) && p[0] === '@semantic-release/commit-analyzer');
  assert.ok(analyzer);
  assert.deepEqual(analyzer[1].releaseRules, [{ breaking: true, release: 'major' }, { type: 'docs', release: 'patch' }]);
});
