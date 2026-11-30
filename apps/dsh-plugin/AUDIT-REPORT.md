# 复审与适配报告 · 0.2.0-beta.3-adapt.2

日期：2026-11-30。维护者：zeki520。原项目与原作者：[ximizhou/convenient_window_free](https://github.com/ximizhou/convenient_window_free)。基线 `dsh-v0.2.0-beta.3` / `9021bdc9ed346492f9bbfdd1ea23e3e823173d96`。本报告取代 adapt.1 中间报告。

## 1. 结论

上游包将 DSH 精确锁为 rc.5，本机 rc.1 安装被版本闸门拦截。adapt.2 已在未设置兼容豁免的 rc.1 测试 profile 安装，静态路由、控制面认证、保存、冲突与视图持久化通过 HTTP 断言。desktop profile 安装命令也已成功，当前会话进程的插件加载仍需退出并重开 DSH 才能验收。

本次完整验证为插件 **51/51**、共享桌面端 **380/380（38 文件）**，Svelte **0 错误、0 警告**；构建及打包门禁通过。独立 Standards 和 Spec 收口复审未发现已确认的代码阻断项。现有证据未证实旧报告中的高危提权结论；相关候选保留待验证状态。

## 2. 范围与方法

所有提交的变更限于 `apps/dsh-plugin/`。保留上游原始克隆、许可证、产品/助手版本 0.6.11 和原生 exe 字节。未修改 DSH 宿主程序，运行时仍为 **0.2.2-rc.1**。本机 Node **v24.22.1**，未安装 Rust 编译工具链。

复审分 Standards、Spec、宿主/原生边界与前端回归，先读实际源文件再核对结论。修复通过生产模块回归测试验证；前端使用 VM 执行真实 globals/panel 源码，浏览器、网络和时钟边界使用桩。原生生命周期测试模拟 spawn，执行真实 open/send/pending/reader 清理逻辑。静态复审与运行测试分别记录。

## 3. 兼容性与宿主 API

`engines.dsh` 为 `>=0.2.2-rc.1 <0.3.0`。实际运行验证仅覆盖 rc.1；rc.5 为上游声明环境，其他版本只做 semver 判定。宿主启用 `includePrerelease: true`，因此范围包含部分后续预发布版本，整段区间尚未逐版验证。

已核对本机的 profileContext.dir、webServer.register、connection.requestRejection、slots.inject、main/sidebar.panellist 与 locale.register/bind。package.json 的 client.inject 指其他客户端包行；模块导出的 inject 指 Cordis 服务，二者均符合本机语义。

上游无豁免安装的历史实测返回 requirements {"engines.dsh":"0.2.2-rc.5"} 并回滚安装。adapt.2 安装日志为 `+ dsh-convenient-window 0.2.0-beta.3-adapt.2`；cwtest 中不存在生效的 compatibility.json。

## 4. 本轮复现与修复

| 编号 | 已复现的问题 | adapt.2 修复和验证 |
| --- | --- | --- |
| R-1 | URL 语言 hint 被当作持久化 CAS previous，首次切换冲突 | committedView 与 prefs 分离；首次 previous 为 null；生产源码 VM 回归 |
| R-2 | 连续乐观写失败后 previous/回滚沿用未落盘值，后续持续 stale | 队列执行时取 committed；失败先 GET 对账；Symbol 保护较新写；覆盖两个失败及 GET 失败 |
| R-3 | 15 秒统一前端期限早于原生交互；预取消信号未即时传递 | 普通 15 秒，save/start/elevation 及交互 native 135 秒；测试精确时间边界与 preabort |
| R-4 | 原生 call/send 默认 0，生产调用未启用期限 | 普通 10 秒、交互 120 秒；超时清所有 pending/timer/reader 并终止会话；测试实际调度 |
| R-5 | 坏设置仅复制，原件保留，连续请求生成重复备份 | rename 唯一名称隔离；重复读只一份；同时间戳新坏件另存；非 ENOENT 错误显式返回 |
| R-6 | 保存等待原生确认时取消，迟到确认仍可能提交 | 入队、加载后及保存提交前检查 abort；受控确认回归证明无迟到写入 |
| R-7 | 原生源树任意漂移仍可能通过复用例外 | identity、完整本地源树及生成 HUD 精确指纹检查；输入改变测试报错 |

另修正 NUMBER_OF_PROCESSORS 环境变量拼写，并删除重复的 native 操作白名单。所有交互期限不是无限等待，超时可能关闭尚未完成的原生提示窗口；实际模态体验留待桌面验收。

## 5. 旧发现逐项复核

以下保留旧编号用于追踪。它们覆盖缺陷、健壮性改进、优化及误判，不把全部条目当作独立漏洞计数。

| 旧编号 | 当前判定 | 证据与处置 |
| --- | --- | --- |
| H-1 | 排除 | rc.1 profileContext 明确包含 dir；路由运行证据相符 |
| H-2 | 已处理，限定范围 | 每次请求重读；同 controller 串行 CAS 回归通过；跨进程写竞争尚未证明完全解决 |
| H-3 | 已修复 | 坏设置/视图 rename 隔离，R-5 回归覆盖 |
| H-4 | 健壮性改进 | JSON 序列化先于 writeHead；未证实正常快照必然触发循环引用 |
| H-5 | 已修复 | errors.js 集中识别 apply-busy，避免退化成 host-failed |
| H-6 | 健壮性改进 | 缺 socket 或宿主鉴权异常时关闭请求；不等同已证实认证绕过 |
| H-7 | 加固 | 子进程环境采用 20 项 allowlist 加专用 CW 变量；原全环境传递不单独定性泄密漏洞 |
| H-8 | 非新增修复 | dshExecutable 向 resources 上溯逻辑上游已存在；撤回本分支首创的说法 |
| H-9 | 已处理 | spawn/close 处理与 reader/pending 清理，生命周期回归通过 |
| H-10 | adapt.2 补全 | 默认 deadline 真实接入 call/send，见 R-4 |
| H-11 | 优化 | 9,791,488 字节 exe 按 size+mtime 缓存校验；本地资产可写者的攻击边界未提升 |
| H-12 | 优化 | 静态资源首次读取后缓存；替换资源后应重载插件 |
| H-13 | 已处理并更正语义 | exit 78 映射 ordinary-host-required；来源是提权/权限检测，并非 CLI/desktop 分类 |
| P-1 | 已处理 | 导入前校验 schemaVersion/enabled/hotzones；实际浏览器文件选择未验收 |
| P-2 | adapt.2 补全 | 普通/交互期限与队列恢复见 R-2/R-3 |
| P-3 | 兼容加固 | WebSocket shim 保留参数并派发 error；不声称是原生网络 WebSocket 完整实现 |
| P-4 | 已处理 | 消息 8 秒自动清除，成功保存主动清除 |
| P-5 | adapt.2 补全 | hint 仅显示，持久 CAS 基线独立，见 R-1 |
| P-6 | 兼容改进 | 导入 input、导出 a 入 DOM 后使用并移除；真实浏览器验收仍待补 |
| P-7 | 加固 | observe 有限退避；旧“必然请求风暴”缺少负载证据，不作已确认漏洞 |
| P-8 | 有限补齐 | Storage removeItem/clear 仅影响本地会话，宿主无持久删除协议 |
| P-9 | 加固并注明边界 | 根路径 URL 与 sandbox；same-origin+scripts 不构成独立隔离边界，代理子路径需另验 |
| K-1 | 已处理 | 必备文件列表为 30 项；npm pack 实际也为 30 文件 |
| K-2 | 有限检查 | 检查 insert/id/唯一包名，尚非通用 YAML schema 验证 |
| K-3 | 构建加固 | build.rs 增加跨 crate rerun-if-changed；本轮未编译验证 Rust |
| K-4 | 构建加固 | Cargo.lock 名称替换用 replaceAll；未声称已复现多处命名故障 |
| N-1 | 排除 | native 的 CW_DSH_DATA/runtime 与 host Helper 路径一致 |
| N-2 | 排除旧环境结论 | desktop/cwtest/web 的 cordis.yml 实际存在；登录自启体验尚未验收 |
| N-3 | needs-validation，无严重级别 | 环境目录可控不足以证明提权；宿主拒绝已提权运行，助手提权经过 runas/UAC，缺 ACL/高权限写入链证据 |
| N-4 | needs-validation，无严重级别 | 双 canonicalize().ok() 的 None 比较值得核对；前置 profile 检查、目录创建及用户确认使可达利用未证实 |

## 6. 原生复用与构建门禁

原生 exe 为上游 v0.6.11 发布字节，大小 **9,791,488**，SHA-256：

```text
9b56da897273fa691fb5a4914f3124b2f92ba1959cc20f21c3a91334b62f97a6
```

上游 identity.inputs 的准确生成树未复现；缺少 Rust 工具链本身不解释输入哈希为何不同。本分支分别钉住 exe、notices、内嵌 HUD、生成 HUD 和已复核本地输入。首次本地 pin 记录早于最终 HUD 归位，最终门禁曾实报 source inputs changed；核对源文件后，按恢复上游 HUD 后的状态记录：

```text
reuseInputs: f735f776f82637f1d4340e9f3acea8f67d32f99c24e2a107d37f21076e66cea6
generatedHudSha256: b10a913996d27e92eec5ecfef1260c63a2332a1b325a7e19f98c7a92f2c06ec8
embeddedHudSha256: 737f0447859290c3a9696b75d235cb5bec4ca2c12789faef63ed9656d72d147b
```

这证明当前资产身份与复核快照一致，不证明本地源码到 exe 可复现。未来原生行为变化应重新编译并发布匹配资产。缺失/篡改 payload 与 exe 会在加载前校验失败；打包无运行依赖和安装脚本。

## 7. 实测验证矩阵

| 验证层 | 命令或行为 | 结果与边界 |
| --- | --- | --- |
| 插件完整回归 | npm test | 51/51，0 失败、取消、跳过；含 build |
| 共享桌面端 | apps/desktop 下 npm test | 38 文件、380/380；源码未改 |
| Svelte 静态检查 | npx svelte-check --threshold error | 0 错误、0 警告 |
| 打包门禁 | npm run prepack / npm pack | build、pin-native、check-package 均通过；30 文件 |
| 无豁免安装 | rc.1 cwtest add adapt.2 tarball | 安装通过，旧 adapt.1 被替换 |
| 静态面 | panel.html/css/js/icon | 四路 200，正确 MIME 与 CSP |
| 控制面 | 实际 HTTP 断言脚本 | adapter adapt.2、installed true；保存/视图 200；stale/错 session 409；坏设置 400；缺头 415；DELETE 405；无 cookie 403 |
| 回归修复 | globals/native-service/adapter/native-reuse | 执行生产源码；网络、时钟、spawn 等边界为桩，不替代真实原生 UI |
| 历史持久化 | adapt.1 rc.1 宿主全重启 | 设置、rev、语言读回；adapt.2 本轮读写通过，未重做全重启链 |
| 正式 profile | desktop add adapt.2 | 安装命令成功；旧进程未重启，不声称侧栏已运行加载 |
| Lint | 项目无 ESLint 配置 | 使用现有检查，不捏造 ESLint 结果 |

## 8. 修复前后

| 触发 | 上游/中间版本 | adapt.2 |
| --- | --- | --- |
| 本机 rc.1 安装 | 上游精确 rc.5，闸门拦截 | 本机可安装，无兼容豁免 |
| 首次语言切换 | hint 误作 previous，可失败 | 使用宿主持久基线 |
| 视图连续失败 | 乐观值污染 CAS/回滚 | GET 对账，后续写按 committed 执行 |
| 原生挂起 | 中间版本生产 timeout 默认 0 | 10/120 秒默认期限与会话清理 |
| 坏设置反复读取 | 中间版本每次复制坏原件 | 一次 rename 隔离，后续读默认值 |
| 原生输入漂移 | 中间版本宽泛例外 | 精确源树与 HUD pin，不匹配则终止打包 |

## 9. 交付与出处

独立适配版本 **0.2.0-beta.3-adapt.2**；个人仓库为 [zeki520/convenient_window_free](https://github.com/zeki520/convenient_window_free)，适配分支 `feat/adapt-dsh-0.2.2-rc.1`。产品及 helper 仍为 0.6.11，原作者署名和许可证保留。安装指南、出处、变更见 [README.md](README.md)、[ADAPTATION.md](ADAPTATION.md)、[CHANGELOG.md](CHANGELOG.md)。

上游贡献使用独立小分支，兼容声明仅增加精确 rc.1 并保留精确 rc.5，避免把全部本地可靠性改动混入一个 PR。上游 PR 不会更新已经发布的 npm/tarball；发布仍由上游维护者决定。本分支尚未发布 npm 或插件市场版本。

正式 profile 备份在安装前保存 package.json、pnpm-lock.yaml 和 cordis.patch.yml 的同目录 before-cw-adapt2 副本。最终安装和远端链接、包哈希由交付回执记录，避免把后续状态当成本次测试事实。

## 10. 待验证与复核结论

尚未完整验收热区/多屏 DPI、手势、截图/OCR、UAC、登录自启以及真实文件对话框；本次没有截图证据。浏览器通道曾报 BROWSER_LANE_UNAVAILABLE，HTTP 结果不替代桌面体验。

Standards 未发现已证实的仓库规范违反；Spec 在原生默认期限、取消、清理与精确复用门禁范围内通过静态收口。剩余低优先建议：native/build.rs 与 native-inputs.mjs 两处共享 Rust 文件清单可在未来统一维护。跨进程 CAS 与两个原生 needs-validation 候选仍需独立验证。
