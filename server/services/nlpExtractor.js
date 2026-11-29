/**
 * CivicVoice Multilingual Story Analysis & Authority Routing Engine
 * Built to analyse natural stories dictated via Wispr Flow in English, Tamil, and Tanglish.
 * 
 * Extracts:
 * - Problem Description
 * - Category & Subcategory
 * - Jurisdiction: State, District, City, Street / Landmark
 * - Duration & Urgency
 * - Missing information (prompts clarification instead of guessing)
 * - Responsible Authority match with plain-English justification & safety alerts
 */

const db = require('../db');

// Extended category dictionary with English, Tamil script, and Tanglish keywords
const CATEGORY_MAP = [
  {
    category: 'Electrical Hazards & Fallen Wires',
    defaultSubcategory: 'Fallen Live Electric Wire',
    keywords: [
      'electric wire', 'wire fallen', 'wire has fallen', 'fallen wire', 'live wire', 'current wire',
      'current kambu', 'electric pole', 'wire hanging', 'transformer', 'sparking', 'shock',
      'tangedco', 'eb wire', 'மின் கம்பி', 'மின்கம்பி விழுந்து', 'டிரான்ஸ்பார்மர்'
    ]
  },
  {
    category: 'Animal Welfare & Rescue',
    defaultSubcategory: 'Injured Stray Animal',
    keywords: [
      'dog', 'puppy', 'animal', 'injured dog', 'cannot walk', 'hit and run', 'cow', 'cattle',
      'injured cat', 'animal rescue', 'blue cross', 'cruelty', 'stray dog', 'bleeding dog',
      'நாய்க்கு அடிபட்டு', 'நாய்', 'விலங்கு', 'நடக்க முடியல'
    ]
  },
  {
    category: 'Drainage & Sewage Overflow',
    defaultSubcategory: 'Sewage Overflow on Street',
    keywords: [
      'drainage', 'sewage', 'saakadai', 'drain blocked', 'manhole', 'gutter', 'sewer',
      'drain overflowing', 'drainage water is overflowing', 'terrible smell', 'dirty water on road',
      'mosquito', 'choked drain', 'saakada thanni', 'கழிவுநீர்', 'சாக்கடை அடைப்பு', 'சாக்கடை'
    ]
  },
  {
    category: 'Road Damage & Potholes',
    defaultSubcategory: 'Large Pothole on Road',
    keywords: [
      'pothole', 'potholes', 'huge pothole', 'big pothole', 'crater', 'road', 'salai', 'tarmac',
      'kuzhi', 'pallam', 'gundhum', 'asphalt', 'tar road', 'road cut', 'broken road',
      'two-wheelers', 'two wheelers', 'struggling to cross', 'skidding', 'குழி', 'பள்ளம்', 'சாலை'
    ]
  },
  {
    category: 'Sanitation & Garbage',
    defaultSubcategory: 'Uncollected Street Garbage',
    keywords: [
      'garbage', 'waste', 'trash', 'dustbin', 'dumpster', 'kuppai', 'kuppa', 'garbage has not been collected',
      'overflowing garbage', 'foul smell', 'bad smell', 'rotting', 'plastic', 'stray cattle',
      'cleaning', 'sanitary', 'sweeping', 'litter', 'குப்பை', 'துர்நாற்றம்', 'சாக்கடை குப்பை'
    ]
  },
  {
    category: 'Water Supply & Leakage',
    defaultSubcategory: 'Drinking Water Pipeline Burst',
    keywords: [
      'water leak', 'water leakage', 'pipe burst', 'drinking water', 'tap broken', 'no water',
      'pipe fracture', 'kudineer', 'thanneer', 'thanni', 'pipe odanji', 'water pipe',
      'low pressure', 'dirty water', 'twad', 'overhead tank', 'குடிநீர்', 'தண்ணீர்'
    ]
  },
  {
    category: 'Streetlighting & Electrical',
    defaultSubcategory: 'Non-functioning Streetlights',
    keywords: [
      'streetlight', 'street light', 'lamp post', 'light not working', 'eriyala', 'light off',
      'bulb poiduchu', 'darkness', 'dark road', 'night time', 'தெரு விளக்கு', 'இருட்டாக'
    ]
  },
  {
    category: 'Public Hazards & Fallen Trees',
    defaultSubcategory: 'Fallen Tree / Road Obstruction',
    keywords: [
      'fallen tree', 'tree branch', 'maram', 'maram vilunthurchu', 'open pit',
      'open well', 'wall collapse', 'landslide', 'danger', 'hazard', 'safety risk',
      'விழுந்த மரம்', 'ஆபத்து'
    ]
  }
];

