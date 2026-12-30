// each rule: [id, requirement, checklist question, evidence, frequency, risk]
export const POLICIES = [
  { code: "POL-CSH-01", title: "Cash Handling", department: "Finance", rules: [
    ["CSH-1", "Two employees count and sign the daily cash sheet", "Do all sampled cash sheets have two signatures?", "Signed cash sheets", "Daily", "Medium"],
    ["CSH-2", "Cash is deposited in the bank by the next working day", "Were sampled deposits made on time?", "Deposit slips", "Daily", "High"],
    ["CSH-3", "Any cash difference is recorded and explained the same day", "Is every difference explained?", "Difference log", "Daily", "High"],
    ["CSH-4", "Only authorised staff hold safe keys", "Does the key list match the actual key holders?", "Key register", "Monthly", "High"],
  ] },
  { code: "POL-ITS-01", title: "IT Security", department: "IT", rules: [
    ["ITS-1", "Accounts of former staff are disabled within 24 hours", "Are any leavers’ accounts still active?", "User access list", "Monthly", "Critical"],
    ["ITS-2", "Every employee uses their own login", "Are any accounts shared?", "Login records", "Monthly", "High"],
    ["ITS-3", "Business data is backed up every day", "Is there a successful backup for each sampled day?", "Backup report", "Daily", "High"],
    ["ITS-4", "Computers lock after 5 minutes without use", "Do sampled computers lock automatically?", "Settings screenshot", "Quarterly", "Low"],
  ] },
  { code: "POL-SAF-01", title: "Fire and Workplace Safety", department: "Administration", rules: [
    ["SAF-1", "Fire extinguishers are inspected every month", "Is each inspection tag up to date?", "Photos of tags", "Monthly", "High"],
    ["SAF-2", "Emergency exits are always clear", "Are all exits unblocked?", "Exit photos", "Daily", "Critical"],
    ["SAF-3", "A fire drill is held every six months", "Was a drill held in the last six months?", "Drill attendance sheet", "Half-yearly", "Medium"],
  ] },
  { code: "POL-INV-01", title: "Inventory Control", department: "Operations", rules: [
    ["INV-1", "Stock is counted every month", "Is there a signed count for the month?", "Count report", "Monthly", "Medium"],
    ["INV-2", "Differences above 2% are investigated", "Does each large difference have an explanation?", "Investigation note", "Monthly", "High"],
    ["INV-3", "Damaged or expired goods are removed and recorded", "Are any such goods still on shelves?", "Disposal log and photos", "Weekly", "High"],
  ] },
  { code: "POL-HR-01", title: "Employee Records", department: "Human Resources", rules: [
    ["HR-1", "Every employee has a signed contract on file", "Do all sampled files have a signed contract?", "Sampled files", "Quarterly", "High"],
    ["HR-2", "New staff finish safety training within 30 days", "Did sampled new staff finish on time?", "Training record", "Monthly", "Medium"],
    ["HR-3", "Staff files are accessible only to HR", "Are files locked or access-restricted?", "Access list or photo", "Quarterly", "Medium"],
  ] },
];