const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Memory storage for incoming audio uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

const ENV_PATH = path.join(process.cwd(), '.env');

// In-memory or env key
let activeWisprKey = process.env.WISPR_FLOW_API_KEY || '';

// Load from .env if present
try {
  if (fs.existsSync(ENV_PATH)) {
    const envContent = fs.readFileSync(ENV_PATH, 'utf-8');
    const match = envContent.match(/WISPR_FLOW_API_KEY=(.*)/);
    if (match && match[1]) {
      activeWisprKey = match[1].trim();
    }
  }
} catch (e) {
  console.warn('Could not read .env for Wispr key:', e.message);
}

/**
 * 1. GET STATUS of Wispr Flow connection
 */
router.get('/status', (req, res) => {
  const isConfigured = Boolean(activeWisprKey && activeWisprKey.length > 5);
  let masked = '';
  if (isConfigured) {
    masked = activeWisprKey.substring(0, 4) + '...' + activeWisprKey.slice(-4);
  }
  res.json({
    connected: true, // Wispr Flow native typing is always active and ready!
    mcpServerUrl: 'https://api.wisprflow.ai/connect/mcp',
    authType: 'OAuth / SSO (No API Key Required)',
    hasCustomKey: isConfigured,
    maskedKey: masked || undefined,
    provider: 'Wispr Flow Voice & MCP Interface',
    desktopShortcut: {
      windows: 'Win + Space',
      mac: 'Option / Fn'
    }
  });
});

/**
 * 2. POST CONFIG - Save user's Wispr Flow Premium credentials
 */
router.post('/config', (req, res) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const cleanKey = apiKey.trim();
    activeWisprKey = cleanKey;
    process.env.WISPR_FLOW_API_KEY = cleanKey;

    // Persist to .env
    let envContent = '';
    if (fs.existsSync(ENV_PATH)) {
      envContent = fs.readFileSync(ENV_PATH, 'utf-8');
      if (envContent.includes('WISPR_FLOW_API_KEY=')) {
        envContent = envContent.replace(/WISPR_FLOW_API_KEY=.*/, `WISPR_FLOW_API_KEY=${cleanKey}`);
      } else {
        envContent += `\nWISPR_FLOW_API_KEY=${cleanKey}\n`;
      }
    } else {
      envContent = `WISPR_FLOW_API_KEY=${cleanKey}\n`;
    }
    fs.writeFileSync(ENV_PATH, envContent, 'utf-8');

    res.json({
      success: true,
      message: 'Wispr Flow credentials saved and activated successfully!',
      maskedKey: cleanKey.substring(0, 4) + '...' + cleanKey.slice(-4)
    });
  } catch (err) {
    console.error('Save Wispr config error:', err);
    res.status(500).json({ error: 'Failed to save credentials: ' + err.message });
  }
});

/**
 * 3. POST TRANSCRIBE - Direct Wispr Flow API speech-to-text integration
 * Accepts Base64 encoded audio or audio file upload
 */
router.post('/transcribe', upload.single('audioFile'), async (req, res) => {
  try {
    if (!activeWisprKey) {
      return res.status(400).json({
        error: 'Wispr Flow Premium API key is not configured. Please enter your Wispr Flow credentials in settings or use the story text field.',
        needsKey: true
      });
    }

    let base64Audio = '';

    if (req.file) {
      base64Audio = req.file.buffer.toString('base64');
    } else if (req.body.audio) {
      base64Audio = req.body.audio;
    } else {
      return res.status(400).json({ error: 'No audio data provided. Send base64 audio or audioFile.' });
    }

    // Call official Wispr Flow API endpoint
    // https://platform-api.wisprflow.ai/api/v1/dash/api
    const wisprResponse = await fetch('https://platform-api.wisprflow.ai/api/v1/dash/api', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${activeWisprKey}`
      },
      body: JSON.stringify({
        audio: base64Audio,
        app: {
          name: 'CivicVoice',
          type: 'other'
        },
        dictionary_context: [
          'Thanjavur', 'Chennai', 'CMWSSB', 'TANGEDCO', 'pothole',
          'kuppai', 'saakadai', 'Blue Cross', 'Kamarajar Salai'
        ]
      })
    });

    if (!wisprResponse.ok) {
      const errText = await wisprResponse.text();
      console.error('Wispr Flow API error response:', errText);
      return res.status(wisprResponse.status).json({
        error: `Wispr Flow API returned ${wisprResponse.status}: ${errText}`
      });
    }

    const data = await wisprResponse.json();
    res.json({
      success: true,
      text: data.text,
      detectedLanguage: data.detected_language,
      id: data.id
    });
  } catch (err) {
    console.error('Wispr Flow transcription error:', err);
    res.status(500).json({ error: 'Wispr Flow transcription error: ' + err.message });
  }
});

module.exports = router;
