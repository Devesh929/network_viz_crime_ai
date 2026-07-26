import os
import random
import uuid
import json
import csv
from datetime import datetime, timedelta
import pandas as pd
from faker import Faker

fake = Faker('en_IN')  # Indian locale for realistic names/addresses

OUTPUT_DIR = "dataset_output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# -------------------------------------------------------------------
# CONSTANTS & CONFIG
# -------------------------------------------------------------------
# Number of cases to generate per batch. To reach 1M, we loop this.
BATCH_SIZE = 10000 
NUM_BATCHES = 1

KARNATAKA_DISTRICTS = [
    {"DistrictID": 101, "DistrictName": "Bangalore Urban", "lat_center": 12.9716, "lon_center": 77.5946, "radius": 0.15},
    {"DistrictID": 102, "DistrictName": "Mysore", "lat_center": 12.2958, "lon_center": 76.6394, "radius": 0.1},
    {"DistrictID": 103, "DistrictName": "Mangalore (Dakshina Kannada)", "lat_center": 12.9141, "lon_center": 74.8560, "radius": 0.08},
    {"DistrictID": 104, "DistrictName": "Hubli-Dharwad", "lat_center": 15.3647, "lon_center": 75.1240, "radius": 0.08},
    {"DistrictID": 105, "DistrictName": "Belgaum", "lat_center": 15.8497, "lon_center": 74.4977, "radius": 0.1}
]

CRIME_HEADS = [
    {"CrimeHeadID": 1, "Name": "Crimes Against Body", "SubHeads": [(11, "Murder"), (12, "Attempt to Murder"), (13, "Kidnapping")]},
    {"CrimeHeadID": 2, "Name": "Crimes Against Property", "SubHeads": [(21, "Robbery"), (22, "Burglary/House Break-in"), (23, "Theft"), (24, "Extortion")]},
    {"CrimeHeadID": 3, "Name": "Economic Crimes", "SubHeads": [(31, "Cheating/Fraud"), (32, "Criminal Breach of Trust"), (33, "Counterfeiting")]},
    {"CrimeHeadID": 4, "Name": "Cyber Crimes", "SubHeads": [(41, "Identity Theft"), (42, "Phishing"), (43, "Online Financial Fraud")]}
]

ACTS_SECTIONS = [
    {"ActCode": "IPC", "Sections": ["302", "307", "363", "392", "454", "379", "384", "420", "406", "489A"]},
    {"ActCode": "IT_ACT", "Sections": ["66C", "66D", "43"]},
    {"ActCode": "NDPS", "Sections": ["20", "21", "22", "27"]}
]

CASE_CATEGORIES = [(1, "FIR"), (2, "UDR"), (3, "Zero FIR"), (4, "NCR")]
GRAVITY = [(1, "Heinous"), (2, "Non-Heinous")]
CASE_STATUS = [(1, "Under Investigation"), (2, "Charge Sheeted"), (3, "Closed"), (4, "Undetected")]

MO_TEMPLATES = [
    "The accused broke into the {target} through the {entry} at around {time}. The suspects were carrying {weapons}. They threatened the victim and made away with {items}. They fled the scene in a {vehicle}.",
    "The victim was intercepted near {location} while returning from {origin}. The accused, arriving on a {vehicle}, forcibly snatched the victim's {items} after brandishing a {weapons}. The incident happened during {time}.",
    "A fraudulent transaction was initiated targeting the victim's bank account. The accused used {entry} to deceive the victim into sharing OTP/credentials. The stolen amount totals {items}.",
    "The suspect engaged in a targeted assault at {location}. The altercation escalated rapidly, and the suspect used {weapons} to inflict injuries before escaping via {vehicle}."
]

TARGETS = ["residential apartment", "jewelry shop", "independent house", "commercial office", "warehouse"]
ENTRIES = ["broken rear window", "forced front door", "rooftop access", "duplicate keys", "social engineering/phishing link"]
TIMES = ["late night between 1 AM and 3 AM", "early morning hours", "broad daylight", "dusk"]
WEAPONS = ["machete/long knife", "country-made pistol", "iron rods", "baseball bat", "digital malware"]
ITEMS = ["gold ornaments weighing approx 200g", "cash worth Rs. 50,000", "laptops and hard drives", "a smartphone and wallet"]
VEHICLES = ["stolen white SUV", "two-wheeler with removed number plates", "auto-rickshaw", "unidentified four-wheeler"]
LOCATIONS = ["a secluded highway stretch", "an ATM kiosk", "a crowded market area", "a residential park"]
ORIGINS = ["workplace", "a family gathering", "the local bank branch", "a grocery store"]

