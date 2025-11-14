const BaseEvent = require('./BaseEvent');

/**
 * 动态对象插入事件
 */
class DynamicObjectInsertEvent extends BaseEvent {
    constructor(objectId, gridX, gridY, gender, skin, appr1, appr2, appr3, appr4, apprColor, direction, pose, speed) {
        super('DynamicObjectInsert', objectId);
        this.gridX = gridX;
        this.gridY = gridY;
        this.gender = gender;
        this.skin = skin;
        this.appr1 = appr1;
        this.appr2 = appr2;
        this.appr3 = appr3;
        this.appr4 = appr4;
        this.apprColor = apprColor;
        this.direction = direction;
        this.pose = pose;
        this.speed = speed;
    }
}

module.exports = DynamicObjectInsertEvent;

