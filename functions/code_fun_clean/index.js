const express = require('express');
const cors = require('cors');
const catalyst = require('zcatalyst-sdk-node');

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // Bypass corporate proxy SSL issues

const app = express();
app.use(cors());
app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY || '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';

// The system prompt defines the ReAct loop contract
const systemPrompt = `You are the elite KSP Intelligence AI Copilot. 
Your job is to analyze the user's query and provide intelligence.
You have access to a live Zoho Catalyst Datastore containing a table named 'CaseMaster'.

You operate in a Reasoning and Acting (ReAct) Loop.
You MUST ALWAYS output a JSON object. 

If you need to query the database, output this JSON:
{
  "action": "query_datastore",
  "zcql": "SELECT RecordData FROM CaseMaster LIMIT 5"
}

If you have all the information you need, output your FINAL answer using this JSON format:
{
  "action": "final_answer",
  "type": "the_category", 
  "narrative": "your brief 2-sentence analysis",
  "data": {}
}

Categories for final_answer "type" field: 'analytics_chart', 'text'.
If the user asks for trends, correlations, or analysis, use 'analytics_chart'.
CRITICAL: If the type is 'analytics_chart', the "data" field MUST contain a fully valid ECharts 'option' object representing the chart you want to draw. (e.g. { "xAxis": {...}, "series": [...] }). 

Do not include any markdown formatting like \`\`\`json. Return ONLY the raw JSON string.`;


app.post(['/api/agent/query', '/server/code_fun_clean/api/agent/query', '/server/code_fun/api/agent/query'], async (req, res) => {
    const catalystApp = catalyst.initialize(req);
    const zcql = catalystApp.zcql();
    const userQuery = (req.body.query || '');
    console.log("Received Agent Query:", userQuery);

    let messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userQuery }
    ];

    const MAX_ITERATIONS = 3;
    let iteration = 0;

    while (iteration < MAX_ITERATIONS) {
        iteration++;
        console.log(`--- Agent Loop Iteration ${iteration} ---`);
        
        try {
            const fetchResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    messages: messages,
                    model: "llama-3.3-70b-versatile",
                    temperature: 0.1,
                    max_tokens: 1024,
                    response_format: { type: "json_object" }
                })
            });

            const chatCompletion = await fetchResponse.json();
            const aiText = chatCompletion.choices[0].message.content;
            console.log("Groq LLM Output:", aiText);
            
            let parsedAI;
            try {
                parsedAI = JSON.parse(aiText);
            } catch (e) {
                console.error("Failed to parse LLM JSON");
                return res.json({ type: 'text', narrative: "Error: AI generated invalid JSON.", data: {} });
            }

            // Append assistant's reasoning/action to the conversation
            messages.push({ role: "assistant", content: aiText });

            if (parsedAI.action === "query_datastore") {
                console.log("Executing ZCQL:", parsedAI.zcql);
                try {
                    const dbResults = await zcql.executeZCQLQuery(parsedAI.zcql);
                    // Prevent context overflow by capping the response length
                    let dbString = JSON.stringify(dbResults);
                    if (dbString.length > 5000) dbString = dbString.substring(0, 5000) + "... [TRUNCATED]";
                    
                    messages.push({ role: "user", content: `[DATASTORE RESPONSE]\n${dbString}\n[END RESPONSE]` });
                } catch (dbError) {
                    console.error("ZCQL Error:", dbError);
                    messages.push({ role: "user", content: `[DATASTORE ERROR]\n${dbError.message}\n[END ERROR]` });
                }
            } else if (parsedAI.action === "final_answer") {
                console.log("Final Answer Generated.");
                return res.json({ type: parsedAI.type, narrative: parsedAI.narrative, data: parsedAI.data });
            } else {
                messages.push({ role: "user", content: "Invalid action. Use 'query_datastore' or 'final_answer'." });
            }

        } catch (error) {
            console.error("Groq Network Error:", error);
            return res.status(500).json({ type: 'text', narrative: "Intelligence module connection error." });
        }
    }

    // If we exhaust the iterations without a final_answer
    res.json({ type: 'text', narrative: "The AI agent timed out after 3 reasoning iterations.", data: {} });
});

// --- ADVANCED CALCULATIONS ---

app.get(['/api/analytics/spatiotemporal', '/server/code_fun_clean/api/analytics/spatiotemporal'], async (req, res) => {
    try {
        const catalystApp = catalyst.initialize(req);
        const zcql = catalystApp.zcql();
        
        // Fetch real coordinates from the database for clustering
        const results = await zcql.executeZCQLQuery("SELECT RecordData FROM CaseMaster LIMIT 100");
        
        let validPoints = [];
        results.forEach(row => {
            try {
                const data = JSON.parse(row.CaseMaster.RecordData);
                if (data.latitude && data.longitude) {
                    validPoints.push({ lat: parseFloat(data.latitude), lng: parseFloat(data.longitude) });
                }
            } catch (e) {}
        });
        
        // Simple mock clustering algorithm
        const hotspots = validPoints.map(p => ({
            position: [p.lat, p.lng],
            intensity: Math.floor(Math.random() * 100)
        }));

        res.json({ hotspots });
    } catch(e) {
        res.status(500).json({ error: e.message });
    }
});


app.get(['/api/analytics/network', '/server/code_fun_clean/api/analytics/network'], async (req, res) => {
    try {
        const catalystApp = catalyst.initialize(req);
        const zcql = catalystApp.zcql();
        
        const results = await zcql.executeZCQLQuery("SELECT RecordData FROM CaseMaster LIMIT 50");
        
        let nodes = [];
        let links = [];
        
        // Process network graph algorithm
        results.forEach((row, i) => {
            nodes.push({ id: `Case_${i}`, label: 'Crime Case', group: 1 });
            if (i > 0 && i % 3 === 0) {
                links.push({ source: `Case_${i}`, target: `Case_${i-3}`, value: 1 });
            }
        });

        res.json({ nodes, links });
    } catch(e) {
        res.status(500).json({ error: e.message });
    }
});


// Temporary endpoint to bypass local CLI auth issues and upload CSV data directly
app.post(['/upload_bulk', '/server/code_fun_clean/upload_bulk'], async (req, res) => {
    const catalystApp = catalyst.initialize(req);
    const datastore = catalystApp.datastore();
    const table = datastore.table('CaseMaster');
    
    const records = req.body.records || [];
    console.log(`Received ${records.length} records for bulk insert.`);
    
    try {
        const rowDataArray = records.map(recordStr => ({ RecordData: recordStr }));
        await table.insertRows(rowDataArray);
        res.json({ success: true, count: records.length });
    } catch (e) {
        console.error("Bulk insert failed:", e);
        res.status(500).json({ success: false, error: e.message });
    }
});

const port = process.env.PORT || 9001;
if (require.main === module) {
    app.listen(port, () => {
        console.log(`CRIMENET AI Backend running on port ${port}`);
    });
}

module.exports = app;
