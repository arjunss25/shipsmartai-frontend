import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';

const App = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfile && !event.target.closest('.profile-dropdown')) {
        setShowProfile(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfile]);

  useEffect(() => {
    const handleKeyboard = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'N') {
        e.preventDefault();
        handleNewChat();
      }
    };

    document.addEventListener('keydown', handleKeyboard);
    return () => document.removeEventListener('keydown', handleKeyboard);
  }, []);

  useEffect(() => {
    const savedDraft = localStorage.getItem('marineai-draft');
    if (savedDraft) {
      setInput(savedDraft);
    }
  }, []);

  useEffect(() => {
    if (input.trim()) {
      localStorage.setItem('marineai-draft', input);
      setDraftSaved(true);
      const timer = setTimeout(() => setDraftSaved(false), 1500);
      return () => clearTimeout(timer);
    } else {
      localStorage.removeItem('marineai-draft');
      setDraftSaved(false);
    }
  }, [input]);

  const handleCopyMessage = async (content, index) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { 
      role: 'user', 
      content: input,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    localStorage.removeItem('marineai-draft');
    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.post('http://localhost:8000/chat', {
        question: input,
        history: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      });

      const aiMessage = {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources || [],
        warning: response.data.warning || null,
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      setError(
        err.response?.data?.detail || 
        'Failed to connect to the server. Please ensure the backend is running.'
      );
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setError(null);
    setInput('');
    localStorage.removeItem('marineai-draft');
    inputRef.current?.focus();
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  const toggleProfile = () => {
    setShowProfile(!showProfile);
  };

  const suggestedQuestions = [
    "What are the safety procedures for marine diesel engines?",
    "How do I maintain a ship's cooling system?",
    "Explain the function of a turbocharger in marine engines",
    "What are common causes of engine overheating?"
  ];

  return (
    <div className={`min-h-screen w-full flex flex-col transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-gray-900' 
        : 'bg-gradient-to-br from-slate-50 to-slate-100'
    }`}>
      <nav 
        className="absolute top-0 left-0 right-0 px-6 py-4 flex items-center justify-between z-50 backdrop-blur-sm"
        role="navigation"
        aria-label="Main navigation"
      >
         <div className="flex items-center space-x-4">
           <div className="flex items-center space-x-2">
             <svg className={`w-5 h-5 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
             </svg>
             <span className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>MarineAI</span>
           </div>
           
           {messages.length > 0 && (
             <button
               onClick={handleNewChat}
               className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                 isDarkMode 
                   ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700' 
                   : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 shadow-sm'
               }`}
               aria-label="Start new chat"
               title="New Chat (Ctrl+Shift+N)"
             >
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
               </svg>
               <span>New Chat</span>
             </button>
           )}
         </div>
         
         <div className="flex items-center space-x-3">
           <button
             onClick={toggleDarkMode}
             className={`p-2 rounded-lg transition-all duration-200 ${
               isDarkMode 
                 ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700 border border-gray-700' 
                 : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200 shadow-sm'
             }`}
             aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
             title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
           >
             {isDarkMode ? (
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
               </svg>
             ) : (
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
               </svg>
             )}
           </button>

           <div className="relative profile-dropdown">
             <button
               onClick={toggleProfile}
               className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-200 ring-2 ${
                 isDarkMode 
                   ? 'bg-blue-600 text-white hover:bg-blue-700 ring-gray-700' 
                   : 'bg-blue-600 text-white hover:bg-blue-700 ring-gray-200 shadow-sm'
               }`}
               aria-label="Open profile menu"
               aria-expanded={showProfile}
               aria-haspopup="true"
             >
               M
             </button>
             
             {showProfile && (
               <div className={`absolute right-0 top-12 w-64 rounded-lg shadow-lg border transition-all duration-200 ${
                 isDarkMode 
                   ? 'bg-gray-800 border-gray-700' 
                   : 'bg-white border-gray-200'
               }`}>
                 <div className="p-4">
                   <div className="flex items-center space-x-3 mb-4">
                     <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                       M
                     </div>
                     <div>
                       <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                         Marine Engineer
                       </h3>
                       <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                         engineer@marine.com
                       </p>
                     </div>
                   </div>
                   
                   <div className="space-y-2">
                     <button className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                       isDarkMode 
                         ? 'text-gray-300 hover:bg-gray-700' 
                         : 'text-gray-700 hover:bg-gray-100'
                     }`}>
                       <div className="flex items-center space-x-2">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                         </svg>
                         <span>Profile Settings</span>
                       </div>
                     </button>
                     
                     <button className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                       isDarkMode 
                         ? 'text-gray-300 hover:bg-gray-700' 
                         : 'text-gray-700 hover:bg-gray-100'
                     }`}>
                       <div className="flex items-center space-x-2">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                         </svg>
                         <span>Preferences</span>
                       </div>
                     </button>
                     
                     <button className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                       isDarkMode 
                         ? 'text-gray-300 hover:bg-gray-700' 
                         : 'text-gray-700 hover:bg-gray-100'
                     }`}>
                       <div className="flex items-center space-x-2">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                         </svg>
                         <span>Help & Support</span>
                       </div>
                     </button>
                     
                     <hr className={`${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`} />
                     
                     <button className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                       isDarkMode 
                         ? 'text-red-400 hover:bg-gray-700' 
                         : 'text-red-600 hover:bg-gray-100'
                     }`}>
                       <div className="flex items-center space-x-2">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                         </svg>
                         <span>Sign Out</span>
                       </div>
                     </button>
                   </div>
                 </div>
               </div>
             )}
           </div>
         </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="w-full max-w-2xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center text-center">


               <h1 className={`text-4xl font-bold mb-3 bg-gradient-to-r ${
                 isDarkMode 
                   ? 'from-white to-gray-300' 
                   : 'from-gray-900 to-gray-600'
               } bg-clip-text text-transparent`}>
                 {getGreeting()}, Engineer
               </h1>
               <p className={`text-lg mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                 How can I assist you today?
               </p>
               <p className={`text-sm mb-12 ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                 Select a prompt below or type your own question to get started
               </p>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-8">
                 {suggestedQuestions.map((question, idx) => (
                   <button
                     key={idx}
                     onClick={() => setInput(question)}
                     className={`group text-left p-5 rounded-xl transition-all duration-200 border ${
                       isDarkMode 
                         ? 'bg-gray-800/50 hover:bg-gray-800 border-gray-700 hover:border-gray-600 hover:shadow-lg' 
                         : 'bg-white hover:bg-gray-50 border-gray-200 hover:border-blue-200 hover:shadow-md'
                     }`}
                     aria-label={`Use prompt: ${question}`}
                   >
                     <div className="flex items-start space-x-3">
                       <svg className={`w-5 h-5 flex-shrink-0 mt-0.5 transition-colors ${
                         isDarkMode 
                           ? 'text-blue-400 group-hover:text-blue-300' 
                           : 'text-blue-500 group-hover:text-blue-600'
                       }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                       </svg>
                       <p className={`text-sm leading-relaxed ${
                         isDarkMode ? 'text-gray-300' : 'text-gray-700'
                       }`}>
                         {question}
                       </p>
                     </div>
                   </button>
                 ))}
               </div>

               <div className={`flex items-center justify-center space-x-6 text-xs ${
                 isDarkMode ? 'text-gray-600' : 'text-gray-400'
               }`}>
                 <div className="flex items-center space-x-2">
                   <kbd className={`px-2 py-1 rounded border ${
                     isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'
                   }`}>Ctrl</kbd>
                   <span>+</span>
                   <kbd className={`px-2 py-1 rounded border ${
                     isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'
                   }`}>K</kbd>
                   <span>to focus</span>
                 </div>
               </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message, idx) => (
                <div
                  key={idx}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} group`}
                >
                  <div className={`max-w-3xl ${message.role === 'user' ? 'ml-auto' : 'mr-auto'} w-full`}>
                    <div className="flex items-start space-x-3">
                      {message.role === 'assistant' && (
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isDarkMode ? 'bg-blue-600' : 'bg-blue-600'
                        }`}>
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                          </svg>
                        </div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <div
                          className={`rounded-2xl px-6 py-4 ${
                            message.role === 'user'
                              ? isDarkMode 
                                ? 'bg-blue-600 text-white shadow-lg' 
                                : 'bg-blue-600 text-white shadow-md'
                              : isDarkMode
                                ? 'bg-gray-800 text-gray-100 border border-gray-700 shadow-lg'
                                : 'bg-white text-gray-800 border border-gray-200 shadow-sm'
                          }`}
                        >
                          {message.role === 'user' ? (
                            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                          ) : (
                            <div>
                          {message.warning && (
                            <div className={`mb-3 rounded-lg p-3 border ${
                              isDarkMode 
                                ? 'bg-amber-900/20 border-amber-700/50' 
                                : 'bg-amber-50 border-amber-200'
                            }`}>
                              <div className="flex items-start space-x-2">
                                <svg className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                                  isDarkMode ? 'text-amber-400' : 'text-amber-500'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <p className={`text-sm ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                  {message.warning}
                                </p>
                              </div>
                            </div>
                          )}
                          <div className={`prose prose-sm max-w-none ${
                            isDarkMode ? 'prose-invert' : ''
                          }`}>
                            <ReactMarkdown>{message.content}</ReactMarkdown>
                          </div>
                          {message.sources && message.sources.length > 0 && (
                            <div className={`mt-4 pt-4 border-t ${
                              isDarkMode ? 'border-gray-700' : 'border-gray-200'
                            }`}>
                              <p className={`text-xs font-semibold mb-3 ${
                                isDarkMode ? 'text-gray-400' : 'text-gray-600'
                              }`}>
                                📚 Sources Referenced
                              </p>
                              <div className="space-y-2">
                                {message.sources.map((source, sidx) => (
                                  <div key={sidx} className={`rounded-lg p-3 border ${
                                    isDarkMode 
                                      ? 'bg-gray-900/50 border-gray-700' 
                                      : 'bg-gray-50 border-gray-100'
                                  }`}>
                                    <p className={`text-xs leading-relaxed ${
                                      isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                    }`}>
                                      {source}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    </div>
                    </div>
                    
                    <div className={`flex items-center justify-between mt-2 px-2 ${
                      message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}>
                      <span className={`text-xs ${
                        isDarkMode ? 'text-gray-600' : 'text-gray-400'
                      }`}>
                        {message.timestamp && formatTime(message.timestamp)}
                      </span>
                      
                      {message.role === 'assistant' && (
                        <button
                          onClick={() => handleCopyMessage(message.content, idx)}
                          className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1.5 rounded-lg ${
                            copiedIndex === idx
                              ? isDarkMode
                                ? 'bg-green-900/50 text-green-400'
                                : 'bg-green-100 text-green-600'
                              : isDarkMode
                                ? 'text-gray-500 hover:bg-gray-800 hover:text-gray-300'
                                : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
                          }`}
                          aria-label="Copy message"
                          title={copiedIndex === idx ? 'Copied!' : 'Copy to clipboard'}
                        >
                          {copiedIndex === idx ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start items-start space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isDarkMode ? 'bg-blue-600' : 'bg-blue-600'
                  }`}>
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <div className={`rounded-2xl px-6 py-4 border ${
                    isDarkMode 
                      ? 'bg-gray-800 border-gray-700 shadow-lg' 
                      : 'bg-white border-gray-200 shadow-sm'
                  }`}>
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <div className={`w-4 h-4 border-2 border-transparent border-t-2 rounded-full animate-spin ${
                          isDarkMode ? 'border-t-blue-400' : 'border-t-blue-500'
                        }`}></div>
                      </div>
                      <div className="flex flex-col">
                        <span className={`text-sm font-medium ${
                          isDarkMode ? 'text-gray-300' : 'text-gray-700'
                        }`}>Processing your request</span>
                        <span className={`text-xs ${
                          isDarkMode ? 'text-gray-500' : 'text-gray-500'
                        }`}>Analyzing marine engineering data...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className={`rounded-xl p-5 border shadow-sm ${
                  isDarkMode 
                    ? 'bg-red-900/20 border-red-800' 
                    : 'bg-red-50 border-red-200'
                }`}>
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${
                      isDarkMode ? 'bg-red-900/50' : 'bg-red-100'
                    }`}>
                      <svg className={`w-5 h-5 ${
                        isDarkMode ? 'text-red-400' : 'text-red-500'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-sm font-semibold mb-1 ${
                        isDarkMode ? 'text-red-300' : 'text-red-800'
                      }`}>Connection Error</h3>
                      <p className={`text-sm leading-relaxed ${
                        isDarkMode ? 'text-red-400' : 'text-red-700'
                      }`}>{error}</p>
                      <button
                        onClick={() => setError(null)}
                        className={`mt-3 text-xs font-medium transition-colors ${
                          isDarkMode 
                            ? 'text-red-300 hover:text-red-200' 
                            : 'text-red-600 hover:text-red-700'
                        }`}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

       <footer className={`sticky bottom-0 left-0 right-0 px-4 py-6 backdrop-blur-md ${
         isDarkMode 
           ? 'bg-gradient-to-t from-gray-900/95 via-gray-900/80 to-transparent' 
           : 'bg-gradient-to-t from-white/95 via-white/80 to-transparent'
       }`}>
         <div className="max-w-2xl mx-auto">
           <form onSubmit={handleSubmit}>
             <div className="relative group">
               <textarea
                 ref={inputRef}
                 value={input}
                 onChange={(e) => setInput(e.target.value)}
                 onKeyDown={(e) => {
                   if (e.key === 'Enter' && !e.shiftKey) {
                     e.preventDefault();
                     handleSubmit(e);
                   }
                 }}
                 placeholder="Ask MarineAI anything..."
                 rows={1}
                 className={`w-full px-6 py-4 pr-20 backdrop-blur-sm border-2 rounded-2xl focus:outline-none transition-all duration-200 resize-none ${
                   isDarkMode 
                     ? 'bg-gray-800/95 border-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20' 
                     : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                 }`}
                 style={{ minHeight: '56px', maxHeight: '140px' }}
                 disabled={isLoading}
                 aria-label="Message input"
               />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className={`p-2.5 rounded-xl transition-all duration-200 disabled:cursor-not-allowed shadow-md ${
                    !input.trim() || isLoading
                      ? isDarkMode
                        ? 'bg-gray-700 text-gray-500'
                        : 'bg-gray-100 text-gray-400'
                      : isDarkMode
                        ? 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg hover:scale-105'
                        : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg hover:scale-105'
                  }`}
                  aria-label="Send message"
                  title="Send message (Enter)"
                >
                  {isLoading ? (
                    <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </form>
          
          <div className={`flex flex-col sm:flex-row items-center justify-between mt-4 text-xs space-y-2 sm:space-y-0 ${
            isDarkMode ? 'text-gray-600' : 'text-gray-400'
          }`}>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  isDarkMode ? 'bg-green-500' : 'bg-green-500'
                } animate-pulse`}></div>
                <span className="font-medium">MarineAI Pro</span>
              </div>
              {draftSaved && (
                <div className={`flex items-center space-x-1.5 transition-opacity duration-300 ${
                  isDarkMode ? 'text-green-400' : 'text-green-600'
                }`}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="font-medium">Draft saved</span>
                </div>
              )}
            </div>
            <span className="hidden sm:inline">Press <kbd className={`px-1.5 py-0.5 rounded border text-xs ${
              isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'
            }`}>Shift</kbd> + <kbd className={`px-1.5 py-0.5 rounded border text-xs ${
              isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'
            }`}>Enter</kbd> for new line</span>
          </div>
       </div>
      </footer>
    </div>
  );
};

export default App;
