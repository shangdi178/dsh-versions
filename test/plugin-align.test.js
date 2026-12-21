import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
	dshConstraints,
	checkConstraints,
	pickCompatibleVersion,
	scanDshImports,
	splitSpecifier,
	exportsAllows,
	nextSpec,
	updateWorkspaceOverrides,
	writeProfileUpdates,
	restoreProfileFiles,
	readProfile,
	collectPlugins,
} from '../lib/plugin-align.js'

test('dshConstraints 只取 @deepseek-ai/dsh* 的 peer 与 engines.dsh', () => {
	const manifest = {
		peerDependencies: {
			'@deepseek-ai/dsh-subagent': '^0.2.2-rc.1',
			'@deepseek-ai/dsh-tools': '0.2.2-rc.1',
			react: '^18.0.0',
		},
		engines: { node: '>=18', dsh: '>=0.2.2-rc.3 <0.3.0' },
	}
	assert.deepEqual(dshConstraints(manifest), [
		{ range: '^0.2.2-rc.1', kind: 'peer:@deepseek-ai/dsh-subagent' },
		{ range: '0.2.2-rc.1', kind: 'peer:@deepseek-ai/dsh-tools' },
		{ range: '>=0.2.2-rc.3 <0.3.0', kind: 'engines.dsh' },
	])
	assert.deepEqual(dshConstraints({}), [])
	assert.deepEqual(dshConstraints(null), [])
})

test('checkConstraints 汇总所有不满足项', () => {
	const constraints = [
		{ range: '^0.2.2-rc.1', kind: 'peer:a' },
		{ range: '>=0.2.2-rc.3', kind: 'engines.dsh' },
	]
	const result = checkConstraints('0.2.2-rc.5', constraints)
	assert.equal(result.ok, true)
	assert.deepEqual(result.failed, [])
	const bad = checkConstraints('0.2.2-rc.5', [{ range: '0.2.2-rc.1', kind: 'peer:b' }])
	assert.equal(bad.ok, false)
	assert.deepEqual(bad.failed, [{ range: '0.2.2-rc.1', kind: 'peer:b' }])
})

test('pickCompatibleVersion 取最新且满足约束的版本', () => {
	const versions = {
		'0.2.2-rc.1': { peerDependencies: { '@deepseek-ai/dsh-tools': '0.2.2-rc.1' } },
		'0.2.2-rc.5': { peerDependencies: { '@deepseek-ai/dsh-tools': '^0.2.2-rc.5' } },
		'0.2.3': { peerDependencies: { '@deepseek-ai/dsh-tools': '^0.2.3' } },
	}
	// 目标 rc.1：只有 rc.1 满足
	assert.equal(pickCompatibleVersion(versions, '0.2.2-rc.1').version, '0.2.2-rc.1')
	// 目标 rc.5：rc.5 与 rc.1 都满足，应取更新的 rc.5
	assert.equal(pickCompatibleVersion(versions, '0.2.2-rc.5').version, '0.2.2-rc.5')
	// 目标 0.2.3：三者里 0.2.3 满足，^0.2.2-rc.5 的上界是 0.3.0，也满足 → 取 0.2.3
	assert.equal(pickCompatibleVersion(versions, '0.2.3').version, '0.2.3')
	assert.equal(pickCompatibleVersion({ ...versions, '0.0.0-stage': { stub: true } }, '0.9.9'), null)
	assert.equal(pickCompatibleVersion({}, '0.2.2'), null)
})

test('scanDshImports 抓出带子路径的说明符', () => {
	const source = `
		import { a } from '@deepseek-ai/dsh-tools'
		const b = await import('@deepseek-ai/dsh-subagent/internal')
		import x from "@deepseek-ai/dsh-agent/internal/agent"
		import react from 'react'
		import '@deepseek-ai/dsh-side-effect'
		const c = require('@deepseek-ai/dsh-tools/legacy')
		// from '@deepseek-ai/dsh-commented' 不应算导入
		const descriptor = '@deepseek-ai/dsh-typert-protocol/remote-methods'
		const log = \`loaded @deepseek-ai/dsh-agent/x\`
	`
	const found = scanDshImports(source)
	assert.equal(found.has('@deepseek-ai/dsh-tools'), true)
	assert.equal(found.has('@deepseek-ai/dsh-subagent/internal'), true)
	assert.equal(found.has('@deepseek-ai/dsh-agent/internal/agent'), true)
	assert.equal(found.has('@deepseek-ai/dsh-side-effect'), true)
	assert.equal(found.has('@deepseek-ai/dsh-tools/legacy'), true)
	assert.equal(found.has('react'), false)
	assert.equal(found.has('@deepseek-ai/dsh-commented'), false)
	assert.equal(found.has('@deepseek-ai/dsh-typert-protocol/remote-methods'), false)
	assert.equal(found.has('@deepseek-ai/dsh-agent/x'), false)
})

test('splitSpecifier 拆出包名与子路径', () => {
	assert.deepEqual(splitSpecifier('@deepseek-ai/dsh-subagent/internal'), { pkg: '@deepseek-ai/dsh-subagent', subpath: './internal' })
	assert.deepEqual(splitSpecifier('@deepseek-ai/dsh-tools'), { pkg: '@deepseek-ai/dsh-tools', subpath: '.' })
	assert.deepEqual(splitSpecifier('@deepseek-ai/dsh-agent/a/b'), { pkg: '@deepseek-ai/dsh-agent', subpath: './a/b' })
})

