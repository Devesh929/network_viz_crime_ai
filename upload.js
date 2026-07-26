const fs = require('fs');
const csv = require('csv-parser');

const CLIENT_ID = "1000.O0KKZ4J8T87HZALIQ4K74KLFX59H7B";
const CLIENT_SECRET = "e1d525c1d259b7926837e35e94b7b95702b09f9491";
const REFRESH_TOKEN = "1000.e34130fa95676be6d1ba2fecf1a097a4.6d3a5c6d29e33636980700f0a8a37cdd"; 
const PROJECT_ID = "60080153946"; 
const TABLE_ID = "CaseMaster"; // Catalyst SDK allows using table names

async function getAccessToken() {
    console.log("Fetching access token...");
    const tokenUrl = `https://accounts.zoho.in/oauth/v2/token?refresh_token=${REFRESH_TOKEN}&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}&grant_type=refresh_token`;
    const response = await fetch(tokenUrl, { method: 'POST' });
    const data = await response.json();
    return data.access_token;
}

async function uploadData() {
    const token = await getAccessToken();
    if (!token) {
        console.error("Failed to get token.");
        return;
    }

    const records = [];
    fs.createReadStream('./dataset_output/CaseMaster_batch_0.csv')
        .pipe(csv())
        .on('data', (row) => {
            records.push({
                RecordData: JSON.stringify(row)
            });
        })
        .on('end', async () => {
            console.log(`Prepared ${records.length} records. Uploading first 1000...`);
            
            // Upload in batches of 200 (Catalyst max is usually 200 per bulk insert)
            const BATCH_SIZE = 200;
            const targetRecords = records.slice(0, 1000); // 1000 for hackathon speed

            for (let i = 0; i < targetRecords.length; i += BATCH_SIZE) {
                const batch = targetRecords.slice(i, i + BATCH_SIZE);
                
                // Construct Catalyst ZCQL insert or REST API bulk insert
                // Wait, REST API for bulk insert requires ROWID which we don't have for inserts.
                // It's POST /baas/v1/project/{project_id}/table/{table_name}/row
                
                try {
                    const response = await fetch(`https://api.catalyst.zoho.in/baas/v1/project/${PROJECT_ID}/table/${TABLE_ID}/row`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(batch) // Array of rows
                    });
                    
                    const resJson = await response.json();
                    if (response.status !== 200) {
                        console.error("Batch error:", resJson);
                    } else {
                        console.log(`Successfully inserted batch ${i / BATCH_SIZE + 1}`);
                    }
                } catch (e) {
                    console.error("Network error:", e);
                }
            }
            console.log("Upload finished.");
        });
}

uploadData();
