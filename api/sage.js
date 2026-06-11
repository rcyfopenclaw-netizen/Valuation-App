// api/sage.js
export default async function handler(req, res) {
  // 1. Block anything that isn't a POST request
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  // 2. Safely grab your Gemini Key from the secure environment
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return res.status(500).json({ error: "Missing Gemini API Key on backend server." });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${geminiApiKey}`;

  try {
    // 3. Forward the exact payload from your React frontend directly to Gemini
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body) 
    });

    const data = await response.json();

    // 4. Return errors cleanly if Gemini is unhappy
    if (!response.ok) {
        return res.status(response.status).json(data);
    }

    // 5. Send the successful qualitative analysis back to your React app!
    return res.status(200).json(data);
    
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
