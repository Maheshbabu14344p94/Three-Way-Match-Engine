import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { promptFor, schemas } from '../prompts/documentPrompts.js';

function parseJson(text) {
  const cleaned = String(text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned);
}

export async function extractDocument({ filePath, mimeType, documentType }) {
  if (!env.geminiApiKey) {
    throw Object.assign(new Error('GEMINI_API_KEY is not configured'), { status: 503, code: 'gemini_not_configured' });
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  let lastError;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const uploadedFile = await ai.files.upload({
        file: path.resolve(filePath),
        config: { mimeType }
      });

      const response = await ai.models.generateContent({
        model: env.geminiModel,
        contents: [
          { fileData: { fileUri: uploadedFile.uri, mimeType: uploadedFile.mimeType || mimeType } },
          { text: promptFor(documentType) }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: schemas[documentType]
        }
      });

      return parseJson(response.text);
    } catch (error) {
      lastError = error;
    }
  }

  const error = new Error(`Gemini extraction failed after retry: ${lastError?.message || 'unknown error'}`);
  error.status = 422;
  error.code = 'gemini_extraction_failed';
  throw error;
}
