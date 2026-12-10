module.exports = [
  ...["Salary", "Business", "Gifts", "Interest", "Other income"].map((name) => ({ name, type: "income" })),
  ...["Food", "Transport", "Housing", "Utilities", "Airtime & data", "Health", "Education", "Entertainment", "Shopping", "Savings", "Other"]
    .map((name) => ({ name, type: "expense" })),
];
