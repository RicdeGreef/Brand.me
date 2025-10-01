import { BrandContent, VisualContent } from '../context/BrandContext';

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

// Functie om audio te transcriberen met de Whisper API
export const transcribeAudio = async (audioFile: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', audioFile);
  formData.append('model', 'whisper-1');

  try {
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Fout bij het transcriberen van audio: ${errorData.error.message}`);
    }

    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error('Fout in transcribeAudio:', error);
    return ''; // Geef een lege string terug bij een fout
  }
};


// Functie om tekstuele content te genereren
export const generateTextContent = async (userInput: string): Promise<BrandContent | null> => {
  const prompt = `Analyseer de volgende bedrijfsomschrijving: "${userInput}". Genereer een merkidentiteit. Retourneer ALLEEN een valide JSON-object met deze structuur: {"coreValues": ["waarde 1", "waarde 2", "waarde 3"],"brandStory": "Jouw merkverhaal...","missionVision": "Jouw missie en visie...","toneOfVoice": "De tone of voice..."}`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error('Fout bij het genereren van tekstuele content');
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    return JSON.parse(content) as BrandContent;
  } catch (error) {
    console.error('Fout in generateTextContent:', error);
    return null;
  }
};

// Functie om visuele content te genereren
export const generateVisualContent = async (userInput: string, textContent: BrandContent): Promise<VisualContent | null> => {
  try {
    // Genereer het logo
    const logoPrompt = `Modern, minimalistisch logo voor een bedrijf. De kernwaarden zijn ${textContent.coreValues.join(', ')}. Stijl: plat, vector, grafisch ontwerp, op een witte achtergrond. Gebruik de accentkleur #A8A6FF. Bedrijfsomschrijving: ${userInput}`;
    const logoResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: logoPrompt,
        n: 1,
        size: '1024x1024',
      }),
    });
    if (!logoResponse.ok) throw new Error('Fout bij het genereren van het logo');
    const logoData = await logoResponse.json();
    const logoUrl = logoData.data[0].url;

    // Genereer de moodboard afbeeldingen
    const moodboardPrompts = [
      `Een sfeerbeeld dat het gevoel van '${textContent.coreValues[0]}' uitstraalt voor een bedrijf met de omschrijving '${userInput}'. Fotorealistisch, hoge kwaliteit.`,
      `Een abstracte, minimalistische visualisatie van het concept '${textContent.coreValues[1]}' in de context van '${userInput}'.`,
      `Een lifestyle foto die de tone of voice '${textContent.toneOfVoice}' weerspiegelt.`,
      `Een productfoto in een setting die past bij de merkidentiteit met kernwaarden ${textContent.coreValues.join(', ')}.`,
    ];

    const moodboardPromises = moodboardPrompts.map(prompt =>
      fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt,
          n: 1,
          size: '1024x1024',
        }),
      }).then(res => res.json())
    );

    const moodboardResults = await Promise.all(moodboardPromises);
    const moodboardUrls = moodboardResults.map(result => result.data[0].url);

    return {
      logoUrl,
      colorPalette: ["#000000", "#FFFFFF", "#A8A6FF", "#F5F5F5", "#C0C0C0"],
      typography: {
        headingFont: "Inter",
        bodyFont: "Inter"
      },
      moodboardUrls,
    };
  } catch (error) {
    console.error('Fout in generateVisualContent:', error);
    return null;
  }
};

// Functie om nieuwe elementen te genereren bij bewerking
export const generateEditOptions = async (element: string, currentContent: any): Promise<any[]> => {
  console.log("Bewerking generatie gestart voor:", element);
  
  return new Promise(resolve => {
    setTimeout(() => {
      switch(element) {
        case 'logo':
          resolve([
            "https://placehold.co/300x200/A8A6FF/FFFFFF?text=Option+1",
            "https://placehold.co/300x200/000000/A8A6FF?text=Option+2",
            "https://placehold.co/300x200/F5F5F5/000000?text=Option+3"
          ]);
          break;
        case 'colors':
          resolve([
            ["#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7"],
            ["#6C5CE7", "#A29BFE", "#FD79A8", "#FDCB6E", "#E17055"],
            ["#2D3436", "#636E72", "#B2BEC3", "#DDD", "#FFF"]
          ]);
          break;
        case 'typography':
          resolve([
            { headingFont: "Poppins", bodyFont: "Open Sans" },
            { headingFont: "Montserrat", bodyFont: "Lato" },
            { headingFont: "Playfair Display", bodyFont: "Source Sans Pro" }
          ]);
          break;
        default:
          resolve([]);
      }
    }, 1500);
  });
};

