# 网络协议层重构总结

## 重构目标

将网络通信层和协议解析层分离，使协议更容易修改和维护。

## 重构内容

### 客户端重构

#### 1. 事件类系统 (`Client/src/network/events/`)
- `BaseEvent.js` - 基础事件类
- `DynamicObjectInsertEvent.js` - 动态对象插入事件
- `DynamicObjectUpdateEvent.js` - 动态对象更新事件
- `DynamicObjectRemoveEvent.js` - 动态对象移除事件
- `StaticObjectInsertEvent.js` - 静态对象插入事件（预留）
- `StaticObjectUpdateEvent.js` - 静态对象更新事件（预留）
- `StaticObjectRemoveEvent.js` - 静态对象移除事件（预留）
- `EffectObjectInsertEvent.js` - 特效对象插入事件（预留）
- `EffectObjectUpdateEvent.js` - 特效对象更新事件（预留）
- `EffectObjectRemoveEvent.js` - 特效对象移除事件（预留）

#### 2. 协议解析器 (`Client/src/network/`)
- `DeltaProtocolParser.js` - 解析delta协议并生成事件
- `EventDispatcher.js` - 事件分发器
- `ProtocolHandler.js` - 协议处理器（整合解析器和分发器）

#### 3. 游戏对象管理器修改
- `GameVisibleObjectManager.js` - 添加事件处理方法，支持事件驱动模式
- 保留 `apply()` 方法以保持向后兼容（已标记为废弃）

### 服务端重构

#### 1. 事件类系统 (`Server/events/`)
- `BaseEvent.js` - 基础事件类
- `DynamicObjectInsertEvent.js` - 动态对象插入事件
- `DynamicObjectUpdateEvent.js` - 动态对象更新事件
- `DynamicObjectRemoveEvent.js` - 动态对象移除事件
- `EventFactory.js` - 事件工厂，从MockWorld的characters生成事件

#### 2. 协议构建器 (`Server/network/`)
- `DeltaProtocolBuilder.js` - 将事件转换为delta协议报文

#### 3. 服务器修改
- `server.js` - 使用EventFactory和DeltaProtocolBuilder处理charactersHavingDeltas事件

## 架构流程

### 客户端流程
```
WebSocket消息 (JSON)
    ↓
EventHandler (接收并队列化)
    ↓
DeltaProtocolParser (解析delta协议)
    ↓
EventDispatcher (分发事件)
    ↓
GameVisibleObjectManager (处理事件，更新游戏对象)
```

### 服务端流程
```
MockWorld (charactersHavingDeltas事件)
    ↓
EventFactory (生成事件对象)
    ↓
DeltaProtocolBuilder (转换为delta协议)
    ↓
WebSocket发送给客户端
```

## 优势

1. **解耦合**: 协议解析/构建逻辑与游戏对象管理逻辑分离
2. **易维护**: 修改协议格式只需修改DeltaProtocolParser和DeltaProtocolBuilder
3. **易扩展**: 添加新的事件类型只需创建新的事件类并注册处理器
4. **可测试**: 事件系统便于单元测试
5. **向后兼容**: 保留原有的apply()方法

## 使用方式

### 客户端
```javascript
const ProtocolHandler = require('./network/ProtocolHandler');
const GameVisibleObjectManager = require('./systems/GameVisibleObjectManager');

const protocolHandler = new ProtocolHandler();
const manager = new GameVisibleObjectManager(camera, options);

// 注册事件监听器
protocolHandler.on('DynamicObjectInsert', manager.onDynamicObjectInsert);
protocolHandler.on('DynamicObjectUpdate', manager.onDynamicObjectUpdate);
protocolHandler.on('DynamicObjectRemove', manager.onDynamicObjectRemove);

// 处理delta
const pending = eventHandler.drain();
protocolHandler.processDeltas(pending);
```

### 服务端
服务端已自动使用新的事件系统处理charactersHavingDeltas事件。

## 文件结构

```
Client/src/network/
├── events/
│   ├── BaseEvent.js
│   ├── DynamicObjectInsertEvent.js
│   ├── DynamicObjectUpdateEvent.js
│   ├── DynamicObjectRemoveEvent.js
│   └── ... (其他事件类)
├── DeltaProtocolParser.js
├── EventDispatcher.js
├── ProtocolHandler.js
├── EventHandler.js
└── Delta.js

Server/
├── events/
│   ├── BaseEvent.js
│   ├── DynamicObjectInsertEvent.js
│   ├── DynamicObjectUpdateEvent.js
│   ├── DynamicObjectRemoveEvent.js
│   └── EventFactory.js
└── network/
    └── DeltaProtocolBuilder.js
```

## 注意事项

1. 客户端仍可使用 `manager.apply(deltaArray)` 方法，但建议迁移到事件系统
2. MockWorld的spawn()和clear()方法仍直接发送delta事件，这是可以接受的，因为它们已经是协议层
3. 所有协议相关的解析和构建逻辑都集中在DeltaProtocolParser和DeltaProtocolBuilder中

