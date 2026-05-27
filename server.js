const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors({
  origin: 'https://pitchcraft-frontend-xi.vercel.app', // Your production Vercel URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json());


/* =========================================================
   GEMINI INITIALIZATION 
========================================================= */
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Use 'gemini-2.5-flash' to match Google's active free-tier allocations
const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' });

/* =========================================================
   DATABASE CONNECTION
========================================================= */
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000, 
      socketTimeoutMS: 45000,
    });
    console.log('✅ Connected to MongoDB Database');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
  }
};
connectDB();

/* =========================================================
   SIMULATION SCHEMA
========================================================= */
const simulationSchema = new mongoose.Schema({
  email: String,
  scenario: String,
  transcript: [{ role: String, text: String }],
  evaluation: {
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' }
  }
}, { timestamps: true });

const Simulation = mongoose.model('Simulation', simulationSchema);

/* =========================================================
   GEMINI CHAT ROUTE
========================================================= */
app.post('/api/simulations/chat', async (req, res) => {
  try {
    const { scenario, message, history } = req.body;
    
    if (!scenario || !message) {
      return res.status(400).json({ success: false, error: 'Missing scenario or message' });
    }
    
    const formattedHistory = (history || [])
      .map(t => `${t.role === 'rep' || t.role === 'user' ? 'Candidate' : 'Interviewer'}: ${t.text}`)
      .join('\n');

    const prompt = `You are acting as an interviewer/prospect in this scenario: ${scenario}.\nKeep replies highly concise, conversational, and realistic.\n\nConversation history:\n${formattedHistory}\nCandidate: ${message}\nInterviewer:`;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return res.status(200).json({ success: true, reply });
  } catch (error) {
    console.error('Gemini Error:', error.message);
    if (error.status === 429) {
      return res.status(429).json({ success: false, error: 'Gemini API quota exceeded. Please wait 30 seconds.' });
    }
    return res.status(500).json({ success: false, error: error.message });
  }
});

/* =========================================================
   SAVE / SUBMIT SIMULATION ROUTES (Fixes Frontend 500 Error)
========================================================= */
// Handling /save endpoint
app.post('/api/simulations/save', async (req, res) => {
  try {
    const sim = new Simulation(req.body);
    await sim.save();
    return res.status(201).json({ success: true, message: 'Simulation saved successfully!' });
  } catch (err) {
    console.error('Save Error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Alias route to catch frontend requests pointed to /submit
app.post('/api/simulations/submit', async (req, res) => {
  try {
    const sim = new Simulation(req.body);
    await sim.save();
    return res.status(201).json({ success: true, message: 'Simulation submitted and processed!' });
  } catch (err) {
    console.error('Submit Route Error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});




/* =========================================================
   ANALYTICS ROUTE
========================================================= */
app.get('/api/simulations/analytics', async (req, res) => {
  try {
    // This fetches data from MongoDB to show on your dashboard
    const analytics = await Simulation.aggregate([
      {
        $group: {
          _id: '$scenario',
          averageScore: { $avg: '$evaluation.score' },
          totalAttempts: { $sum: 1 }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);
    return res.status(200).json({ success: true, data: analytics });
  } catch (error) {
    console.error('Analytics Error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

/* =========================================================
   SERVER INITIALIZATION
========================================================= */



app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running smoothly on port ${PORT}`);
});