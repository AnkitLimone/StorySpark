import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import { HashRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import { Story, StoryConfiguration, ChatMessage } from './types';
import { CATEGORIES, STORY_LENGTHS, LANGUAGES, SAMPLE_STORIES, VOICE_STYLES } from './constants';
import { generateStory, answerQuestion, generateSpeech } from './services/geminiService';

// --- ICONS (as components) ---
const StarIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
);
const HeartIcon: React.FC<{ className?: string, isFilled?: boolean }> = ({ className, isFilled }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={isFilled ? 'currentColor' : 'none'} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 016.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z" />
    </svg>
);
const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M8 5v14l11-7z" /></svg>
);
const PauseIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
);
const StopIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}><path d="M6 6h12v12H6z" /></svg>
);
const LoaderIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={`animate-spin ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);
const SendIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
);

// --- HOOKS ---
const useAudioPlayer = () => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generationError, setGenerationError] = useState<string | null>(null);

    useEffect(() => {
        audioRef.current = new Audio();
        const audio = audioRef.current;

        const handlePlay = () => setIsSpeaking(true);
        const handlePause = () => {
            if (!audio.ended) {
                setIsPaused(true);
            }
            setIsSpeaking(false);
        };
        const handleEnded = () => {
            setIsSpeaking(false);
            setIsPaused(false);
        };
        const handlePlaying = () => {
            setIsSpeaking(true);
            setIsPaused(false);
        }

        audio.addEventListener('play', handlePlay);
        audio.addEventListener('playing', handlePlaying);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('ended', handleEnded);

        return () => {
            audio.removeEventListener('play', handlePlay);
            audio.removeEventListener('playing', handlePlaying);
            audio.removeEventListener('pause', handlePause);
            audio.removeEventListener('ended', handleEnded);
            audio.pause();
        };
    }, []);

    const play = useCallback(async (text: string, voiceStyle: string) => {
        if (isSpeaking) return;
        
        setIsGenerating(true);
        setGenerationError(null);
        
        try {
            const audioUrl = await generateSpeech(text, voiceStyle);
            if (audioRef.current) {
                audioRef.current.src = audioUrl;
                audioRef.current.play();
                setIsPaused(false);
            }
        } catch (error) {
            setGenerationError((error as Error).message);
        } finally {
            setIsGenerating(false);
        }
    }, [isSpeaking]);

    const pause = useCallback(() => {
        if (audioRef.current && isSpeaking && !isPaused) {
            audioRef.current.pause();
        }
    }, [isSpeaking, isPaused]);

    const resume = useCallback(() => {
        if (audioRef.current && isPaused) {
            audioRef.current.play();
            setIsPaused(false);
        }
    }, [isPaused]);
    
    const cancel = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setIsSpeaking(false);
            setIsPaused(false);
            setIsGenerating(false);
            setGenerationError(null);
        }
    }, []);

    return { isSpeaking, isPaused, isGenerating, generationError, play, pause, resume, cancel };
};

const useFavorites = () => {
    const [favoriteStories, setFavoriteStories] = useState<Story[]>(() => {
        try {
            const item = window.localStorage.getItem('favoriteStories');
            return item ? JSON.parse(item) : [];
        } catch (error) {
            return [];
        }
    });

    const addFavorite = (story: Story) => {
        setFavoriteStories(prev => {
            const newFavorites = [...prev, story];
            window.localStorage.setItem('favoriteStories', JSON.stringify(newFavorites));
            return newFavorites;
        });
    };

    const removeFavorite = (storyId: string) => {
        setFavoriteStories(prev => {
            const newFavorites = prev.filter(s => s.id !== storyId);
            window.localStorage.setItem('favoriteStories', JSON.stringify(newFavorites));
            return newFavorites;
        });
    };

    const isFavorite = (storyId: string) => {
        return favoriteStories.some(s => s.id === storyId);
    };

    return { favoriteStories, addFavorite, removeFavorite, isFavorite };
};

// --- CONTEXT ---
interface FavoritesContextType {
    favoriteStories: Story[];
    addFavorite: (story: Story) => void;
    removeFavorite: (storyId: string) => void;
    isFavorite: (storyId: string) => boolean;
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

const useFavoritesContext = () => {
    const context = useContext(FavoritesContext);
    if (!context) {
        throw new Error("useFavoritesContext must be used within a FavoritesProvider");
    }
    return context;
};

const FavoritesProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
    const favorites = useFavorites();
    return (
        <FavoritesContext.Provider value={favorites}>
            {children}
        </FavoritesContext.Provider>
    );
};

// --- COMMON COMPONENTS ---

const StoryCard: React.FC<{ story: Story }> = ({ story }) => {
    const { addFavorite, removeFavorite, isFavorite } = useFavoritesContext();
    const favorite = isFavorite(story.id);

    const handleFavoriteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (favorite) {
            removeFavorite(story.id);
        } else {
            addFavorite(story);
        }
    };
    
    return (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300 group">
            <div className="relative">
                <img className="w-full h-48 object-cover" src={story.image} alt={story.title} />
                <button 
                    onClick={handleFavoriteClick} 
                    aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                    className="absolute top-3 right-3 bg-white/70 backdrop-blur-sm rounded-full p-2 text-red-500 hover:text-red-600 transition-colors"
                >
                    <HeartIcon className="w-6 h-6" isFilled={favorite} />
                </button>
            </div>
            <div className="p-6">
                <p className="text-sm font-semibold text-blue-500">{story.category}</p>
                <h3 className="text-xl font-bold text-slate-800 mt-1">{story.title}</h3>
                <p className="text-slate-600 mt-2 text-sm line-clamp-3">{story.content}</p>
            </div>
        </div>
    );
};

// --- LAYOUT COMPONENTS ---

const Navbar: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const navLinkClass = ({ isActive }: { isActive: boolean }) =>
        `px-4 py-2 rounded-md text-base font-semibold transition-colors ${isActive ? 'text-white bg-blue-500' : 'text-slate-700 hover:bg-blue-100'}`;

    return (
        <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-40 shadow-sm">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-20">
                    <Link to="/" className="text-3xl font-extrabold text-blue-600">
                        StorySpark ✨
                    </Link>
                    <div className="hidden md:flex items-center space-x-2">
                        <NavLink to="/" className={navLinkClass}>Home</NavLink>
                        <NavLink to="/create" className={navLinkClass}>Create</NavLink>
                        <NavLink to="/explore" className={navLinkClass}>Explore</NavLink>
                        <NavLink to="/favorites" className={navLinkClass}>Favorites</NavLink>
                    </div>
                    <div className="md:hidden">
                        <button onClick={() => setIsOpen(!isOpen)} className="text-slate-700 hover:text-blue-600" aria-label="Open menu">
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={isOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
            {isOpen && (
                <div className="md:hidden px-2 pt-2 pb-3 space-y-1 sm:px-3">
                    <NavLink to="/" className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-blue-500" onClick={() => setIsOpen(false)}>Home</NavLink>
                    <NavLink to="/create" className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-blue-500" onClick={() => setIsOpen(false)}>Create</NavLink>
                    <NavLink to="/explore" className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-blue-500" onClick={() => setIsOpen(false)}>Explore</NavLink>
                    <NavLink to="/favorites" className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-white hover:bg-blue-500" onClick={() => setIsOpen(false)}>Favorites</NavLink>
                </div>
            )}
        </nav>
    );
};

const Footer: React.FC = () => {
    return (
        <footer className="bg-slate-800 text-slate-300">
            <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div>
                        <h3 className="text-lg font-bold text-white mb-4">StorySpark ✨</h3>
                        <p className="text-sm">Unleash your child’s imagination.</p>
                    </div>
                    <div>
                        <h4 className="font-semibold text-white mb-4">Company</h4>
                        <ul className="space-y-2 text-sm">
                            <li><a href="#" className="hover:text-white">Contact Us</a></li>
                            <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
                            <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-semibold text-white mb-4">Explore</h4>
                        <ul className="space-y-2 text-sm">
                             <li><Link to="/create" className="hover:text-white">Create a Story</Link></li>
                             <li><Link to="/explore" className="hover:text-white">Explore Stories</Link></li>
                        </ul>
                    </div>
                     <div>
                        <h4 className="font-semibold text-white mb-4">Connect</h4>
                        {/* Social icons would go here */}
                    </div>
                </div>
                <div className="mt-8 border-t border-slate-700 pt-8 text-center text-sm">
                    <p>&copy; {new Date().getFullYear()} StorySpark. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

// --- PAGE COMPONENTS ---

const HomePage: React.FC = () => {
    return (
        <div className="bg-sky-50">
            {/* Hero Section */}
            <header className="py-20 md:py-32 bg-gradient-to-br from-blue-600 to-purple-700">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight">
                        Unleash Your Child’s Imagination
                    </h1>
                    <p className="mt-6 text-lg md:text-xl text-blue-100 max-w-3xl mx-auto">
                        With AI-powered stories that educate, entertain, and inspire. Create personalized adventures in minutes!
                    </p>
                    <div className="mt-10">
                        <Link to="/create" className="bg-white text-blue-600 font-bold text-lg px-8 py-4 rounded-full shadow-lg hover:bg-gray-100 transition-all transform hover:scale-105">
                            Start Creating for Free
                        </Link>
                    </div>
                </div>
            </header>

            {/* Features Section */}
            <section className="py-20">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl font-bold text-center text-slate-800 mb-12">How StorySpark Works</h2>
                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Feature Card 1 */}
                        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
                            <div className="text-4xl mb-4">🎨</div>
                            <h3 className="text-xl font-bold text-slate-800">1. Create a Story</h3>
                            <p className="text-slate-600 mt-2">Enter a topic, choose a theme, and set your preferences. Our AI will craft a unique story just for you.</p>
                        </div>
                        {/* Feature Card 2 */}
                        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
                            <div className="text-4xl mb-4">🎧</div>
                            <h3 className="text-xl font-bold text-slate-800">2. Listen & Read</h3>
                            <p className="text-slate-600 mt-2">Enjoy the story with rich text and engaging audio narration. Choose from a variety of friendly voices.</p>
                        </div>
                        {/* Feature Card 3 */}
                        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
                            <div className="text-4xl mb-4">💬</div>
                            <h3 className="text-xl font-bold text-slate-800">3. Ask Questions</h3>
                            <p className="text-slate-600 mt-2">Dive deeper with our interactive chat. Ask questions about the story and get instant, kid-safe answers.</p>
                        </div>
                    </div>
                </div>
            </section>
            
            {/* Testimonials Section */}
            <section className="py-20 bg-white">
                 <div className="container mx-auto px-4">
                    <h2 className="text-3xl font-bold text-center text-slate-800 mb-12">Loved by Parents & Kids</h2>
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <div className="bg-sky-50 p-6 rounded-lg">
                            <div className="flex items-center mb-4">
                               <img src="https://picsum.photos/seed/person1/50/50" alt="Parent" className="w-12 h-12 rounded-full mr-4" />
                               <div>
                                   <p className="font-bold text-slate-800">Sarah J.</p>
                                   <div className="flex text-yellow-400"><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /></div>
                               </div>
                            </div>
                            <p className="text-slate-600">"StorySpark is a game-changer for bedtime. My kids are always excited for their new personalized story!"</p>
                        </div>
                        <div className="bg-sky-50 p-6 rounded-lg">
                            <div className="flex items-center mb-4">
                               <img src="https://picsum.photos/seed/person2/50/50" alt="Parent" className="w-12 h-12 rounded-full mr-4" />
                               <div>
                                   <p className="font-bold text-slate-800">Mike R.</p>
                                   <div className="flex text-yellow-400"><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /><StarIcon className="w-5 h-5" /></div>
                               </div>
                            </div>
                            <p className="text-slate-600">"The Q&A feature is genius. It helps my daughter engage with the story and improves her comprehension."</p>
                        </div>
                    </div>
                 </div>
            </section>
        </div>
    );
};

// Sub-components for CreatePage
const StoryForm: React.FC<{ 
    onSubmit: (config: StoryConfiguration) => void; 
}> = ({ onSubmit }) => {
    const [config, setConfig] = useState<StoryConfiguration>({
        topic: 'A brave knight and a friendly dragon',
        category: CATEGORIES[0],
        length: STORY_LENGTHS.short,
        language: LANGUAGES[0],
        voiceStyle: VOICE_STYLES[0]
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(config);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setConfig(prev => ({ ...prev, [name]: value }));
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-2xl shadow-lg max-w-2xl mx-auto">
            <div>
                <label htmlFor="topic" className="block text-lg font-bold text-slate-700 mb-2">What should the story be about?</label>
                <input
                    type="text"
                    id="topic"
                    name="topic"
                    value={config.topic}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-white"
                    placeholder="e.g., A curious astronaut"
                    required
                />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
                <div>
                    <label htmlFor="category" className="block text-lg font-bold text-slate-700 mb-2">Category</label>
                    <select id="category" name="category" value={config.category} onChange={handleChange} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-white">
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="length" className="block text-lg font-bold text-slate-700 mb-2">Story Length</label>
                    <select id="length" name="length" value={config.length} onChange={handleChange} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-white">
                        {Object.entries(STORY_LENGTHS).map(([key, value]) => <option key={key} value={value}>{key.charAt(0).toUpperCase() + key.slice(1)}</option>)}
                    </select>
                </div>
            </div>
            
             <div className="grid sm:grid-cols-2 gap-6">
                <div>
                    <label htmlFor="language" className="block text-lg font-bold text-slate-700 mb-2">Language</label>
                    <select id="language" name="language" value={config.language} onChange={handleChange} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-white">
                        {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="voiceStyle" className="block text-lg font-bold text-slate-700 mb-2">Narration Voice</label>
                    <select id="voiceStyle" name="voiceStyle" value={config.voiceStyle} onChange={handleChange} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition bg-white">
                        {VOICE_STYLES.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                </div>
            </div>

            <button type="submit" className="w-full bg-blue-600 text-white font-bold text-lg px-8 py-4 rounded-full shadow-lg hover:bg-blue-700 transition-all transform hover:scale-105 flex items-center justify-center">
                ✨ Spark a New Story!
            </button>
        </form>
    );
};

const ChatPanel: React.FC<{ story: Story, onNewMessage: (msg: ChatMessage) => void, messages: ChatMessage[], isAnswering: boolean }> = ({ story, onNewMessage, messages, isAnswering }) => {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [messages]);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !isAnswering) {
            onNewMessage({ sender: 'user', text: input });
            setInput('');
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-lg flex flex-col h-full max-h-[80vh]">
            <div className="p-4 border-b">
                <h3 className="text-lg font-bold text-slate-800 text-center">Chat about the Story</h3>
            </div>
            <div className="flex-grow p-4 space-y-4 overflow-y-auto">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-xl ${msg.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-800'}`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                {isAnswering && (
                    <div className="flex justify-start">
                         <div className="bg-slate-200 text-slate-800 px-4 py-2 rounded-xl">
                            <span className="animate-pulse">...</span>
                         </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSubmit} className="p-4 border-t flex items-center space-x-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask a question..."
                    className="flex-grow px-4 py-2 border border-slate-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    disabled={isAnswering}
                    aria-label="Ask a question about the story"
                />
                <button type="submit" className="bg-blue-500 text-white rounded-full p-3 hover:bg-blue-600 transition disabled:bg-slate-400" disabled={isAnswering} aria-label="Send message">
                    <SendIcon className="w-5 h-5"/>
                </button>
            </form>
        </div>
    );
};


