# Command Code 分模型额度

DSH Web 插件：右下角悬浮额度胶囊，显示主力模型的剩余额度；点开后展开按模型剩余额度、套餐共享池和 5 小时 / 每周用量窗口。

## 安装

要求 DSH Web 0.2.x 及以上环境。`engines.dsh` 不设上限，只有遇到不兼容的接口变更时才会收紧。三种方式任选：

**方式一：离线 tgz（换电脑、内网都能用）**

```bash
npm pack                       # 得到 dsh-commandcode-models-quota-<version>.tgz
```

把 tgz 拷到目标机器，然后在 DSH 里安装：

- GUI：插件管理器 → 安装 bundle → 选择/填入 tgz 的绝对路径；
- 或命令行：`dsh plugin add /path/to/dsh-commandcode-models-quota-<version>.tgz`。

安装后重启一次 `dsh web`（Host 代码在启动时加载），再刷新页面。

**方式二：npm 发布后按包名安装**

```bash
npm publish --access public    # 先改 repository/author，登录 npm
dsh plugin add dsh-commandcode-models-quota
```

**方式三：GitHub 直装**

```bash
dsh plugin add github:GlNooBGl/dsh-commandcode-models-quota
```

卸载：插件管理器里移除，或 `dsh plugin remove dsh-commandcode-models-quota`。

## 自动修复图片能力

Command Code 的 DeepSeek 系列自带图片输入能力，但 DSH 的模型条目通常只声明了文本，导致界面直接拦截附图（提示“当前模型不支持图片”）。插件安装后会自动执行一次修复：

- 找到 profile 里的 `llm-pi-ai` 配置，定位指向 Command Code 的 provider（名称含 `commandcode` 或 baseURL 为 `api.commandcode.ai`）；
- 给该 provider 下所有 DeepSeek 模型补上 `input: ["text", "image"]`，通过 config editor 写回 profile，无需手工编辑；
- 只在 profile 自己声明了 `providers` 配置时修改，不会把继承的默认值固化进用户配置；失败只写日志，不影响额度面板；
- 重复启动幂等，已经声明过的模型会跳过。

默认不逐个探测模型，DeepSeek 属于整族开启。实际测试中 `deepseek/deepseek-v4-pro` 看不了图片，附带的图片会被服务端忽略，但不会报错；其它 DeepSeek 型号可以正常识别。想关掉自动修复，在配置行加 `enableVisionFix: false`。

## 数据来源

Host 端读取 Command Code 账号接口：

- `/alpha/billing/subscriptions`：套餐（如 `individual-goat` → GOAT）
- `/alpha/billing/credits`：共享池剩余积分与 5 小时 / 每周窗口
- `/alpha/usage/summary`：本计费周期的请求次数、输入/输出 token 和已用积分

Command Code 用「积分（credit）」计量，不是美元：GOAT 套餐的 $20 / $50 / $100 官方用量窗口在接口里是 14 / 35 / 70 积分，换算关系为 `1 积分 = $10/7 ≈ $1.43 用量`。面板以积分为主单位显示共享池和窗口；积分换算成美元取决于模型（等于该模型的月额度：DeepSeek V4.1 Flash 70 积分 ≈ $100，GLM-5.2 ≈ $70），悬停「积分」可看到说明，悬停峰/谷时标签可看到计价时段。共享池标题旁显示当前计费周期的起止日期。窗口重置时间统一用 24 小时制：当天重置显示「今天 HH:MM」，隔天显示「明天 HH:MM」，更远的（例如每周窗口）显示「MM-DD HH:MM」。

Command Code 没有按模型的用量接口。插件使用官方文档公布的各模型月额度（GOAT 套餐见 `models.js`），按 `剩余池 × 模型月额度 / 套餐月额度` 折算每个模型的剩余金额，并在面板里标注“仅供估算”。例如 GOAT 共享池剩余 69.07 / 70、DeepSeek V4.1 Flash 月额度 $100 时，显示剩余约 $98.67。

