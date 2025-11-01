/**
 * PAK Loader tests
 */

async function testPakLoader() {
    addTestInfo('Testing PAK Loader...');
    const results = [];
    
    // Test PakLoader creation
    try {
        const pakLoader = new PakLoader();
        assertNotNull(pakLoader, 'PakLoader should be created');
        addTestResult('PakLoader creation', true);
        results.push({ name: 'PakLoader creation', passed: true });
    } catch (error) {
        addTestResult('PakLoader creation', false, error.message);
        results.push({ name: 'PakLoader creation', passed: false });
    }
    
    // Test PakFile structure
    try {
        const mockArrayBuffer = new ArrayBuffer(1024);
        const view = new DataView(mockArrayBuffer);
        
        // Write mock PAK header
        view.setUint32(20, 2, true); // 2 images
        view.setUint32(24, 100, true); // First image at offset 100
        view.setUint32(28, 0, true);   // Aux data
        view.setUint32(32, 500, true); // Second image at offset 500
        view.setUint32(36, 0, true);   // Aux data
        
        const pakFile = new PakFile(mockArrayBuffer, 'test.pak', 2, [
            { index: 0, blockStart: 100, aux: 0 },
            { index: 1, blockStart: 500, aux: 0 }
        ]);
        
        assertEqual(pakFile.totalImages, 2, 'PAK file should have 2 images');
        addTestResult('PakFile structure', true);
        results.push({ name: 'PakFile structure', passed: true });
    } catch (error) {
        addTestResult('PakFile structure', false, error.message);
        results.push({ name: 'PakFile structure', passed: false });
    }
    
    return results;
}

