// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "অবৈধ রিকোয়েস্ট",
  "Not authorized": "এই কাজটি করার অনুমতি আপনার নেই",
  "Not authenticated": "আপনি আর সাইন ইন অবস্থায় নেই",
  "Not found": "পাওয়া যায়নি",
  "Item not found": "আইটেমটি পাওয়া যায়নি",
  "Request not found": "অনুরোধটি পাওয়া যায়নি",
  "This request has already been decided": "এই অনুরোধের সিদ্ধান্ত আগেই নেওয়া হয়েছে",
  "No item selected": "কোনো আইটেম নির্বাচন করা হয়নি",
  "An error occured": "একটি ত্রুটি ঘটেছে",
  "Request too large": "রিকোয়েস্টটি খুব বড়",
  "Your IP address is not allowed": "আপনার IP ঠিকানা অনুমোদিত নয়",

  // Sign-in and confirmation
  "Email and password are required": "ইমেল ঠিকানা ও পাসওয়ার্ড আবশ্যক",
  "An email is required": "একটি ইমেল ঠিকানা আবশ্যক",
  "Wrong email or password": "ইমেল ঠিকানা বা পাসওয়ার্ড ভুল",
  "Wrong or expired code": "কোডটি ভুল বা মেয়াদোত্তীর্ণ",
  "Wrong password or code": "পাসওয়ার্ড বা কোড ভুল",
  "Too many attempts, please retry in 15 minutes": "অনেকবার চেষ্টা করা হয়েছে, 15 মিনিট পরে আবার চেষ্টা করুন",
  "Your account has no password nor sign-in code to confirm who you are":
    "আপনার পরিচয় নিশ্চিত করার জন্য আপনার অ্যাকাউন্টে কোনো পাসওয়ার্ড বা সাইন ইন কোড নেই",
  "This field cannot be revealed": "এই ফিল্ডটি দেখানো যাবে না",

  // Records
  "An error occured when saving the item": "আইটেমটি সংরক্ষণ করার সময় একটি ত্রুটি ঘটেছে",
  "Unable to update the model": "আইটেমটি আপডেট করা যায়নি",
  "An error occured when deleting the items": "আইটেমগুলো মোছার সময় একটি ত্রুটি ঘটেছে",
  "Unable to delete the model items": "আইটেমগুলো মোছা যায়নি",
  "Invalid filters": "অবৈধ ফিল্টার",
  "Too many filters": "ফিল্টারের সংখ্যা খুব বেশি",
  "Too many levels of filters": "ফিল্টারের স্তর খুব বেশি",
  "Invalid segment": "অবৈধ সেগমেন্ট",
  "Invalid action": "অবৈধ অ্যাকশন",
  "Invalid model": "অবৈধ মডেল",

  // Dashboards
  "Unknown chart": "অজানা চার্ট",
  "The query of this chart failed (see the logs of the server)":
    "এই চার্টের কোয়েরি ব্যর্থ হয়েছে (সার্ভারের লগ দেখুন)",

  // Collaboration
  "Unable to save the activity": "অ্যাক্টিভিটি সংরক্ষণ করা যায়নি",
  "You can only delete your own conversations": "আপনি শুধু নিজের কথোপকথন মুছতে পারেন",
  "You can only delete your own comments": "আপনি শুধু নিজের মন্তব্য মুছতে পারেন",

  // Account, settings and agents
  "Unknown language": "অজানা ভাষা",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "ছবিটি অবশ্যই একটি data:image/… বা https:// URL হতে হবে, সর্বোচ্চ 100 KB",
  "This license key is not valid": "এই লাইসেন্স কী বৈধ নয়",
  "The agent needs a name": "এজেন্টের একটি নাম থাকতে হবে",
  "Agent key not found": "এজেন্ট কী পাওয়া যায়নি",
  "Invalid expiration": "অবৈধ মেয়াদ",
  "Choose at least one model (or \"*\")": "অন্তত একটি মডেল বেছে নিন (অথবা \"*\")",
  "Free queries need a key with access to every model":
    "মুক্ত কোয়েরির জন্য এমন একটি কী দরকার যার সব মডেলে অ্যাক্সেস আছে",
  "Unable to list agent requests": "এজেন্টদের অনুরোধের তালিকা আনা যায়নি",
  "Unable to list agent logs": "এজেন্টদের লগের তালিকা আনা যায়নি",
};
