import React, { useState, useEffect, useRef } from 'react';
import { Mic, Send, Sparkles, Loader } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function AICoachView({ authFetch, userGoals }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef(null);

  // Load persistent chat history on mount
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await authFetch('/api/chat/history?limit=30');
        const data = await res.json();
        if (data.status === 'success' && data.messages.length > 0) {
          setMessages(data.messages);
        } else {
          // Welcome message for new users
          setMessages([{
            role: 'ai',
            content: `Hey ${userGoals?.name || 'there'}! 👋 I'm your AI fitness coach. I'm here to help you with nutrition, workouts, recovery, and motivation. What's on your mind?`,
            suggestions: ['What should I eat for muscle gain?', 'How do I improve my HRV?']
          }]);
        }
      } catch (err) {
        console.error('Failed to load chat history', err);
      } finally {
        setHistoryLoaded(true);
      }
    };
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const res = await authFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: newMessages, save_history: true }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setMessages([...newMessages, data.reply]);
      } else {
        setMessages([...newMessages, { 
          role: 'ai', 
          content: data.reply?.content || 'Sorry, I encountered an error. Please try again.', 
          suggestions: ['Retry'] 
        }]);
      }
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: 'ai', content: 'Sorry, I\'m having trouble connecting. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const commitMealPlan = async (plan) => {
    setIsLoading(true);
    try {
      const res = await authFetch('/api/meal-plan', {
        method: 'POST',
        body: JSON.stringify(plan),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setMessages(prev => [...prev, { 
          role: 'ai', 
          content: "✅ **Meal plan saved!**\n\nI've added this plan to your schedule. You can track your progress on the Home screen.",
          suggestions: ['Show my plan', 'Log a meal']
        }]);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to save meal plan.");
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
      setInputValue(event.results[0][0].transcript);
    };
    recognition.onerror = (event) => console.error(event.error);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') sendMessage(inputValue);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ paddingBottom: '20px' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles className="text-cyan" />
          AI Coach
        </h2>
        <p className="text-sec">Your persistent fitness companion.</p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '20px' }}>
        {!historyLoaded && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
            <Loader className="spin" size={24} />
          </div>
        )}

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
              <div className="markdown-content" style={{ fontSize: '0.95rem', lineHeight: '1.5', color: 'var(--text-primary)' }}>
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
              {msg.role === 'ai' && idx === messages.length - 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                  {msg.meal_plan && (
                    <button 
                      className="btn-primary" 
                      style={{ padding: '12px', fontSize: '0.9rem', background: 'var(--accent-green)', color: '#000' }}
                      onClick={() => commitMealPlan(msg.meal_plan)}
                    >
                      📅 Commit Plan to Schedule
                    </button>
                  )}
                  {msg.suggestions?.map((sug, i) => (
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
        
        .markdown-content p { margin: 0 0 12px 0; }
        .markdown-content p:last-child { margin-bottom: 0; }
        .markdown-content ul, .markdown-content ol { margin: 8px 0; padding-left: 20px; }
        .markdown-content li { margin-bottom: 4px; }
        .markdown-content strong { color: var(--accent-cyan); font-weight: 600; }
        .markdown-content h1, .markdown-content h2, .markdown-content h3 { margin: 16px 0 8px 0; color: var(--accent-cyan); }
        .markdown-content code { background: rgba(255,255,255,0.1); padding: 2px 4px; borderRadius: 4px; font-family: monospace; }
      `}</style>
    </div>
  );
}
