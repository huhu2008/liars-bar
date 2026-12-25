# 骗子酒馆 · Liar's Bar

一款第一人称 3D 单人游戏。和电脑酒客同桌，试着用一手假牌骗过下家，或在最关键的一轮拆穿对手。支持浏览器游玩，也可自行打包桌面应用和 Android APK。

<p>
  <a href="https://huhu2008.github.io/liars-bar/"><strong>▶ 在线游玩</strong></a>
  ·
  <a href="#快速开始">本地运行</a>
  ·
  <a href="#打包安装">自行打包</a>
</p>

## 三种玩法

| 入口 | 怎么玩 |
| --- | --- |
| 骗子牌桌 | 选 2–4 人桌，调整电脑难度和行动时间。轮到你时，选择出牌或质疑上家。 |
| 骗子骰子 | 一人对三位电脑酒客，每人起手三骰。轮流加叫，或开盅查验上一口叫价。 |
| 地下酒馆 | 带五枚筹码连闯七桌，换牌、交易情报、完成密约。赢下一桌可选奖励，输掉一桌就从头再来。 |

六位可选角色各有专属动作和对白。对局中可以拖动视角观察对手，回到首页可继续已保存的牌局。

## 快速开始

Web 开发需要 Node.js 20 或更高版本，项目使用 pnpm 9.15.9。

```bash
git clone https://github.com/huhu2008/liars-bar.git
cd liars-bar
pnpm install
pnpm dev
```

打开 http://localhost:5183

## 玩法

### 骗子牌桌

1. 每人起手 5 张。牌堆有 Q、K、A 各 6 张和 2 张赖子。每轮指定一个目标点数，赖子可以代替它。
2. 轮到你时，背面朝上打出 1–3 张牌，声称它们都是目标点数。只要有一张既不是目标点数也不是赖子，这手就是假牌。
3. 如果怀疑上家撒谎，可以质疑并翻开上家刚出的牌。查出假牌，出牌者受罚。全部符合声明，质疑者受罚。
4. 受罚者扣动左轮扳机。六格弹仓起初有一发实弹，空枪后增加一发，高风险设置下增加两发。中弹出局，最后留下的人获胜。

每次行动可设为 10、20 或 30 秒，超时由系统代为行动。

### 骗子骰子

叫价表示全桌至少有多少枚指定点数的骰子。比如上家叫「三个四」，你可以叫「三个五」或「四个二」，也可以直接质疑。所有点数都只算自身。开盅时如果四点骰子不足三枚，上家失去一枚骰子，否则你失去一枚。失去全部骰子就出局。

## 技术栈

| 层 | 技术 |
|---|---|
| 规则引擎 | 纯 TypeScript，无运行时依赖 |
| 前端 | React 19 + Vite 6 |
| 3D 渲染 | three.js r187 + @react-three/fiber 9 + drei 10 |
| 状态管理 | zustand |
| 桌面打包 | Electron + electron-builder |
| 移动打包 | Capacitor 7 |
| 测试 | Vitest + Playwright |

## 项目结构

```
liars-bar/
├─ packages/engine/          纯 TS 规则引擎
│  ├─ src/reducer.ts         状态机：createGame / applyCommand
│  ├─ src/project.ts            project()：裁剪对手手牌，只留张数
│  └─ test/*.spec.ts         Vitest 规则与对局测试
├─ apps/web/                 前端
│  ├─ src/three/             3D 牌桌、角色和道具动画
│  ├─ src/audio/             统一音频模块（音效 + 语音 + 原声集）
│  ├─ src/components/        UI：选角页、设置、原声集、结算面板
│  ├─ src/store.ts           zustand store + 事件链
│  └─ public/                静态资源（模型 / 语音 / 贴图）
├─ desktop/                  Electron 主进程
├─ android/                  Capacitor 生成的 Android 工程
└─ scripts/                  构建、排查、冒烟测试脚本
```

规则引擎在本地运行。`createGame()` 创建对局，`applyCommand()` 处理行动，`project()` 按座位生成玩家视图，隐藏其他人的手牌。当前没有在线匹配或联机房间。

## 开发命令

```bash
pnpm dev                 # 开发服务器
pnpm build               # 生产构建
pnpm test                # 引擎单测
pnpm typecheck           # 类型检查
pnpm desktop             # 先启动 pnpm dev，再在另一个终端打开 Electron
```

引擎测试目前有 21 个测试文件、165 项用例。以下检查可按需运行。前两个脚本需要先启动开发服务器，默认使用 macOS 下的 Google Chrome。

```bash
node scripts/audit-all.mjs      # 全面排查：资源、六角色、完整对局、存档恢复
node scripts/audit-flow.mjs     # 流程排查：人数、设置、重开、换角色
python3 scripts/audit-scenes.py # 语音场景区分度检查
node scripts/shot-electron.mjs  # 打包后的 app 截图验证
```

## 打包安装

```bash
# macOS（输出到 release/）
pnpm dist:mac

# Windows / Linux
pnpm dist:win
pnpm dist:linux

# Android 调试包，在仓库根目录执行
pnpm build
pnpm exec cap sync android
cd android
./gradlew assembleDebug
```

Android 构建需要 JDK 和 Android SDK。每次修改前端或素材后，先重新构建并同步，再运行 Gradle。调试包输出到 `android/app/build/outputs/apk/debug/app-debug.apk`。发布包需另行配置签名。

## 音频说明

仓库已包含角色对白、酒馆旁白、环境声和对局音效。本地游玩无需语音服务密钥。可在游戏内打开原声集试听。

- `apps/web/public/vo-qwen/` 存放语音和清单。
- `apps/web/public/assets/sfx/` 存放发牌、翻牌、空枪等音效及酒馆环境声。
- `scripts/gen-vo-qwen.py` 用于重新合成基础台词。仅在需要重录时设置环境变量 `DASHSCOPE_API_KEY`。云端合成可能产生费用，`--force` 会覆盖已有录音。

```bash
python3 scripts/gen-vo-qwen.py --only mage --force
```

## 许可证

MIT
