import React, { useEffect, useState, useRef } from 'react';
import './App.css';
import ChatWindow from './components/ChatWindow';
import ChatSidebar from './components/ChatSidebar';
import { MessageProvider, useMessages } from './context/MessageContext';

function AppContent() {
  const [backendStatus, setBackendStatus] = useState('checking');
  const [selectedChat, setSelectedChat] = useState(null);
  const [selectedModel, setSelectedModel] = useState('neural-chat');
  const checkTimeoutRef = useRef(null);
  
  // Get chats from context
  const { chats, createNewChat, deleteChat } = useMessages();

  useEffect(() => {
    console.log('🔍 [APP] useEffect: Checking for electronAPI...');
    console.log('🔍 [APP] window.electronAPI:', typeof window.electronAPI);

    // Check if electronAPI is available
    if (window.electronAPI) {
      console.log('✅ [APP] electronAPI is available');
      console.log('✅ [APP] electronAPI methods:', Object.keys(window.electronAPI));

      // Check backend health
      checkBackendHealth();
    } else {
      console.log('⚠️  [APP] electronAPI not available on window');
      
      // Still try to connect to backend directly
      checkBackendHealthWeb();
    }

    // Cleanup timeout on unmount
    return () => {
      if (checkTimeoutRef.current) {
        clearTimeout(checkTimeoutRef.current);
      }
    };
  }, []);

  // Check backend health using electronAPI
  const checkBackendHealth = async () => {
    console.log('🏥 [APP] Checking backend health via electronAPI...');
    try {
      if (!window.electronAPI?.checkBackendHealth) {
        console.error('❌ [APP] checkBackendHealth method not available');
        setBackendStatus('unavailable');
        return;
      }

      const isHealthy = await window.electronAPI.checkBackendHealth();
      console.log('🏥 [APP] Backend health check result:', isHealthy);
      
      if (isHealthy) {
        setBackendStatus('online');
      } else {
        setBackendStatus('offline');
      }
    } catch (error) {
      console.error('❌ [APP] Backend health check failed:', error);
      setBackendStatus('error');
    }
  };

  // Fallback: Check backend health directly (browser mode)
  const checkBackendHealthWeb = async () => {
    console.log('🌐 [APP] Checking backend health via direct fetch...');
    try {
      const response = await fetch('http://localhost:8000/api/health', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        setBackendStatus('online');
      } else {
        setBackendStatus('offline');
      }
    } catch (error) {
      console.error('❌ [APP] Direct backend check failed:', error);
      setBackendStatus('offline');
    }
  };

  return (
    <div className="app-container">
      {/* Main Content */}
      <div className="app-main">
        <ChatSidebar 
          chats={chats}
          selectedChat={selectedChat}
          onSelectChat={setSelectedChat}
          onCreateChat={() => {
            const newChat = createNewChat();
            setSelectedChat(newChat.id);
          }}
          onDeleteChat={deleteChat}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
          backendStatus={backendStatus}
        />
        <ChatWindow 
          chat={chats.find(c => c.id === selectedChat)}
          electronAPI={window.electronAPI}
          backendStatus={backendStatus}
        />
      </div>
    </div>
  );
}

function App() {
  return (
    <MessageProvider>
      <AppContent />
    </MessageProvider>
  );
}

export default App;