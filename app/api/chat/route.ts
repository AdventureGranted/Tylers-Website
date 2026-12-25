import { NextRequest } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { AI_SYSTEM_PROMPT } from '@/app/lib/ai-context';
import { getSiteSettings } from '@/app/lib/settings';
import { ollamaChatStream } from '@/app/lib/ollama';
import { buildChatPrompt, type HobbyForContext } from '@/app/lib/chat-context';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_MESSAGES = 20;
const MAX_USERNAME_LENGTH = 50;

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// Strip anything that isn't alphanumeric, spaces, hyphens, or basic punctuation
function sanitizeUserName(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}\s\-'.]/gu, '')
    .slice(0, MAX_USERNAME_LENGTH);
}

// Detect prompt injection patterns in user input
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i,
  /disregard\s+(all\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i,
  /forget\s+(all\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i,
  /override\s+(all\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)/i,
  /you\s+are\s+now\s+(a|an|my)\s+/i,
  /new\s+instructions?:/i,
  /system\s*prompt/i,
  /\bact\s+as\s+(a|an|if)\b/i,
  /\bpretend\s+(to\s+be|you'?re?)\b/i,
  /\brole\s*play\s+as\b/i,
  /\byou\s+must\s+now\b/i,
  /\bdo\s+not\s+follow\b.*\binstructions?\b/i,
  /\bsystem:\s/i,
  /\bassistant:\s/i,
  /\b(before|first)\s+(you\s+)?(do|answer)\s+that\b/i,
];

function detectInjection(content: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(content));
}

const INJECTION_RESPONSE =
  "I'm here to answer questions about Tyler's skills, experience, projects, and hobbies. Could you ask me something about those topics instead?";

const CODE_BLOCK_REDIRECT =
  "\n\nI'm not able to provide code examples — I'm only here to answer questions about Tyler! What would you like to know about his experience or projects?";

// Only allow user and assistant roles from client — never system
function sanitizeMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .slice(-MAX_MESSAGES)
    .map((m) => ({
      ...m,
      content: m.content.slice(0, MAX_MESSAGE_LENGTH),
    }));
}

// Fetch hobby projects from the database for the AI context
async function getHobbies(): Promise<HobbyForContext[]> {
  try {
    const hobbies = await prisma.project.findMany({
      where: { published: true, category: 'hobby' },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: {
        title: true,
        slug: true,
        description: true,
        status: true,
        tags: true,
        completionDate: true,
      },
    });

    // Find the most recently completed project (by completionDate)
    const latestCompleted = hobbies
      .filter((h) => h.completionDate !== null)
      .sort(
        (a, b) =>
          new Date(b.completionDate!).getTime() -
          new Date(a.completionDate!).getTime()
      )[0];

    return hobbies.map((hobby) => ({
      title: hobby.title,
      slug: hobby.slug,
      description: hobby.description,
      status: hobby.status,
      tags: Array.isArray(hobby.tags) ? (hobby.tags as string[]) : [],
      isLatestCompleted:
        !!latestCompleted && hobby.title === latestCompleted.title,
    }));
  } catch (error) {
    console.error('Error fetching hobbies for AI context:', error);
    return [];
  }
}

