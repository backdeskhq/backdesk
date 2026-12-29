// Lists of records, display of the values and filters (src/data, src/filters, src/modals/FiltersModal.jsx)
export default {
  // Table
  "No match for your search": "আপনার অনুসন্ধানের কোনো ফলাফল নেই",
  "Nothing found for “{search}”": "“{search}” অনুসন্ধানে কিছু পাওয়া যায়নি",
  "Reset filters": "ফিল্টার রিসেট করুন",
  "No results match your filters": "আপনার ফিল্টারের সাথে কোনো ফলাফল মেলেনি",
  "Try to change or remove some filters.": "কিছু ফিল্টার পরিবর্তন করে বা সরিয়ে দেখুন।",
  "No data yet": "এখনও কোনো ডেটা নেই",
  "This model does not have any item yet.": "এই মডেলে এখনও কোনো আইটেম নেই।",
  "Select all": "সব নির্বাচন করুন",
  "Select row": "সারি নির্বাচন করুন",

  // Values
  "Open {name}": "খুলুন: {name}",
  "Open item": "আইটেম খুলুন",
  yes: "হ্যাঁ",
  no: "না",
  "[…] {count} item": ["[…] {count}টি আইটেম", "[…] {count}টি আইটেম"],
  "{…} {count} key": ["{…} {count}টি কী", "{…} {count}টি কী"],

  // Pagination
  "{from}–{to} of {total} {name}": "{from}–{to}, মোট {total} {name}",
  Rows: "সারি",
  "Page {page} of {count}": "পৃষ্ঠা {page} / {count}",
  "Previous page": "আগের পৃষ্ঠা",
  "Next page": "পরের পৃষ্ঠা",

  // Toolbar and selection
  "Clear the search": "অনুসন্ধান মুছুন",
  Filter: "ফিল্টার করুন",
  "Selected items": "নির্বাচিত আইটেম",
  "{count} {name} selected": "নির্বাচিত: {count} {name}",
  "Loading the actions": "অ্যাকশন লোড হচ্ছে",
  "Export CSV": "CSV এক্সপোর্ট করুন",
  "Clear the selection": "নির্বাচন বাতিল করুন",

  // Pages
  "No model is declared yet, or your role does not give access to any of them. Check the models passed to the package, or ask an admin to give your role access.":
    "এখনও কোনো মডেল ডিক্লেয়ার করা হয়নি, অথবা আপনার রোল কোনো মডেলে অ্যাক্সেস দেয় না। প্যাকেজে দেওয়া মডেলগুলো পরীক্ষা করুন, অথবা আপনার রোলকে অ্যাক্সেস দিতে কোনো অ্যাডমিনকে বলুন।",

  // Filters
  Filters: "ফিল্টার",
  "Only show the {name} that match these conditions.": "শুধু সেই আইটেমগুলো ({name}) দেখান যেগুলো এই শর্তগুলো পূরণ করে।",
  "Clear all": "সব মুছুন",
  "{count} filter without a value won’t be applied": [
    "মান ছাড়া {count}টি ফিল্টার প্রয়োগ হবে না",
    "মান ছাড়া {count}টি ফিল্টার প্রয়োগ হবে না",
  ],
  "Apply {count} filter": ["{count}টি ফিল্টার প্রয়োগ করুন", "{count}টি ফিল্টার প্রয়োগ করুন"],
  Where: "যেখানে",
  "Combine the filters with": "ফিল্টারগুলো যুক্ত করুন",
  and: "এবং",
  "Remove the group": "গ্রুপ সরান",
  "Remove the filter": "ফিল্টার সরান",
  "Add filter": "ফিল্টার যোগ করুন",
  "Add group": "গ্রুপ যোগ করুন",
  "Select a field": "ফিল্ড বেছে নিন",
  Operator: "অপারেটর",
  "Select a value": "মান বেছে নিন",
  "Enter a value": "মান লিখুন",
  "Enter a number": "সংখ্যা লিখুন",

  // Operators of a filter
  is: "সমান",
  "is not": "সমান নয়",
  "is present": "মান আছে",
  "is blank": "খালি",
  "starts with": "শুরুতে আছে",
  "ends with": "শেষে আছে",
  contains: "এতে আছে",
  "not contains": "এতে নেই",
  "is true": "সত্য",
  "is false": "মিথ্যা",
  "is greater than": "এর চেয়ে বেশি",
  "is less than": "এর চেয়ে কম",
  "is before": "এর আগে",
  "is after": "এর পরে",
  "is today": "আজ",
  "was yesterday": "গতকাল",
  "was in previous week": "গত সপ্তাহে",
  "was in previous month": "গত মাসে",
  "was in previous year": "গত বছরে",
  // Filter on several values, export of a whole list
  "is one of": "এগুলোর যেকোনো একটি",
  "{count} item has been exported": ["{count}টি আইটেম এক্সপোর্ট করা হয়েছে", "{count}টি আইটেম এক্সপোর্ট করা হয়েছে"],
  "Only the first {count} items have been exported": "শুধু প্রথম {count}টি আইটেম এক্সপোর্ট করা হয়েছে",
  // Ranges and periods of a filter
  "is between": "এর মধ্যে",
  "is in the last 7 days": "গত 7 দিনের মধ্যে",
  "is in the last 30 days": "গত 30 দিনের মধ্যে",
  "is this week": "এই সপ্তাহে",
  "is this month": "এই মাসে",
  "is this year": "এই বছরে",
};
