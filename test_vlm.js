const REFRESH_TOKEN = "1000.e34130fa95676be6d1ba2fecf1a097a4.6d3a5c6d29e33636980700f0a8a37cdd";
const CLIENT_ID = "1000.O0KKZ4J8T87HZALIQ4K74KLFX59H7B";
const CLIENT_SECRET = "e1d525c1d259b7926837e35e94b7b95702b09f9491";
const QUICKML_URL = "https://api.catalyst.zoho.in/quickml/v1/project/56573000000013048/vlm/chat";
const ORG_ID = "60080153946";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

async function test() {
    console.log("1. Refreshing Token...");
    const tokenUrl = `https://accounts.zoho.in/oauth/v2/token?refresh_token=${REFRESH_TOKEN}&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&grant_type=refresh_token`;
    
    const tokenRes = await fetch(tokenUrl, { method: 'POST' });
    const tokenData = await tokenRes.json();
    
    console.log("2. Hitting VLM...");
    const payload = {
        "prompt": "Show me the extortion network in Bangalore",
        "model": "VL-Qwen3.6-35B-A3B",
        "images": [],
        "system_prompt": "You are the KSP Intelligence AI. Classify intent into exactly one of these three categories: 'network_graph', 'geospatial_map', or 'analytics_chart'. Reply with JSON format: {\"type\": \"the_category\", \"narrative\": \"a 1 sentence explanation of what you found\"}.",
        "top_k": 50,
        "top_p": 0.9,
        "temperature": 0.1,
        "max_tokens": 500
    };

    const qmlRes = await fetch(QUICKML_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${tokenData.access_token}`,
            "CATALYST-ORG": ORG_ID
        },
        body: JSON.stringify(payload)
    });

    console.log("Status:", qmlRes.status);
    const qmlData = await qmlRes.text();
    console.log("Raw Response:", qmlData);
}

test();
