/**
 * Network system tests
 */

async function testNetwork() {
    addTestInfo('Testing Network System...');
    const results = [];
    
    // Test XSocket creation
    try {
        const socket = new XSocket();
        assertNotNull(socket, 'Socket should be created');
        assertTrue(socket.isAvailable, 'Socket should be available');
        assertFalse(socket.isConnected, 'Socket should not be connected initially');
        
        addTestResult('XSocket creation', true);
        results.push({ name: 'XSocket creation', passed: true });
    } catch (error) {
        addTestResult('XSocket creation', false, error.message);
        results.push({ name: 'XSocket creation', passed: false });
    }
    
    // Test XSocket connection (mocked)
    try {
        const socket = new XSocket();
        socket.connect('127.0.0.1', 2848);
        
        // Wait for mock connection
        await new Promise(resolve => setTimeout(resolve, 150));
        
        assertTrue(socket.isConnected, 'Socket should be connected');
        assertEqual(socket.address, '127.0.0.1', 'Address should match');
        assertEqual(socket.port, 2848, 'Port should match');
        
        socket.disconnect();
        assertFalse(socket.isConnected, 'Socket should be disconnected');
        
        addTestResult('XSocket connection', true);
        results.push({ name: 'XSocket connection', passed: true });
    } catch (error) {
        addTestResult('XSocket connection', false, error.message);
        results.push({ name: 'XSocket connection', passed: false });
    }
    
    // Test XSocket messaging
    try {
        const socket = new XSocket();
        socket.connect('127.0.0.1', 2848);
        
        await new Promise(resolve => setTimeout(resolve, 150));
        
        const message = {
            type: 'TEST',
            data: { value: 123 }
        };
        
        const sent = socket.sendMessage(message);
        assertTrue(sent, 'Message should be sent');
        assertEqual(socket.stats.messagesSent, 1, 'Should have sent 1 message');
        
        // Simulate receiving message
        socket.receiveMessage({ type: 'RESPONSE', data: {} });
        assertTrue(socket.hasMessages(), 'Should have messages');
        
        const received = socket.getNextMessage();
        assertEqual(received.type, 'RESPONSE', 'Should receive correct message');
        
        addTestResult('XSocket messaging', true);
        results.push({ name: 'XSocket messaging', passed: true });
    } catch (error) {
        addTestResult('XSocket messaging', false, error.message);
        results.push({ name: 'XSocket messaging', passed: false });
    }
    
    // Test MessageBuilder
    try {
        const loginMsg = MessageBuilder.login('testuser', 'testpass');
        assertEqual(loginMsg.type, MessageType.LOGIN, 'Login message type');
        assertEqual(loginMsg.data.username, 'testuser', 'Login username');
        
        const moveMsg = MessageBuilder.move(10, 20, 1);
        assertEqual(moveMsg.type, MessageType.MOVE, 'Move message type');
        assertEqual(moveMsg.data.x, 10, 'Move x');
        assertEqual(moveMsg.data.y, 20, 'Move y');
        
        addTestResult('MessageBuilder', true);
        results.push({ name: 'MessageBuilder', passed: true });
    } catch (error) {
        addTestResult('MessageBuilder', false, error.message);
        results.push({ name: 'MessageBuilder', passed: false });
    }
    
    return results;
}

