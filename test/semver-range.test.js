import { test } from 'node:test'
import assert from 'node:assert/strict'
import { satisfies, satisfiesAll } from '../lib/semver-range.js'

test('精确版本与等号', () => {
	assert.equal(satisfies('0.2.2', '0.2.2'), true)
	assert.equal(satisfies('0.2.3', '0.2.2'), false)
	assert.equal(satisfies('0.2.2', '=0.2.2'), true)
})

test('caret：0.x 收窄到次版本', () => {
	// 实测过的真实约束：dsh-better-sidebar 要求 ^0.2.2-rc.2
	assert.equal(satisfies('0.2.2-rc.5', '^0.2.2-rc.2'), true)
	assert.equal(satisfies('0.2.2-rc.1', '^0.2.2-rc.2'), false)
	assert.equal(satisfies('0.3.0', '^0.2.2-rc.2'), false)
	// ^0.0.x 收窄到补丁位：^0.0.3 := >=0.0.3 <0.0.4
	assert.equal(satisfies('0.0.3', '^0.0.3'), true)
	assert.equal(satisfies('0.0.4', '^0.0.3'), false)
	// ^1.x 放行到下一个主版本
	assert.equal(satisfies('1.9.9', '^1.2.3'), true)
	assert.equal(satisfies('2.0.0', '^1.2.3'), false)
	// 回归：上一级边界的预发布版不得命中（npm includePrerelease 语义）
	assert.equal(satisfies('0.3.0-rc.4', '^0.2.0-rc.2'), false)
	assert.equal(satisfies('0.3.0-rc.4', '^0.2.2-rc.1'), false)
	assert.equal(satisfies('0.3.0-rc.4', '^0.3.0-rc.1'), true)
})

test('tilde：锁到次版本', () => {
	assert.equal(satisfies('1.2.9', '~1.2.3'), true)
	assert.equal(satisfies('1.3.0', '~1.2.3'), false)
})

test('比较符与空格 AND', () => {
	// 真实约束：dsh-better-sidebar@0.33.0 要求 >=0.2.2-rc.3 <0.3.0
	assert.equal(satisfies('0.2.2-rc.5', '>=0.2.2-rc.3 <0.3.0'), true)
	assert.equal(satisfies('0.2.2-rc.1', '>=0.2.2-rc.3 <0.3.0'), false)
	assert.equal(satisfies('0.3.0', '>=0.2.2-rc.3 <0.3.0'), false)
	assert.equal(satisfies('0.2.1', '>0.2.1'), false)
	assert.equal(satisfies('0.2.1', '<=0.2.1'), true)
})

test('通配与省略段', () => {
	assert.equal(satisfies('0.2.5', '*'), true)
	assert.equal(satisfies('0.2.5', ''), true)
	assert.equal(satisfies('0.2.5', '0.x'), true)
	assert.equal(satisfies('0.2.5', '0.2.x'), true)
	assert.equal(satisfies('0.3.0', '0.2.x'), false)
	assert.equal(satisfies('0.3.0-rc.1', '0.2.x'), false)
	// npm 允许省略：`0.2` = 0.2.x，`^0.2` 与 `^0.2.0` 同义
	assert.equal(satisfies('0.2.9', '0.2'), true)
	assert.equal(satisfies('0.3.0', '0.2'), false)
	assert.equal(satisfies('0.2.9', '^0.2'), true)
	assert.equal(satisfies('0.3.0', '^0.2'), false)
	assert.equal(satisfies('1.5.0', '1'), true)
	assert.equal(satisfies('2.0.0', '1'), false)
	// > 1.2 在 npm 里等价于 >=1.3.0
	assert.equal(satisfies('1.2.9', '>1.2'), false)
	assert.equal(satisfies('1.3.0', '>1.2'), true)
})

test('OR 分支', () => {
	assert.equal(satisfies('0.1.0', '^0.2.0 || ^0.1.0'), true)
	assert.equal(satisfies('0.3.0', '^0.2.0 || ^0.1.0'), false)
})

test('非法输入一律不满足（宁可漏判也不误判可用）', () => {
	assert.equal(satisfies('not-a-version', '^1.0.0'), false)
	assert.equal(satisfies('1.0.0', 'git+https://example.com/x.git'), false)
	assert.equal(satisfies('1.0.0', 'workspace:*'), false)
	assert.equal(satisfies('1.0.0', null), false)
})

test('satisfiesAll 为 AND', () => {
	assert.equal(satisfiesAll('0.2.2-rc.5', ['>=0.2.2-rc.3', '<0.3.0']), true)
	assert.equal(satisfiesAll('0.2.2-rc.5', ['>=0.2.2-rc.3', '<0.2.2-rc.5']), false)
	assert.equal(satisfiesAll('0.2.2-rc.5', []), true)
})
