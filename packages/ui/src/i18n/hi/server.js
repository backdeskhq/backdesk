// Messages of the server (packages/backdesk/src), shown as they come: utils.getErrorMessage translates
// the ones written here, the others stay in English (a message that names a field or a status, an
// error of the database). Only what a user of the panel can meet is here, not the answers meant for
// a developer or an agent.
export default {
  "Invalid request": "अमान्य अनुरोध",
  "Not authorized": "आपको इस कार्रवाई की अनुमति नहीं है",
  "Not authenticated": "आप अब साइन इन नहीं हैं",
  "Not found": "नहीं मिला",
  "Item not found": "आइटम नहीं मिला",
  "Request not found": "अनुरोध नहीं मिला",
  "This request has already been decided": "इस अनुरोध पर पहले ही निर्णय लिया जा चुका है",
  "No item selected": "कोई आइटम नहीं चुना गया",
  "An error occured": "कोई त्रुटि हुई",
  "Request too large": "अनुरोध बहुत बड़ा है",
  "Your IP address is not allowed": "आपके IP पते को अनुमति नहीं है",

  // Sign-in and confirmation
  "Email and password are required": "ईमेल पता और पासवर्ड ज़रूरी हैं",
  "An email is required": "ईमेल पता ज़रूरी है",
  "Wrong email or password": "ईमेल पता या पासवर्ड गलत है",
  "Wrong or expired code": "कोड गलत है या उसकी समय-सीमा खत्म हो गई है",
  "Wrong password or code": "पासवर्ड या कोड गलत है",
  "Too many attempts, please retry in 15 minutes": "बहुत ज़्यादा कोशिशें हो गईं, 15 मिनट बाद फिर से कोशिश करें",
  "Your account has no password nor sign-in code to confirm who you are":
    "आपकी पहचान की पुष्टि के लिए आपके खाते में न पासवर्ड है, न साइन-इन कोड",
  "This field cannot be revealed": "इस फ़ील्ड का मान दिखाया नहीं जा सकता",

  // Records
  "An error occured when saving the item": "आइटम सहेजते समय कोई त्रुटि हुई",
  "Unable to update the model": "आइटम अपडेट नहीं हो सका",
  "An error occured when deleting the items": "आइटम हटाते समय कोई त्रुटि हुई",
  "Unable to delete the model items": "आइटम हटाए नहीं जा सके",
  "Invalid filters": "अमान्य फ़िल्टर",
  "Too many filters": "बहुत ज़्यादा फ़िल्टर हैं",
  "Too many levels of filters": "फ़िल्टर के बहुत ज़्यादा स्तर हैं",
  "Invalid segment": "अमान्य सेगमेंट",
  "Invalid action": "अमान्य कार्रवाई",
  "Invalid model": "अमान्य मॉडल",

  // Dashboards
  "Unknown chart": "अज्ञात चार्ट",
  "The query of this chart failed (see the logs of the server)":
    "इस चार्ट की क्वेरी विफल रही (सर्वर के लॉग देखें)",

  // Collaboration
  "Unable to save the activity": "गतिविधि सहेजी नहीं जा सकी",
  "You can only delete your own conversations": "आप केवल अपनी बातचीत हटा सकते हैं",
  "You can only delete your own comments": "आप केवल अपनी टिप्पणियां हटा सकते हैं",

  // Account, settings and agents
  "Unknown language": "अज्ञात भाषा",
  "The image must be a data:image/… URL or an https:// URL, 100 KB at most":
    "इमेज data:image/… या https:// URL होनी चाहिए, अधिकतम 100 KB की",
  "This license key is not valid": "यह लाइसेंस कुंजी मान्य नहीं है",
  "The agent needs a name": "एजेंट का नाम ज़रूरी है",
  "Agent key not found": "एजेंट कुंजी नहीं मिली",
  "Invalid expiration": "अमान्य समाप्ति अवधि",
  "Choose at least one model (or \"*\")": "कम से कम एक मॉडल चुनें (या \"*\")",
  "Free queries need a key with access to every model":
    "फ़्री-फ़ॉर्म क्वेरी के लिए ऐसी कुंजी चाहिए जिसे हर मॉडल का एक्सेस हो",
  "Unable to list agent requests": "एजेंटों के अनुरोधों की सूची नहीं मिल सकी",
  "Unable to list agent logs": "एजेंटों के लॉग की सूची नहीं मिल सकी",
};
