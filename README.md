# Ambient WFPB Pantry

Voice-activated Whole Food Plant-Based recipe generator for Mastering Diabetes protocol.

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up API Key
Create a `.env.local` file in the project root:
```bash
VITE_GEMINI_API_KEY=your_key_here
```

Get your free Google Generative AI API key here: https://aistudio.google.com/app/apikeys

### 3. Run Development Server
```bash
npm run dev
```

The app will open automatically at `http://localhost:5173`

## Features

- **Voice Input**: Speak ingredients; the Web Speech API transcribes them
- **Manual Editing**: Edit transcribed text before generating recipe
- **AI-Powered Recipes**: Google Gemini generates WFPB recipes adhering to strict protocol
- **Medical Insights**: Each recipe includes an "Insulin Sensitivity Note" explaining glycemic benefits
- **Responsive Design**: Optimized for desktop and tablet use

## Protocol Compliance

All recipes follow the Mastering Diabetes protocol:
- ✅ No added oils
- ✅ Low fat (nuts/avocados limited)
- ✅ High fiber
- ✅ Low glycemic index
- ✅ 100% vegan

## Browser Requirements

- **Chrome** (recommended) - Full Web Speech API support
- **Edge** - Full Web Speech API support
- **Firefox** - Partial support (may require workarounds)
- **Safari** - Limited support

## Build for Production

```bash
npm run build
```

Output will be in the `dist/` folder.

## Project Structure

```
ambient-WFPB-pantry/
├── src/
│   ├── App.jsx          # Main React component
│   ├── main.jsx         # React entry point
│   └── index.css        # Tailwind CSS imports
├── index.html           # HTML root
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS config
├── postcss.config.js    # PostCSS config
├── package.json         # NPM dependencies
└── README.md            # This file
```

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool & dev server
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Web Speech API** - Voice input
- **Google Generative AI** - Recipe generation

## Future Roadmap

- **Phase 2**: Firebase integration for saving recipes
- **Phase 3**: Image generation for finished dishes
- **Phase 4**: Pantry management (remember staple ingredients)
- **Integration**: Link to Mastering Diabetes Tracker app

## Notes

- Audio is processed locally by the browser, then sent as text to the AI
- No audio files are stored permanently
- Requires internet connection for AI recipe generation
- Response time target: <5 seconds per recipe

---

Built by Dr. Chukwuma I. Onyeije, MD, FACOG
