import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import * as dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  app.post('/api/study-guide', async (req, res) => {
    try {
      const { age, topic } = req.body;

      if (!age || !topic) {
        return res.status(400).json({ error: 'Age and topic are required.' });
      }

      let response;
      let retries = 3;
      let delay = 1000;

      while (true) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: `Create a Bible study guide for a group of ${age}-year-olds on the topic of "${topic}". Provide relevant Bible passages and engaging group activities suitable for their age.`,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  passages: {
                    type: Type.ARRAY,
                    description: 'A list of relevant Bible passages.',
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        reference: { type: Type.STRING, description: 'Book Chapter:Verse (e.g., John 3:16)' },
                        text: { type: Type.STRING, description: 'The text of the passage.' },
                        explanation: { type: Type.STRING, description: 'Explanation of the passage relevant to the topic and age group.' },
                      },
                      required: ['reference', 'text', 'explanation']
                    }
                  },
                  activities: {
                    type: Type.ARRAY,
                    description: 'A list of group activities related to the topic.',
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING, description: 'Title of the activity.' },
                        description: { type: Type.STRING, description: 'Detailed description of how to run the activity.' },
                        duration: { type: Type.STRING, description: 'Estimated duration (e.g., "15 mins").' },
                      },
                      required: ['title', 'description', 'duration']
                    }
                  }
                },
                required: ['passages', 'activities']
              }
            }
          });
          break; // success
        } catch (error: any) {
          retries--;
          const isRetryable = error?.status === 503 || error?.status === 429 || error?.message?.includes('503') || error?.message?.includes('429') || error?.message?.includes('high demand') || error?.message?.includes('UNAVAILABLE');
          
          if (isRetryable && retries > 0) {
            console.log(`API high demand/rate limited. Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
          } else {
            if (isRetryable) {
              throw new Error("The AI model is currently experiencing high demand. Please try again in a few moments.");
            }
            throw error;
          }
        }
      }

      const data = JSON.parse(response.text || '{}');
      res.json(data);
    } catch (error: any) {
      console.error('Error generating study guide:', error);
      res.status(500).json({ error: error.message || 'Failed to generate study guide.' });
    }
  });

  app.post('/api/feedback', (req, res) => {
    try {
      const { type, feedback, age, topic, content } = req.body;
      console.log(`[Feedback Log] ${feedback.toUpperCase()} for ${type} on topic "${topic}" (Age: ${age})`);
      console.log(`Content Data:`, JSON.stringify(content, null, 2));
      res.json({ success: true });
    } catch (error) {
      console.error('Error logging feedback:', error);
      res.status(500).json({ error: 'Failed to log feedback.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
