
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const { messages } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Please send a message.' },
        { status: 400 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'AI is not connected yet. Please add OPENAI_API_KEY in Vercel Environment Variables.' },
        { status: 503 }
      );
    }

    const safeMessages = messages.slice(-20).map((message) => {
      const role =
        message.role === 'assistant' ? 'assistant' : 'user';

      const content =
        typeof message.content === 'string'
          ? message.content.slice(0, 12000)
          : message.content;

      return { role, content };
    });

    const response = await fetch(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are N&S Ai, a helpful, friendly, accurate AI assistant. Reply in the language used by the user. Use clear formatting and admit uncertainty when needed.',
            },
            ...safeMessages,
          ],
          temperature: 0.7,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const message =
        data?.error?.message ||
        'The AI provider returned an error.';

      return NextResponse.json(
        { error: message },
        { status: response.status }
      );
    }

    const answer = data?.choices?.[0]?.message?.content;

    if (!answer) {
      return NextResponse.json(
        { error: 'The AI returned an empty response.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ answer });

  } catch (error) {
    return NextResponse.json(
      {
        error:
          'Something went wrong while contacting the AI service.',
      },
      { status: 500 }
    );
  }
}
