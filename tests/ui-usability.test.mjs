import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../a.js', import.meta.url), 'utf8');

test('expand-all / collapse-all is remembered as the default way blocks open', () => {
  assert.ok(source.includes("const UI_PREFS_KEY = '__fullscreen_iframe_autoclicker_ui_prefs_v1__';"));
  assert.ok(source.includes('blocksOpenByDefault: readUiPrefs().blocksOpenByDefault === true,'));
  const all = source.slice(source.indexOf('function setAllBlocksCollapsed'), source.indexOf('function isDescendant'));
  assert.ok(all.includes('writeUiPrefs({ blocksOpenByDefault: state.blocksOpenByDefault });'));
  assert.ok(!source.includes('state.expanded'));
});

test('an opened block shows its labelled tools without an extra tap on narrow panels', () => {
  assert.ok(source.includes('#dock.d-md .blockCard:not(.collapsed) .blockTools{display:grid}'));
  for (const label of ['上へ', '下へ', '内側へ', '外側へ', '複製', '後に追加', '子を追加', '削除']) {
    assert.ok(source.includes(`label: '${label}'`), label);
  }
  assert.ok(!source.includes('#dock.d-sm .blockTypeBadge{display:none}'));
});

test('blocks can be added from the end of the flow and the new block is scrolled into view', () => {
  const editor = source.slice(source.indexOf('function renderWorkflowEditor'), source.indexOf('function renderWorkflowSelect'));
  assert.ok(editor.includes("className: 'addBlockEnd'"));
  assert.ok(editor.includes("setInsertion(workflow.blocks, workflow.blocks.length, 'フローの末尾')"));
  const add = source.slice(source.indexOf('function addBlockAtInsertion'), source.indexOf('function element('));
  assert.ok(add.includes('revealBlock(block.id);'));
});