test('exportsAllows 判定子路径是否还在（含条件映射与通配）', () => {
	// 真实事故：dsh-subagent 在 rc.2 起删掉了 ./internal
	const rc1 = { exports: { '.': './lib/index.js', './internal': './lib/internal.js' } }
	const rc5 = { exports: { '.': './lib/index.js' } }
	assert.equal(exportsAllows(rc1, './internal'), true)
	assert.equal(exportsAllows(rc5, './internal'), false)
	assert.equal(exportsAllows(rc5, '.'), true)
	// 通配导出
	assert.equal(exportsAllows({ exports: { './*': './lib/*.js' } }, './anything'), true)
	// 条件对象只覆盖 "."
	assert.equal(exportsAllows({ exports: { import: './x.mjs', require: './x.cjs' } }, '.'), true)
	assert.equal(exportsAllows({ exports: { import: './x.mjs' } }, './internal'), false)
	// 字符串形式只覆盖 "."
	assert.equal(exportsAllows({ exports: './index.js' }, '.'), true)
	assert.equal(exportsAllows({ exports: './index.js' }, './internal'), false)
	// 没有 exports 字段 → 无法判定，放行
	assert.equal(exportsAllows({}, './internal'), null)
	assert.equal(exportsAllows({ exports: null }, './internal'), null)
})

test('nextSpec 保持原有写法风格', () => {
	assert.equal(nextSpec('^0.4.7', '0.4.8'), '^0.4.8')
	assert.equal(nextSpec('~0.4.7', '0.4.8'), '~0.4.8')
	assert.equal(nextSpec('0.4.7', '0.4.8'), '0.4.8')
	assert.equal(nextSpec(undefined, '0.4.8'), '0.4.8')
})

test('updateWorkspaceOverrides 定点改写且保留手写注释', () => {
	const text = [
		'packages: []',
		'overrides:',
		'  # 手写迁移注释：0.2.2-rc.1 时期钉住',
		"  '@deepseek-ai/dsh-mcp-client': 0.2.0-rc.2",
		'  dsh-better-sidebar: ^0.31.1',
		'',
	].join('\n')
	const out = updateWorkspaceOverrides(text, {
		'@deepseek-ai/dsh-mcp-client': '0.2.1',
		'dsh-better-sidebar': '0.32.0',
		'@linxin666/new-thing': '1.0.0',
	})
	assert.match(out, /# 手写迁移注释：0\.2\.2-rc\.1 时期钉住/u)
	assert.match(out, /'@deepseek-ai\/dsh-mcp-client': 0\.2\.1/u)
	assert.match(out, /dsh-better-sidebar: 0\.32\.0/u)
	// 不存在的包插入到 overrides: 块首行
	assert.match(out, /overrides:\n {2}'@linxin666\/new-thing': 1\.0\.0/u)
	// 其余内容不动
	assert.match(out, /^packages: \[\]$/mu)
})

test('writeProfileUpdates 记录 before/after，restoreProfileFiles 能原样还原', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dsh-align-'))
	try {
		const pkgPath = join(dir, 'package.json')
		const wsPath = join(dir, 'pnpm-workspace.yaml')
		const pkgText = JSON.stringify({ name: 'p', dependencies: { 'dsh-better-sidebar': '^0.31.1' } }, null, 2) + '\n'
		const wsText = "overrides:\n  dsh-better-sidebar: ^0.31.1\n"
		writeFileSync(pkgPath, pkgText, 'utf8')
		writeFileSync(wsPath, wsText, 'utf8')
		mkdirSync(join(dir, 'node_modules', 'dsh-better-sidebar'), { recursive: true })
		writeFileSync(join(dir, 'node_modules', 'dsh-better-sidebar', 'package.json'), JSON.stringify({ name: 'dsh-better-sidebar', version: '0.31.1' }), 'utf8')

		const profile = readProfile(dir)
		const { files } = writeProfileUpdates(profile, { 'dsh-better-sidebar': '0.32.0' })
		assert.equal(files.length, 2)
		assert.match(readFileSync(pkgPath, 'utf8'), /"\^0\.32\.0"/u)
		assert.match(readFileSync(wsPath, 'utf8'), /dsh-better-sidebar: 0\.32\.0/u)

		restoreProfileFiles(files)
		assert.equal(readFileSync(pkgPath, 'utf8'), pkgText)
		assert.equal(readFileSync(wsPath, 'utf8'), wsText)
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
})

test('collectPlugins 跳过本地 link/file 与框架本体', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dsh-align-'))
	try {
		const deps = {
			'@deepseek-ai/dsh': '0.2.2-rc.1',
			'dsh-better-sidebar': '^0.31.1',
			'local-plugin': 'link:../local-plugin',
			'file-plugin': 'file:../file-plugin',
			'git-plugin': 'github:user/repo',
		}
		writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'p', dependencies: deps, dsh: { profile: { bundles: ['@deepseek-ai/dsh'] } } }, null, 2), 'utf8')
		for (const name of ['@deepseek-ai/dsh', 'dsh-better-sidebar', 'local-plugin', 'file-plugin', 'git-plugin']) {
			const p = join(dir, 'node_modules', ...name.split('/'))
			mkdirSync(p, { recursive: true })
			writeFileSync(join(p, 'package.json'), JSON.stringify({ name, version: '1.0.0' }), 'utf8')
		}
		const plugins = collectPlugins(readProfile(dir))
		assert.deepEqual(plugins.map((p) => p.name), ['dsh-better-sidebar'])
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
})