const StoryDisplay: React.FC<{ story: Story, onReset: () => void }> = ({ story, onReset }) => {
    const { isSpeaking, isPaused, isGenerating, generationError, play, pause, resume, cancel } = useAudioPlayer();
    const { addFavorite, removeFavorite, isFavorite } = useFavoritesContext();
    const favorite = isFavorite(story.id);
    const [messages, setMessages] = useState<ChatMessage[]>([{ sender: 'ai', text: `Hi! I'm here to answer any questions you have about "${story.title}". What are you curious about?` }]);
    const [isAnswering, setIsAnswering] = useState(false);

    const handleFavoriteClick = () => {
        if (favorite) {
            removeFavorite(story.id);
        } else {
            addFavorite(story);
        }
    };
    
    const handlePlayOrResume = () => {
        if (isPaused) {
            resume();
        } else if (!isSpeaking) {
            play(story.content, story.voiceStyle);
        }
    };

    const handleNewMessage = async (msg: ChatMessage) => {
        const newMessages = [...messages, msg];
        setMessages(newMessages);
        setIsAnswering(true);
        try {
            const reply = await answerQuestion(story.content, msg.text);
            setMessages([...newMessages, { sender: 'ai', text: reply }]);
        } catch (error) {
             setMessages([...newMessages, { sender: 'ai', text: (error as Error).message }]);
        } finally {
            setIsAnswering(false);
        }
    };
    
    useEffect(() => {
        return () => {
            cancel();
            if (story.videoUrl && story.videoUrl.startsWith('blob:')) {
                URL.revokeObjectURL(story.videoUrl);
            }
        };
    }, [story.videoUrl, cancel]);

    return (
        <div className="w-full mx-auto animate-fade-in">
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-lg">
                    {story.videoUrl ? (
                        <video src={story.videoUrl} controls className="w-full h-auto object-cover rounded-lg mb-6 bg-slate-900" aria-label={`${story.title} video`}>
                            Your browser does not support the video tag.
                        </video>
                    ) : (
                        <img src={story.image} alt={story.title} className="w-full h-64 object-cover rounded-lg mb-6"/>
                    )}
                    
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <h2 className="text-3xl font-extrabold text-slate-800">{story.title}</h2>
                            <p className="text-md text-slate-500 font-semibold">{story.category} | Topic: {story.topic}</p>
                        </div>
                        <button onClick={handleFavoriteClick} className="text-red-500 hover:text-red-600 transition-colors p-2" aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}>
                             <HeartIcon className="w-8 h-8" isFilled={favorite} />
                        </button>
                    </div>

                    <div className="prose max-w-none text-slate-700 text-lg leading-relaxed whitespace-pre-wrap">{story.content}</div>

                    <div className="mt-8 pt-6 border-t">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <button
                                onClick={handlePlayOrResume}
                                disabled={(isSpeaking && !isPaused) || isGenerating}
                                className="flex items-center justify-center gap-2 w-48 bg-blue-600 text-white font-bold px-6 py-3 rounded-full shadow-lg hover:bg-blue-700 transition-all disabled:bg-slate-400"
                            >
                                {isGenerating ? (
                                    <LoaderIcon className="w-6 h-6" />
                                ) : (
                                    <>
                                        <PlayIcon className="w-6 h-6" />
                                        <span>{isPaused ? 'Resume' : 'Play Narration'}</span>
                                    </>
                                )}
                            </button>
                            <button
                                onClick={pause}
                                disabled={!isSpeaking || isPaused}
                                className="flex items-center justify-center gap-2 bg-yellow-500 text-white font-bold px-6 py-3 rounded-full shadow-lg hover:bg-yellow-600 transition-all disabled:bg-slate-400"
                            >
                                <PauseIcon className="w-6 h-6" />
                                <span>Pause</span>
                            </button>
                            <button
                                onClick={cancel}
                                disabled={!isSpeaking && !isPaused && !isGenerating}
                                className="flex items-center justify-center gap-2 bg-red-600 text-white font-bold px-6 py-3 rounded-full shadow-lg hover:bg-red-700 transition-all disabled:bg-slate-400"
                            >
                                <StopIcon className="w-6 h-6" />
                                <span>Stop</span>
                            </button>
                            <button onClick={onReset} className="font-bold text-slate-600 hover:text-blue-600 transition ml-auto">Create Another Story</button>
                        </div>
                         {generationError && <p className="text-red-600 mt-4 text-center font-semibold">Error: {generationError}</p>}
                    </div>
                </div>

                <div className="lg:col-span-1">
                   <ChatPanel story={story} onNewMessage={handleNewMessage} messages={messages} isAnswering={isAnswering}/>
                </div>
            </div>
        </div>
    );
};

