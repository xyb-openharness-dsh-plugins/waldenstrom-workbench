import test from 'node:test'
import assert from 'node:assert/strict'
import { version, displayVersion } from '../lib/version.js'
import { PANEL, AGENT_PANE, assertPanelConfig } from '../lib/layout.js'
import { PLUGIN_ID, API_PREFIX, HOME_DIR, DB_FILE } from '../lib/identity.js'

test('版本派生、面板布局互补与身份常量一致', () => {
  assert.match(version, /^\d+\.\d+\.\d+/)
  assert.equal(displayVersion, `v${version}`)
  assert.equal(assertPanelConfig(PANEL), true)
  assert.equal(Math.round((PANEL.businessWidth + AGENT_PANE.default) * 100), 100)
  assert.equal(PLUGIN_ID, 'waldenstrom-main')
  assert.equal(API_PREFIX, 'waldenstrom')
  assert.equal(HOME_DIR, 'waldenstrom')
  assert.equal(DB_FILE, 'waldenstrom_workbench.sqlite')
})
