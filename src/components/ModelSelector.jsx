import React, { useState, useEffect } from 'react';
import './ModelSelector.css';

function ModelSelector({ selectedModel, onModelChange, backendStatus, availableModels = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [models, setModels] = useState(availableModels);

  // Fetch available models on mount
  useEffect(() => {
    const fetchModels = async () => {
      if (backendStatus !== 'online') return;
      
      try {
        const response = await fetch('http://localhost:8000/api/models');
        if (response.ok) {
          const data = await response.json();
          if (data.models) {
            setModels(data.models);
          }
        }
      } catch (error) {
        console.error('Error fetching models:', error);
        setModels(['neural-chat', 'mistral', 'tinyllama']);
      }
    };

    fetchModels();
  }, [backendStatus]);

  const handleModelChange = (model) => {
    onModelChange(model);
    setIsOpen(false);
  };

  return (
    <div className="model-selector-container">
      {/* Model Dropdown */}
      <div className="model-selector">
        <label>Select Model:</label>
        <div className="dropdown-wrapper">
          <button
            className="model-button"
            onClick={() => setIsOpen(!isOpen)}
            disabled={backendStatus !== 'online'}
            title="Select AI model"
          >
            <span className="model-name">{selectedModel || 'loading...'}</span>
            <span className="dropdown-arrow">▼</span>
          </button>

          {isOpen && (
            <div className="dropdown-menu">
              {models.length === 0 ? (
                <div className="dropdown-item disabled">No models available</div>
              ) : (
                models.map((model) => (
                  <button
                    key={model}
                    className={`dropdown-item ${selectedModel === model ? 'active' : ''}`}
                    onClick={() => handleModelChange(model)}
                  >
                    {model}
                    {selectedModel === model && <span className="checkmark">✓</span>}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Current Model Display */}
      <div className="current-model">
        <span className="label">Currently using:</span>
        <span className="model-name">{selectedModel}</span>
      </div>

      {/* Status */}
      <div className={`status-indicator ${backendStatus}`}>
        <span className="status-dot"></span>
        <span className="status-text">
          {backendStatus === 'online' ? '🟢 Online' : '🔴 Offline'}
        </span>
      </div>
    </div>
  );
}

export default ModelSelector;