const LoadingIndicator: React.FC = () => (
    <div className="flex flex-col items-center justify-center p-10 bg-white/80 rounded-2xl shadow-lg min-h-[400px] max-w-2xl mx-auto">
        <LoaderIcon className="w-16 h-16 text-blue-500" />
        <h2 className="mt-6 text-2xl font-bold text-slate-700 text-center">Crafting your story & animating its world...</h2>
        <p className="mt-2 text-slate-500 text-center">This magical process might take a minute. Please wait!</p>
    </div>
);

const CreatePage: React.FC = () => {
    const [story, setStory] = useState<Story | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const handleStoryCreate = async (newConfig: StoryConfiguration) => {
        setIsLoading(true);
        setError(null);
        setStory(null);

        try {
            const newStory = await generateStory(newConfig);
            setStory(newStory);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleReset = () => {
        setStory(null);
        setError(null);
    };

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
            {!story ? (
                <div>
                     <div className="text-center mb-10">
                        <h1 className="text-4xl font-extrabold text-slate-800">Create Your Own Adventure</h1>
                        <p className="mt-2 text-lg text-slate-600">Fill out the details below and let our AI bring your story to life!</p>
                    </div>
                    {isLoading ? (
                        <LoadingIndicator />
                    ) : (
                       <StoryForm onSubmit={handleStoryCreate} />
                    )}
                    {error && !isLoading && <p className="text-center text-red-500 mt-4">{error}</p>}
                </div>
            ) : (
                <StoryDisplay story={story} onReset={handleReset} />
            )}
        </div>
    );
};

const ExplorePage: React.FC = () => {
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-10">
                <h1 className="text-4xl font-extrabold text-slate-800">Explore Our Story Library</h1>
                <p className="mt-2 text-lg text-slate-600">Discover pre-made stories on a variety of exciting topics.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {SAMPLE_STORIES.map(story => <StoryCard key={story.id} story={story} />)}
            </div>
        </div>
    );
};

