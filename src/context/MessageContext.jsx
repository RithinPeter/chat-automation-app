import React, { createContext, useContext, useState, useCallback } from 'react';

const MessageContext = createContext();

export const MessageProvider = ({ children }) => {
  const [chats, setChats] = useState(() => {
    // Load from localStorage if available
    const saved = localStorage.getItem('chats');
    return saved ? JSON.parse(saved) : [];
  });

  // Save to localStorage whenever chats change
  React.useEffect(() => {
    localStorage.setItem('chats', JSON.stringify(chats));
  }, [chats]);

  const createNewChat = useCallback(() => {
    const newChatId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const newChat = {
      id: newChatId,
      title: '',
      messages: [],
      createdAt: new Date().toISOString(),
    };
    setChats(prev => {
      // Check if a chat with this ID already exists (prevent duplicates)
      if (prev.some(c => c.id === newChatId)) {
        return prev;
      }
      return [newChat, ...prev];
    });
    return newChat;
  }, []);

  const updateChat = useCallback((updatedChat) => {
    setChats(prev =>
      prev.map(chat =>
        chat.id === updatedChat.id ? updatedChat : chat
      )
    );
  }, []);

  const deleteChat = useCallback((chatId) => {
    setChats(prev => prev.filter(chat => chat.id !== chatId));
  }, []);

  const value = {
    chats,
    createNewChat,
    updateChat,
    deleteChat,
  };

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  );
};

export const useMessages = () => {
  const context = useContext(MessageContext);
  if (!context) {
    throw new Error('useMessages must be used within MessageProvider');
  }
  return context;
};