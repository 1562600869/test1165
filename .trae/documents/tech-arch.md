## 1. 架构设计

```mermaid
flowchart LR
    subgraph 前端
        A["index.html"] --> B["style.css"]
        A --> C["game.js"]
        A --> D["ui.js"]
        C --> D
    end
    subgraph 本地存储
        E["localStorage"]
    end
    C --> E
```

## 2. 技术说明
- 前端：纯原生 HTML5 + CSS3 + JavaScript（ES6+），无任何第三方库
- 构建工具：无，直接用浏览器打开 index.html 即可运行
- 后端：无
- 数据持久化：localStorage 存储历史最少步数

## 3. 文件结构

| 文件 | 职责 |
|------|------|
| index.html | 页面结构，引入 CSS 和 JS |
| style.css | 全局样式、布局、动画、响应式 |
| game.js | 游戏核心逻辑：格子状态、翻转规则、可解性验证、计时、localStorage |
| ui.js | Canvas 渲染、点击检测、动画效果、胜利弹窗 |

## 4. 核心算法

### 4.1 可解局面生成
采用「反向生成法」确保局面可解：
1. 初始化全亮状态（所有格子为亮）
2. 随机选择若干格子执行翻转操作（与玩家点击效果相同）
3. 由于每次翻转都是可逆的，从全亮状态出发的所有局面都必然可解
4. 随机翻转 5~10 次以保证局面有足够的复杂性

### 4.2 翻转逻辑
点击 (row, col) 时翻转以下位置的格子：
- (row, col) 自身
- (row-1, col) 上方（若存在）
- (row+1, col) 下方（若存在）
- (row, col-1) 左方（若存在）
- (row, col+1) 右方（若存在）

### 4.3 胜利判定
遍历所有格子，若全部为亮态则胜利

### 4.4 localStorage 存储
- 键名：`lightup_best_steps`
- 值：历史最少步数（整数）
- 每次胜利时比较并更新

## 5. 数据模型

```javascript
gameState = {
  grid: boolean[6][6],   // true=亮, false=暗
  steps: number,          // 当前步数
  startTime: number|null, // 首次点击时间戳
  timerInterval: number|null,
  isWon: boolean
}
```
