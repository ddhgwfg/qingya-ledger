# 青芽记账（Qingya Ledger）

零广告、零好评弹窗、纯本地优先的清新薄荷绿个人记账工具，支持安卓端「通知栏监听 + 无障碍读屏」双保险自动记账，并基于跨平台架构兼顾未来苹果（iOS）扩展。

---

## 一、如何用你的 GitHub 账号免费打出 `.apk` 安装包

1. 在 GitHub 网页新建一个 **Private（私有）仓库**（例如命名 `qingya-ledger`，不要勾选自动生成 README）。
2. 在本项目文件夹打开终端（PowerShell），把下面命令里的 `<你的GitHub用户名>` 换成你的真实用户名后执行：
   ```powershell
   git remote add origin https://github.com/<你的GitHub用户名>/qingya-ledger.git
   git push -u origin main
   ```
3. 打开你的 GitHub 仓库页面，点击顶部 **Actions** 标签：
   - 等待 `Build Qingya Ledger Android APK` 运行变绿（通常约 3~5 分钟）；
   - 点进该次构建记录，在页面最下方 **Artifacts** 区域点击 **`qingya-ledger-apk`** 即可下载压缩包；
   - 解压得到 `qingya-ledger.apk`，传到安卓手机直接点击安装。

> 以后每次修改代码或你在 GitHub 页面手动点 **Actions → Run workflow**，都会自动重新测试并产出最新 `.apk`。

---

## 二、安装到安卓手机后的 2 分钟权限配置

1. 打开「青芽记账」→ 点击底部 **「我的」** → 在 **「安卓自动记账权限清单」** 中按需开启：
   - **通知使用权**：勾选「青芽自动记账 · 通知监听」（用于捕获支付宝、微信支付、银行/云闪付扣款通知，不读短信）。
   - **无障碍读屏服务**：在已下载的应用里开启「青芽自动记账 · 支付读屏」（用于补齐线下当面扫码无通知的支付成功页）。
     - *国产手机提示（小米澎湃OS / 华为鸿蒙 / OPPO / vivo）*：安装外部 `.apk` 后若系统提示“受限设置”无法打开无障碍，进入手机「设置 → 应用管理 → 青芽记账 → 右上角三个点 → 允许受限设置」后再返回开启即可。
   - **忽略电池优化**：推荐开启，防止手机锁屏后后台杀掉监听服务。
   - **悬浮窗 / 通知权限**：开启后可在付款完成瞬间弹出提醒，点一下直接确认入账。

---

## 三、未来扩展苹果手机（iOS）说明

前端界面与本地账本逻辑 100% 复用当前 TypeScript + React 代码。未来准备给苹果手机打包时，在 Mac 环境下运行：
```bash
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
```
由于 iOS 系统不允许后台读屏或监听其他 App 通知，苹果端自动记账建议通过 iOS「快捷指令」自动化对接。
