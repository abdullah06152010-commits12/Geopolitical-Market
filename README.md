# Geopolitical Market Pulse Dashboard



## Setup Steps

### 1. Install Node.js
Download from https://nodejs.org (version 18 or higher)

### 2. Install dependencies
Open PowerShell in this folder and run:
```
npm install
```

### 3. Get OpenRouter API Key
- Go to https://openrouter.ai/keys
- Sign up (free tier available)
- Create an API key

### 4. Add API key to .env file
Open the .env file and replace the placeholder with your real key:
```
VITE_OPENROUTER_API_KEY=sk-or-your-real-key-here
```

### 5. Run the project
```
npm run dev
```

Open http://localhost:5173 in your browser.

## Features

- Live data from GDELT, Stooq, Frankfurter APIs
- AI Event Analyser
- AI Sentiment Classifier
- AI Q&A Chatbot
- AI Daily Briefing Generator

## Data Sources

1. GDELT Project 2.0 - Global news events
2. Stooq.com - Stock market data
3. Frankfurter - Foreign exchange rates
4. OpenRouter (google/gemma-4-31b-it:free) - Analysis and chat

## Troubleshooting

If npm install fails: try running PowerShell as Administrator

If charts dont show: delete node_modules folder and run npm install again

If AI says error: check your API key in .env file
