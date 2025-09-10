import { Story } from './types';

export const CATEGORIES = ['Science', 'History', 'Adventure', 'Mythology', 'Fantasy'];
export const STORY_LENGTHS = {
    short: 'around 200 words',
    medium: 'around 400 words',
    long: 'around 600 words',
};
export const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Hindi'];
export const VOICE_STYLES = ['Puck', 'Kore', 'Zephyr', 'Leda', 'Charon', 'Achird', 'Sulafat'];

export const SAMPLE_STORIES: Story[] = [
    {
        id: 'solar-system-1',
        topic: 'The Solar System',
        title: 'A Journey Through the Solar System',
        content: 'Once upon a time, in a vast, sparkling galaxy, lived a family of planets orbiting a bright star called the Sun. The closest planet, Mercury, was small and speedy. Venus was hot and cloudy, while Earth was a beautiful blue and green jewel, full of life. Mars, the red planet, had giant volcanoes and dusty plains. Jupiter was a huge giant with a Great Red Spot, a storm bigger than Earth itself! Saturn wore beautiful rings made of ice and rock. Uranus and Neptune were icy, blue, and very far away. Together, they danced around the Sun, each on their own special path, making up our wonderful Solar System.',
        category: 'Science',
        voiceStyle: 'Puck',
        image: 'https://picsum.photos/seed/solarsystem/600/400'
    },
    {
        id: 'dinosaurs-1',
        topic: 'Dinosaurs',
        title: 'The Friendly T-Rex',
        content: 'Long, long ago, in a land covered with lush green ferns, lived a Tyrannosaurus Rex named Rexy. Unlike other T-Rexes, Rexy was gentle and loved to play. He had tiny arms but a giant heart. One day, he met a small, swift Velociraptor named Velo. Velo was scared at first, but Rexy just wanted to play hide-and-seek. They became the best of friends, proving that even the biggest dinosaurs could be the kindest. They explored the prehistoric world together, from the tallest volcanoes to the deepest swamps, having wonderful adventures.',
        category: 'Adventure',
        voiceStyle: 'Zephyr',
        image: 'https://picsum.photos/seed/dinosaur/600/400'
    },
    {
        id: 'gandhi-1',
        topic: 'Mahatma Gandhi',
        title: 'The Man of Peace',
        content: 'In a country called India, lived a great leader named Mahatma Gandhi. He was a simple man with a big idea: that you could win battles with peace and kindness instead of fighting. He taught everyone about non-violence, which he called "ahimsa." He walked thousands of miles to protest unfair rules, and many people joined him. He showed the world that a gentle spirit and a strong will could change the world. He is remembered as the "Father of the Nation" in India, a true hero of peace.',
        category: 'History',
        voiceStyle: 'Charon',
        image: 'https://picsum.photos/seed/history/600/400'
    }
];