const express = require('express');
const cors = require('cors');
const catalyst = require('zcatalyst-sdk-node');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // Bypass corporate proxy SSL issues

const app = express();
app.use(cors());
app.use(express.json());

// --- ZOHO QUICKML CREDENTIALS ---
const CLIENT_ID = "1000.O0KKZ4J8T87HZALIQ4K74KLFX59H7B";
const CLIENT_SECRET = "e1d525c1d259b7926837e35e94b7b95702b09f9491";
const REFRESH_TOKEN = "1000.e34130fa95676be6d1ba2fecf1a097a4.6d3a5c6d29e33636980700f0a8a37cdd"; 
const ORG_ID = "60080153946";
const QUICKML_URL = "https://api.catalyst.zoho.in/quickml/v1/project/56573000000013048/glm/chat";

let currentAccessToken = ""; 

// --- CACHED DATABASE ---
let caseMasterDB = [];
let accusedDB = [];

// Helper function to refresh the Zoho OAuth token
async function refreshZohoToken() {
    console.log("Refreshing Zoho Access Token...");
    const tokenUrl = `https://accounts.zoho.in/oauth/v2/token?refresh_token=${REFRESH_TOKEN}&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&grant_type=refresh_token`;
    
    try {
        const response = await fetch(tokenUrl, { method: 'POST' });
        const data = await response.json();
        if (data.access_token) {
            currentAccessToken = data.access_token;
            console.log("Token refreshed successfully.");
        }
    } catch (e) {
        console.error("Network error refreshing token:", e);
    }
}