# Generate global entities (e.g. repeat offenders)
NUM_REPEAT_OFFENDERS = 500
repeat_offenders = []
for i in range(NUM_REPEAT_OFFENDERS):
    repeat_offenders.append({
        "Name": fake.name(),
        "Age": random.randint(18, 55),
        "Gender": random.choice([1, 2]), # 1:M, 2:F
        "PersonID": f"A_REP_{i}"
    })

def generate_brief_facts(crime_head_id):
    template = random.choice(MO_TEMPLATES)
    facts = template.format(
        target=random.choice(TARGETS),
        entry=random.choice(ENTRIES),
        time=random.choice(TIMES),
        weapons=random.choice(WEAPONS),
        items=random.choice(ITEMS),
        vehicle=random.choice(VEHICLES),
        location=random.choice(LOCATIONS),
        origin=random.choice(ORIGINS)
    )
    return facts

def random_date(start_year=2020, end_year=2026):
    start = datetime(start_year, 1, 1)
    end = datetime(end_year, 7, 1)
    return start + timedelta(seconds=random.randint(0, int((end - start).total_seconds())))

def get_random_coord(center_lat, center_lon, radius):
    lat = center_lat + random.uniform(-radius, radius)
    lon = center_lon + random.uniform(-radius, radius)
    return round(lat, 6), round(lon, 6)