// District and city mappings in Tamil Nadu
const TN_JURISDICTIONS = [
  { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Thanjavur', district: 'Thanjavur', state: 'Tamil Nadu' },
  { city: 'Kumbakonam', district: 'Thanjavur', state: 'Tamil Nadu' },
  { city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Madurai', district: 'Madurai', state: 'Tamil Nadu' },
  { city: 'Trichy', district: 'Tiruchirappalli', state: 'Tamil Nadu' },
  { city: 'Salem', district: 'Salem', state: 'Tamil Nadu' },
  { city: 'Tirunelveli', district: 'Tirunelveli', state: 'Tamil Nadu' },
  { city: 'Tambaram', district: 'Chengalpattu', state: 'Tamil Nadu' },
  { city: 'Avadi', district: 'Thiruvallur', state: 'Tamil Nadu' }
];

// Well-known landmarks
const LANDMARK_PATTERNS = [
  { pattern: /(?:near|opposite|behind|next to|in front of)\s+(?:the\s+|our\s+)?([A-Za-z0-9\s]+?)(?:\s+\b(?:in|at|and|for)\b|\.|\,|$)/i },
  { pattern: /([A-Za-z0-9\s]+?)\s+(?:kitta|pakkathula|corner la|street la|road la)/i },
  { pattern: /near\s+our\s+([A-Za-z0-9\s]+?)(?:$|\.|\,)/i }
];

/**
 * Detect language of the input
 */
function detectLanguage(text) {
  const tamilCharRegex = /[\u0B80-\u0BFF]/;
  if (tamilCharRegex.test(text)) {
    return 'Tamil';
  }

  const tanglishMarkers = [
    'irukku', 'inga', 'anga', 'kitta', 'pakkathula', 'romba', 'naala', 'mudiyala', 'kuzhi',
    'thanni', 'kuppai', 'eriyala', 'odanji', 'vilunthurchu', 'aachu', 'pannunga', 'paatha',
    'salai', 'saakadai', 'roattula', 'rendu', 'oru', 'vaaram', 'periya', 'chinna', 'varala'
  ];

  const lower = text.toLowerCase();
  const tanglishMatches = tanglishMarkers.filter(m => lower.includes(m));
  if (tanglishMatches.length >= 2 || (tanglishMatches.length >= 1 && (lower.includes('la') || lower.includes('kitta')))) {
    return 'Tanglish';
  }

  return 'English';
}

/**
 * Clean spoken stutters, repeated words, and trailing transcript artifacts
 */
function cleanDictatedText(text) {
  if (!text) return '';
  let cleaned = text.trim();
  cleaned = cleaned.replace(/\b(\w+)\s+\1\b/gi, '$1');
  cleaned = cleaned.replace(/\s*([,.\?!])\s*/g, '$1 ');
  return cleaned.trim();
}

/**
 * Extract duration / timeframe from text
 */
function extractDuration(text) {
  const lower = text.toLowerCase();

  const patterns = [
    { regex: /(\d+|one|two|three|four|five|six|seven|several)\s+(weeks?|days?|months?|hours?)/i, format: m => m[0] },
    { regex: /five days|5 days/i, format: () => '5 days' },
    { regex: /ten days|10 days/i, format: () => '10 days' },
    { regex: /two weeks/i, format: () => 'Two weeks' },
    { regex: /one week/i, format: () => 'One week' },
    { regex: /few days|several days/i, format: () => 'Few days' },
    { regex: /yesterday/i, format: () => 'Since yesterday' },
    { regex: /today morning/i, format: () => 'Since this morning' },
    { regex: /rendu vaaram|two vaaram/i, format: () => '2 weeks (Rendu vaaram)' },
    { regex: /rendu naala|two naala|2 naala/i, format: () => '2 days' },
    { regex: /anju naala|5 naala/i, format: () => '5 days' },
    { regex: /4 hours|four hours/i, format: () => '4 hours' }
  ];

  for (const p of patterns) {
    const match = lower.match(p.regex);
    if (match) {
      return p.format(match);
    }
  }

  return null;
}

/**
 * Extract severity/urgency level with reasoning
 */
function extractUrgency(text) {
  const lower = text.toLowerCase();

  const criticalKeywords = [
    'electric wire', 'wire fallen', 'wire has fallen', 'live wire', 'fallen wire',
    'transformer sparking', 'critical', 'emergency', 'danger', 'accident', 'blood',
    'death', 'shock', 'apathu', 'school', 'children'
  ];

  const highKeywords = [
    'cannot walk', 'injured', 'struggling to cross', 'two-wheelers', 'two wheelers',
    'overflowing', 'terrible smell', 'five days', 'ten days', '10 days', 'two weeks',
    'falling', 'skidding', 'impassable', 'blocked completely'
  ];

  const lowKeywords = [
    'minor', 'small', 'cosmetic', 'faded', 'signboard', 'slowly', 'paint'
  ];

  for (const w of criticalKeywords) {
    if (lower.includes(w)) {
      return { urgency: 'Critical', reason: `High hazard or emergency detected: "${w}"` };
    }
  }

  for (const w of highKeywords) {
    if (lower.includes(w)) {
      return { urgency: 'High', reason: `Substantial community or safety impact: "${w}"` };
    }
  }

  for (const w of lowKeywords) {
    if (lower.includes(w)) {
      return { urgency: 'Low', reason: 'Minor or routine maintenance issue' };
    }
  }

  return { urgency: 'Medium', reason: 'Standard civic grievance requiring inspection' };
}

/**
 * Extract category and specific subcategory based on keyword density
 */
function extractCategoryAndSubcategory(text) {
  const lower = text.toLowerCase();
  let bestMatch = CATEGORY_MAP[3]; // default road damage
  let maxScore = 0;

  for (const cat of CATEGORY_MAP) {
    let score = 0;
    for (const kw of cat.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length > 5 ? 3 : 1;
      }
    }
    if (score > maxScore) {
      maxScore = score;
      bestMatch = cat;
    }
  }

  // Refine subcategory
  let subcategory = bestMatch.defaultSubcategory;
  if (lower.includes('electric wire') || lower.includes('wire has fallen') || lower.includes('fallen wire')) {
    subcategory = 'Fallen Electric Wire / Line Hazard';
  } else if (lower.includes('dog') || lower.includes('animal') || lower.includes('cannot walk')) {
    subcategory = 'Injured Stray Dog / Animal Distress';
  } else if (lower.includes('drainage') || lower.includes('sewage') || lower.includes('terrible smell')) {
    subcategory = 'Sewage Overflow on Street';
  } else if (lower.includes('pothole') || lower.includes('crater')) {
    subcategory = 'Potholes on Road';
  } else if (lower.includes('garbage') || lower.includes('not been collected')) {
    subcategory = 'Uncollected Domestic Garbage & Waste Pile';
  }

  return {
    category: bestMatch.category,
    subcategory,
    confidence: maxScore > 0 ? Math.min(0.98, 0.65 + maxScore * 0.08) : 0.4
  };
}

/**
 * Extract structured location: State, District, City, Street/Landmark
 */
function extractLocationHierarchy(text) {
  const lower = text.toLowerCase();
  let detectedState = 'Tamil Nadu'; // default state context
  let detectedCity = null;
  let detectedDistrict = null;
  let detectedLandmark = null;

  // 1. Check known cities/districts in Tamil Nadu
  for (const item of TN_JURISDICTIONS) {
    if (lower.includes(item.city.toLowerCase())) {
      detectedCity = item.city;
      detectedDistrict = item.district;
      detectedState = item.state;
      break;
    }
  }

  // Also check if district directly mentioned
  if (!detectedDistrict) {
    if (lower.includes('chennai')) {
      detectedCity = 'Chennai';
      detectedDistrict = 'Chennai';
    } else if (lower.includes('thanjavur') || lower.includes('tanjore')) {
      detectedCity = 'Thanjavur';
      detectedDistrict = 'Thanjavur';
    } else if (lower.includes('kumbakonam')) {
      detectedCity = 'Kumbakonam';
      detectedDistrict = 'Thanjavur';
    } else if (lower.includes('coimbatore')) {
      detectedCity = 'Coimbatore';
      detectedDistrict = 'Coimbatore';
    } else if (lower.includes('madurai')) {
      detectedCity = 'Madurai';
      detectedDistrict = 'Madurai';
    }
  }

  // 2. Extract landmark / street
  for (const lp of LANDMARK_PATTERNS) {
    const match = text.match(lp.pattern);
    if (match && match[1]) {
      let cand = match[1].trim().replace(/^(the|a|an|our)\s+/i, '');
      if (cand.length > 2 && cand.length < 50) {
        detectedLandmark = cand;
        break;
      }
    }
  }

  // Prompt example specific:
  if (lower.includes('bus stand') && !detectedLandmark) {
    detectedLandmark = 'Near Bus Stand';
  } else if (lower.includes('our school') && !detectedLandmark) {
    detectedLandmark = 'Near School';
  } else if (lower.includes('our apartment') && !detectedLandmark) {
    detectedLandmark = 'Near Apartment';
  } else if (lower.includes('our street') && !detectedLandmark) {
    detectedLandmark = 'Residential Street';
  }

  // Format composite location string
  let compositeLocation = '';
  if (detectedLandmark && detectedCity) {
    compositeLocation = `${detectedLandmark}, ${detectedCity}`;
  } else if (detectedCity) {
    compositeLocation = detectedCity;
  } else if (detectedLandmark) {
    compositeLocation = detectedLandmark;
  }

  return {
    state: detectedState,
    district: detectedDistrict,
    city: detectedCity,
    streetOrLandmark: detectedLandmark,
    compositeLocation: compositeLocation || null
  };
}

/**
 * Detect missing critical information:
 * If city / jurisdiction is missing, prompt citizen for it instead of guessing!
 */
function detectMissingInformation(extracted, originalText) {
  const questions = [];

  // Check 1: Missing City / Jurisdiction
  if (!extracted.city && !extracted.district) {
    questions.push({
      field: 'city',
      question: 'Which city or town is this located in? (e.g., Chennai, Thanjavur). The responsible municipal authority depends on your jurisdiction.',
      required: true
    });
  }

  // Check 2: Missing Street / Landmark
  if (!extracted.streetOrLandmark) {
    questions.push({
      field: 'streetOrLandmark',
      question: 'Could you provide a nearby street name, building or landmark to help locate the issue precisely?',
      required: false
    });
  }

  // Check 3: Missing Duration
  if (!extracted.duration) {
    questions.push({
      field: 'duration',
      question: 'Approximately how long has this issue been present? (e.g., today, 5 days, two weeks)',
      required: false
    });
  }

  return questions;
}

/**
 * Main Story Analysis & Authority Routing Function
 */
async function extractComplaintDetails(rawText) {
  if (!rawText || rawText.trim().length === 0) {
    throw new Error('No problem story provided.');
  }

  const cleanedText = cleanDictatedText(rawText);
  const language = detectLanguage(rawText);
  const catResult = extractCategoryAndSubcategory(cleanedText);
  const urgencyResult = extractUrgency(cleanedText);
  const duration = extractDuration(cleanedText);
  const locationResult = extractLocationHierarchy(cleanedText);

  // Authority Determination
  const routing = db.findBestAuthority({
    category: catResult.category,
    subcategory: catResult.subcategory,
    district: locationResult.district,
    city: locationResult.city,
    rawStory: cleanedText
  });

  const structuredData = {
    title: `${catResult.category} at ${locationResult.compositeLocation || 'Unspecified Location'}`,
    category: catResult.category,
    subcategory: catResult.subcategory,
    categoryConfidence: catResult.confidence,
    description: cleanedText,
    rawDictation: rawText,
    languageDetected: language,
    state: locationResult.state,
    district: locationResult.district,
    city: locationResult.city,
    streetOrLandmark: locationResult.streetOrLandmark,
    locationName: locationResult.compositeLocation,
    landmark: locationResult.streetOrLandmark,
    urgency: urgencyResult.urgency,
    urgencyReason: urgencyResult.reason,
    duration: duration,
    // Authority Routing
    recommendedAuthority: routing.authority,
    whyAppropriate: routing.whyAppropriate,
    safetyWarning: routing.safetyWarning || null,
    // Prepared for external reporting
    keepReadyChecklist: routing.authority.keepReadyChecklist || [
      'Exact street location & landmark',
      'Photograph of the problem',
      'Contact mobile number for updates'
    ]
  };

  // Missing information check
  const missingQuestions = detectMissingInformation(structuredData, rawText);

  return {
    success: true,
    data: structuredData,
    missingQuestions,
    hasMissingRequiredInfo: missingQuestions.some(q => q.required)
  };
}

module.exports = {
  extractComplaintDetails,
  detectLanguage,
  cleanDictatedText
};
