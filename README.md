# CivicVoice — Speak. Report. Resolve.

> **Voice-first Civic Complaint Routing & AI-Generated Formal Representation Platform**

CivicVoice bridges the gap between citizens facing everyday civic grievances (potholes, garbage accumulation, sewage overflow, broken streetlights, electrical line hazards) and the responsible municipal bodies, utility boards, or NGOs.

Instead of navigating complex government hierarchies or getting lost in municipal portals, citizens simply narrate their problem naturally as a story using **Wispr Flow**. CivicVoice analyzes the story, determines the responsible statutory authority based on problem category and local jurisdiction, generates a professionally formatted Indian municipal grievance petition (PDF), and opens a pre-composed Gmail draft addressed directly to the verified official authority.

---

## Key Features

1. **Wispr Flow Voice Dictation & MCP Integration**
   - OS-level native voice typing directly into the story input box (`Win + Space` on Windows / `Option` on macOS).
   - Supports natural speech in **English, Tamil, and Tanglish** (mixed Tamil-English).
   - Official Wispr Flow Model Context Protocol (MCP) server support (`https://api.wisprflow.ai/connect/mcp`).

2. **Intelligent Story-to-Authority Routing**
   - Natural language extraction of problem category, subcategory, duration, urgency, and location particulars.
   - Jurisdiction-based routing matching complaints to statutory authorities (e.g. Greater Chennai Corporation, Thanjavur City Municipal Corporation, Chennai Metro Water, TANGEDCO, Blue Cross of India, TN Highways).
   - Transparent justification ("Why this authority?").
   - Critical electrical hazard warnings (e.g. 10m safety perimeter for fallen wires, 1912 emergency hotline).
   - Clarification prompts when jurisdiction or essential details are missing (never fabricates locations).

3. **AI-Generated Formal Representation PDF**
   - Generates a downloadable, print-ready formal petition letter adhering to Indian municipal representation standards.
   - Includes CivicVoice Docket Reference ID, geocoordinates, problem particulars, public safety impact assessment, statutory prayer under Citizen Charter norms, and citizen legal verification block.

4. **Official Gmail Routing**
   - Launches a prefilled Gmail compose draft addressed to verified official authority emails (e.g. `commr.thanjavur@tn.gov.in`).
   - Prefilled formal subject line and letter body referencing the attached petition PDF.
   - Clear guidance for citizens to attach the downloaded PDF before sending.
   - Status integrity tracking (`Email Draft Prepared` ➔ `Sent to Authority`).

5. **Multi-Role Civic Governance Portal**
   - **Citizen**: Voice-first narration, PDF generation, email routing, complaint tracking with timeline audit trail.
   - **Municipal Officer**: Assigned field worklist, status transitions, before/after resolution photo evidence.
   - **Administrator**: City-wide SLA overview, department performance analytics, officer assignments, verified authority directory.
   - **Interactive Civic Map**: Visualizes grievances across wards.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Vite, Lucide Icons, Leaflet Maps, jsPDF
- **Backend**: Node.js, Express 5, SQL.js / Persistent JSON database, JWT authentication, Multer
- **Voice / AI**: Wispr Flow Voice Typing & MCP Protocol, Multi-lingual NLP Extraction

---

## Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation
```bash
# Clone the repository
git clone https://github.com/anumanth7/civic_sense.git
cd civic_sense

# Install root dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### Running Locally
```bash
# Build the frontend
npm run build

# Start the full-stack server
npm start
```

Open [http://localhost:5000](http://localhost:5000) in your browser.

---

## Verified Authority Directory

- **Thanjavur City Municipal Corporation (TCMC)** — `commr.thanjavur@tn.gov.in`
- **Greater Chennai Corporation (GCC)** — `commissioner@chennaicorporation.gov.in`
- **Chennai Metro Water & Sewerage Board (CMWSSB)** — `cmwssb@tn.gov.in`
- **TANGEDCO Minnagam** — `chairman@tnebnet.org` / Helpline: `1912`
- **Blue Cross of India** — `bluecrossofindia@gmail.com` / Helpline: `044-22354959`
- **Tamil Nadu Highways Department** — `cengg-highways@tn.gov.in`
- **Mudhalvarin Mugavari (CM Helpline)** — `cmcell@tn.gov.in` / Helpline: `1100`

---

## License
MIT License. Built for civic empowerment and public service excellence.
