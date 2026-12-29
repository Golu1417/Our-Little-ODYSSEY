// Romantic Personalization Engine — 6 tone categories, zero invented dates or fake events!
export type NoteTone =
  | 'Sweet & Affectionate'
  | 'Nostalgic'
  | 'Emotional'
  | 'Playful'
  | 'Romantic'
  | 'Deeply Personal';

export const NOTE_TONES: NoteTone[] = [
  'Sweet & Affectionate',
  'Nostalgic',
  'Emotional',
  'Playful',
  'Romantic',
  'Deeply Personal',
];

const TEMPLATES: Record<NoteTone, string[]> = {
  'Sweet & Affectionate': [
    'Looking at "{title}" still brings the softest smile to my face — you always make every frame feel warmer.',
    'There is something effortless about how happy I feel right beside you in "{title}".',
  ],
  Nostalgic: [
    'Every time I pause on "{title}", it feels like stepping right back into the warmth of that moment with you.',
    'I am so glad we saved "{title}" — keeping small pieces of our 2026 means everything to me.',
  ],
  Emotional: [
    '"{title}" reminds me why I am so grateful for your patience, your kindness, and the way you care.',
    'Seeing "{title}" reminds me that real happiness is often quiet, gentle, and sitting right next to you.',
  ],
  Playful: [
    'Okay, honestly — "{title}" is proof we have way too much fun just being ourselves together.',
    'Still laughing thinking about "{title}". Let us make plenty more chaotic, happy frames like this.',
  ],
  Romantic: [
    'Out of all the light in 2026, my favorite glow will always be the way you look in "{title}".',
    'If I could freeze one feeling forever, it would feel a lot like looking at "{title}" with you.',
  ],
  'Deeply Personal': [
    '"{title}" belongs near the very heart of Our Little ODYSSEY — thank you for sharing this real piece of life with me, Naina.',
    'No matter how many years pass after 2026, "{title}" will always hold a quiet, irreplaceable place in my story.',
  ],
};

export function generatePersonalizedNote(title: string, tone: NoteTone, seed = 0): string {
  const pool = TEMPLATES[tone];
  const tpl = pool[Math.abs(seed) % pool.length];
  return tpl.replace(/\{title\}/g, title.trim() || 'this memory');
}
