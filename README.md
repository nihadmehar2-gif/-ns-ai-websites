# N&S Ai — Website starter

A responsive ChatGPT-style AI chat website built with Next.js. It includes chat history saved in the browser, new/delete chats, dark/light mode, mobile sidebar, image attachments, and a server-side AI API route.

## 1) Requirements
- Node.js 18.17 or newer
- An OpenAI API key with API billing/credits enabled

## 2) Run on your computer

```bash
npm install
```

Copy `.env.example` to `.env.local`, then put your real key in `.env.local`:

```env
OPENAI_API_KEY=your_real_api_key
OPENAI_MODEL=gpt-4o-mini
```

Start the website:

```bash
npm run dev
```

Open http://localhost:3000

## 3) Deploy online (Vercel)
1. Upload this project to a private GitHub repository.
2. Import that repository into Vercel.
3. In Vercel → Project → Settings → Environment Variables, add `OPENAI_API_KEY` and its value. Add `OPENAI_MODEL` with `gpt-4o-mini` if desired.
4. Deploy or redeploy the project.

Do not put the API key in `app/page.js`, public files, or any browser code. Keep it only in `.env.local` locally and Vercel Environment Variables online.

## Notes
- Chat history is stored in the visitor's browser localStorage; there is no account/login or cloud sync in this starter.
- Image uploads are limited to 5 MB and are sent to the AI provider through the server API route.
- API usage may cost money. Set usage limits in your API provider dashboard.
- The interface uses original N&S Ai branding and is not an official OpenAI or ChatGPT website.
