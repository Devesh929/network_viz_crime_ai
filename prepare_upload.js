const fs = require('fs');
const csv = require('csv-parser');

const inputFile = './dataset_output/CaseMaster_batch_0.csv';
const outputFile = './CaseMaster_Upload.csv';

const records = [];

fs.createReadStream(inputFile)
    .pipe(csv())
    .on('data', (row) => {
        // Create a single column "RecordData" containing the stringified JSON
        const jsonString = JSON.stringify(row).replace(/"/g, '""'); // Escape quotes for CSV
        records.push(`"${jsonString}"`);
    })
    .on('end', () => {
        // Write out the new CSV file
        const header = "RecordData\n";
        const body = records.join('\n');
        fs.writeFileSync(outputFile, header + body);
        console.log(`Created ${outputFile} with ${records.length} records ready for Catalyst Console upload!`);
    });