## 使用

- 胶囊默认位于右下角、显示主力模型。点击展开/收起。
- 胶囊可拖动，松手后位置保存在浏览器 localStorage；面板右上角的 ⌖ 按钮把位置重置回右下角。拖动不会误触展开。
- 共享池卡片同时显示本月请求次数、输入/输出 token 总量（来自 `/alpha/usage/summary`）。该接口只有账户总量，没有按模型的细分，也不支持历史周期：`since` 参数只会被回显到 `periodStart`，统计值仍是当前周期。
- 面板布局：标题栏（版本号可点击跳转 GitHub 仓库）、主力模型、月共享池、用量窗口、「按模型剩余」标题行、底部说明和「悬浮窗配色」在正常窗口下固定显示；只有模型行本身滚动（「显示全部模型」按钮固定在列表下方）。
- 窗口高度 ≤780px 时改为整块面板滚动：标题栏吸顶，其余内容一起上下滚动，避免小屏上内容被裁掉；≤620px 时进一步压缩内边距和字号。模型默认只显示 3 行，每行含剩余额度和价格；点「显示全部模型」展开，每次重新打开面板都会恢复折叠。
- 面板底部有「悬浮窗配色」切换：自动 / 浅色 / 深色。默认「自动」跟随 DSH 主题；手动选浅色或深色只改变本插件的外观（不改整站主题），选择会保存在 localStorage。
- 面板内“主力模型”下拉可切换胶囊显示的模型，选择保存在浏览器 localStorage。
- “按模型剩余”默认显示 6 个模型，可展开全部。
- 面板右上角的 ⟳ 强制刷新；数据默认缓存 45 秒，页面可见时每分钟自动刷新一次。

## 配置

在 `cordis.patch.yml` 的 `commandcode-models-quota` 行里修改：

| 键 | 说明 |
| --- | --- |
| `planOverride` | 订阅识别错误时强制指定套餐 id |
| `primaryModel` | 胶囊默认主力模型 id |
| `modelAllowances` | 按模型覆盖/补充月额度（USD），如 `deepseek/deepseek-v4.1-flash: 120` |
| `cacheMs` / `timeoutMs` | 报告缓存与请求超时 |

API key 解析顺序：插件 `apiKey` 配置 → DSH 凭据库（`COMMAND_CODE_API_KEY` 等）→ 环境变量 → `~/.commandcode/auth.json` → `~/.dsh/.credentials.yaml`。key 只留在 Host 端，不会发送到浏览器。

## 模型价目与峰谷

面板里的每个模型、以及主力模型卡片，都会显示 Command Code 公布的单 token 价目（USD / 1M tokens）：输入 / 输出 / 缓存读取。价目随 `report.models[].price` 一起返回，来源是官方套餐文档，Go / GOAT / Pro 三个套餐同价。

DeepSeek 系列按峰谷计价（文档里展示的是谷时价，峰时翻倍）：

- 谷时：周一至周五 01–04、06–10 UTC 之外的全部时段，以及整个周末；
- 峰时：周一至周五 01–04 与 06–10 UTC（每天 7 小时），按 2 倍计。

面板会在主力模型卡片和带峰谷价的模型行上显示“峰时 / 谷时”标签，并按当前时段取价；鼠标悬停可看到另一时段的价格。没有峰谷价的模型只显示单一价目。注意这是 API 单价，不是已产生的费用；分模型已用金额仍按上面的折算规则估算。

## 已知限制

- 分模型数字为折算估算，不是 Command Code 的按模型账单。
- 只有 GOAT 套餐内置了完整模型额度表；其他套餐会隐藏分模型列表，只显示共享池与窗口，除非用 `modelAllowances` 自行补充。
- 胶囊默认定位在右下角（`bottom: 200px`，与已有的 Command Code 额度胶囊（`bottom: 110px`）保持距离），拖动后的偏移会被限制在视口内；默认基准位置可改 `client.js` 中的 `.ccm-root` 样式。
