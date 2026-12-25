import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

/**
 * Placeholders for the OpenAI calls, used when AI_MODE=mock.
 *
 * They are deterministic and make no network calls. Embeddings are built so that articles score
 * high against the topics they are about and low against others, which is enough to exercise
 * filtering; the exact scores are not comparable to real ones.
 */

const EMBEDDING_DIMENSIONS = 1536;
const WORDS_PER_MINUTE = 150;

// Words that suggest an article is about a topic. Each topic owns one embedding dimension.
const TOPIC_WORDS: Record<string, string> = {
  technology:
    'technology tech software hardware ai app apps computer chip chips gadget internet google apple microsoft smartphone robot cyber developer programming code data cloud startup',
  finance:
    'finance financial market markets stock stocks invest investor investors investing economy economic economics bank banks inflation crypto bitcoin fund funds currency interest rates shares',
  entertainment:
    'entertainment movie movies film films tv music celebrity actor actress album concert streaming netflix show series hollywood singer',
  health:
    'health wellness fitness medical medicine doctor doctors hospital disease vaccine patient patients nutrition mental therapy cancer virus',
  sports:
    'sports sport football soccer basketball tennis baseball match championship league player players coach olympic goal team cup tournament',
  politics:
    'politics political policy election elections president minister parliament congress senate government vote voters law campaign party',
  science:
    'science scientific scientists research researchers discovery space nasa physics biology climate planet species quantum telescope nature',
  business:
    'business company companies startup startups entrepreneur entrepreneurship ceo revenue profit retail merger acquisition industry corporate',
};

const TOPICS_BY_WORD = new Map<string, number[]>();
Object.values(TOPIC_WORDS).forEach((words, topic) => {
  for (const word of words.split(' ')) {
    TOPICS_BY_WORD.set(word, [...(TOPICS_BY_WORD.get(word) ?? []), topic]);
  }
});
const TOPIC_COUNT = Object.keys(TOPIC_WORDS).length;

const STOP_WORDS = new Set(
  'a an and are as at be but by for from has have he her his i in is it its keywords new not of on or our she that the their they this to topics was we were will with you your'.split(
    ' '
  )
);

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalize(vector: number[]): number[] {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return length === 0 ? vector : vector.map((value) => value / length);
}

export function mockEmbedding(text: string): number[] {
  const words = plainText(text).toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const wordVector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const topicVector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  let topicHits = 0;

  for (const word of words) {
    if (STOP_WORDS.has(word)) continue;

    const hash = crypto.createHash('md5').update(word).digest().readUInt32BE(0);
    wordVector[TOPIC_COUNT + (hash % (EMBEDDING_DIMENSIONS - TOPIC_COUNT))] += 1;

    const topics = TOPICS_BY_WORD.get(word) ?? [];
    if (topics.length > 0) topicHits++;
    for (const topic of topics) topicVector[topic] += 1;
  }

  // A single passing mention counts for less than an article full of topic words.
  const topicWeight = 3 * Math.min(1, topicHits / 3);
  const wordPart = normalize(wordVector);
  const topicPart = normalize(topicVector);
  const combined = wordPart.map((value, i) => value + topicWeight * topicPart[i]);

  // Never return all zeros: similarity to a zero vector is undefined.
  if (!combined.some((value) => value !== 0)) combined[EMBEDDING_DIMENSIONS - 1] = 1;
  return normalize(combined);
}

export function mockSummary(title: string, content: string): string {
  const text = plainText(content);
  if (!text) return title;
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  return (sentences ? sentences.slice(0, 2).join('') : text).trim().slice(0, 400);
}

export function mockEpisodeScript(
  summaries: Array<{ title: string; summary: string }>,
  durationMinutes: number
): string {
  const maxWords = durationMinutes * WORDS_PER_MINUTE;
  const intro = 'Welcome to RadiAi. This is a test briefing, assembled without AI.';
  const outro = "That's all for this test briefing. Thanks for listening.";

  const parts = [intro];
  let words = countWords(intro) + countWords(outro);
  for (const { title, summary } of summaries) {
    const item = `${title.replace(/[.!?]*$/, '')}. ${summary}`;
    if (words + countWords(item) > maxWords) break;
    parts.push(item);
    words += countWords(item);
  }
  parts.push(outro);
  return parts.join('\n\n');
}

export function mockAnswer(
  question: string,
  articles: Array<{ title: string; summary: string }>
): string {
  const source = articles[0];
  return source
    ? `Placeholder answer to "${question}", based on "${source.title}": ${source.summary}`
    : `Placeholder answer to "${question}": no related articles were found.`;
}

/**
 * A spoken placeholder clip, repeated to roughly match the script's length.
 * The clip is constant-bitrate MP3 without headers, so repeating its bytes gives a valid file.
 */
export function mockAudio(scriptText: string): Buffer {
  const clip = fs.readFileSync(path.join(__dirname, '../../assets/mock-episode.mp3'));
  const clipSeconds = (clip.length * 8) / 32_000;
  const scriptSeconds = (countWords(scriptText) / WORDS_PER_MINUTE) * 60;
  const repeats = Math.max(1, Math.round(scriptSeconds / clipSeconds));
  return Buffer.concat(new Array<Buffer>(repeats).fill(clip));
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
