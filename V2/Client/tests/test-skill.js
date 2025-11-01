/**
 * Skill system tests
 */

async function testSkill() {
    addTestInfo('Testing Skill System...');
    const results = [];
    
    // Test Skill creation
    try {
        const skill = new Skill(1, 'Sword Mastery', 'weapon', {
            staminaCost: 10,
            maxMastery: 100
        });
        
        assertNotNull(skill, 'Skill should be created');
        assertEqual(skill.name, 'Sword Mastery', 'Skill name');
        assertEqual(skill.staminaCost, 10, 'Skill stamina cost');
        
        addTestResult('Skill creation', true);
        results.push({ name: 'Skill creation', passed: true });
    } catch (error) {
        addTestResult('Skill creation', false, error.message);
        results.push({ name: 'Skill creation', passed: false });
    }
    
    // Test Skill usage
    try {
        const skill = new Skill(1, 'Power Strike', 'combat', {
            staminaCost: 15
        });
        
        const user = { sp: 100 };
        const result = skill.use(user);
        
        assertTrue(result.success, 'Use should succeed');
        assertEqual(user.sp, 85, 'Stamina should be deducted');
        
        addTestResult('Skill usage', true);
        results.push({ name: 'Skill usage', passed: true });
    } catch (error) {
        addTestResult('Skill usage', false, error.message);
        results.push({ name: 'Skill usage', passed: false });
    }
    
    // Test Skill mastery
    try {
        const skill = new Skill(1, 'Test Skill', 'test', {
            maxMastery: 100
        });
        
        skill.increaseMastery(25);
        assertEqual(skill.mastery, 25, 'Mastery should increase');
        
        skill.increaseMastery(100);
        assertEqual(skill.mastery, 100, 'Mastery should cap at max');
        
        addTestResult('Skill mastery', true);
        results.push({ name: 'Skill mastery', passed: true });
    } catch (error) {
        addTestResult('Skill mastery', false, error.message);
        results.push({ name: 'Skill mastery', passed: false });
    }
    
    return results;
}

