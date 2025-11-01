/**
 * Magic system tests
 */

async function testMagic() {
    addTestInfo('Testing Magic System...');
    const results = [];
    
    // Test Magic creation
    try {
        const magic = new Magic(1, 'Fireball', 'offensive', {
            manaCost: 20,
            damage: 50,
            range: 5
        });
        
        assertNotNull(magic, 'Magic should be created');
        assertEqual(magic.name, 'Fireball', 'Magic name');
        assertEqual(magic.manaCost, 20, 'Magic mana cost');
        assertEqual(magic.damage, 50, 'Magic damage');
        
        addTestResult('Magic creation', true);
        results.push({ name: 'Magic creation', passed: true });
    } catch (error) {
        addTestResult('Magic creation', false, error.message);
        results.push({ name: 'Magic creation', passed: false });
    }
    
    // Test Magic casting
    try {
        const magic = new Magic(1, 'Fireball', 'offensive', {
            manaCost: 20,
            damage: 50
        });
        
        const caster = { mp: 100, mag: 50 };
        const result = magic.cast(caster, 10, 10);
        
        assertTrue(result.success, 'Cast should succeed');
        assertEqual(caster.mp, 80, 'Mana should be deducted');
        assertTrue(result.damage > 0, 'Should deal damage');
        
        addTestResult('Magic casting', true);
        results.push({ name: 'Magic casting', passed: true });
    } catch (error) {
        addTestResult('Magic casting', false, error.message);
        results.push({ name: 'Magic casting', passed: false });
    }
    
    // Test Magic Manager
    try {
        const magicManager = new MagicManager();
        await magicManager.loadDefaultMagic();
        
        assertTrue(magicManager.magicList.size > 0, 'Should have loaded magic');
        
        magicManager.learnMagic(1);
        const learned = magicManager.getLearnedMagic();
        assertEqual(learned.length, 1, 'Should have 1 learned magic');
        
        addTestResult('Magic Manager', true);
        results.push({ name: 'Magic Manager', passed: true });
    } catch (error) {
        addTestResult('Magic Manager', false, error.message);
        results.push({ name: 'Magic Manager', passed: false });
    }
    
    return results;
}

