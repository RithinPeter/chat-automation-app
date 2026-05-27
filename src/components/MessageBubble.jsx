import React from 'react';
import './MessageBubble.css';

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const isAutomation = message.type === 'automation';

  return (
    <div className={`message-bubble ${message.role} ${isAutomation ? 'automation' : ''}`}>
      <div className="message-content">
        {message.content}
      </div>
      <div className="message-meta">
        {isAutomation && <span className="automation-badge">⚙️ Action</span>}
        {message.timestamp && (
          <span className="timestamp">
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
