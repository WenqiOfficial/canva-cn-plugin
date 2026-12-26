import assert from 'node:assert/strict';
import test from 'node:test';
import { checkReleaseVersion, ReviewRequired } from '../scripts/upstream.mjs';

test('accept moving and versioned tags, including rebuilds and numeric version increases', () => {
  checkReleaseVersion('17.0.8', '17.0.8', 'chatgpt-zip');
  checkReleaseVersion('17.0.8', '17.0.8', 'chatgpt-zip-17.0.8');
  checkReleaseVersion('17.0.9', '17.0.10', 'chatgpt-zip-17.0.10');
  checkReleaseVersion('17.0.10', '17.1.0', 'chatgpt-zip');
  checkReleaseVersion('17.9.9', '18.0.0', 'chatgpt-zip-18.0.0');
});

test('review backfilled releases and mismatched version tags before changing installed files', () => {
  // The official 17.0.7 archive was published after 17.0.8.
  for (const [previous, next, tag] of [
    ['17.0.8', '17.0.7', 'chatgpt-zip-17.0.7'],
    ['17.1.0', '17.0.10', 'chatgpt-zip'],
    ['18.0.0', '17.9.9', 'chatgpt-zip-17.9.9'],
    ['17.0.8', '17.0.9', 'chatgpt-zip-17.0.10'],
    ['17.0.8', '17.0.9-dev', 'chatgpt-zip'],
  ]) {
    assert.throws(() => checkReleaseVersion(previous, next, tag), ReviewRequired);
  }
});
