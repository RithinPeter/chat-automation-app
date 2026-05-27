import React, { useState, useEffect, useRef } from 'react';
import { useMessages } from '../context/MessageContext';
import useVoiceInput from './VoiceInput';
import './ChatWindow.css';

function ChatWindow({ chat, electronAPI, backendStatus }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const { updateChat } = useMessages();

  // Voice input handler
  const handleVoiceInput = (transcript) => {
    setInput(prev => prev + (prev ? ' ' : '') + transcript);
  };

  const voice = useVoiceInput(handleVoiceInput);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!input.trim() || isLoading || !chat) {
      return;
    }

    const userMessage = input.trim();
    setInput('');
    setError('');
    setIsLoading(true);

    try {
      // Add user message to chat immediately
      const updatedChat = {
        ...chat,
        messages: [
          ...chat.messages,
          { 
            role: 'user', 
            content: userMessage, 
            timestamp: new Date().toISOString() 
          },
        ],
      };
      updateChat(updatedChat);

      // Prepare chat history for backend
      const chatHistory = updatedChat.messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      // Try electronAPI first, fall back to direct fetch
      let response;
      
      if (electronAPI?.sendMessage) {
        console.log('Using electronAPI.sendMessage');
        response = await electronAPI.sendMessage(userMessage, chatHistory, 'mistral');
      } else {
        console.log('Using direct fetch to backend');
        const fetchResponse = await fetch('http://localhost:8000/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userMessage,
            chat_history: chatHistory,
            model: 'mistral'
          })
        });

        if (!fetchResponse.ok) {
          throw new Error(`Backend error: ${fetchResponse.status}`);
        }
        response = await fetchResponse.json();
      }

      console.log('Backend response:', response);

      // Extract assistant message from response
      const assistantContent = 
        response.response || 
        response.message || 
        response.text || 
        response.result ||
        JSON.stringify(response);

      if (assistantContent) {
        // Add assistant message to chat
        const finalChat = {
          ...updatedChat,
          messages: [
            ...updatedChat.messages,
            {
              role: 'assistant',
              content: assistantContent,
              timestamp: new Date().toISOString()
            }
          ]
        };
        updateChat(finalChat);
      }
      
      setIsLoading(false);
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err.message || 'Failed to send message');
      setIsLoading(false);
    }
  };

  if (!chat) {
    return (
      <div className="chat-window empty">
        <div className="empty-chat">
          <h2>Welcome to Chat AI</h2>
          <p>Select a chat or create a new one to get started</p>
        </div>
      </div>
    );
  }

  const messages = chat.messages || [];

  return (
    <div className="chat-window">
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-chat">
            <p>Start a conversation</p>
            <p className="hint">Ask me anything!</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div key={index} className={`message ${message.role}`}>
              <div className="message-content">{message.content}</div>
              {message.timestamp && (
                <div className="message-time">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {error && <div className="error-message">{error}</div>}
      {voice.error && <div className="error-message">🎤 {voice.error}</div>}

      {backendStatus !== 'online' && (
        <div className="warning-message">
          ⚠️ Backend is offline. Please check your Python server on port 8000.
        </div>
      )}

      <form className="message-input" onSubmit={handleSendMessage}>
        <button
          type="button"
          onClick={voice.isListening ? voice.stopListening : voice.startListening}
          disabled={isLoading}
          className={`voice-button ${voice.isListening ? 'listening' : ''}`}
          title={voice.isListening ? 'Click to stop listening' : 'Click to speak'}
        >
          {voice.isListening ? '🔴' : '🎤'}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or click 🎤 to speak..."
          disabled={isLoading || !chat}
          className="input-field"
        />
        <button
          type="submit"
          disabled={isLoading || !chat || !input.trim()}
          className="send-button"
        >
          {isLoading ? '...' : '➤'}
        </button>
      </form>
    </div>
  );
}

export default ChatWindow;