<div align="center">

# 🎨 DSH Custom Theme

**让你的 DeepSeek Harness 焕发全新色彩与现代交互体验**

自由定制 CSS 主题 · 多分区壁纸工作台 · 星空粒子推理滑条 · 正文行距 · 思考状态动效

[![npm version](https://img.shields.io/npm/v/dsh-custom-theme.svg?style=flat-square)](https://www.npmjs.com/package/dsh-custom-theme)
[![license](https://img.shields.io/npm/l/dsh-custom-theme.svg?style=flat-square)](https://github.com/Sparrived/dsh-custom-theme/blob/main/LICENSE)
[![DSH Compatibility](https://img.shields.io/badge/DSH-0.2.1+-blue.svg?style=flat-square)](https://github.com/deepseek-ai/dsh)
[![Tests](https://img.shields.io/badge/tests-node%20--test-brightgreen.svg?style=flat-square)](#-质量与测试)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](https://github.com/Sparrived/dsh-custom-theme/pulls)

[English](README.en.md) | **简体中文**

</div>

---

## 🌟 核心特性一览

DeepSeek Harness 原生仅提供亮色、暗色与跟随系统三种预设，缺乏供用户自由扩展外观与深层交互的接口。**dsh-custom-theme** 为 DSH Web GUI 与 Desktop 桌面端带来了全方位的界面个性化与体验增强能力：

- 🎨 **用户专属 CSS 主题目录**：直接将 `.css` 放入主题目录即可生效，支持实时扫描与热加载，内置 **Atom One Dark**、**Monokai Pro**、**Gov**、**Claude** 与 **Prism** 预设。
- 🖼️ **多分区壁纸工作台**：独创窗口 6 大独立区域（整体、标题栏、侧边栏、会话区、对话框、工具面板）分层壁纸设定，支持独立覆盖、对齐、透明度与背景虚化。
- 🌌 **多主题·推理等级滑条**：移植并升级物理流光滑条，内置 **Codex 星空星轨**、**DeepSeek 深海游鲸**、**Gemini 四色点阵**、**Claude 陶土星芒** 与 **MiniMax 渐变声波** 五套主题，拖拽顺滑、能量澎湃。
- ✍️ **正文行距微调**：在「设置 → 主题与背景 → 排版」微调会话正文行距；字体和字号在官方「通用设置」调整。
- 🏷️ **界面定制与自定义 CSS**：侧边栏品牌（文字、图标）与欢迎标题（标题、徽章、图标）可整体替换，并附三个原样注入的 CSS 编辑框与稳定的 `data-dct-*` 钩子。
- 💬 **思考状态文案与光效**：支持自定义模型思考时的文字并实现多词轮播；内置官方扫光、哑光流光、七彩炫光、静态及隐藏等多种光效。
- 🧠 **第三方模型推理档位自动补全**：自动为未声明推理档位的第三方模型注入 `off / low / high / max` 档位配置，附带字节级安全备份与回滚机制。
- 🔥 **开始页用量热力图**：在欢迎语与输入框之间用一张卡片展示最近 26 周的本地会话用量，上半部分是六个统计格（含缓存命中率），下半部分是带月份、星期与深浅图例的 26 周热力图；支持全部 / 30 天 / 7 天统计与独立开关。
- ⚡ **推理速度**：给指定 OpenAI / Codex 路由设置请求偏好；在模型菜单中点击闪电临时切换，不改变推理等级。

---

## 📸 功能图解与视觉体验

### 1. 现代化设置面板与主题切换

在「设置 → 主题与背景」中，提供了一站式的现代化卡片配置面板。你可以自由切换官方主题或自定义主题，并支持明暗模式联动切换。

<div align="center">
  <img src="docs/images/card-themes.png" alt="主题与行距设置" width="760" />
</div>

#### Prism：不只是换色

在「设置 → 主题与背景」里选择一套；每套都跟随 DSH 的明暗偏好。

| 预设 | 浅色 | 深色 |
| --- | --- | --- |
| [`prism`](themes/prism.css) | 雾紫白 | 蓝紫墨底 |
| [`prism-obsidian`](themes/prism-obsidian.css) | 冷晶蓝 | 黑曜蓝灰 |
| [`prism-alabaster`](themes/prism-alabaster.css) | 暖白纸面 | 暖炭棕 |

在「主题色」一行里，可以选一组预设，或点色条末尾的色轮直接挑任意颜色（挑到的颜色会染在色轮上）：它只替换主题的动作色（按钮、链接、焦点环），画布和文字层级仍由主题决定。挑的颜色太浅时会被自动压暗到还能看清，深色模式则相反。选「跟随主题」即回到主题自带的颜色。

#### 输入框上的像素小伙伴

![输入框上的像素小伙伴](docs/images/prism-pet.png)

一只 16×16 的像素小猫站在输入框的上沿：空闲时轻轻呼吸、隔几秒眨一次眼，点进输入框就坐起来、晃得更快。新会话页面若开着热力图，它会先在热力图右上角待着，页面落定后跳到输入框上沿。颜色跟着当前主题走，光标移到别处不会挡住任何控件（完全不接收指针事件）。「创意组件」页签里可以开关它，也能用滑块调整它站在输入框上沿的左右位置（默认靠右）。

三套共用输入框焦点、侧栏选中标记、按钮按压、模型菜单与设置页签淡入；顶部栏、侧栏和输入框里的按钮、菜单项使用同一套圆角与按压回馈，实心发送按钮另带内嵌高光和投影。开启「减少动态效果」后不播放这些动画，状态本身仍可见。设置页签可用方向键切换；使用插件自己的备用页签时，也可以用 Home / End 跳到首尾。选回「跟随官方主题」即可恢复。

点进输入框或用 Tab 进入时，一圈主题色描边会从顶部中点向两侧同时生长、在底部合拢；离开焦点时从顶部沿两侧收拢，在底部消失。可在「主题与背景 → 主题与色彩」关闭动态描边（默认开启，不影响静态焦点提示），或将收回前的等待设为 0.0–1.0 秒（默认 0.3 秒）。在输入框内部移动焦点不会重播。用键盘聚焦设置控件或会话行时，其焦点描边也会短暂亮一下。

普通运行不加额外动效；等待审批、回答问题或审阅方案时，原生卡片表头会扫过一道约 1.4 秒的琥珀色亮带，只播一次，之后保留静态描边。本轮失败只留红色短边，不让历史失败反复闪动。

如果已装的插件还未内置这些主题，可把上表对应的 CSS 放入[主题目录](#主题存放路径)，在设置里点击「刷新」后选择。配色层级和组件反馈参考 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)，样式为 DSH 独立实现。

#### 经典内置主题效果预览

<table>
  <tr>
    <td align="center" width="50%">
      <b>Atom One Dark</b><br />
      <img src="docs/images/chat-one-dark.png" alt="Atom One Dark" />
    </td>
    <td align="center" width="50%">
      <b>Monokai Pro</b><br />
      <img src="docs/images/chat-monokai-pro.png" alt="Monokai Pro" />
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <b>Gov 终端风格</b><br />
      <img src="docs/images/chat-gov.png" alt="Gov" width="80%" />
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Claude · 浅色</b><br />
      <img src="docs/images/chat-claude-light.png" alt="Claude 浅色" />
    </td>
    <td align="center" width="50%">
      <b>Claude · 深色</b><br />
      <img src="docs/images/chat-claude-dark.png" alt="Claude 深色" />
    </td>
  </tr>
</table>

---

### 2. 多分区壁纸与背景工作台

插件将 DSH 界面解构为 6 个独立的视觉层级，你可以为整个窗口铺满全景壁纸，也可以为会话区、侧边栏或对话框单独指定壁纸与磨砂玻璃质感。

<div align="center">
  <img src="docs/images/card-backgrounds.png" alt="多分区壁纸工作台" width="760" />
  <p><i>支持在交互式窗口线框图中直观选择分区并配置背景图、透明度（0%~100%）与高斯模糊（0px~20px）</i></p>
</div>

#### 多分区实际渲染效果

除顶部窗口栏外，所有背景图均通过独立的 `::before` 伪元素合成，完全脱离 DOM 内容流，**绝不影响正文阅读对比度，也绝不引发滚动重绘卡顿**。窗口栏是唯一的例外：它直接画在元素自身的背景层上，不创建层叠上下文，因此 DSH 挂载在该处的弹层（例如后台任务下拉框）始终浮在正文之上：

<div align="center">
  <img src="docs/images/shot-bg-zones.png" alt="多分区实机效果" width="820" />
</div>

---

### 3. 星空与深海 · 推理强度物理滑条

在输入框的模型切换菜单中，原生的静态列表被替换为极具质感的交互滑条。

<div align="center">
  <img src="docs/images/reasoning-slider-showcase.png" alt="模型菜单推理滑条" width="820" />
</div>

<div align="center">
  <img src="docs/images/reasoning-slider-closeup.png" alt="星空粒子滑条特写" width="360" />
  <p><i>Codex 星空：包含 22 个相位独立解耦的星轨粒子、动态星云渐变与能量辉光</i></p>
</div>

<div align="center">
  <img src="docs/images/reasoning-slider-minimax.png" alt="MiniMax 声波滑条的四档与明暗配色" width="820" />
  <p><i>MiniMax 声波：声纹从左端的低语渐强到右端的满音量，滑块是播放头；高档位时声纹外泛起品牌冷色的光晕（紫→青），像素火星随之升起，旋钮的渐变环随档位点亮</i></p>
</div>

- **五套主题风格**：可在设置中自由切换「Codex 星空」「DeepSeek 深海」「Gemini 四色点阵」「Claude 陶土星芒」或「MiniMax 声波」。
- **丝滑控制**：支持指针平滑拖拽与直接点击档位吸附；支持键盘方向键步进、`Home`/`End` 快速跳转。
- **自动适配**：原生支持 `off`、`low`、`high`、`max` 四档，无缝同步至底层模型 API 调用。

#### 推理速度 · 独立于推理等级

1. 在「插件」中开启主题的 **推理速度** 行，再进 **设置 → 主题与背景 → 创意组件 → 推理速度**。初始白名单为空，默认不改变任何请求。
2. 从 DSH 目录选择供应商，再明确选择一个模型或「全部兼容模型」，点 **添加**。同一网关代理多类模型时，建议只选目标 Codex 模型。设置默认档位和各行覆盖，点 **保存**；下一次请求生效。
3. 打开模型菜单，点击「推理等级」左侧的闪电，直接循环 **标准（空心）→ 快速（实心）→ 极速（双闪电）→ 标准**。菜单保持打开，切回配置档位时自动取消会话覆盖。没有主题滑条时，点击独立的「推理速度」行也能切换。

快速和极速会让闪电与滑块同步发光，并分别以原节奏的 1.5 倍、2 倍播放推理条的环境动画（如 MiniMax 声纹）。这只是动效倍率，不代表模型实际速度或额度倍率。开启系统「减少动态效果」时不额外加速，仍可通过图标区分档位。

| 档位 | 最终 JSON 根字段 | 说明 |
| --- | --- | --- |
| 标准（初始档） | 删除 `service_tier` | 不主动请求高速服务；旧配置的 `default` 也按标准处理 |
| 快速 | `"service_tier": "priority"` | 可能消耗更多额度 |
| 极速（实验性） | `"service_tier": "ultrafast"` | 仅部分 Codex 服务支持，可能被拒绝或消耗更多额度 |

只在白名单内按 **当前会话 > 具体模型 > 供应商 > 白名单默认档位** 取值。「继承」继续查下一层；临时选择随活跃会话，在该会话的其他白名单路由也适用，释放会话、卸载该行或重启宿主即清除。**显示的是请求偏好**，AMKR 账号策略可能覆盖，实际档位由上游决定。插件不参与账号选择或计费，不改模型、思考强度、提示词或请求头。

在 DSH `0.3.0-rc.4`、pi-ai `1.9.0` 上验证了 `openai-responses`、`openai-completions`、原生 `openai-codex-responses`（含 WebSocket）。仅处理标记为 Agent Loop 的推理请求。请求体适配依赖该版内部接口，遇到不兼容时保留原请求并提示。

**从 DEP 迁移**：请同时更新 `dsh-extra-prompt` 和本主题，避免旧版 DEP 和新版主题重复声明同一行。保留原 `extra-service-tier` 配置标识，已有白名单、默认值和开关无需手工复制。速度功能不依赖 DEP；音频直传仍由 DEP 提供。

---

### 4. 运行状态文案与扫光特效

模型在进行深度思考（Thinking）或工具调用（Tool Use）时，状态栏文案不再一成不变。

<div align="center">
  <img src="docs/images/card-working.png" alt="运行状态文案与特效设置" width="760" />
</div>

- **文案轮播**：一行一条，按指定间隔（1.2s ~ 4s）自动循环播放你喜欢的俏皮话（如「大肥鱼吃饭中」、「星际漫游中」、「灵感捕获中」）。
- **模型自述**：默认把模型此刻正在做的事放到这一行——从它正在流式输出的推理尾部取一条英文现在进行时从句（如「Checking the composer row」），
  推理是中文、已经开始写正文或本轮已结束时自动回到轮播文案；「文案来源」一行可在两种来源之间切换。
- **多种光效模式**：

| 光效名称 | 视觉呈现 | 特点说明 |
| :--- | :--- | :--- |
| **跟随官方** | 官方蓝白色单道扫光 | 保持 DSH 默认的简洁扫光 |
| **哑光流光** | 保持字色，扫光带染色 | <img src="docs/images/shot-work-shimmer-matte.png" height="28" /> 高级微质感 |
| **七彩流光** | 扫光带呈现全彩光谱流动 | <img src="docs/images/shot-work-shimmer-rainbow.png" height="28" /> 绚丽醒目 |
| **静态显示** | 纯色常亮，关闭扫光动画 | 静音低扰模式，节省渲染开销 |
| **完全隐藏** | 界面高度折叠不占位 | 保留屏幕阅读器（a11y）朗读，界面极度清爽 |

---

### 5. 界面定制：侧边栏品牌与欢迎标题

设置页新增「🏷️ 界面定制」卡片：侧边栏左上角的品牌区块与欢迎页标题都能换成你自己的，不需要改动 shell 源码。

| 区域 | 可定制项 | 留空时 |
| :--- | :--- | :--- |
| **侧边栏品牌** | 品牌文字（替代官方 `deepseek HARNESS` 字标） | 官方字标 |
| | 品牌图标地址（http/https 或 `data:` 图片） | 官方鲸鱼图标 |
| **欢迎标题** | 标题文字（替代「探索未至之境」） | 官方标题 |
| | 徽章文字（替代「预览版」） | 官方徽章 |
| | 图标地址（替代会游动的鲸鱼） | 官方游动鲸鱼 |
| **自定义 CSS** | 侧边栏品牌 / 欢迎标题 / 全局，三个编辑框 | 不注入任何规则 |

- 所有输入**即时生效**，无需重启；清空任意一项即回到官方外观（想隐藏某一处，写 `display: none` 即可）。
- 三个 CSS 编辑框**原样注入**，按「品牌 → 标题 → 全局」的顺序写进插件自己的 `<style>`：只改一处就写它的钩子，想改整个界面就写在全局框里。
- 插件按 shell 的 class 名后缀定位这两处（品牌区块用 `_brandIdentity`，欢迎标题行由其中的「预览版」徽章向上找到），再以稳定的属性标记它们，因此 shell 重建 class 哈希也不会让你的样式失效：

| 钩子 | 指向 |
| :--- | :--- |
| `[data-dct-brand]` | 侧边栏品牌区块（图标 + 字标） |
| `[data-dct-hero]` | 欢迎标题行（标题 + 徽章） |
| `[data-dct-hero-badge]` | 标题右侧的「预览版」徽章 |
| `[data-dct-brand-mark]`、`[data-dct-brand-name]` | 你替换后的品牌图标与品牌文字 |
| `[data-dct-hero-mark]` | 你替换后的欢迎页图标 |

例如隐藏徽章、把品牌文字改成渐变字，写在对应的框里即可：

```css
[data-dct-hero-badge] { display: none; }

[data-dct-brand] [data-dct-brand-name] {
  background: linear-gradient(90deg, #4f8cff, #a06bff);
  background-clip: text;
  color: transparent;
}
```

这些钩子在你自己的主题 CSS（`themes/*.css`）里同样可用。

---

### 6. 开始页用量热力图

在欢迎语与输入框之间增加一张独立的「使用概览」卡片，所有内容排在同一张卡片里，不分页：上半部分是会话数、Token 总量（附日均）、活跃天数、缓存命中率、高峰时段与最常用模型六个统计格，下半部分是带月份、星期和深浅图例的 26 周热力图。统计范围可切换「全部 / 30 天 / 7 天」，影响统计、趋势和模型排行，热力图始终保留 26 周窗口；所有数据都从壳的本地会话列表投影读取，不新增网络请求，也不扫描会话日志。卡片排在欢迎语之后、工作区 / 模式行之前。

<div align="center">
  <img src="docs/images/card-heatmap.png" alt="开始页用量热力图" width="560" />
</div>

「设置 → 主题与背景 → 热力图」可以单独关闭这张卡片；关闭后它不会占用输入框上方的空间。功能本身仍由「插件」页的 `custom-theme-heatmap` 行控制。

---

### 7. 更多深度体验增强

| 功能模块 | 说明 |
| :--- | :--- |
| **✍️ 正文行距** | 在官方字号对应的行高上叠加间距。正文字体、代码字体及其回退列表在 DSH「通用设置 → 字号大小 → 更多字体设置」调整。 |
| **🧠 推理档位自动补全** | 一键为未在配置文件中显式声明档位的第三方模型（如 Gemini、自定义网关）赋予推理强度调节能力。 |
| **🔥 开始页用量热力图** | 把本机会话列表的 Token 用量画成 26 周热力图，附概览、近期趋势与模型排行，支持全部 / 30 天 / 7 天范围，可单独关闭。 |
| **🔄 在线一键升级** | 自动静默检测 npm 镜像源新版本，设置页直接展示更新通知与升级按钮。 |

---

## 📦 安装与配置

### 前置要求

- **DeepSeek Harness** `0.2.1` 或更高版本。
- 适用于 **Desktop 桌面端** 以及通过浏览器访问的 **Web GUI** 模式。

### 方式一：通过 DSH 插件管理器安装（推荐）

1. 打开 DSH 界面，点击左侧导航栏的 **「插件」**。
2. 搜索 `dsh-custom-theme` 并点击安装。
3. 重启一次 DSH 即可在「设置」中看到 **「主题与背景」** 页面。

### 方式二：手动配置 (`cordis.patch.yml`)

1. 在你的 DSH 配置目录下的 `package.json` 中添加依赖：
   ```bash
   pnpm add dsh-custom-theme
   ```

2. 在对应的 `cordis.patch.yml` 中声明插件加载：
   ```yaml
   dsh-custom-theme:
     themesDir: ~/.dsh/themes
     backgroundsDir: ~/.dsh/backgrounds
   ```

3. 重启 DSH Desktop 或 `dsh web`。

---

## 🎨 编写你的专属 CSS 主题

向 DSH 添加自定义主题非常简单：**只需往主题目录放入一个 `.css` 文件！**

### 主题存放路径

- **Windows**: `C:\Users\<用户名>\.dsh\themes\<主题名>.css`
- **macOS / Linux**: `~/.dsh/themes/<主题名>.css`

### 主题 CSS 编写规范

只需覆盖根层级的 `--dsw-alias-*` 自定义变量。插件会自动读取调色板并注入底层运行时，同时自动为代码块生成匹配的 Shiki 高亮配色：

```css
/* ~/.dsh/themes/nord-aurora.css */

/* 1. 亮色 / 默认配色 */
:root {
  --dsw-alias-bg-base: #eceff4;
  --dsw-alias-bg-subtle: #e5e9f0;
  --dsw-alias-brand-primary: #5e81ac;
  --dsw-alias-label-primary: #2e3440;
  --dsw-alias-label-secondary: #4c566a;
  --dsw-alias-border-base: #d8dee9;
}

/* 2. 深色配色（当用户切换到深色模式时生效） */
[data-theme="dark"] {
  --dsw-alias-bg-base: #2e3440;
  --dsw-alias-bg-subtle: #3b4252;
  --dsw-alias-brand-primary: #88c0d0;
  --dsw-alias-label-primary: #eceff4;
  --dsw-alias-label-secondary: #d8dee9;
  --dsw-alias-border-base: #434c5e;
}
```

放好文件后，打开 DSH 设置里的「主题与背景」，点击 **「重新扫描」**，你的新主题就会出现在下拉列表中！

<details>
<summary><b>🔍 查看常用 CSS 变量参考清单</b></summary>

| 变量名 | 用途说明 |
| :--- | :--- |
| `--dsw-alias-bg-base` | 核心主背景色（底色） |
| `--dsw-alias-bg-subtle` | 次级背景色（卡片、侧边栏、输入框底色） |
| `--dsw-alias-brand-primary` | 品牌主强调色（按钮、激活态、焦点框） |
| `--dsw-alias-brand-hover` | 品牌强调色悬浮态 |
| `--dsw-alias-label-primary` | 正文一级主要文字颜色 |
| `--dsw-alias-label-secondary` | 次级文字颜色（提示语、说明文本） |
| `--dsw-alias-border-base` | 常用边框与分隔线颜色 |
| `--dsw-alias-label-deep-diving` | 运行状态提示文字颜色（如「深度求索中」） |
| `--dsw-alias-label-shimmer` | 思考状态扫光带颜色 |

</details>

---

## 🖱️ 桌面托盘（运行时补丁）

插件可在**每次桌面端启动后**把托盘行为注入正在运行的主进程：左键主题会话面板、右键原生菜单、双击打开应用，提供“未读 / 最近 / 更多”、新会话、打开和退出。纯内存补丁：不修改安装文件、不改启动参数、不改 Electron fuses、不提权，随进程消失；关闭开关立即在内存里还原官方托盘。

需要官方 Desktop（Host 是主进程的子进程）。注入瞬间会在本机回环地址短暂开启调试端口，注入完成立刻关闭；不接受这一秒窗口请保持关闭。独立错误标记和任意旧 CSS 未迁移，未读遵循官方内存状态。详见[工作方式、安全边界与真机验证](<docs/desktop-tray.md>)。

---

## 🏛️ 架构设计

`dsh-custom-theme` 采用优雅的双端分层架构，保持极度轻量与高内聚：

```
dsh-custom-theme/
├── src/
│   ├── index.mjs                # 宿主端入口：挂载 Cordis 行，服务 /dsh-custom-theme/* 路由
│   ├── host/                    # 宿主端功能实现（文件持久化、安全校验、Patch 热修补、更新检测）
│   ├── themes.mjs               # 纯主题规则（ID白名单、防目录逃逸、图片嗅探）
│   ├── effort-levels.mjs        # 针对 cordis.patch.yml 的精准 AST/文本修补
│   ├── update.mjs               # npm Registry 客户端与更新缓存
│   ├── service-tier/            # 独立速度行、配置、会话偏好与认证接口
│   └── client/                  # 浏览器前端模块源码，含 speed/ 设置与模型菜单
├── lib/
│   └── client.js                # 前端打包产物：零外部依赖的单文件模块（动态注入 Web GUI）
├── themes/                      # 内置种子主题（One Dark、Monokai Pro、Gov、Claude、Prism 系列）
└── test/                        # 完备的单元测试与基于真实 Chromium 的 CDP 无头浏览器端到端测试
```

- **双端严格隔离**：宿主使用 Node.js 内置模块，独立速度行另用 DSH 提供的 `dsh-llm` 和 `schemastery`；前端由 `window.__ModuleLoader__` 懒加载，使用内置 React 渲染。
- **对 shell 只做加法**：界面定制占用 shell 自己声明的品牌插槽（以更低优先级覆盖官方占用者）并复用它的语言查表，既不复制官方图标，也不改写它的组件。
- **渲染零损耗**：壁纸采用独立层级隔离与 `requestAnimationFrame` 批量节流，会话流式打字与大量代码块渲染时帧率稳固。

---

## 🧪 质量与测试

在 DSH 终端运行 `node --test test/service-tier.test.mjs` 可复验本地 HTTP / WebSocket 最终请求体。若要联测 DEP 音频，设置 `DEP_TEST_ROOT` 指向 DEP 工作区再运行。测试使用临时目录和虚构认证，不加载真实 Profile；普通终端没有 `DSH_INSTALL_DIR` 时跳过该集成测试。

```bash
# 运行全部单元测试与架构完整性校验
pnpm test

# 运行无头浏览器交互与视觉呈现冒烟测试
pnpm run test:browser

# 验证运行状态流光渲染质量
pnpm run test:effects
```

---

## 📄 开源许可

本项目遵循 [MIT License](LICENSE) 开源协议。

两处实现移植自 [dsh-claude-style](https://github.com/Nwflower/dsh-claude-style)（MIT，© Nwflower）：推理从句的读法（`src/client/working/phrase.cjs`）与样式表按排名挂载的思路（`src/client/shared/sheets.cjs`）。

欢迎提交 [Issue](https://github.com/Sparrived/dsh-custom-theme/issues) 反馈建议或发起 [Pull Request](https://github.com/Sparrived/dsh-custom-theme/pulls) 贡献主题！
