# PitchCraft-AI Backend

This is the backend service for PitchCraft-AI, responsible for handling API requests, interacting with the Gemini API, and managing simulation data.

## Features
- **API Endpoints:** RESTful routes for pitch analysis and simulation analytics.
- **AI Integration:** Powered by Google Gemini 1.5 Flash.
- **Database:** Connected to MongoDB Atlas for persistent data storage.

## Prerequisites
- Node.js (v18+)
- MongoDB Atlas account
- Google Gemini API Key

## Setup
1. Clone the repository: `git clone <your-repo-url>`
2. Install dependencies: `npm install`
3. Create a `.env` file in the root directory:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   GEMINI_API_KEY=your_gemini_api_key
