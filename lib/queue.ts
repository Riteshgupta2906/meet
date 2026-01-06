import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

// Create Redis client for publishing
export const redisPublisher = new Redis(REDIS_URL);

redisPublisher.on('error', (error) => {
  console.error('Redis Publisher error:', error);
});

redisPublisher.on('connect', () => {
  console.log('Redis Publisher connected');
});

// Interface for interview message
export interface InterviewStartMessage {
  sessionId: string;
  timestamp: string;
}

// Function to publish interview start event
export async function publishInterviewStart(sessionId: string): Promise<void> {
  const message: InterviewStartMessage = {
    sessionId,
    timestamp: new Date().toISOString(),
  };

  try {
    await redisPublisher.publish('interview:start', JSON.stringify(message));
    console.log(`Published interview start for session: ${sessionId}`);
  } catch (error) {
    console.error('Failed to publish to Redis:', error);
    throw error;
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  redisPublisher.quit();
});
