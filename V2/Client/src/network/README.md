# 网络协议处理系统

## 概述

本系统将网络通信层和协议解析层分离，使协议更容易修改和维护。

## 架构

```
EventHandler (接收WebSocket消息)
    ↓
DeltaProtocolParser (解析delta协议为事件)
    ↓
EventDispatcher (分发事件)
    ↓
GameVisibleObjectManager (处理事件，更新游戏对象)
```

## 使用示例

### 基本使用

```javascript
const ProtocolHandler = require('./network/ProtocolHandler');
const GameVisibleObjectManager = require('./systems/GameVisibleObjectManager');

// 创建协议处理器
const protocolHandler = new ProtocolHandler();

// 创建游戏对象管理器
const manager = new GameVisibleObjectManager(camera, options);

// 注册事件监听器
protocolHandler.on('DynamicObjectInsert', manager.onDynamicObjectInsert);
protocolHandler.on('DynamicObjectUpdate', manager.onDynamicObjectUpdate);
protocolHandler.on('DynamicObjectRemove', manager.onDynamicObjectRemove);

// 在游戏循环中处理delta
const pending = eventHandler.drain();
if (pending.length > 0) {
    protocolHandler.processDeltas(pending);
}
```

### 自定义事件处理

```javascript
// 注册自定义事件处理器
protocolHandler.on('DynamicObjectUpdate', (event) => {
    console.log(`Object ${event.objectId} updated field ${event.fieldCode} to ${event.value}`);
    // 调用GameVisibleObjectManager的处理方法
    manager.onDynamicObjectUpdate(event);
});
```

## 事件类型

### DynamicObjectInsertEvent
- 类型: `'DynamicObjectInsert'`
- 属性:
  - `objectId`: 对象ID
  - `payload`: 21字节的原始payload

### DynamicObjectUpdateEvent
- 类型: `'DynamicObjectUpdate'`
- 属性:
  - `objectId`: 对象ID
  - `fieldCode`: 字段代码 ('g', 'd', 's', 'p', '1', '2', '3', '4', 'c')
  - `value`: 字段值

### DynamicObjectRemoveEvent
- 类型: `'DynamicObjectRemove'`
- 属性:
  - `objectId`: 对象ID

## 向后兼容

`GameVisibleObjectManager.apply(deltaArray)` 方法仍然可用，但已标记为废弃。建议使用新的事件系统。