const FavoritesPage: React.FC = () => {
    const { favoriteStories } = useFavoritesContext();

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
             <div className="text-center mb-10">
                <h1 className="text-4xl font-extrabold text-slate-800">Your Favorite Stories</h1>
                <p className="mt-2 text-lg text-slate-600">All your bookmarked adventures in one place.</p>
            </div>
            {favoriteStories.length > 0 ? (
                 <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {favoriteStories.map(story => <StoryCard key={story.id} story={story} />)}
                </div>
            ) : (
                <div className="text-center bg-white p-10 rounded-xl shadow-md">
                    <p className="text-xl text-slate-600">You haven't favorited any stories yet.</p>
                    <p className="text-slate-500 mt-2">Click the ❤️ on a story to save it here!</p>
                    <Link to="/explore" className="mt-6 inline-block bg-blue-500 text-white font-bold px-6 py-3 rounded-full hover:bg-blue-600 transition">
                        Explore Stories
                    </Link>
                </div>
            )}
        </div>
    );
};


// --- APP ---

const App: React.FC = () => {
  return (
    <FavoritesProvider>
        <HashRouter>
            <div className="min-h-screen flex flex-col bg-sky-50 text-slate-800">
                <Navbar />
                <main className="flex-grow">
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/create" element={<CreatePage />} />
                        <Route path="/explore" element={<ExplorePage />} />
                        <Route path="/favorites" element={<FavoritesPage />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </HashRouter>
    </FavoritesProvider>
  );
};

export default App;