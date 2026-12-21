import { test } from 'node:test'
import assert from 'node:assert/strict'
import { __builders } from '../lib/index.js'

const { releaseSummary } = __builders

test('releaseSummary：latest 与当前版本比较得出更新状态', () => {
	assert.deepEqual(releaseSummary({ latest: '0.3.0-rc.4' }, '0.2.2-rc.1'), { latest: '0.3.0-rc.4', updateAvailable: true, aheadOfLatest: false })
	assert.deepEqual(releaseSummary({ latest: '0.3.0-rc.4' }, '0.3.0-rc.4'), { latest: '0.3.0-rc.4', updateAvailable: false, aheadOfLatest: false })
	assert.deepEqual(releaseSummary({ latest: '0.3.0-rc.4' }, '0.3.0-rc.5'), { latest: '0.3.0-rc.4', updateAvailable: false, aheadOfLatest: true })
})

test('releaseSummary：缺 latest / 缺当前版本 / 不可解析时保守返回无更新', () => {
	assert.deepEqual(releaseSummary({}, '0.3.0'), { latest: null, updateAvailable: false, aheadOfLatest: false })
	assert.deepEqual(releaseSummary({ latest: '0.3.0' }, null), { latest: '0.3.0', updateAvailable: false, aheadOfLatest: false })
	assert.deepEqual(releaseSummary(null, '0.3.0'), { latest: null, updateAvailable: false, aheadOfLatest: false })
	assert.deepEqual(releaseSummary({ latest: 'not-a-version' }, '0.3.0'), { latest: 'not-a-version', updateAvailable: false, aheadOfLatest: false })
})
