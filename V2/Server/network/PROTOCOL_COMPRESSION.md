# Delta协议压缩优化说明

## 概述

为了减少网络流量，我们将同一 objectId 的多个事件合并成一个 delta，避免重复发送 objectId。

## 协议格式

### 传统格式（单个操作）
```javascript
{
  id: 65536,
  op: 'ug',
  value: 12345
}
```

### 合并格式1：多个Update操作
```javascript
{
  id: 65536,
  ops: [
    { op: 'ug', value: 12345 },
    { op: 'ud', value: 4 },
    { op: 'us', value: 1 }
  ]
}
```

### 合并格式2：Insert + Updates
```javascript
{
  id: 65536,
  op: 'i0',
  value: [/* 21字节payload */],
  updates: [
    { op: 'ud', value: 4 },
    { op: 'us', value: 1 }
  ]
}
```

## 优化逻辑

### 服务端（DeltaProtocolBuilder）

1. **按 objectId 分组**：将所有事件按 objectId 分组
2. **去重**：对于同一 objectId 的相同类型事件（基于 `type + fieldCode`），只保留最新的（基于 `timestamp`）
3. **合并**：
   - 如果只有一个事件，使用传统格式
   - 如果有多个 Update 操作，使用合并格式1
   - 如果有 Insert + Update 操作，使用合并格式2
   - Remove 操作优先级最高，单独处理

### 客户端（DeltaProtocolParser）

1. **检测格式**：自动检测是传统格式还是合并格式
2. **解析**：将合并的 delta 拆分成多个事件
3. **向后兼容**：完全支持传统格式

## 示例

### 输入事件（服务端）
```javascript
[
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 'g', value: 12345, timestamp: 1000 },
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 'd', value: 4, timestamp: 1001 },
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 's', value: 1, timestamp: 1002 }
]
```

### 输出Delta（服务端）
```javascript
[
  {
    id: 65536,
    ops: [
      { op: 'ug', value: 12345 },
      { op: 'ud', value: 4 },
      { op: 'us', value: 1 }
    ]
  }
]
```

### 解析后事件（客户端）
```javascript
[
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 'g', value: 12345 },
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 'd', value: 4 },
  { objectId: 65536, type: 'DynamicObjectUpdate', fieldCode: 's', value: 1 }
]
```

## 流量节省

假设一个 objectId 有 3 个 Update 操作：

**优化前：**
```javascript
[
  { id: 65536, op: 'ug', value: 12345 },  // ~20 bytes
  { id: 65536, op: 'ud', value: 4 },      // ~20 bytes
  { id: 65536, op: 'us', value: 1 }       // ~20 bytes
]
// 总计：~60 bytes，其中 objectId 重复了 3 次
```

**优化后：**
```javascript
[
  {
    id: 65536,  // objectId 只出现一次
    ops: [
      { op: 'ug', value: 12345 },
      { op: 'ud', value: 4 },
      { op: 'us', value: 1 }
    ]
  }
]
// 总计：~45 bytes，节省 ~25%
```

## 注意事项

1. **去重逻辑**：相同类型的事件（`type + fieldCode`）只保留最新的（基于 `timestamp`）
2. **优先级**：Remove > Insert > Update
3. **向后兼容**：单个事件仍使用传统格式，不影响现有代码

