import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { __builders } from '../lib/index.js'
import { desktopRuntime, desktopVersion } from '../lib/desktop.js'

const { isEnginePlatform, ENGINE_PLATFORM_NOTE } = __builders

test('平台防护：仅 win32 放行升级/重启引擎', () => {
	assert.equal(isEnginePlatform('win32'), true, 'win32 应放行')
	assert.equal(isEnginePlatform('darwin'), false, 'macOS 应拒绝')
	assert.equal(isEnginePlatform('linux'), false, 'Linux 应拒绝')
	assert.equal(isEnginePlatform('freebsd'), false, 'FreeBSD 应拒绝')
})

test('平台防护：默认取当前 process.platform，提示文案存在且可读', () => {
	assert.equal(isEnginePlatform(), isEnginePlatform(process.platform), '无参调用应与显式传入 process.platform 一致')
	assert.equal(typeof ENGINE_PLATFORM_NOTE, 'string')
	assert.ok(ENGINE_PLATFORM_NOTE.length > 0, '平台限制提示不应为空')
	assert.ok(ENGINE_PLATFORM_NOTE.includes('Windows'), '提示应点名 Windows 依赖')
})

test('平台防护：客户端禁用依赖服务端下发的 engineSupported（契约锚定）', () => {
	// client.js 必须读取 /state 返回的 engineSupported 来决定是否禁用升级/重启按钮，
	// 与服务端 handle() 里 `engineSupported: isEnginePlatform()` 的契约一致。
	const clientSrc = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
	assert.ok(clientSrc.includes('state?.engineSupported'), 'client 应读取 state.engineSupported')
	assert.ok(clientSrc.includes('engineOk'), 'client 应计算 engineOk 并用于按钮禁用')
	assert.ok(clientSrc.includes('platformBlocked'), 'client 应有平台限制提示文案 key')
	assert.ok(clientSrc.includes('disabled: busy || !engineOk'), '升级/重启按钮应被平台状态禁用')
})

test('桌面安装器只接管官方 Windows x64 Host，Electron 不能落入 CLI 引擎', () => {
	const install = resolve('Harness Install')
	const execPath = join(install, 'DeepSeek Harness.exe')
	const environment = { SystemRoot: resolve('Windows'), APPDATA: resolve('Roaming'), LOCALAPPDATA: resolve('Local') }
	for (const layout of ['app.asar', 'app']) {
		const runtimeDir = join(install, 'resources', layout, 'dsh')
		const entry = join(runtimeDir, 'node_modules', '@deepseek-ai', 'dsh-desktop-host', 'lib', 'index.js')
		const runtime = { platform: 'win32', arch: 'x64', argv: [execPath, entry, runtimeDir], execPath, env: environment, versions: {} }
		assert.equal(desktopRuntime(runtime)?.supported, true)
		assert.equal(desktopRuntime({ ...runtime, arch: 'arm64' })?.supported, false)
		assert.equal(desktopRuntime({ ...runtime, argv: [execPath, entry, resolve('other')], versions: { electron: '44' } })?.supported, false)
		assert.equal(desktopRuntime({ ...runtime, argv: ['node', 'bin.js'], execPath: 'node' }), null)
	}
})

test('桌面安装器版本只允许 an exact versioned Windows filename', () => {
	assert.equal(desktopVersion('0.3.0-rc.2'), true)
	for (const version of ['latest', '../0.3.0-rc.2', '0.3.0-rc.2.exe?x', '0.3.0-a..b', '0.3.0-a\n']) {
		assert.equal(desktopVersion(version), false)
	}
})

test('路由接入 DSH 路由准入并声明宿主下限（>=0.2.3，不设上限避免升级后被对齐回退）', () => {
	const expectedRange = '>=0.2.3-0'
	const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
	const manifest = JSON.parse(readFileSync(new URL('../dsh.plugin.json', import.meta.url), 'utf8'))
	assert.equal(pkg.engines?.dsh, expectedRange, 'package.json engines.dsh 应给 awesome-dsh-plugin 与宿主兼容检查识别')
	assert.equal(manifest.engines?.dsh, expectedRange, 'dsh.plugin.json engines.dsh 应与 package.json 一致')
	const indexSrc = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')
	const routeBlock = indexSrc.match(/const route = \{[\s\S]*?ctx\.webServer\.register\(route\)/)
	assert.ok(routeBlock !== null, '应能定位路由注册块')
	assert.match(routeBlock[0], /auth: 'required'/, '所有命中 /dsh-versions 前缀的请求都应先通过 DSH 路由准入（已认证 Peer）')
	assert.ok(routeBlock[0].indexOf("auth: 'required'") < routeBlock[0].indexOf('handler:'), 'auth 必须声明在路由注册对象上，而不是交给 handler 自重检查')
})
