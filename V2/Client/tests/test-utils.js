/**
 * Test utilities and helper functions
 */

function addTestResult(name, passed, message = '') {
    const resultsDiv = document.getElementById('results');
    const resultDiv = document.createElement('div');
    resultDiv.className = `test-result ${passed ? 'test-pass' : 'test-fail'}`;
    resultDiv.innerHTML = `
        <strong>${passed ? '✓' : '✗'} ${name}</strong>
        ${message ? `<br><small>${message}</small>` : ''}
    `;
    resultsDiv.appendChild(resultDiv);
}

function addTestInfo(message) {
    const resultsDiv = document.getElementById('results');
    const resultDiv = document.createElement('div');
    resultDiv.className = 'test-result test-info';
    resultDiv.innerHTML = `<strong>ℹ ${message}</strong>`;
    resultsDiv.appendChild(resultDiv);
}

function assertEqual(actual, expected, message) {
    if (actual !== expected) {
        throw new Error(`${message}: expected ${expected}, got ${actual}`);
    }
}

function assertTrue(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function assertFalse(condition, message) {
    if (condition) {
        throw new Error(message);
    }
}

function assertNotNull(value, message) {
    if (value === null || value === undefined) {
        throw new Error(message);
    }
}

async function testUtils() {
    addTestInfo('Testing Core Utils...');
    const results = [];
    
    // Test readUInt32LE
    try {
        const buffer = new ArrayBuffer(4);
        const view = new DataView(buffer);
        view.setUint32(0, 0x12345678, true);
        const value = HBUtils.readUInt32LE(view, 0);
        assertEqual(value, 0x12345678, 'readUInt32LE');
        addTestResult('HBUtils.readUInt32LE', true);
        results.push({ name: 'readUInt32LE', passed: true });
    } catch (error) {
        addTestResult('HBUtils.readUInt32LE', false, error.message);
        results.push({ name: 'readUInt32LE', passed: false });
    }
    
    // Test distance calculation
    try {
        const dist = HBUtils.distance(0, 0, 3, 4);
        assertEqual(dist, 5, 'distance calculation');
        addTestResult('HBUtils.distance', true);
        results.push({ name: 'distance', passed: true });
    } catch (error) {
        addTestResult('HBUtils.distance', false, error.message);
        results.push({ name: 'distance', passed: false });
    }
    
    // Test clamp
    try {
        assertEqual(HBUtils.clamp(5, 0, 10), 5, 'clamp normal');
        assertEqual(HBUtils.clamp(-5, 0, 10), 0, 'clamp min');
        assertEqual(HBUtils.clamp(15, 0, 10), 10, 'clamp max');
        addTestResult('HBUtils.clamp', true);
        results.push({ name: 'clamp', passed: true });
    } catch (error) {
        addTestResult('HBUtils.clamp', false, error.message);
        results.push({ name: 'clamp', passed: false });
    }
    
    // Test RGB conversions
    try {
        const rgb565 = HBUtils.rgb888ToRgb565(255, 255, 255);
        const rgb888 = HBUtils.rgb565ToRgb888(rgb565);
        assertTrue(rgb888.r >= 248 && rgb888.g >= 252 && rgb888.b >= 248, 'RGB conversion');
        addTestResult('HBUtils RGB conversion', true);
        results.push({ name: 'RGB conversion', passed: true });
    } catch (error) {
        addTestResult('HBUtils RGB conversion', false, error.message);
        results.push({ name: 'RGB conversion', passed: false });
    }
    
    return results;
}

