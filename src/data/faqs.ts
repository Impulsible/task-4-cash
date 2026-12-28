export interface FaqItem {
  id: string;
  category: "escrow" | "payments" | "taskers" | "customers" | "safety";
  q: string;
  a: string;
  tag?: string;
}

export interface FaqCategory {
  id: string;
  label: string;
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  { id: "all", label: "All Questions" },
  { id: "escrow", label: "Escrow & Security" },
  { id: "payments", label: "Payments & Payouts" },
  { id: "customers", label: "Hiring & Tasks" },
  { id: "taskers", label: "Tasker Earnings" },
  { id: "safety", label: "Trust & Verification" },
];

export const FAQS_DATA: FaqItem[] = [
  {
    id: "escrow-vault",
    category: "escrow",
    tag: "Security",
    q: "How does the Task 4 Cash Escrow Vault work?",
    a: "When a Customer accepts an offer from a tasker, the agreed amount is deposited and locked securely inside the Task 4 Cash Escrow Vault. The tasker sees the guaranteed funds before traveling or purchasing supplies. The money is released to the tasker's verified Nigerian bank account only when the Customer inspects and approves the completed work via a one-time release code.",
  },
  {
    id: "dispute-resolution",
    category: "escrow",
    tag: "Safety",
    q: "What happens if a task is not completed as agreed?",
    a: "If there is any disagreement on work quality or scope, either party can raise a Dispute Flag before funds are released. This automatically freezes the escrow balance. Our Lagos Resolution Desk reviews photographic evidence, chat logs, and agreed milestone terms to issue a fair resolution or full Customer refund within 24 to 48 hours.",
  },
  {
    id: "tasker-payout-speed",
    category: "payments",
    tag: "Payouts",
    q: "How quickly do taskers receive their earnings after task completion?",
    a: "Settlement is instantaneous. As soon as the Customer marks the task complete and authorizes release, our automated settlement pipeline transfers the funds directly to the tasker's Nigerian commercial bank account via NIBSS/Paystack/Monnify. Payouts arrive in under 5 minutes.",
  },
  {
    id: "supported-payment-methods",
    category: "payments",
    tag: "Billing",
    q: "What payment methods are supported in Nigeria?",
    a: "We support direct Nigerian bank transfers, USSD, debit cards (Mastercard, Visa, Verve), Apple Pay, and direct debit from all CBN-licensed commercial banks and fintechs (OPay, PalmPay, Kuda, Moniepoint).",
  },
  {
    id: "service-fees",
    category: "payments",
    tag: "Pricing",
    q: "What are the platform service fees?",
    a: "Posting tasks and receiving quotes is 100% free for Customers. A modest 5% escrow protection fee is applied at checkout to cover transaction processing and dispute insurance. Verified Taskers retain between 85% to 90% of their gross task earnings.",
  },
  {
    id: "how-to-post-task",
    category: "customers",
    tag: "Hiring",
    q: "How do I post a task and find reliable workers?",
    a: "Click 'Post a Task', describe your need (e.g., Inverter Installation in Lekki Phase 1), set your budget in Naira, and select your preferred completion time. Within 10 to 30 minutes, verified taskers in your area will submit quotes. You can compare their ratings, past job photos, and badges before picking the best fit.",
  },
  {
    id: "cancel-task",
    category: "customers",
    tag: "Flexibility",
    q: "Can I cancel a task after posting or funding escrow?",
    a: "Yes. If no tasker has been assigned yet, you can cancel at any time with a 100% immediate refund. If a tasker was already assigned but has not commenced work or incurred procurement costs, full refunds are processed immediately.",
  },
  {
    id: "tasker-verification",
    category: "safety",
    tag: "Identity",
    q: "How are taskers screened and verified before hire?",
    a: "Every Tasker on Task 4 Cash must complete a 4-tier verification protocol: (1) Government Identity Screening (NIN / International Passport / Voter's Card), (2) Bank Verification Number (BVN) account name matching, (3) Live Biometric Selfie verification, and (4) Trade credentials validation for specialized jobs like electrical wiring, plumbing, and AC repairs.",
  },
  {
    id: "lagos-coverage-areas",
    category: "customers",
    tag: "Coverage",
    q: "Which areas in Lagos do you currently cover?",
    a: "Task 4 Cash operates across all major Lagos districts, including Lekki Phase 1 & 2, Victoria Island, Ikoyi, Ikeja, Yaba, Surulere, Maryland, Magodo, Gbagada, Ajah, Sangotedo, Festac, and Alausa.",
  },
  {
    id: "become-tasker-requirements",
    category: "taskers",
    tag: "Taskers",
    q: "What do I need to register as a Tasker?",
    a: "You need a valid Nigerian phone number (+234), a registered NIN or BVN matching your bank account name, a smartphone with GPS/Camera capability, and proven experience in your chosen service category.",
  },
  {
    id: "tasker-pricing-freedom",
    category: "taskers",
    tag: "Earnings",
    q: "Can taskers set their own prices and work schedules?",
    a: "Yes! Taskers have complete autonomy. You can accept fixed-price Customer budgets or submit custom counter-offers based on the scope, distance, and materials required. You choose when and where you want to work.",
  },
  {
    id: "emergency-safety-support",
    category: "safety",
    tag: "Safety",
    q: "What emergency or safety protections exist during on-site work?",
    a: "All active tasks feature in-app GPS check-in, real-time Customer/tasker messaging logs, and a 24/7 Rapid Response Escalation team reachable directly via our safety desk at safety@task4cash.ng.",
  },
  {
    id: "supplies-and-materials",
    category: "customers",
    tag: "Procurement",
    q: "Who pays for parts, materials, and transport?",
    a: "Material expenses can be included directly in the initial task budget or added as an escrow milestone. We recommend that taskers provide official purchase receipts in the task chat before milestone reimbursement.",
  },
];
