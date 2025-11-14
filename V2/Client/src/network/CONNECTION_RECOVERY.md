# 客户端离线恢复机制说明

## 概述

客户端实现了自动重连和恢复机制，当网络断开后恢复时，会自动重新发送心跳和状态更新，确保与服务器同步。

## 实现机制

### 1. EventHandler 类增强

#### 新增属性
- `isConnected`: 连接状态标志
- `reconnectAttempts`: 重连尝试次数
- `onReconnect`: 重连成功回调函数

#### 新增方法
- `isSocketConnected()`: 检查连接状态
- `recoverConnection()`: 恢复连接，重新发送心跳

### 2. 自动重连

EventHandler 在检测到连接断开时，会自动在 2 秒后尝试重连：

```javascript
socket.addEventListener('close', () => {
    this.isConnected = false;
    this.reconnectAttempts++;
    setTimeout(() => this._connect(), 2000);
});
```

### 3. 重连恢复

当连接恢复时，会触发 `onReconnect` 回调：

```javascript
eventHandler.onReconnect = () => {
    console.info('[Client] Connection recovered, restoring heartbeat...');
    // 恢复连接：重新发送心跳和状态
    eventHandler.recoverConnection();
    // 立即发送状态更新，确保服务器知道客户端的位置
    sendPlayerStatusUpdate();
};
```

### 4. 恢复流程

1. **检测断开**：WebSocket `close` 事件触发
2. **自动重连**：2 秒后自动尝试重连
3. **连接成功**：WebSocket `open` 事件触发
4. **触发恢复**：如果是重连（`reconnectAttempts > 0`），触发 `onReconnect` 回调
5. **恢复心跳**：调用 `recoverConnection()` 立即发送心跳
6. **同步状态**：发送当前视口状态，确保服务器知道客户端位置

## 使用示例

### 基本使用

```javascript
const eventHandler = new EventHandler(wsUrl);

// 设置重连恢复回调
eventHandler.onReconnect = () => {
    console.info('[Client] Connection recovered, restoring heartbeat...');
    eventHandler.recoverConnection();
    sendPlayerStatusUpdate(); // 立即同步状态
};
```

### 检查连接状态

```javascript
if (eventHandler.isSocketConnected()) {
    // 连接正常，可以发送数据
    eventHandler.sendPlayerStatus({...});
} else {
    // 连接断开，数据会被缓存或丢弃
    console.warn('Connection not available');
}
```

## 与服务器配合

服务端已经有离线清理机制：
- 检测客户端心跳超时
- 自动清理离线玩家
- 释放相关资源

客户端恢复机制确保：
- 重连后立即发送心跳，避免被清理
- 同步当前状态，恢复游戏体验
- 无缝恢复，用户无感知

## 注意事项

1. **心跳间隔**：确保心跳间隔小于服务端的超时时间
2. **状态同步**：重连后立即发送状态更新，确保服务器知道客户端位置
3. **错误处理**：重连失败会继续尝试，直到成功或用户关闭页面

