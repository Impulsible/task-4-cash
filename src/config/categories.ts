// src/config/categories.ts

export interface WorkCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  popularSkills: string[];
}

export const WORK_CATEGORIES: WorkCategory[] = [
  {
    id: "plumbing",
    name: "Plumbing & Pipefitting",
    slug: "plumbing",
    description: "Leak repairs, pipe installations, water heaters, borehole connections, and bathroom fittings.",
    popularSkills: [
      "Pipe Leak Repair",
      "Bathroom Fitting Installation",
      "Borehole & Pumping Machine Repair",
      "Drain Unclogging",
      "Water Heater Installation",
      "Soakaway & Drainage Maintenance",
    ],
  },
  {
    id: "electrical",
    name: "Electrical & Solar",
    slug: "electrical-solar",
    description: "Wiring, DB installation, inverter & solar systems, generator changeovers, and fault troubleshooting.",
    popularSkills: [
      "House Conduit & Surface Wiring",
      "Solar Panel & Inverter Installation",
      "Generator Automatic Changeover",
      "Distribution Board (DB) Setup",
      "Prepaid Meter Fault Repair",
      "Light Fixture & Chandelier Installation",
    ],
  },
  {
    id: "generator-repair",
    name: "Generator Repair & Servicing",
    slug: "generator-repair",
    description: "Diesel & petrol generator maintenance, carburetor tuning, oil change, and coil rewinding.",
    popularSkills: [
      "Petrol Generator Servicing (I Better Pass My Neighbor to 10kVA)",
      "Diesel Plant Maintenance (15kVA - 500kVA)",
      "Carburetor & Fuel Line Cleaning",
      "Coil Rewinding & Alternator Repair",
      "AVR Replacement & Voltage Tuning",
    ],
  },
  {
    id: "ac-refrigeration",
    name: "AC, Fridge & Appliance Repair",
    slug: "ac-refrigeration-appliances",
    description: "AC gas refilling, installation, deep freezer repairs, washing machine, and microwave fixes.",
    popularSkills: [
      "AC Installation & Dismantling",
      "AC Gas Refilling (R22/R410A)",
      "Deep Freezer & Refrigerator Gas Charging",
      "Washing Machine Repair",
      "Microwave & Oven Repair",
      "Compressor Replacement",
    ],
  },
  {
    id: "carpentry",
    name: "Carpentry & Furniture Making",
    slug: "carpentry-furniture",
    description: "Custom wardrobes, kitchen cabinets, door hanging, roofing woodwork, and furniture restoration.",
    popularSkills: [
      "Kitchen Cabinet Making & Installation",
      "Wardrobe Construction",
      "Door Lock & Frame Installation",
      "Bed Frame & Dining Table Upholstery",
      "Roofing Truss Woodwork",
      "Furniture Sanding & Polishing",
    ],
  },
  {
    id: "painting",
    name: "Painting & POP Decor",
    slug: "painting-pop-decor",
    description: "Interior/exterior painting, screeding, POP ceiling design, wallpaper installation, and epoxy floors.",
    popularSkills: [
      "Wall Screeding & Sanding",
      "Interior & Exterior Painting",
      "POP Ceiling Design & Installation",
      "Wallpaper & Wall Panel Pasting",
      "Epoxy Floor Coating",
      "Damp Proof Treatment",
    ],
  },
  {
    id: "masonry-tiling",
    name: "Masonry, Tiling & Bricklaying",
    slug: "masonry-tiling-bricklaying",
    description: "Floor & wall tiling, interlock laying, plastering, wall partitioning, and foundation masonry.",
    popularSkills: [
      "Floor & Wall Tile Laying",
      "Interlock Paving Stone Installation",
      "Block Laying & Plastering",
      "Marble & Granite Countertop Installation",
      "German Floor Casting",
    ],
  },
  {
    id: "welding-metalwork",
    name: "Welding & Metal Fabrication",
    slug: "welding-metal-fabrication",
    description: "Burglar proofing, iron gates, tank stands, handrails, and structural steel fabrication.",
    popularSkills: [
      "Iron Gate & Fence Fabrication",
      "Window Burglar Proofing",
      "Water Tank Metal Stand",
      "Stainless Steel Handrail Installation",
      "Roofing Sheet Welding",
    ],
  },
  {
    id: "cleaning-pest-control",
    name: "Cleaning & Pest Control",
    slug: "cleaning-pest-control",
    description: "Post-construction cleaning, deep home cleaning, fumigation, sofa & rug shampooing.",
    popularSkills: [
      "Post-Construction Deep Cleaning",
      "Fumigation & Pest Extermination",
      "Sofa, Rug & Mattress Steaming",
      "Water Tank Washing & Disinfection",
      "Office Janitorial Services",
    ],
  },
  {
    id: "auto-mechanic",
    name: "Auto Mechanic & Diagnostics",
    slug: "auto-mechanic-diagnostics",
    description: "Automobile engine repairs, OBD computer diagnostics, brake servicing, and electrical rewiring.",
    popularSkills: [
      "Computer Diagnostic Scanning",
      "Brake Pad & Suspension Replacement",
      "Engine Overhaul & Servicing",
      "Auto Electrical & Rewiring",
      "Car AC Servicing",
    ],
  },
  {
    id: "security-cctv",
    name: "CCTV, Security & Smart Home",
    slug: "cctv-security-smart-home",
    description: "CCTV camera installation, electric fencing, biometric access control, and smart lock setup.",
    popularSkills: [
      "CCTV Camera Wiring & Remote Viewing",
      "Electric Security Fence Installation",
      "Smart Door Lock Configuration",
      "Intercom & Gate Automation",
      "Fire Alarm Installation",
    ],
  },
  {
    id: "moving-haulage",
    name: "Moving, Relocation & Haulage",
    slug: "moving-relocation-haulage",
    description: "Home relocation, packing & loading, truck haulage, furniture assembly, and disposal.",
    popularSkills: [
      "House Packing & Unpacking",
      "Truck Loading & Transportation",
      "Furniture Disassembly & Assembly",
      "Office Relocation Logistics",
    ],
  },
  {
    id: "digital-it-services",
    name: "IT, Computers & Digital Repairs",
    slug: "it-computers-digital-repairs",
    description: "Laptop screen & motherboard repair, printer maintenance, network cabling, and software setup.",
    popularSkills: [
      "Laptop Hardware & Screen Repair",
      "WiFi & LAN Network Setup",
      "Printer Servicing & Ink Refill",
      "OS Installation & Data Recovery",
      "POS Machine Configuration",
    ],
  },
];