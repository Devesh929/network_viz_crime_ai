# CRIMENET AI Copilot - Enterprise Intelligence Platform

An advanced, agentic intelligence platform built for the KSP Datathon. This project features a full React frontend with an interactive Knowledge Graph, and a Node.js backend powered by an Agentic LLM loop.

## Zoho Catalyst Integration
This entire platform relies heavily on **Zoho Catalyst Serverless Infrastructure**:

1. **Web Client Hosting**: The entire React frontend (the Dashboard, the Knowledge Graph workspace, and the Copilot interface) is compiled and hosted on Catalyst's globally distributed Web Client Hosting infrastructure.
2. **Advanced I/O Functions (Backend)**: The core intelligence logic runs on a Node.js Advanced I/O function (`code_fun_clean`). This serverless backend securely handles our Groq API keys and acts as the brain of the platform.
3. **Agentic ZCQL Database Queries**: The backend uses an Agentic Reasoning Loop (ReAct). The LLM autonomously constructs ZCQL (Zoho Catalyst Query Language) queries to read live crime data directly from the **Catalyst Datastore** (the `CaseMaster` table) to formulate its responses.
4. **Backend Calculation Routes**: Specialized routes on the Catalyst function process Datastore records on the fly to generate spatiotemporal clusters and network graph links before sending them to the frontend.

## Features
* **Role-based Dashboards**: Toggle between State Official and Station Inspector views.
* **Knowledge Graph**: Interactive node-link mapping of criminal syndicates using `react-force-graph-2d`.
* **Agentic Copilot**: Voice-enabled AI assistant that dynamically generates ECharts visualizations and pulls real data from the database.

## Setup
### Local Development
1. Install dependencies:
   ```bash
   cd kspdatathon
   npm install
   ```
2. Start the local React server:
   ```bash
   npm start
   ```
3. Start the local Catalyst backend:
   ```bash
   cd ../functions/code_fun_clean
   npm install
   node index.js
   ```

### Deployment
To deploy both the client and the functions to Zoho Catalyst:
```bash
catalyst deploy
```
