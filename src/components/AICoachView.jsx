import React, { useState, useEffect, useRef } from 'react';
import { Mic, Send, Sparkles, Loader } from 'lucide-react';

export default function AICoachView() {
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      content: "Good morning Alex! I noticed your sleep was great but your HRV is slightly lower than baseline today. I've adjusted your heavy lifting session to an active recovery session to prevent overtraining.",
      suggestions: ["What should I eat?", "Start Workout"]
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8888/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      });
      const data = await response.json();
      if (data.status === 'success') {
        setMessages([...newMessages, data.reply]);
      }
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: 'ai', content: 'Sorry, I am having trouble connecting to the server.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice recognition not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.start();
    
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setInputValue(text);
    };
    
    recognition.onerror = (event) => {
      console.error(event.error);
    };
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage(inputValue);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ paddingBottom: '20px' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles className="text-cyan" />
          AI Coach
        </h2>
        <p className="text-sec">Always here to help you optimize.</p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '20px' }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ display: 'flex', gap: '12px', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
            {msg.role === 'ai' && (
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Sparkles size={18} color="#000" />
              </div>
            )}
            <div className="glass-card" style={{ 
              padding: '12px 16px', 
              borderRadius: msg.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px', 
              background: msg.role === 'user' ? 'var(--surface-color)' : 'rgba(0, 255, 255, 0.05)',
              border: msg.role === 'ai' ? '1px solid rgba(0, 255, 255, 0.2)' : '1px solid var(--surface-border)'
            }}>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.5', marginBottom: (msg.role === 'ai' && msg.suggestions && msg.suggestions.length > 0) ? '12px' : '0' }}>
                {msg.content}
              </p>
              
              {msg.role === 'ai' && msg.suggestions && msg.suggestions.length > 0 && idx === messages.length - 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {msg.suggestions.map((sug, i) => (
                    <button key={i} className="btn-secondary" style={{ justifyContent: 'flex-start', padding: '10px', fontSize: '0.9rem' }} onClick={() => sendMessage(sug)}>
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div style={{ display: 'flex', gap: '12px', alignSelf: 'flex-start', maxWidth: '85%' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Sparkles size={18} color="#000" />
            </div>
            <div className="glass-card" style={{ padding: '12px 16px', borderRadius: '4px 16px 16px 16px', background: 'rgba(0, 255, 255, 0.05)' }}>
               <Loader className="spin" size={20} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <button 
          style={{ background: 'rgba(255,255,255,0.1)', border: 'none', width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', flexShrink: 0, cursor: 'pointer' }}
          onClick={handleVoiceInput}
        >
          <Mic size={20} />
        </button>
        <div style={{ flex: 1, position: 'relative' }}>
          <input 
            type="text" 
            placeholder="Ask your AI Coach..." 
            style={{ paddingRight: '48px' }} 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={isLoading}
          />
          <button 
            style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', padding: '4px' }}
            onClick={() => sendMessage(inputValue)}
            disabled={isLoading || !inputValue.trim()}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
