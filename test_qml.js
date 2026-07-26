const REFRESH_TOKEN = "1000.e34130fa95676be6d1ba2fecf1a097a4.6d3a5c6d29e33636980700f0a8a37cdd";
const CLIENT_ID = "1000.O0KKZ4J8T87HZALIQ4K74KLFX59H7B";
const CLIENT_SECRET = "e1d525c1d259b7926837e35e94b7b95702b09f9491";
const QUICKML_URL = "https://api.catalyst.zoho.in/quickml/v1/project/56573000000013048/glm/chat";
const ORG_ID = "60080153946";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

async function test() {
    console.log("1. Refreshing Token...");
    const tokenUrl = `https://accounts.zoho.in/oauth/v2/token?refresh_token=${REFRESH_TOKEN}&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&grant_type=refresh_token`;
    
    const tokenRes = await fetch(tokenUrl, { method: 'POST' });
    const tokenData = await tokenRes.json();
    console.log("Token response:", tokenData);
    
    if (!tokenData.access_token) return console.error("No access token!");
    
    console.log("2. Hitting QuickML with Bearer...");
    const payload = {
        "model": "crm-di-glm47b_30b_it",
        "messages": [
            { "role": "system", "content": "You are a helpful assistant." },
            { "role": "user", "content": "Say hello!" }
        ],
        "max_tokens": 50,
        "temperature": 0.7,
        "stream": false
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

    console.log("QML Status (Bearer):", qmlRes.status);
    const qmlData = await qmlRes.text();
    console.log("QML Response:", qmlData);

    if (qmlRes.status !== 200) {
        console.log("3. Trying with Zoho-oauthtoken...");
        const qmlRes2 = await fetch(QUICKML_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Zoho-oauthtoken ${tokenData.access_token}`,
                "CATALYST-ORG": ORG_ID
            },
            body: JSON.stringify(payload)
        });
        console.log("QML Status (Zoho-oauthtoken):", qmlRes2.status);
        console.log("QML Response:", await qmlRes2.text());
    }
}

test();
