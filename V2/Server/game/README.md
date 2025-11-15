# 游戏逻辑模块

## 概述

这个模块包含了游戏的核心逻辑，包括Player和Character类，以及操作处理系统。

## 文件结构

- `Player.js` - 玩家类，管理玩家的camera和characters列表
- `Character.js` - 角色类，表示游戏中的角色（玩家或NPC）
- `OperationHandler.js` - 操作处理器，处理客户端发送的操作（mp/mr）

## 操作协议

客户端可以通过WebSocket发送二进制操作消息：

### 鼠标按下 (mp)
```
2 bytes: "op" (操作标签)
2 bytes: "mp" (操作类型)
4 bytes: grid_x (目标格子X坐标，little-endian)
4 bytes: grid_y (目标格子Y坐标，little-endian)
```

### 鼠标释放 (mr)
```
2 bytes: "op" (操作标签)
2 bytes: "mr" (操作类型)
```

## 操作逻辑

### 鼠标按下 (mp)
1. 检查目标格子是否有其他角色
2. 如果有角色且距离足够近（|dx|, |dy| <= 1）：
   - 如果角色是peaceful状态：设置为peaceful attack pose (4)
   - 如果角色是combat状态：设置为combat attack pose (104)
3. 如果没有角色或距离太远：移动到目标格子

### 鼠标释放 (mr)
1. 根据角色的peaceful状态更新pose：
   - Peaceful: peaceful idle (0)
   - Combat: combat idle (100)
2. 停止移动（speed = 0）

## 使用示例

```javascript
const OperationHandler = require('./game/OperationHandler');
const operationHandler = new OperationHandler(world, playerManager);

// 在WebSocket消息处理中
ws.on('message', (msg) => {
    if (Buffer.isBuffer(msg)) {
        const operation = operationHandler.parseOperation(msg, playerId);
        if (operation) {
            if (operation.type === 'mp') {
                operationHandler.handleMousePressed(playerId, operation.gridX, operation.gridY);
            } else if (operation.type === 'mr') {
                operationHandler.handleMouseReleased(playerId);
            }
        }
    }
});
```



