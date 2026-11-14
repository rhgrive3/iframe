import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../a.js', import.meta.url), 'utf8');
const between = (start, end) => {
  const from = source.indexOf(start);
  assert.ok(from >= 0, `${start} が見つかりません`);
  const to = source.indexOf(end, from + start.length);
  assert.ok(to > from, `${end} が見つかりません`);
  return source.slice(from, to);
};

test('a battle-end restart forgets the previous failure and the error retry budget', () => {
  const restart = between('if (error instanceof FlowRestart) {', 'continue;');
  assert.ok(restart.includes("context.lastErrorSignature = '';"));
  assert.ok(restart.includes('context.errorRestartCount = 0;'));
});

test('a hidden legacy target follows the configured failure mode instead of always stopping', () => {
  const click = between('async function executeLegacyClick', 'async function executeLegacyAction');
  const hidden = click.indexOf('if (target && !computedVisible(target)) {');
  const fallback = click.indexOf("if (!target && action.targetFailureMode === 'point') {");
  const hardStop = click.indexOf("throw new FlowError('旧マクロの押下対象が非表示です', 'TARGET_HIDDEN')");
  assert.ok(hidden >= 0 && hidden < fallback && fallback < hardStop);
  const branch = click.slice(hidden, fallback);
  assert.ok(branch.includes("if (action.targetFailureMode === 'skip') return { skipped: true };"));
  assert.ok(branch.includes("if (action.targetFailureMode === 'point' && action.targetMode === 'selector') target = null;"));
});

test('supporter selection also settles on a direct jump into battle or the unclaimed list', () => {
  for (const name of ['async function selectSupporterConditional', 'async function selectSupporterAuto']) {
    const body = between(name, 'jqTapStrict(');
    assert.ok(body.includes("'UNCLAIMED_LIST', 'BATTLE'"), name);
  }
  const assist = between("if (next.type === 'SUPPORTER') {", "if (next.type === 'DECK_CONFIRM'");
  assert.ok(assist.includes("if (next.type === 'UNCLAIMED_LIST') {"));
  assert.ok(assist.includes("if (next.type === 'BATTLE') {\n          rememberRecentRaidId(context, selected.raidId);\n          return {};"));
  const execute = between('async function executeWorkflowBlock', 'async function startWorkflow');
  assert.ok(execute.includes("if (result.type && !['DECK_CONFIRM', 'BATTLE'].includes(result.type)) {"));
  assert.ok(execute.includes("if (result.next && !['DECK_CONFIRM', 'BATTLE'].includes(result.next.type)) {"));
});

test('a route change with battle performance off restores every hook, like turning it off', () => {
  const route = between('const onRouteChange = () => {', 'const destroy = () => {');
  const off = route.slice(route.indexOf('} else {'));
  for (const restore of ['restoreStageRendering()', 'restoreSoundRuntime()', 'restoreLoadQueue()', 'restoreImageSources()']) {
    assert.ok(off.includes(restore), restore);
  }
});

test('progress badges attach to the running card itself, never to a nested child step', () => {
  const host = between('function blockBadgeHost', 'function setRunningBlock');
  assert.ok(host.includes("card.querySelector(':scope > .blockHead .blockBadges')"));
  assert.ok(host.includes("card.querySelector(':scope > .blockHead .blockName')"));
  assert.ok(!host.includes("card.querySelector('.blockBadges')"));
  const progress = between('function updateBlockProgress', 'function createWorkflowExecutionState');
  assert.ok(progress.includes("card.querySelector(':scope > .blockHead .progressBadge')"));
});

test('the iframe back block never walks the host tab history', () => {
  const back = between('async function navigateFrameBack', 'function bindFrameLoad');
  assert.ok(!back.includes('history.back'));
  assert.ok(back.includes('if (navigation?.canGoBack === true'));
  assert.ok(back.includes("throw new FlowError('iframeに戻れる履歴がありません', 'NO_HISTORY')"));
  assert.ok(back.includes('await replaceFrame(previous);'));
  assert.ok(source.includes('watchFrameUrl(iframe.contentWindow);'));
});

test('the panel run button starts a fresh run instead of handing the click event over as a saved handoff', () => {
  assert.ok(!source.includes("ui.runWorkflow.addEventListener('click', startWorkflow);"));
  assert.ok(source.includes("ui.runWorkflow.addEventListener('click', () => startWorkflow());"));
  assert.ok(!/addEventListener\('[a-z]+', startWorkflow\)/.test(source));
});