app.post('/server/code_fun/api/agent/query', async (req, res) => {
    // Initialize Catalyst SDK from request context
    const catalystApp = catalyst.initialize(req);
    const userQuery = (req.body.query || '');
    console.log("Received Agent Query:", userQuery);

    if (!currentAccessToken) await refreshZohoToken();

    // Fetch from Data Store if cache is empty
    if (caseMasterDB.length === 0) {
        try {
            console.log("Fetching CaseMaster from Data Store...");
            const zcql = catalystApp.zcql();
            const results = await zcql.executeZCQLQuery("SELECT RecordData FROM CaseMaster LIMIT 200");
            caseMasterDB = results.map(row => {
                try { return JSON.parse(row.CaseMaster.RecordData); }
                catch(e) { return {}; }
            });
            console.log(`Loaded ${caseMasterDB.length} cases from Data Store.`);
        } catch(e) {
            console.error("Data Store Error:", e);
        }
    }

    // --- 1. RAG RETRIEVAL PHASE ---
    // Extract search keywords from query (very basic NLP for prototype)
    const keywords = userQuery.toLowerCase().split(' ').filter(w => w.length > 4);
    
    // Search CaseMaster for matching facts
    let relevantCases = caseMasterDB.filter(c => 
        keywords.some(k => c.BriefFacts && c.BriefFacts.toLowerCase().includes(k))
    );
    // Limit to top 15 cases so we don't blow up the LLM context window
    relevantCases = relevantCases.slice(0, 15);

    // Build the context string
    let dbContext = "No relevant database records found for this query.";
    if (relevantCases.length > 0) {
        dbContext = relevantCases.map(c => `Case ${c.CaseNo} at Lat/Lng (${c.latitude}, ${c.longitude}): ${c.BriefFacts}`).join('\n');
    }

    // --- 2. LLM AUGMENTATION PHASE ---
    const systemPrompt = `You are the elite KSP Intelligence AI Copilot. 
Your job is to analyze the user's query based ONLY on the following real database records extracted from the KSP Crime Database.

[RETRIEVED DATABASE RECORDS]
${dbContext}
[END RECORDS]

Based on these records, write a detailed, 2-paragraph analytical report answering the user's query. Identify any trends, locations, or key details found in the records. 

You must ALSO classify the intent into exactly one of these three visualization categories: 'network_graph', 'geospatial_map', or 'analytics_chart'. 

You MUST reply with a valid JSON object ONLY. 
Format: {"type": "the_category", "narrative": "your detailed multi-paragraph analysis goes here"}
Do not include any reasoning blocks or markdown. Output raw JSON.`;

    const payload = {
        "model": "crm-di-glm47b_30b_it",
        "messages": [
            {
                "role": "system",
                "content": systemPrompt
            },
            {
                "role": "user",
                "content": userQuery
            }
        ],
        "max_tokens": 800, // Increased to allow for longer detailed analysis
        "temperature": 0.1,
        "stream": false,
        "chat_template_kwargs": {
            "enable_thinking": false
        }
    };

    try {
        let qmlResponse = await fetch(QUICKML_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${currentAccessToken}`,
                "CATALYST-ORG": ORG_ID
            },
            body: JSON.stringify(payload)
        });

        if (qmlResponse.status === 401) {
            await refreshZohoToken();
            qmlResponse = await fetch(QUICKML_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${currentAccessToken}`,
                    "CATALYST-ORG": ORG_ID
                },
                body: JSON.stringify(payload)
            });
        }

        const qmlData = await qmlResponse.json();
        let agentResponse = { type: 'text', narrative: "Error parsing AI response.", data: {} };

        if (qmlData && qmlData.response) {
            const aiText = qmlData.response;
            try {
                // The AI should now output clean JSON without <think> blocks
                let jsonStr = aiText;
                // Strip markdown if it exists
                if (aiText.includes('```json')) {
                    jsonStr = aiText.split('```json')[1].split('```')[0].trim();
                } else if (aiText.includes('```')) {
                    jsonStr = aiText.split('```')[1].split('```')[0].trim();
                }
                
                const parsedAI = JSON.parse(jsonStr);
                
                agentResponse.type = parsedAI.type;
                agentResponse.narrative = parsedAI.narrative;

                // --- 3. DYNAMICALLY QUERY THE CSV DATABASE FOR VISUALS ---
                if (agentResponse.type === 'geospatial_map') {
                    // Show the specific retrieved cases on the map!
                    const mapCases = relevantCases.length > 0 ? relevantCases : caseMasterDB.slice(0, 50);
                    const markers = mapCases.map(c => ({
                        lat: parseFloat(c.latitude),
                        lng: parseFloat(c.longitude),
                        title: `Case ${c.CaseNo}: ${c.BriefFacts.substring(0,50)}...`
                    }));
                    agentResponse.data = { markers };

                } else if (agentResponse.type === 'network_graph') {
                    // Extract repeat offenders from the Accused DB!
                    const elements = [];
                    // Find an accused that appears multiple times
                    const accusedCounts = {};
                    accusedDB.forEach(a => {
                        accusedCounts[a.AccusedName] = (accusedCounts[a.AccusedName] || 0) + 1;
                    });
                    
                    // Filter down to a few repeat offenders for the graph
                    const repeatOffenders = Object.keys(accusedCounts).filter(k => accusedCounts[k] > 1).slice(0, 3);
                    
                    repeatOffenders.forEach((name, idx) => {
                        const accusedId = `a${idx}`;
                        elements.push({ data: { id: accusedId, label: name, type: 'kingpin' } });
                        
                        // Find all cases they were in
                        const cases = accusedDB.filter(a => a.AccusedName === name);
                        cases.forEach(c => {
                            const caseId = `c_${c.CaseMasterID}`;
                            // Add Case node if not exists
                            if (!elements.find(e => e.data.id === caseId)) {
                                elements.push({ data: { id: caseId, label: `Case ${c.CaseMasterID}`, type: 'case' } });
                            }
                            // Add Edge
                            elements.push({ data: { source: accusedId, target: caseId, label: 'Arrested In' } });
                        });
                    });
                    agentResponse.data = { elements };

                } else if (agentResponse.type === 'analytics_chart') {
                    agentResponse.data = {
                        categories: ["Bangalore", "Mysore", "Hubli"],
                        series: [{ name: "Total Crimes", data: [450, 120, 89] }]
                    };
                }
            } catch (parseError) {
                console.error("LLM did not return valid JSON:", aiText);
            }
        }
        res.json(agentResponse);
    } catch (error) {
        res.status(500).json({ type: 'text', narrative: "QuickML Connection Error." });
    }
});

const port = process.env.PORT || 9001;
// Only start listening if we run this directly locally, otherwise Catalyst will handle it.
if (require.main === module) {
    app.listen(port, () => {
        console.log(`CRIMENET AI Backend running on port ${port}`);
    });
}
module.exports = app;

module.exports = app;
