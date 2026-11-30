# 第三方适配说明

本分支由 **zeki520** 维护，适配包为 **dsh-convenient-window@0.2.0-beta.3-adapt.2**。原作者、桌面产品和助手来自 [ximizhou/convenient_window_free](https://github.com/ximizhou/convenient_window_free)。本分支提供 DSH 0.2.2-rc.1 的适配与可靠性修复，保留原作者署名和原许可证。

## 上游来源

| 项目 | 来源或版本 |
| --- | --- |
| 上游仓库 | https://github.com/ximizhou/convenient_window_free |
| 基线标签 | `dsh-v0.2.0-beta.3` |
| 基线提交 | `9021bdc9ed346492f9bbfdd1ea23e3e823173d96` |
| 上游插件包 | `dsh-convenient-window@0.2.0-beta.3` |
| 产品和助手 | `0.6.11` |
| 原生发布物 | https://github.com/ximizhou/convenient-window-helper-releases/releases/tag/v0.6.11 |
| 适配仓库 | https://github.com/zeki520/convenient_window_free |
| 适配分支 | `feat/adapt-dsh-0.2.2-rc.1` |

## 宿主版本声明

上游将 `engines.dsh` 精确设为 `0.2.2-rc.5`。本机运行时为 `0.2.2-rc.1`，在未设置豁免时，原包安装被兼容性检查拦截。本分支使用 `>=0.2.2-rc.1 <0.3.0`；兼容判断与宿主一致，使用 semver 的 `includePrerelease: true`。

实际运行证据来自 **DSH 0.2.2-rc.1 / Windows x64 / Node v24.22.1**。其他版本只做版本范围判断，上游另行声明验证 rc.5，整段区间尚未逐版运行验证。插件使用的 profileContext.dir、webServer、connection、slots 和 locale 已核对本机宿主。

## 适配层变化

- 宿主响应先序列化后写头；认证条件异常时关闭请求；保留 loopback、宿主会话认证与请求头限制。
- 设置与视图重新读取磁盘。损坏文件用唯一名称 rename 隔离，保留内容后回落默认值，重复读取不重复复制。
- 原生桥只传递所需环境变量；处理 spawn/exit、释放 readline 和 pending；普通请求默认 10 秒、交互请求 120 秒，超时结束该原生会话。
- 保存操作在原生确认后和落盘前检查取消信号，避免前端已取消而迟到确认仍提交。
- 前端普通请求为 15 秒，涉及保存确认或交互的请求为 135 秒；保存与视图写入使用独立队列。
- 持久化视图 committed 与显示 prefs 分离。语言 hint 不作为首次 CAS previous；冲突刷新快照，后续排队写取最新 committed。
- 导入校验 schemaVersion/enabled/hotzones；文件输入与导出链接进入 DOM 后使用并清理。
- 添加有限退避、消息自动清除和卸载取消。Storage removeItem/clear 只影响本地会话；协议尚无持久删除操作。
- iframe 使用根路径并添加 sandbox；同源且允许脚本，sandbox 不构成独立的权限隔离边界。

## 原生发布物复用

本机缺少 cargo/rustc，本次未重编原生程序。复用的 `cw-dsh-native.exe` 为 9,791,488 字节，SHA-256 为：

```text
9b56da897273fa691fb5a4914f3124b2f92ba1959cc20f21c3a91334b62f97a6
```

上游 sidecar 的源码 inputs 指纹与本地可重建源树不一致。此差异不被解释为“无 Rust 工具链必然导致”，其准确生成来源未得到复现。复用门禁分别检查：exe 哈希与大小、notices 哈希、exe 内嵌 HUD 哈希、当前 HUD 构建结果及明确复核过的本地 nativeInputs。构建只在 HUD 结果属于复核指纹时恢复上游内嵌字节；其他改动报错。

这套检查约束未来源码漂移，不证明本地源码与上游 exe 完全可复现。修改原生行为应重编并发布相应资产，或明确审核更新复用 pin；不得直接放宽门禁。`native/build.rs` 只增加构建依赖声明，已发布 exe 保持原字节。

## 版本与交付

adapt.1 是本地中间版本；adapt.2 包含本轮独立复审的修复，并采用不同 tarball 文件名，避免安装器复用中间产物。相同包名仍使用同一 profile 的配置目录，安装升级会替换该包。

安装与构建见 [README.md](README.md)，逐版本变化见 [CHANGELOG.md](CHANGELOG.md)，逐项判定、证据及验证边界见 [AUDIT-REPORT.md](AUDIT-REPORT.md)。

## 证据边界

- HTTP 状态、MIME/CSP、真实宿主控制面与持久化有实测；VM 测试执行真实前端源文件，宿主接口为桩。
- 缺少截图级的桌面界面验收；热区、多屏 DPI、手势、UAC、登录自启未列为已完整验证。
- exit 78 来源于宿主已提权或权限检查失败，不代表 CLI 必然不支持助手。
- 旧报告的 CW_DSH_DATA 提权链及双 canonicalize 失败绕过均尚未证明可利用，保留为待验证；本轮无已证实的高危漏洞结论。
