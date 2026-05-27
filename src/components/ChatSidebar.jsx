import React, { useState } from 'react';
import ModelSelector from './ModelSelector';
import './ChatSidebar.css';

function ChatSidebar({ chats = [], selectedChat, onSelectChat, onCreateChat, onDeleteChat, selectedModel, onModelChange, backendStatus }) {
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateChat = async () => {
    if (isCreating) return; // Prevent double-click
    
    setIsCreating(true);
    try {
      const newChat = onCreateChat();
      if (newChat && onSelectChat) {
        onSelectChat(newChat.id);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteChat = (e, chatId) => {
    e.stopPropagation();
    if (onDeleteChat) {
      onDeleteChat(chatId);
    }
  };

  const handleSelectChat = (chatId) => {
    if (onSelectChat) {
      onSelectChat(chatId);
    }
  };

  return (
    <div className="chat-sidebar">
      <div className="sidebar-header">
        <h1>Chat AI</h1>
        <button className="new-chat-btn" onClick={handleCreateChat}>
          + New Chat
        </button>
      </div>

      <div className="chats-list">
        {chats && chats.length > 0 ? (
          chats.map((chat) => (
            <div
              key={chat.id}
              className={`chat-item ${selectedChat === chat.id ? 'active' : ''}`}
              onClick={() => handleSelectChat(chat.id)}
            >
              <div className="chat-item-content">
                <h3>{chat.title || 'New Chat'}</h3>
                <p className="chat-preview">
                  {chat.messages && chat.messages.length > 0
                    ? chat.messages[chat.messages.length - 1].content.substring(0, 50)
                    : 'No messages'}
                </p>
              </div>
              <button
                className="delete-btn"
                onClick={(e) => handleDeleteChat(e, chat.id)}
                title="Delete chat"
              >
                ×
              </button>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <p>No chats yet</p>
            <p className="empty-state-hint">Create a new chat to get started</p>
          </div>
        )}
      </div>

      <ModelSelector
        selectedModel={selectedModel}
        onModelChange={onModelChange}
        backendStatus={backendStatus}
      />
    </div>
  );
}

export default ChatSidebar;