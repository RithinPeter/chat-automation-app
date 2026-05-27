const { contextBridge } = require('electron');

console.log('PRELOAD.JS IS RUNNING');

try {
  contextBridge.exposeInMainWorld('electronAPI', {
    ping: () => 'pong',
    checkBackendHealth: async () => {
      try {
        const response = await fetch('http://localhost:8000/api/health');
        return response.ok;
      } catch {
        return false;
      }
    },
    sendMessage: async (message, chatHistory, model) => {
      try {
        const response = await fetch('http://localhost:8000/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, chat_history: chatHistory || [], model: model || 'mistral' })
        });
        if (!response.ok) throw new Error('Backend error');
        return await response.json();
      } catch (error) {
        throw error;
      }
    },
    getAvailableModels: async () => {
      try {
        const response = await fetch('http://localhost:8000/api/models');
        if (!response.ok) throw new Error('Failed to fetch models');
        return await response.json();
      } catch {
        return { models: ['mistral'] };
      }
    }
  });
  console.log('ELECTRONAPI EXPOSED SUCCESS');
} catch (error) {
  console.error('PRELOAD ERROR:', error.message);
}