def generate_batch(batch_index):
    cases, complainants, victims, accused_list, acts, arrests = [], [], [], [], [], []
    
    start_id = batch_index * BATCH_SIZE
    
    for i in range(1, BATCH_SIZE + 1):
        case_id = start_id + i
        
        district = random.choice(KARNATAKA_DISTRICTS)
        dist_id = district["DistrictID"]
        ps_id = dist_id * 10 + random.randint(1, 5) # Fake PS ID
        year = random.randint(2020, 2026)
        cat_id = random.choice(CASE_CATEGORIES)[0]
        serial = i
        
        crime_no = f"{cat_id}{dist_id:04d}{ps_id:04d}{year}{serial:05d}"
        case_no = f"{year}{serial:05d}"
        
        reg_date = random_date(2020, 2026)
        inc_from = reg_date - timedelta(days=random.randint(0, 10), hours=random.randint(1, 20))
        inc_to = inc_from + timedelta(hours=random.randint(1, 12))
        
        head = random.choice(CRIME_HEADS)
        sub_head = random.choice(head["SubHeads"])
        
        lat, lon = get_random_coord(district["lat_center"], district["lon_center"], district["radius"])
        
        cases.append({
            "CaseMasterID": case_id,
            "CrimeNo": crime_no,
            "CaseNo": case_no,
            "CrimeRegisteredDate": reg_date.strftime("%Y-%m-%d"),
            "PolicePersonID": random.randint(1000, 2000),
            "PoliceStationID": ps_id,
            "CaseCategoryID": cat_id,
            "GravityOffenceID": random.choice(GRAVITY)[0],
            "CrimeMajorHeadID": head["CrimeHeadID"],
            "CrimeMinorHeadID": sub_head[0],
            "CaseStatusID": random.choice(CASE_STATUS)[0],
            "CourtID": random.randint(10, 50),
            "IncidentFromDate": inc_from.strftime("%Y-%m-%d %H:%M:%S"),
            "IncidentToDate": inc_to.strftime("%Y-%m-%d %H:%M:%S"),
            "InfoReceivedPSDate": (inc_to + timedelta(hours=random.randint(1, 48))).strftime("%Y-%m-%d %H:%M:%S"),
            "latitude": lat,
            "longitude": lon,
            "BriefFacts": generate_brief_facts(head["CrimeHeadID"])
        })
        
        # Complainant
        complainants.append({
            "ComplainantID": len(complainants) + 1 + (batch_index*BATCH_SIZE),
            "CaseMasterID": case_id,
            "ComplainantName": fake.name(),
            "AgeYear": random.randint(18, 70),
            "OccupationID": random.randint(1, 10),
            "ReligionID": random.randint(1, 5),
            "CasteID": random.randint(1, 10),
            "GenderID": random.choice([1, 2])
        })
        
        # Victim (1 to 2 victims)
        for v in range(random.randint(1, 2)):
            victims.append({
                "VictimMasterID": len(victims) + 1 + (batch_index*BATCH_SIZE*2),
                "CaseMasterID": case_id,
                "VictimName": fake.name(),
                "AgeYear": random.randint(5, 80),
                "GenderID": random.choice([1, 2]),
                "VictimPolice": "0"
            })
            
        # Accused (1 to 3 accused per case)
        for a in range(random.randint(1, 3)):
            accused_id = len(accused_list) + 1 + (batch_index*BATCH_SIZE*3)
            # 15% chance to be a repeat offender
            if random.random() < 0.15:
                rep = random.choice(repeat_offenders)
                name, age, gender, person_id = rep["Name"], rep["Age"], rep["Gender"], rep["PersonID"]
            else:
                name, age, gender, person_id = fake.name(), random.randint(16, 60), random.choice([1, 2]), f"A_NEW_{accused_id}"
                
            accused_list.append({
                "AccusedMasterID": accused_id,
                "CaseMasterID": case_id,
                "AccusedName": name,
                "AgeYear": age,
                "GenderID": gender,
                "PersonID": person_id
            })
            
            # ArrestSurrender (50% chance they are arrested)
            if random.random() < 0.5:
                arrests.append({
                    "ArrestSurrenderID": len(arrests) + 1 + (batch_index*BATCH_SIZE*3),
                    "CaseMasterID": case_id,
                    "ArrestSurrenderTypeID": 1, # 1=Arrest, 2=Surrender
                    "ArrestSurrenderDate": (reg_date + timedelta(days=random.randint(1, 30))).strftime("%Y-%m-%d"),
                    "ArrestSurrenderStateId": 29, # Karnataka
                    "ArrestSurrenderDistrictId": dist_id,
                    "PoliceStationID": ps_id,
                    "IOID": random.randint(1000, 2000),
                    "CourtID": random.randint(10, 50),
                    "AccusedMasterID": accused_id,
                    "IsAccused": 1,
                    "IsComplainantAccused": 0
                })
                
        # Act/Section Association
        act = random.choice(ACTS_SECTIONS)
        for s in range(random.randint(1, 3)):
            acts.append({
                "CaseMasterID": case_id,
                "ActID": act["ActCode"],
                "SectionID": random.choice(act["Sections"]),
                "ActOrderID": 1,
                "SectionOrderID": s + 1
            })

    # Save Batch to CSV
    pd.DataFrame(cases).to_csv(os.path.join(OUTPUT_DIR, f"CaseMaster_batch_{batch_index}.csv"), index=False)
    pd.DataFrame(complainants).to_csv(os.path.join(OUTPUT_DIR, f"Complainant_batch_{batch_index}.csv"), index=False)
    pd.DataFrame(victims).to_csv(os.path.join(OUTPUT_DIR, f"Victim_batch_{batch_index}.csv"), index=False)
    pd.DataFrame(accused_list).to_csv(os.path.join(OUTPUT_DIR, f"Accused_batch_{batch_index}.csv"), index=False)
    pd.DataFrame(arrests).to_csv(os.path.join(OUTPUT_DIR, f"Arrest_batch_{batch_index}.csv"), index=False)
    pd.DataFrame(acts).to_csv(os.path.join(OUTPUT_DIR, f"ActSection_batch_{batch_index}.csv"), index=False)

if __name__ == "__main__":
    print(f"Generating {BATCH_SIZE * NUM_BATCHES} realistic FIR records...")
    for b in range(NUM_BATCHES):
        generate_batch(b)
        print(f"Batch {b+1}/{NUM_BATCHES} completed.")
    print(f"Data generation complete! Outputs saved in {OUTPUT_DIR}")
