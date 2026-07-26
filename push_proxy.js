const fs = require('fs');
const csv = require('csv-parser');

const inputFile = './dataset_output/CaseMaster_batch_0.csv';
const UPLOAD_URL = 'https://datathon-ksp-60080153946.development.catalystserverless.in/server/code_fun_clean/upload_bulk';

const records = [];

fs.createReadStream(inputFile)
    .pipe(csv())
    .on('data', (row) => {
        records.push(JSON.stringify(row));
    })
    .on('end', async () => {
        console.log(`Prepared ${records.length} records. Uploading via cloud proxy endpoint...`);
        
        // Take the remaining 9,500 records to fulfill the full 10k dataset
        const targetRecords = records.slice(500, 10000); 
        const BATCH_SIZE = 100;

        for (let i = 0; i < targetRecords.length; i += BATCH_SIZE) {
            const batch = targetRecords.slice(i, i + BATCH_SIZE);
            
            try {
                const response = await fetch(UPLOAD_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ records: batch })
                });
                
                const resJson = await response.json();
                if (!response.ok) {
                    console.error("Batch error:", resJson);
                } else {
                    console.log(`Successfully inserted batch ${i / BATCH_SIZE + 1} (${batch.length} records)`);
                }
            } catch (e) {
                console.error("Network error:", e);
            }
        }
        console.log("Upload finished.");
    });
