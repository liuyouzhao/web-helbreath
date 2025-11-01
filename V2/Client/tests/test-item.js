/**
 * Item system tests
 */

async function testItem() {
    addTestInfo('Testing Item System...');
    const results = [];
    
    // Test Item creation
    try {
        const item = new Item(1, 'Health Potion', 'consumable', {
            count: 1,
            maxCount: 99,
            weight: 1
        });
        
        assertNotNull(item, 'Item should be created');
        assertEqual(item.name, 'Health Potion', 'Item name');
        assertEqual(item.count, 1, 'Item count');
        
        addTestResult('Item creation', true);
        results.push({ name: 'Item creation', passed: true });
    } catch (error) {
        addTestResult('Item creation', false, error.message);
        results.push({ name: 'Item creation', passed: false });
    }
    
    // Test Item stacking
    try {
        const item = new Item(1, 'Arrow', 'ammunition', {
            count: 10,
            maxCount: 100
        });
        
        const added = item.addToStack(50);
        assertEqual(added, 50, 'Should add 50 to stack');
        assertEqual(item.count, 60, 'Stack should be 60');
        
        const addedOver = item.addToStack(50);
        assertEqual(addedOver, 40, 'Should only add 40 (max 100)');
        assertEqual(item.count, 100, 'Stack should be capped at 100');
        
        addTestResult('Item stacking', true);
        results.push({ name: 'Item stacking', passed: true });
    } catch (error) {
        addTestResult('Item stacking', false, error.message);
        results.push({ name: 'Item stacking', passed: false });
    }
    
    // Test Inventory Manager
    try {
        const inventory = new InventoryManager(10);
        
        const item1 = new Item(1, 'Sword', 'weapon', { count: 1 });
        const result1 = inventory.addItem(item1);
        assertTrue(result1.success, 'Should add item');
        assertEqual(result1.slot, 0, 'Should be in slot 0');
        
        const item2 = new Item(2, 'Shield', 'armor', { count: 1 });
        const result2 = inventory.addItem(item2);
        assertEqual(result2.slot, 1, 'Should be in slot 1');
        
        const retrieved = inventory.getItem(0);
        assertEqual(retrieved.name, 'Sword', 'Should retrieve correct item');
        
        addTestResult('Inventory Manager', true);
        results.push({ name: 'Inventory Manager', passed: true });
    } catch (error) {
        addTestResult('Inventory Manager', false, error.message);
        results.push({ name: 'Inventory Manager', passed: false });
    }
    
    // Test Inventory moving
    try {
        const inventory = new InventoryManager(10);
        
        const item1 = new Item(1, 'Item1', 'test', { count: 1 });
        const item2 = new Item(2, 'Item2', 'test', { count: 1 });
        
        inventory.addItem(item1);
        inventory.addItem(item2);
        
        const moveResult = inventory.moveItem(0, 5);
        assertTrue(moveResult.success, 'Should move item');
        
        const movedItem = inventory.getItem(5);
        assertEqual(movedItem.name, 'Item1', 'Item should be in new slot');
        
        const oldSlot = inventory.getItem(0);
        assertEqual(oldSlot.name, 'Item2', 'Old slot should have swapped item');
        
        addTestResult('Inventory moving', true);
        results.push({ name: 'Inventory moving', passed: true });
    } catch (error) {
        addTestResult('Inventory moving', false, error.message);
        results.push({ name: 'Inventory moving', passed: false });
    }
    
    return results;
}