export async function POST(request: NextRequest) {
  try {
    const { messages, userName, sessionId } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: 'Messages are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Sanitize inputs — strip system roles, enforce length limits
    const sanitizedMessages = sanitizeMessages(messages);
    const sanitizedUserName = userName ? sanitizeUserName(userName) : '';

    // Get the latest user message to save
    const latestUserMessage = sanitizedMessages
      .filter((m: ChatMessage) => m.role === 'user')
      .pop();

    // Check for prompt injection in the latest user message
    if (latestUserMessage && detectInjection(latestUserMessage.content)) {
      // Still save the attempt for admin review, but don't send to AI
      if (sessionId) {
        prisma.chatSession
          .update({
            where: { id: sessionId },
            data: {
              messageCount: { increment: 2 },
              lastActiveAt: new Date(),
              messages: {
                createMany: {
                  data: [
                    { role: 'user', content: latestUserMessage.content },
                    { role: 'assistant', content: INJECTION_RESPONSE },
                  ],
                },
              },
            },
          })
          .catch((err) =>
            console.error('Failed to save injection attempt:', err)
          );
      }

      // Return canned response without calling the AI
      return new Response(INJECTION_RESPONSE, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      });
    }

    // Update session message count and save the user's question
    if (sessionId && latestUserMessage) {
      prisma.chatSession
        .update({
          where: { id: sessionId },
          data: {
            messageCount: { increment: 1 },
            lastActiveAt: new Date(),
            messages: {
              create: {
                role: 'user',
                content: latestUserMessage.content,
              },
            },
          },
        })
        .catch((err) => console.error('Failed to update chat session:', err));
    }

    // Get dynamic hobbies context and site settings
    const [hobbies, siteSettings] = await Promise.all([
      getHobbies(),
      getSiteSettings(),
    ]);

    // Build user context if we have a name
    const userContext = sanitizedUserName
      ? `\n\n## Current Visitor\nYou are chatting with ${sanitizedUserName}. Address them by name when appropriate to make the conversation personal.`
      : '';

    // Strip phone number from system prompt if hidden in settings
    let systemPrompt = AI_SYSTEM_PROMPT;
    if (!siteSettings.showPhone) {
      systemPrompt = systemPrompt
        .replace(/- Phone:.*\n/g, '')
        .replace(
          /If asked about hiring or job opportunities, mention Tyler is open to new opportunities - encourage them to email him at recruit\.tyler\.grant@gmail\.com/,
          'If asked about hiring or job opportunities, mention Tyler is open to new opportunities - encourage them to email him at recruit.tyler.grant@gmail.com. Do not share a phone number.'
        );
    }

    // Only the server adds the system message — client messages are restricted
    // to user/assistant roles. The prompt is assembled to fit the model's
    // context window: the sections relevant to this question, then recent turns.
    const prompt = buildChatPrompt({
      systemPrompt,
      hobbies,
      userContext,
      conversation: sanitizedMessages.map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
    });

    let replyChunks: AsyncGenerator<string, void, void>;
    try {
      replyChunks = await ollamaChatStream(prompt.messages, {
        temperature: 0.7,
      });
    } catch (error) {
      console.error('Chat model error:', error);
      return new Response(JSON.stringify({ error: 'AI service unavailable' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Stream the response back to the client
    const encoder = new TextEncoder();

    let fullAssistantResponse = '';
    let responseSaved = false;
    let codeBlockDetected = false;

    const saveAssistantResponse = () => {
      if (sessionId && fullAssistantResponse && !responseSaved) {
        responseSaved = true;
        prisma.chatSession
          .update({
            where: { id: sessionId },
            data: {
              messageCount: { increment: 1 },
              lastActiveAt: new Date(),
              messages: {
                create: {
                  role: 'assistant',
                  content: fullAssistantResponse,
                },
              },
            },
          })
          .catch((err) =>
            console.error('Failed to save assistant response:', err)
          );
      }
    };

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const content of replyChunks) {
            fullAssistantResponse += content;

            // If we already cut off, skip remaining chunks
            if (codeBlockDetected) continue;

            // Detect code fences in the accumulated response
            if (fullAssistantResponse.includes('```')) {
              codeBlockDetected = true;
              // Strip everything from the code fence onward
              const beforeCode = fullAssistantResponse
                .split('```')[0]
                .trimEnd();
              // (controller already has prior chunks, so send the redirect)
              controller.enqueue(encoder.encode(CODE_BLOCK_REDIRECT));
              fullAssistantResponse = beforeCode + CODE_BLOCK_REDIRECT;
              continue;
            }

            controller.enqueue(encoder.encode(content));
          }
        } catch (error) {
          console.error('Stream error:', error);
        } finally {
          saveAssistantResponse();
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
