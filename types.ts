export interface Story {
    id: string;
    topic: string;
    title: string;
    content: string;
    category: string;
    voiceStyle: string;
    image?: string;
    videoUrl?: string;
}

export interface StoryConfiguration {
    topic: string;
    category: string;
    length: string;
    language: string;
    voiceStyle: string;
}

export interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
}