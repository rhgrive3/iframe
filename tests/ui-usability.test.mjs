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
  // 親を開いても、折りたたまれた子ブロックの操作列まで開かないよう子結合子で絞る
  assert.ok(source.includes('#dock.d-md .blockCard:not(.collapsed)>.blockHead>.blockTools{display:grid}'));
  assert.ok(!source.includes('.blockCard:not(.collapsed) .blockTools'));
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

test('blocks can be dragged by their number with a finger, and only into visible slots', () => {
  const drag = source.slice(source.indexOf('function startBlockPointerDrag'), source.indexOf('function focusBlockControl'));
  assert.ok(drag.includes("window.addEventListener('pointermove', onMove, true);"));
  assert.ok(drag.includes('acquireDragLock(moveEvent, handle, () => finish(false));'));
  assert.ok(drag.includes('zone.getClientRects().length > 0'));
  assert.ok(drag.includes('moveBlockToList(block.id, destination.list, destination.index)'));
  assert.ok(source.includes("className: 'blockStep dragHandle'"));
  assert.ok(source.includes(".dragHandle{display:flex;align-items:center;justify-content:flex-end;gap:4px;min-width:34px;min-height:36px;padding:0 2px;cursor:grab;touch-action:none"));
});

test('structural edits offer a one-tap undo in the notice', () => {
  assert.ok(source.includes('function toast(message, { undo = false } = {})'));
  for (const message of ['を削除しました`, { undo: true }', 'を複製しました`, { undo: true }', 'を追加しました`, { undo: true }', 'を移動しました`, { undo: true }']) {
    assert.ok(source.includes(message), message);
  }
});

test('choosing where to add opens the library over the panel instead of scrolling away', () => {
  const insertion = source.slice(source.indexOf('function setInsertion'), source.indexOf('function resetInsertion'));
  assert.ok(insertion.includes('openPaletteSheet();'));
  assert.ok(!insertion.includes('scrollIntoView'));
  const add = source.slice(source.indexOf('function addBlockAtInsertion'), source.indexOf('function element('));
  assert.ok(add.includes('closePaletteSheet();'));
  assert.ok(source.includes('if (closePaletteSheet({ cancelInsertion: true })) return;'));
});
