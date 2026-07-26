const fs = require('fs');
const csv = require('csv-parser');
const catalyst = require('zcatalyst-sdk-node');

// Note: To run this script locally outside of a Catalyst function, 
// you must be authenticated via the catalyst CLI (catalyst login) 
// and run this using the catalyst shell or configure zcatalyst-sdk-node with project details.

async function setupDatabase() {
    console.log("Starting Catalyst Data Store Migration...");
    // Initialize Catalyst app (assuming execution within catalyst environment or configured SDK)
    const app = catalyst.initialize(); 
    const datastore = app.datastore();

    const results = [];
    console.log("Reading synthetic data...");
    
    // Read the first 100 rows for the hackathon prototype to avoid rate limits
    fs.createReadStream('./dataset_output/CaseMaster.csv')
      .pipe(csv())
      .on('data', (data) => {
          if (results.length < 100) {
              results.push(data);
          }
      })
      .on('end', async () => {
        console.log(`Parsed ${results.length} records. Uploading to Catalyst Data Store...`);
        
        // Push rows to Catalyst Data Store
        // This assumes a table named "CaseMaster" exists in your Catalyst Console
        try {
            const table = datastore.table('CaseMaster');
            
            // Chunking into batches of 50 for Catalyst Bulk Insert limits
            for (let i = 0; i < results.length; i += 50) {
                const chunk = results.slice(i, i + 50);
                const insertPromises = chunk.map(row => table.insertRow({
                    CrimeNo: row.CrimeNo,
                    CaseNo: row.CaseNo,
                    BriefFacts: row.BriefFacts,
                    latitude: row.latitude,
                    longitude: row.longitude
                }));
                
                await Promise.all(insertPromises);
                console.log(`Inserted batch ${i/50 + 1}`);
            }
            console.log("Database Migration Complete!");
        } catch (error) {
            console.error("Error migrating to Data Store:", error.message);
            console.log("If table 'CaseMaster' does not exist, please create it in the Catalyst Console first.");
        }
      });
}

setupDatabase();
