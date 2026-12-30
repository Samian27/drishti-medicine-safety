import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, CloudSync, Info, PackageCheck, Pill, Search, ScanText, ShieldCheck, Trash2, X } from 'lucide-react'
import medicineHero from './assets/medicine-hero.png'
import './App.css'

const noticeUrl = 'https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadAlertsFiles/NSQ%20Alert%20For%20The%20Month%20of%20March-2025.pdf'
const spuriousNoticeUrl = 'https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2018/UploadAlertsFiles/List%20of%20spurious%20Drugs%20June-2025.pdf'
const alertSnapshot = [
  { medicine: 'Amoxicillin Sodium and Clavulanate Potassium (Sterile) 5:1', manufacturer: 'Shandong New Time Pharmaceuticals Co. Ltd.', batch: '4032409004', manufactured: '09/2024', expiry: '08/2028', kind: 'NSQ', notice: 'CDSCO NSQ Alert · March 2025', reason: 'Particulate Matter', lab: 'CDL, Kolkata', source: noticeUrl },
  { medicine: 'Pantoprazole Gastro-Resistant Tablets IP (Pantoshang-40)', manufacturer: 'Shangrila Industries (P) Ltd.', batch: 'SP240165', manufactured: '06/2024', expiry: '05/2026', kind: 'NSQ', notice: 'CDSCO NSQ Alert · March 2025', reason: 'Dissolution (Buffer Stage)', lab: 'CDL, Kolkata', source: noticeUrl },
  { medicine: 'Adrenaline Bitartrate Injection IP (Reoline Injection)', manufacturer: 'Rathi Laboratories (Hindustan) Pvt. Ltd.', batch: 'AD-204', manufactured: '11/2024', expiry: '04/2026', kind: 'NSQ', notice: 'CDSCO NSQ Alert · March 2025', reason: 'Appearance of solution, particulate matter, and description', lab: 'CDL, Kolkata', source: noticeUrl },
  { medicine: 'Nitrazepam Tablets I.P. 10 mg (Nitravet-10)', manufacturer: 'Anglo-French Drugs & Industries Limited', batch: 'AXI23003P', manufactured: '09/2023', expiry: '02/2028', kind: 'NSQ · spurious finding', notice: 'CDSCO NSQ Alert · March 2025', reason: 'Spurious Identification and Assay of Nitrazepam', lab: 'CDL, Kolkata', source: noticeUrl },
  { medicine: 'Vitamin B-complex syrup', manufacturer: 'Apple Formulations Pvt. Ltd.', batch: 'BOB-2440', manufactured: '06/2024', expiry: '11/2025', kind: 'NSQ', notice: 'CDSCO NSQ Alert · March 2025', reason: 'Assay of Vitamin B12', lab: 'CDL, Kolkata', source: noticeUrl },
  { medicine: 'Cefixime Tablets IP (TAXIM-O 200 TABLETS)', manufacturer: 'Under investigation', batch: '24460967', manufactured: 'Jul-2024', expiry: 'Jun-2026', kind: 'Spurious · investigation pending', notice: 'CDSCO Spurious Drug List · June 2025', reason: 'Identification and assay of Cefixime Trihydrate; conclusion pending investigation', lab: 'Drugs Inspector, Bihar', source: spuriousNoticeUrl, manufacturerUnderInvestigation: true },
  { medicine: 'Ointment of Heparin Sodium and Benzyl Nicotinate (THROMBOPHOB)', manufacturer: 'Under investigation', batch: 'I404138', manufactured: 'Aug-2024', expiry: 'Jul-2027', kind: 'Spurious · investigation pending', notice: 'CDSCO Spurious Drug List · June 2025', reason: 'Identification and assay of Heparin Sodium; conclusion pending investigation', lab: 'Drugs Inspector, New Delhi', source: spuriousNoticeUrl, manufacturerUnderInvestigation: true },
  { medicine: 'Rosuvas F 10 Tablets (Rosuvastatin and Fenofibrate Tablets IP)', manufacturer: 'Under investigation', batch: 'SIF2676A', manufactured: '12-2024', expiry: '05-2027', kind: 'Spurious · investigation pending', notice: 'CDSCO Spurious Drug List · June 2025', reason: 'Description and assay of Fenofibrate; conclusion pending investigation', lab: 'Drugs Inspector, Telangana', source: spuriousNoticeUrl, manufacturerUnderInvestigation: true },
  { medicine: 'Rosuvas F 20 Tablets (Rosuvastatin and Fenofibrate Tablets IP)', manufacturer: 'Under investigation', batch: 'SIF2736A', manufactured: '12-2024', expiry: '05-2027', kind: 'Spurious · investigation pending', notice: 'CDSCO Spurious Drug List · June 2025', reason: 'Assay of Fenofibrate; conclusion pending investigation', lab: 'Drugs Inspector, Telangana', source: spuriousNoticeUrl, manufacturerUnderInvestigation: true },
]

const clean = value => value.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
const openActionDb = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('drishti-offline', 1)
  request.onupgradeneeded = () => {
    const db = request.result
    if (!db.objectStoreNames.contains('pending-actions')) db.createObjectStore('pending-actions', { keyPath: 'id' })
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})
const queueOfflineAction = async action => {
  if (!('indexedDB' in window)) return
  const db = await openActionDb()
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('pending-actions', 'readwrite')
    transaction.objectStore('pending-actions').put({ ...action, syncState: 'pending' })
    transaction.oncomplete = resolve
    transaction.onerror = () => reject(transaction.error)
  })
  db.close()
}
const flushPendingActions = async () => {
  if (!navigator.onLine || !('indexedDB' in window)) return
  const db = await openActionDb()
  const pending = await new Promise((resolve, reject) => {
    const request = db.transaction('pending-actions').objectStore('pending-actions').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  for (const action of pending) {
    const { syncState, ...payload } = action
    try {
      const response = await fetch('/api/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!response.ok) break
      await new Promise((resolve, reject) => {
        const transaction = db.transaction('pending-actions', 'readwrite')
        transaction.objectStore('pending-actions').delete(action.id)
        transaction.oncomplete = resolve
        transaction.onerror = () => reject(transaction.error)
      })
    } catch {
      break
    }
  }
  db.close()
}
const sameLabel = (left, right) => {
  const a = clean(left)
  const b = clean(right)
  return a === b || (a.length >= 6 && b.length >= 6 && (a.includes(b) || b.includes(a)))
}

const copy = {
  en: {
    aboutNav: 'About', alertsNav: 'Alerts', inventoryNav: 'Stock', verify: 'Verify', activity: 'Activity', sync: 'Sync', logout: 'Log out', online: 'Online', offline: 'Offline',
    loginTitle: 'Sign in to DRISHTI', loginHelp: 'Prototype sign-in · no account data is sent.', loginEmail: 'Email', loginPassword: 'Password', loginButton: 'Sign in', loginPrototype: 'Demo access: staff@drishti.local · drishti123', loginDemo: 'Demo account', loginWarning: 'This prototype does not provide real authentication.', loginError: 'Use the demo email and password shown below.',
    eyebrow: 'MEDICINE QUALITY NOTICES, IN ONE PLACE', titleA: 'Check each batch', titleB: 'before dispensing.', intro: 'Find published quality notices, then compare the medicine, manufacturer, and batch—even when the internet is unreliable.',
    aboutTitle: 'What is DRISHTI?', aboutName: 'Drug Recall Intelligence & Safety Tracking Interface', aboutBody: 'DRISHTI helps pharmacy and frontline health staff find medicine-quality notices and check a product’s manufacturer and batch against the records stored on this device.', stepOne: 'Find a notice', stepOneHelp: 'Search the combined notice list or enter/scan details from the pack.', stepTwo: 'Check the batch', stepTwoHelp: 'Compare the medicine, manufacturer, and batch with the offline snapshot.', stepThree: 'Review the source', stepThreeHelp: 'Open the original notice and follow your facility’s safety process.', snapshotCaveat: 'Prototype snapshot includes selected CDSCO notices through June 2025. A no-match result is not a safety clearance.', useNotice: 'Use this notice',
    inventoryTitle: 'Local stock register', inventoryHelp: 'Add your facility’s stock once. DRISHTI can then show matching quantities and locations when a batch alert appears.', saveInventory: 'Add stock record', inventoryCount: 'stock records', emptyInventory: 'No stock records yet. Add a medicine batch and its storage location to enable local stock matching.', removeInventory: 'Remove stock record', affectedStockTitle: 'Matching stock found in local inventory', affectedStockNone: 'No matching stock record is registered on this device.', addInventoryLink: 'Add the facility’s stock record', unitsInLocations: 'units across', locations: 'locations', logAction: 'Record action taken',
    library: 'Official notice library', libraryHelp: 'Selected CDSCO notices · March and June 2025 · available offline', librarySearch: 'Search product, manufacturer, batch, or finding', results: 'records', noNoticeMatches: 'No notice records match this search.', openNotice: 'View original CDSCO notice', manufactured: 'Manufactured', expiry: 'Expiry', lab: 'Reported by', finding: 'Finding',
    verifyTitle: 'Verify a medicine batch', verifyHelp: 'Compare the details on the pack with the local official-notice snapshot.', medicine: 'Medicine name', manufacturer: 'Manufacturer', batch: 'Batch / lot number', medicineHint: 'Enter the product name', manufacturerHint: 'As printed on the pack', batchHint: 'Enter exact batch / lot', scan: 'Scan', localCheck: 'Matched locally against the bundled CDSCO notice snapshot.', check: 'Check batch',
    scanPrompt: 'Point the camera at the medicine label', scanHelp: 'Hold the label steady. Review the captured text and confirm the batch number.', scanButton: 'Scan label text', scanUnsupported: 'Camera text recognition is not supported by this browser. Enter the details manually.', scanBatchFound: 'Text captured. A possible batch number was filled in; check it against the pack.', scanTextCaptured: 'Text captured. Review it and enter the medicine details manually.', capturedText: 'Captured label text',
    alertTitle: 'Exact batch appears in an official notice snapshot', investigationTitle: 'Batch appears in a spurious-drug notice; investigation is pending', closeTitle: 'Possible notice match — review the source', closeHelp: 'Product or manufacturer matched, but the batch details differ. Open the original notice and compare the pack carefully.', noneTitle: 'No match in the local notice snapshot', noneHelp: 'The newest included notice is from June 2025. This snapshot may be incomplete or outdated. No match does not confirm that a medicine is safe or clear of a recall.',
    stockTitle: 'Affected stock from local inventory', stockHelp: 'Review matching quantities and locations from the stock register on this device, then record the response.', quantity: 'Quantity', quantityHint: 'Units affected', location: 'Location', locationHint: 'Ward, shelf, or store', action: 'Action taken', isolate: 'Isolated from use', quarantine: 'Quarantined for review', notified: 'Supervisor notified', other: 'Other action recorded', notes: 'Notes (optional)', notesHint: 'Add a short follow-up note', saveAction: 'Save stock action', localOnly: 'Saved on this device only. Records are not uploaded.',
    syncTitle: 'Sync & notice freshness', syncHelp: 'See the age of the bundled records and locally stored activity.', connection: 'Connection', alerts: 'Notice snapshot', demoFreshness: 'Selected CDSCO notices through June 2025', pending: 'Local records', lastAttempt: 'Last sync attempt', notAttempted: 'Not attempted', syncNote: 'This prototype has no official sync service. Use the source link to check the current CDSCO notice.', runSync: 'Check sync status',
    historyTitle: 'Recent batch checks', historyHelp: 'Local activity saved on this device', activitySearch: 'Search medicine, manufacturer, batch, or result', noActivityMatches: 'No saved checks match this search.', saved: 'saved', emptyHistory: 'Batch checks you perform will appear here.', alert: 'Alert', review: 'Review', noMatch: 'No match',
    footer: 'Bundled CDSCO snapshot is not a live feed. Check the linked official notice for updates.', syncDone: 'No sync service is connected. The local snapshot and action records were not changed.', scanUnsupported: 'Camera text recognition is not supported by this browser. Enter the details manually.', cameraUnavailable: 'Camera access is unavailable here. Enter the details manually.', scanFailed: 'Could not read the label text. Try again or enter the details manually.', cameraFailed: 'Camera could not be started. Allow camera access or enter the details manually.', scanCopied: 'Text captured. Review it before checking.', scanNoBatch: 'No batch number was recognized. Review the captured text and enter it manually.', safetyFirst: 'Safety first', demoRecord: 'CDSCO SNAPSHOT', demoData: 'LOCAL SNAPSHOT', newCheck: 'Start another check', recordedActions: 'Recorded actions for this notice', units: 'units', checks: 'checks', actions: 'actions', stopScan: 'Stop scanning',
  },
  hi: {
    aboutNav: 'परिचय', alertsNav: 'अलर्ट', inventoryNav: 'स्टॉक', verify: 'जाँच', activity: 'गतिविधि', sync: 'सिंक', logout: 'लॉग आउट', online: 'ऑनलाइन', offline: 'ऑफ़लाइन',
    loginTitle: 'DRISHTI में साइन इन करें', loginHelp: 'प्रोटोटाइप साइन-इन · खाते की जानकारी नहीं भेजी जाती।', loginEmail: 'ईमेल', loginPassword: 'पासवर्ड', loginButton: 'साइन इन', loginPrototype: 'डेमो लॉगिन: staff@drishti.local · drishti123', loginDemo: 'डेमो खाता', loginWarning: 'यह प्रोटोटाइप वास्तविक प्रमाणीकरण नहीं देता।', loginError: 'नीचे दिया डेमो ईमेल और पासवर्ड इस्तेमाल करें।',
    eyebrow: 'दवा गुणवत्ता नोटिस, एक जगह', titleA: 'दवा देने से', titleB: 'पहले बैच जाँचें।', intro: 'प्रकाशित गुणवत्ता नोटिस खोजें और कमज़ोर इंटरनेट में भी दवा, निर्माता व बैच की तुलना करें।',
    aboutTitle: 'DRISHTI क्या है?', aboutName: 'Drug Recall Intelligence & Safety Tracking Interface', aboutBody: 'DRISHTI फार्मेसी और फ्रंटलाइन स्वास्थ्यकर्मियों को दवा-गुणवत्ता नोटिस खोजने और इस डिवाइस पर मौजूद रिकॉर्ड से दवा, निर्माता व बैच की जाँच करने में मदद करता है।', stepOne: 'नोटिस खोजें', stepOneHelp: 'संयुक्त नोटिस सूची खोजें या पैक की जानकारी भरें/स्कैन करें।', stepTwo: 'बैच जाँचें', stepTwoHelp: 'दवा, निर्माता और बैच का ऑफ़लाइन स्नैपशॉट से मिलान करें।', stepThree: 'स्रोत देखें', stepThreeHelp: 'मूल नोटिस खोलें और अपनी सुविधा की सुरक्षा प्रक्रिया अपनाएँ।', snapshotCaveat: 'प्रोटोटाइप में जून 2025 तक के चुने CDSCO नोटिस हैं। मेल न मिलने का मतलब सुरक्षा की पुष्टि नहीं है।', useNotice: 'इस नोटिस से जाँचें',
    inventoryTitle: 'स्थानीय स्टॉक रजिस्टर', inventoryHelp: 'सुविधा का स्टॉक एक बार दर्ज करें। बैच अलर्ट आने पर DRISHTI मेल खाते स्थान और मात्रा दिखा सकेगा।', saveInventory: 'स्टॉक रिकॉर्ड जोड़ें', inventoryCount: 'स्टॉक रिकॉर्ड', emptyInventory: 'अभी स्टॉक रिकॉर्ड नहीं हैं। स्थानीय मिलान के लिए दवा बैच और रखने की जगह जोड़ें।', removeInventory: 'स्टॉक रिकॉर्ड हटाएँ', affectedStockTitle: 'स्थानीय स्टॉक में मेल मिला', affectedStockNone: 'इस डिवाइस पर मेल खाता स्टॉक रिकॉर्ड दर्ज नहीं है।', addInventoryLink: 'सुविधा का स्टॉक रिकॉर्ड जोड़ें', unitsInLocations: 'यूनिट · स्थान', locations: 'स्थान', logAction: 'की गई कार्रवाई दर्ज करें',
    library: 'आधिकारिक नोटिस सूची', libraryHelp: 'चुने हुए CDSCO नोटिस · मार्च और जून 2025 · ऑफ़लाइन उपलब्ध', librarySearch: 'दवा, निर्माता, बैच या जाँच-नतीजा खोजें', results: 'रिकॉर्ड', noNoticeMatches: 'इस खोज से कोई नोटिस रिकॉर्ड मेल नहीं खाता।', openNotice: 'मूल CDSCO नोटिस देखें', manufactured: 'निर्माण', expiry: 'समाप्ति', lab: 'रिपोर्ट करने वाली लैब', finding: 'जाँच-नतीजा',
    verifyTitle: 'दवा बैच की जाँच करें', verifyHelp: 'पैक की जानकारी की तुलना स्थानीय आधिकारिक नोटिस स्नैपशॉट से करें।', medicine: 'दवा का नाम', manufacturer: 'निर्माता', batch: 'बैच / लॉट नंबर', medicineHint: 'दवा का नाम भरें', manufacturerHint: 'पैक पर जैसा लिखा है', batchHint: 'सटीक बैच / लॉट भरें', scan: 'स्कैन', localCheck: 'बंडल किए CDSCO नोटिस स्नैपशॉट से डिवाइस पर मिलान होगा।', check: 'बैच जाँचें',
    scanPrompt: 'कैमरा दवा के लेबल की ओर रखें', scanHelp: 'लेबल स्थिर रखें। कैप्चर किए टेक्स्ट को देखकर बैच नंबर की पुष्टि करें।', scanButton: 'लेबल टेक्स्ट स्कैन करें', scanUnsupported: 'इस ब्राउज़र में कैमरा टेक्स्ट पहचान उपलब्ध नहीं है। जानकारी हाथ से भरें।', scanBatchFound: 'टेक्स्ट कैप्चर हुआ। संभावित बैच नंबर भरा गया है; पैक से मिलाएँ।', scanTextCaptured: 'टेक्स्ट कैप्चर हुआ। उसे देखकर दवा की जानकारी हाथ से भरें।', capturedText: 'कैप्चर किया गया लेबल टेक्स्ट',
    alertTitle: 'आधिकारिक नोटिस स्नैपशॉट में यही बैच मिला', investigationTitle: 'बैच स्प्यूरियस-दवा नोटिस में है; जाँच जारी है', closeTitle: 'संभावित नोटिस मिला — स्रोत जाँचें', closeHelp: 'दवा या निर्माता मेल खाता है, पर बैच विवरण अलग है। मूल नोटिस खोलकर पैक से सावधानी से तुलना करें।', noneTitle: 'स्थानीय नोटिस स्नैपशॉट में मेल नहीं मिला', noneHelp: 'सबसे नया शामिल नोटिस जून 2025 का है। स्नैपशॉट अधूरा या पुराना हो सकता है। मेल न मिलना दवा की सुरक्षा या रिकॉल-मुक्त होने की पुष्टि नहीं है।',
    stockTitle: 'स्थानीय इन्वेंटरी में प्रभावित स्टॉक', stockHelp: 'इस डिवाइस के स्टॉक रजिस्टर में मिली मात्रा और जगह जाँचें, फिर कार्रवाई दर्ज करें।', quantity: 'मात्रा', quantityHint: 'प्रभावित यूनिट', location: 'जगह', locationHint: 'वार्ड, शेल्फ़ या स्टोर', action: 'की गई कार्रवाई', isolate: 'उपयोग से अलग किया', quarantine: 'जाँच के लिए अलग रखा', notified: 'पर्यवेक्षक को सूचित किया', other: 'अन्य कार्रवाई दर्ज की', notes: 'नोट (वैकल्पिक)', notesHint: 'संक्षिप्त फ़ॉलो-अप नोट', saveAction: 'स्टॉक कार्रवाई सहेजें', localOnly: 'केवल इस डिवाइस पर सहेजा गया। यह प्रोटोटाइप रिकॉर्ड किसी सुविधा या सर्वर को नहीं भेजता।',
    syncTitle: 'सिंक और नोटिस की ताज़गी', syncHelp: 'बंडल किए रिकॉर्ड की उम्र और स्थानीय गतिविधि देखें।', connection: 'कनेक्शन', alerts: 'नोटिस स्नैपशॉट', demoFreshness: 'चुने हुए CDSCO नोटिस जून 2025 तक', pending: 'स्थानीय रिकॉर्ड', lastAttempt: 'पिछला सिंक प्रयास', notAttempted: 'अभी प्रयास नहीं हुआ', syncNote: 'इस प्रोटोटाइप में आधिकारिक सिंक सेवा नहीं है। वर्तमान CDSCO नोटिस के लिए स्रोत लिंक खोलें।', runSync: 'सिंक स्थिति जाँचें',
    historyTitle: 'हाल की बैच जाँच', historyHelp: 'इस डिवाइस पर सहेजी गई गतिविधि', activitySearch: 'दवा, निर्माता, बैच या नतीजा खोजें', noActivityMatches: 'इस खोज से कोई सहेजी जाँच मेल नहीं खाती।', saved: 'सहेजे', emptyHistory: 'आपकी बैच जाँच यहाँ दिखेंगी।', alert: 'अलर्ट', review: 'जाँचें', noMatch: 'मेल नहीं',
    footer: 'बंडल किया CDSCO स्नैपशॉट लाइव फ़ीड नहीं है। अपडेट के लिए लिंक किया आधिकारिक नोटिस देखें।', syncDone: 'सिंक सेवा जुड़ी नहीं है। स्थानीय स्नैपशॉट और कार्रवाई रिकॉर्ड नहीं बदले।', scanUnsupported: 'इस ब्राउज़र में कैमरा टेक्स्ट पहचान उपलब्ध नहीं है। जानकारी हाथ से भरें।', cameraUnavailable: 'यहाँ कैमरा उपलब्ध नहीं है। जानकारी हाथ से भरें।', scanFailed: 'लेबल टेक्स्ट पढ़ा नहीं जा सका। फिर कोशिश करें या जानकारी हाथ से भरें।', cameraFailed: 'कैमरा शुरू नहीं हुआ। अनुमति दें या जानकारी हाथ से भरें।', scanCopied: 'टेक्स्ट कैप्चर हुआ। जाँच से पहले उसे देखें।', scanNoBatch: 'बैच नंबर नहीं पहचाना गया। टेक्स्ट देखें और उसे हाथ से भरें।', safetyFirst: 'सुरक्षा पहले', demoRecord: 'CDSCO स्नैपशॉट', demoData: 'स्थानीय स्नैपशॉट', newCheck: 'नई जाँच करें', recordedActions: 'इस नोटिस के लिए दर्ज कार्रवाइयाँ', units: 'यूनिट', checks: 'जाँच', actions: 'कार्रवाई', stopScan: 'स्कैन रोकें',
  },
  bn: {
    aboutNav: 'পরিচিতি', alertsNav: 'নোটিস', inventoryNav: 'স্টক', verify: 'যাচাই', activity: 'কার্যকলাপ', sync: 'সিঙ্ক', logout: 'লগ আউট', online: 'অনলাইন', offline: 'অফলাইন',
    loginTitle: 'DRISHTI-তে সাইন ইন করুন', loginHelp: 'প্রোটোটাইপ সাইন-ইন · অ্যাকাউন্টের তথ্য পাঠানো হয় না।', loginEmail: 'ইমেল', loginPassword: 'পাসওয়ার্ড', loginButton: 'সাইন ইন', loginDemo: 'ডেমো অ্যাকাউন্ট', loginWarning: 'এই প্রোটোটাইপে আসল পরিচয় যাচাই নেই।', loginError: 'নিচে দেওয়া ডেমো ইমেল ও পাসওয়ার্ড ব্যবহার করুন।',
    eyebrow: 'ওষুধের মানের নোটিস, এক জায়গায়', titleA: 'ওষুধ দেওয়ার', titleB: 'আগে ব্যাচ যাচাই করুন।', intro: 'প্রকাশিত মানের নোটিস খুঁজুন এবং দুর্বল ইন্টারনেটেও ওষুধ, প্রস্তুতকারক ও ব্যাচ মিলিয়ে দেখুন।',
    aboutTitle: 'DRISHTI কী?', aboutName: 'Drug Recall Intelligence & Safety Tracking Interface', aboutBody: 'DRISHTI ফার্মেসি ও স্বাস্থ্যকর্মীদের ওষুধের মান সংক্রান্ত নোটিস খুঁজতে এবং এই ডিভাইসে থাকা রেকর্ডের সঙ্গে ওষুধ, প্রস্তুতকারক ও ব্যাচ মিলিয়ে দেখতে সাহায্য করে।', stepOne: 'নোটিস খুঁজুন', stepOneHelp: 'একত্রিত তালিকা খুঁজুন বা প্যাকের তথ্য লিখুন/স্ক্যান করুন।', stepTwo: 'ব্যাচ যাচাই করুন', stepTwoHelp: 'ওষুধ, প্রস্তুতকারক ও ব্যাচ অফলাইন রেকর্ডের সঙ্গে মিলিয়ে দেখুন।', stepThree: 'উৎস দেখুন', stepThreeHelp: 'মূল নোটিস খুলে প্রতিষ্ঠানের নিরাপত্তা পদ্ধতি অনুসরণ করুন।', snapshotCaveat: 'প্রোটোটাইপে জুন ২০২৫ পর্যন্ত নির্বাচিত CDSCO নোটিস আছে। মিল না পাওয়া নিরাপত্তার নিশ্চয়তা নয়।', useNotice: 'এই নোটিস ব্যবহার করুন',
    inventoryTitle: 'স্থানীয় স্টক তালিকা', inventoryHelp: 'প্রতিষ্ঠানের স্টক একবার যোগ করুন। ব্যাচের নোটিস এলে DRISHTI মিল থাকা পরিমাণ ও অবস্থান দেখাবে।', saveInventory: 'স্টক রেকর্ড যোগ করুন', inventoryCount: 'স্টক রেকর্ড', emptyInventory: 'এখনও স্টক রেকর্ড নেই। স্থানীয় মিলের জন্য ওষুধের ব্যাচ ও অবস্থান যোগ করুন।', removeInventory: 'স্টক রেকর্ড সরান', affectedStockTitle: 'স্থানীয় স্টকে মিল পাওয়া গেছে', affectedStockNone: 'এই ডিভাইসে মিল থাকা স্টক রেকর্ড নেই।', addInventoryLink: 'প্রতিষ্ঠানের স্টক রেকর্ড যোগ করুন', unitsInLocations: 'ইউনিট ·', locations: 'টি অবস্থান', logAction: 'করা পদক্ষেপ নথিভুক্ত করুন',
    library: 'সরকারি নোটিস তালিকা', libraryHelp: 'নির্বাচিত CDSCO নোটিস · মার্চ ও জুন ২০২৫ · অফলাইনে উপলভ্য', librarySearch: 'ওষুধ, প্রস্তুতকারক, ব্যাচ বা ফলাফল খুঁজুন', results: 'টি রেকর্ড', noNoticeMatches: 'এই খোঁজে কোনো নোটিস মেলেনি।', openNotice: 'মূল CDSCO নোটিস দেখুন', manufactured: 'উৎপাদন', expiry: 'মেয়াদ', lab: 'রিপোর্ট করেছে', finding: 'পরীক্ষার ফল',
    verifyTitle: 'ওষুধের ব্যাচ যাচাই করুন', verifyHelp: 'প্যাকের তথ্য স্থানীয় সরকারি নোটিসের সঙ্গে মিলিয়ে দেখুন।', medicine: 'ওষুধের নাম', manufacturer: 'প্রস্তুতকারক', batch: 'ব্যাচ / লট নম্বর', medicineHint: 'ওষুধের নাম লিখুন', manufacturerHint: 'প্যাকে যেমন লেখা আছে', batchHint: 'সঠিক ব্যাচ / লট লিখুন', scanButton: 'লেবেলের লেখা স্ক্যান করুন', localCheck: 'ডিভাইসে থাকা CDSCO নোটিসের সঙ্গে মিলিয়ে দেখা হবে।', check: 'ব্যাচ যাচাই করুন',
    scanPrompt: 'ক্যামেরা ওষুধের লেবেলের দিকে ধরুন', scanHelp: 'লেবেল স্থির রাখুন। ধরা লেখা দেখে ব্যাচ নম্বর নিশ্চিত করুন।', scanUnsupported: 'এই ব্রাউজারে ক্যামেরা দিয়ে লেখা পড়া যায় না। তথ্য হাতে লিখুন।', scanBatchFound: 'লেখা ধরা হয়েছে। সম্ভাব্য ব্যাচ নম্বর মিলিয়ে দেখুন।', scanTextCaptured: 'লেখা ধরা হয়েছে। দেখে ওষুধের তথ্য হাতে লিখুন।', capturedText: 'ধরা লেবেলের লেখা', cameraUnavailable: 'এখানে ক্যামেরা ব্যবহার করা যাচ্ছে না। তথ্য হাতে লিখুন।', scanFailed: 'লেবেলের লেখা পড়া যায়নি। আবার চেষ্টা করুন বা হাতে লিখুন।', cameraFailed: 'ক্যামেরা চালু হয়নি। অনুমতি দিন বা হাতে তথ্য লিখুন।', scanNoBatch: 'ব্যাচ নম্বর শনাক্ত হয়নি। লেখা দেখে হাতে লিখুন।', stopScan: 'স্ক্যান বন্ধ করুন',
    alertTitle: 'সরকারি নোটিসে এই ব্যাচটি পাওয়া গেছে', investigationTitle: 'ব্যাচটি নকল ওষুধের নোটিসে আছে; তদন্ত চলছে', closeTitle: 'সম্ভাব্য মিল — উৎস যাচাই করুন', closeHelp: 'ওষুধ বা প্রস্তুতকারক মিলে গেছে, কিন্তু ব্যাচ আলাদা। মূল নোটিস খুলে প্যাকের সঙ্গে তুলনা করুন।', noneTitle: 'স্থানীয় নোটিসে মিল পাওয়া যায়নি', noneHelp: 'সবচেয়ে নতুন অন্তর্ভুক্ত নোটিস জুন ২০২৫-এর। তালিকা অসম্পূর্ণ বা পুরোনো হতে পারে। মিল না পাওয়া নিরাপত্তার নিশ্চয়তা নয়।',
    stockTitle: 'স্থানীয় স্টকের প্রভাব', stockHelp: 'মিল থাকা পরিমাণ ও অবস্থান দেখে পদক্ষেপ নথিভুক্ত করুন।', quantity: 'পরিমাণ', quantityHint: 'প্রভাবিত ইউনিট', location: 'অবস্থান', locationHint: 'ওয়ার্ড, তাক বা স্টোর', action: 'করা পদক্ষেপ', isolate: 'ব্যবহার থেকে আলাদা', quarantine: 'পর্যালোচনার জন্য আলাদা', notified: 'সুপারভাইজারকে জানানো হয়েছে', other: 'অন্য পদক্ষেপ', notes: 'নোট (ঐচ্ছিক)', notesHint: 'সংক্ষিপ্ত নোট লিখুন', saveAction: 'স্টক পদক্ষেপ সংরক্ষণ করুন', localOnly: 'শুধু এই ডিভাইসে সংরক্ষিত। রেকর্ড আপলোড হয় না।', units: 'ইউনিট',
    syncTitle: 'সিঙ্ক ও নোটিসের সময়', syncHelp: 'রেকর্ড কত পুরোনো এবং স্থানীয় কার্যকলাপ দেখুন।', connection: 'সংযোগ', alerts: 'নোটিসের তালিকা', demoFreshness: 'নির্বাচিত CDSCO নোটিস জুন ২০২৫ পর্যন্ত', pending: 'স্থানীয় রেকর্ড', lastAttempt: 'শেষ সিঙ্ক চেষ্টা', notAttempted: 'চেষ্টা করা হয়নি', syncNote: 'এই প্রোটোটাইপে সরকারি সিঙ্ক নেই। নতুন CDSCO নোটিস দেখতে উৎসের লিঙ্ক খুলুন।', runSync: 'সিঙ্কের অবস্থা দেখুন', syncDone: 'সিঙ্ক পরিষেবা যুক্ত নয়। স্থানীয় রেকর্ড বদলায়নি।',
    historyTitle: 'সাম্প্রতিক ব্যাচ যাচাই', historyHelp: 'এই ডিভাইসে সংরক্ষিত কার্যকলাপ', activitySearch: 'ওষুধ, প্রস্তুতকারক, ব্যাচ বা ফলাফল খুঁজুন', noActivityMatches: 'এই খোঁজে কোনো সংরক্ষিত যাচাই মেলেনি।', saved: 'সংরক্ষিত', emptyHistory: 'আপনার ব্যাচ যাচাই এখানে দেখা যাবে।', alert: 'সতর্কতা', review: 'পর্যালোচনা', noMatch: 'মিল নেই', checks: 'যাচাই', actions: 'পদক্ষেপ', footer: 'CDSCO তালিকা সরাসরি আপডেট হয় না। নতুন তথ্যের জন্য মূল সরকারি নোটিস দেখুন।', safetyFirst: 'নিরাপত্তা আগে', demoRecord: 'CDSCO কপি', demoData: 'স্থানীয় কপি', newCheck: 'আরেকটি যাচাই', recordedActions: 'এই নোটিসে নথিভুক্ত পদক্ষেপ',
  },
  mr: {
    aboutNav: 'माहिती', alertsNav: 'सूचना', inventoryNav: 'साठा', verify: 'तपासा', activity: 'नोंदी', sync: 'सिंक', logout: 'बाहेर पडा', online: 'ऑनलाइन', offline: 'ऑफलाइन',
    loginTitle: 'DRISHTI मध्ये साइन इन करा', loginHelp: 'प्रोटोटाइप साइन-इन · खाते माहिती पाठवली जात नाही.', loginEmail: 'ईमेल', loginPassword: 'पासवर्ड', loginButton: 'साइन इन', loginDemo: 'डेमो खाते', loginWarning: 'या प्रोटोटाइपमध्ये खरे प्रमाणीकरण नाही.', loginError: 'खाली दिलेला डेमो ईमेल आणि पासवर्ड वापरा.',
    eyebrow: 'औषध गुणवत्ता सूचना, एकाच ठिकाणी', titleA: 'औषध देण्यापूर्वी', titleB: 'प्रत्येक बॅच तपासा.', intro: 'प्रकाशित गुणवत्ता सूचना शोधा आणि कमी इंटरनेटमध्येही औषध, उत्पादक व बॅच तपासा.',
    aboutTitle: 'DRISHTI म्हणजे काय?', aboutName: 'Drug Recall Intelligence & Safety Tracking Interface', aboutBody: 'DRISHTI औषधालय आणि आरोग्य कर्मचाऱ्यांना औषध गुणवत्ता सूचना शोधण्यास आणि या उपकरणावरील नोंदींशी औषध, उत्पादक व बॅच जुळवण्यास मदत करते.', stepOne: 'सूचना शोधा', stepOneHelp: 'एकत्रित यादी शोधा किंवा पॅकवरील माहिती भरा/स्कॅन करा.', stepTwo: 'बॅच तपासा', stepTwoHelp: 'औषध, उत्पादक आणि बॅच ऑफलाइन नोंदींशी जुळवा.', stepThree: 'मूळ स्रोत पहा', stepThreeHelp: 'मूळ सूचना उघडा आणि संस्थेची सुरक्षा प्रक्रिया पाळा.', snapshotCaveat: 'प्रोटोटाइपमध्ये जून २०२५ पर्यंतच्या निवडक CDSCO सूचना आहेत. जुळणी न मिळणे म्हणजे सुरक्षिततेची खात्री नाही.', useNotice: 'ही सूचना वापरा',
    inventoryTitle: 'स्थानिक औषध साठा', inventoryHelp: 'संस्थेचा साठा एकदा नोंदवा. बॅच सूचना आल्यावर DRISHTI जुळणारे प्रमाण आणि ठिकाण दाखवेल.', saveInventory: 'साठा नोंद जोडा', inventoryCount: 'साठा नोंदी', emptyInventory: 'अजून साठा नोंदलेला नाही. स्थानिक जुळणीसाठी औषध बॅच आणि ठिकाण जोडा.', removeInventory: 'साठा नोंद काढा', affectedStockTitle: 'स्थानिक साठ्यात जुळणारा माल', affectedStockNone: 'या उपकरणावर जुळणारी साठा नोंद नाही.', addInventoryLink: 'संस्थेची साठा नोंद जोडा', unitsInLocations: 'युनिट ·', locations: 'ठिकाणे', logAction: 'केलेली कृती नोंदवा',
    library: 'अधिकृत सूचना यादी', libraryHelp: 'निवडक CDSCO सूचना · मार्च आणि जून २०२५ · ऑफलाइन उपलब्ध', librarySearch: 'औषध, उत्पादक, बॅच किंवा निष्कर्ष शोधा', results: 'नोंदी', noNoticeMatches: 'या शोधाशी जुळणारी सूचना नाही.', openNotice: 'मूळ CDSCO सूचना पहा', manufactured: 'निर्मिती', expiry: 'मुदत', lab: 'अहवालकर्ता', finding: 'तपासणी निष्कर्ष',
    verifyTitle: 'औषधाची बॅच तपासा', verifyHelp: 'पॅकवरील माहिती स्थानिक अधिकृत सूचना नोंदींशी जुळवा.', medicine: 'औषधाचे नाव', manufacturer: 'उत्पादक', batch: 'बॅच / लॉट क्रमांक', medicineHint: 'औषधाचे नाव लिहा', manufacturerHint: 'पॅकवर जसे छापले आहे', batchHint: 'अचूक बॅच / लॉट लिहा', scanButton: 'लेबलचा मजकूर स्कॅन करा', localCheck: 'या उपकरणावरील CDSCO सूचना नोंदींशी जुळवले जाईल.', check: 'बॅच तपासा',
    scanPrompt: 'कॅमेरा औषधाच्या लेबलकडे धरा', scanHelp: 'लेबल स्थिर ठेवा. दिसलेला मजकूर तपासून बॅच क्रमांक निश्चित करा.', scanUnsupported: 'या ब्राउझरमध्ये कॅमेऱ्याने मजकूर वाचता येत नाही. माहिती हाताने भरा.', scanBatchFound: 'मजकूर मिळाला. सुचवलेला बॅच क्रमांक पॅकशी तपासा.', scanTextCaptured: 'मजकूर मिळाला. तो पाहून औषधाची माहिती हाताने भरा.', capturedText: 'कॅप्चर केलेला लेबल मजकूर', cameraUnavailable: 'येथे कॅमेरा उपलब्ध नाही. माहिती हाताने भरा.', scanFailed: 'लेबल वाचता आले नाही. पुन्हा प्रयत्न करा किंवा माहिती हाताने भरा.', cameraFailed: 'कॅमेरा सुरू झाला नाही. परवानगी द्या किंवा माहिती हाताने भरा.', scanNoBatch: 'बॅच क्रमांक ओळखला नाही. मजकूर पाहून हाताने भरा.', stopScan: 'स्कॅन थांबवा',
    alertTitle: 'अधिकृत सूचना नोंदीत हीच बॅच आढळली', investigationTitle: 'बॅच भेसळयुक्त औषध सूचनेत आहे; तपास सुरू आहे', closeTitle: 'संभाव्य जुळणी — स्रोत तपासा', closeHelp: 'औषध किंवा उत्पादक जुळतो, पण बॅच वेगळी आहे. मूळ सूचना उघडून पॅकशी काळजीपूर्वक तुलना करा.', noneTitle: 'स्थानिक सूचना नोंदीत जुळणी नाही', noneHelp: 'नवीनतम समाविष्ट सूचना जून २०२५ ची आहे. नोंदी अपूर्ण किंवा जुन्या असू शकतात. जुळणी नाही म्हणजे सुरक्षिततेची खात्री नाही.',
    stockTitle: 'स्थानिक साठ्यातील प्रभावित माल', stockHelp: 'जुळणारे प्रमाण आणि ठिकाण तपासा, मग केलेली कृती नोंदवा.', quantity: 'प्रमाण', quantityHint: 'प्रभावित युनिट', location: 'ठिकाण', locationHint: 'वॉर्ड, कपाट किंवा स्टोअर', action: 'केलेली कृती', isolate: 'वापरातून वेगळे केले', quarantine: 'तपासणीसाठी वेगळे ठेवले', notified: 'पर्यवेक्षकाला कळवले', other: 'इतर कृती नोंदवली', notes: 'नोंद (ऐच्छिक)', notesHint: 'थोडक्यात नोंद लिहा', saveAction: 'साठा कृती जतन करा', localOnly: 'फक्त या उपकरणावर जतन. नोंदी अपलोड होत नाहीत.', units: 'युनिट',
    syncTitle: 'सिंक आणि सूचना ताजेपणा', syncHelp: 'स्थानिक नोंदींचे वय आणि हालचाल पहा.', connection: 'जोडणी', alerts: 'सूचना नोंदी', demoFreshness: 'निवडक CDSCO सूचना जून २०२५ पर्यंत', pending: 'स्थानिक नोंदी', lastAttempt: 'शेवटचा सिंक प्रयत्न', notAttempted: 'प्रयत्न केलेला नाही', syncNote: 'या प्रोटोटाइपमध्ये अधिकृत सिंक सेवा नाही. अद्ययावत CDSCO सूचनेसाठी स्रोत लिंक उघडा.', runSync: 'सिंक स्थिती तपासा', syncDone: 'सिंक सेवा जोडलेली नाही. स्थानिक नोंदी बदलल्या नाहीत.',
    historyTitle: 'अलीकडील बॅच तपासण्या', historyHelp: 'या उपकरणावर जतन केलेली हालचाल', activitySearch: 'औषध, उत्पादक, बॅच किंवा निष्कर्ष शोधा', noActivityMatches: 'या शोधाशी जुळणारी जतन केलेली तपासणी नाही.', saved: 'जतन', emptyHistory: 'तुमच्या बॅच तपासण्या येथे दिसतील.', alert: 'सूचना', review: 'तपासा', noMatch: 'जुळणी नाही', checks: 'तपासण्या', actions: 'कृती', footer: 'CDSCO नोंदी थेट अद्ययावत होत नाहीत. नवीन माहितीसाठी मूळ अधिकृत सूचना पहा.', safetyFirst: 'सुरक्षा प्रथम', demoRecord: 'CDSCO प्रत', demoData: 'स्थानिक प्रत', newCheck: 'आणखी एक तपासणी', recordedActions: 'या सूचनेवरील नोंदवलेल्या कृती',
  },
  te: {
    aboutNav: 'గురించి', alertsNav: 'హెచ్చరికలు', inventoryNav: 'నిల్వ', verify: 'తనిఖీ', activity: 'చర్యలు', sync: 'సింక్', logout: 'లాగ్ అవుట్', online: 'ఆన్‌లైన్', offline: 'ఆఫ్‌లైన్',
    loginTitle: 'DRISHTIలో సైన్ ఇన్ చేయండి', loginHelp: 'ప్రోటోటైప్ సైన్-ఇన్ · ఖాతా సమాచారం పంపబడదు.', loginEmail: 'ఇమెయిల్', loginPassword: 'పాస్‌వర్డ్', loginButton: 'సైన్ ఇన్', loginDemo: 'డెమో ఖాతా', loginWarning: 'ఈ ప్రోటోటైప్ నిజమైన గుర్తింపు తనిఖీ చేయదు.', loginError: 'క్రింద ఉన్న డెమో ఇమెయిల్, పాస్‌వర్డ్ ఉపయోగించండి.',
    eyebrow: 'మందుల నాణ్యత నోటీసులు, ఒకేచోట', titleA: 'మందు ఇచ్చే ముందు', titleB: 'ప్రతి బ్యాచ్ తనిఖీ చేయండి.', intro: 'ప్రచురించిన నాణ్యత నోటీసులను వెతికి, తక్కువ కనెక్టివిటీలోనూ మందు, తయారీదారు, బ్యాచ్‌ను తనిఖీ చేయండి.',
    aboutTitle: 'DRISHTI అంటే ఏమిటి?', aboutName: 'Drug Recall Intelligence & Safety Tracking Interface', aboutBody: 'DRISHTI ఫార్మసీ, ముందువరుస ఆరోగ్య సిబ్బందికి మందుల నాణ్యత నోటీసులను కనుగొని, ఈ పరికరంలోని రికార్డులతో మందు, తయారీదారు, బ్యాచ్‌ను సరిపోల్చడంలో సహాయపడుతుంది.', stepOne: 'నోటీసు కనుగొనండి', stepOneHelp: 'కలిపిన జాబితాలో వెతకండి లేదా ప్యాక్ వివరాలు నమోదు/స్కాన్ చేయండి.', stepTwo: 'బ్యాచ్ తనిఖీ చేయండి', stepTwoHelp: 'మందు, తయారీదారు, బ్యాచ్‌ను ఆఫ్‌లైన్ రికార్డులతో సరిపోల్చండి.', stepThree: 'మూలాన్ని చూడండి', stepThreeHelp: 'అసలు నోటీసు తెరిచి మీ కేంద్ర భద్రతా విధానాన్ని అనుసరించండి.', snapshotCaveat: 'ప్రోటోటైప్‌లో జూన్ 2025 వరకు ఎంపిక చేసిన CDSCO నోటీసులే ఉన్నాయి. సరిపోలకపోవడం భద్రతకు హామీ కాదు.', useNotice: 'ఈ నోటీసును ఉపయోగించండి',
    inventoryTitle: 'స్థానిక నిల్వ రిజిస్టర్', inventoryHelp: 'మీ కేంద్ర నిల్వను ఒక్కసారి నమోదు చేయండి. బ్యాచ్ హెచ్చరిక వచ్చినప్పుడు సరిపోయే పరిమాణం, ప్రదేశాలను DRISHTI చూపుతుంది.', saveInventory: 'నిల్వ రికార్డు జోడించండి', inventoryCount: 'నిల్వ రికార్డులు', emptyInventory: 'ఇంకా నిల్వ రికార్డులు లేవు. స్థానిక సరిపోలిక కోసం మందు బ్యాచ్, నిల్వ ప్రదేశం జోడించండి.', removeInventory: 'నిల్వ రికార్డు తొలగించండి', affectedStockTitle: 'స్థానిక నిల్వలో సరిపోలిక ఉంది', affectedStockNone: 'ఈ పరికరంలో సరిపోలే నిల్వ రికార్డు లేదు.', addInventoryLink: 'కేంద్ర నిల్వ రికార్డు జోడించండి', unitsInLocations: 'యూనిట్లు ·', locations: 'ప్రదేశాలు', logAction: 'చర్యను నమోదు చేయండి',
    library: 'అధికారిక నోటీసుల జాబితా', libraryHelp: 'ఎంపిక చేసిన CDSCO నోటీసులు · మార్చి, జూన్ 2025 · ఆఫ్‌లైన్‌లో అందుబాటులో', librarySearch: 'మందు, తయారీదారు, బ్యాచ్ లేదా ఫలితం వెతకండి', results: 'రికార్డులు', noNoticeMatches: 'ఈ వెతుకులాటకు సరిపోయే నోటీసు లేదు.', openNotice: 'అసలు CDSCO నోటీసు చూడండి', manufactured: 'తయారీ', expiry: 'గడువు', lab: 'నివేదించినది', finding: 'పరీక్ష ఫలితం',
    verifyTitle: 'మందు బ్యాచ్ తనిఖీ చేయండి', verifyHelp: 'ప్యాక్ వివరాలను స్థానిక అధికారిక నోటీసు రికార్డులతో పోల్చండి.', medicine: 'మందు పేరు', manufacturer: 'తయారీదారు', batch: 'బ్యాచ్ / లాట్ నంబర్', medicineHint: 'మందు పేరు నమోదు చేయండి', manufacturerHint: 'ప్యాక్‌పై ఉన్నట్లు', batchHint: 'ఖచ్చితమైన బ్యాచ్ / లాట్ నమోదు చేయండి', scanButton: 'లేబుల్ టెక్స్ట్ స్కాన్ చేయండి', localCheck: 'ఈ పరికరంలోని CDSCO నోటీసులతో సరిపోల్చబడుతుంది.', check: 'బ్యాచ్ తనిఖీ',
    scanPrompt: 'కెమెరాను మందు లేబుల్ వైపు ఉంచండి', scanHelp: 'లేబుల్‌ను స్థిరంగా ఉంచండి. గుర్తించిన టెక్స్ట్‌ను చూసి బ్యాచ్ నంబర్ నిర్ధారించండి.', scanUnsupported: 'ఈ బ్రౌజర్‌లో కెమెరా టెక్స్ట్ గుర్తింపు లేదు. వివరాలు చేతితో నమోదు చేయండి.', scanBatchFound: 'టెక్స్ట్ గుర్తించబడింది. సూచించిన బ్యాచ్ నంబర్‌ను ప్యాక్‌తో సరిపోల్చండి.', scanTextCaptured: 'టెక్స్ట్ గుర్తించబడింది. చూసి మందు వివరాలు చేతితో నమోదు చేయండి.', capturedText: 'గుర్తించిన లేబుల్ టెక్స్ట్', cameraUnavailable: 'ఇక్కడ కెమెరా అందుబాటులో లేదు. వివరాలు చేతితో నమోదు చేయండి.', scanFailed: 'లేబుల్ టెక్స్ట్ చదవలేకపోయింది. మళ్లీ ప్రయత్నించండి లేదా చేతితో నమోదు చేయండి.', cameraFailed: 'కెమెరా ప్రారంభం కాలేదు. అనుమతి ఇవ్వండి లేదా చేతితో నమోదు చేయండి.', scanNoBatch: 'బ్యాచ్ నంబర్ గుర్తించబడలేదు. టెక్స్ట్ చూసి చేతితో నమోదు చేయండి.', stopScan: 'స్కాన్ ఆపండి',
    alertTitle: 'అధికారిక నోటీసులో ఈ బ్యాచ్ ఉంది', investigationTitle: 'ఈ బ్యాచ్ నకిలీ మందు నోటీసులో ఉంది; విచారణ కొనసాగుతోంది', closeTitle: 'సంభావ్య సరిపోలిక — మూలాన్ని చూడండి', closeHelp: 'మందు లేదా తయారీదారు సరిపోలారు, కానీ బ్యాచ్ వివరాలు వేరు. అసలు నోటీసు తెరిచి ప్యాక్‌తో జాగ్రత్తగా పోల్చండి.', noneTitle: 'స్థానిక నోటీసు రికార్డుల్లో సరిపోలిక లేదు', noneHelp: 'చివరిగా చేర్చిన నోటీసు జూన్ 2025ది. ఈ జాబితా అసంపూర్ణం లేదా పాతది కావచ్చు. సరిపోలకపోవడం భద్రతకు హామీ కాదు.',
    stockTitle: 'స్థానిక నిల్వలో ప్రభావిత స్టాక్', stockHelp: 'సరిపోలిన పరిమాణం, ప్రదేశాలను చూసి చర్యను నమోదు చేయండి.', quantity: 'పరిమాణం', quantityHint: 'ప్రభావిత యూనిట్లు', location: 'ప్రదేశం', locationHint: 'వార్డు, షెల్ఫ్ లేదా స్టోర్', action: 'తీసుకున్న చర్య', isolate: 'వాడకం నుంచి వేరు చేశారు', quarantine: 'పరిశీలనకు వేరు చేశారు', notified: 'పర్యవేక్షకుడికి తెలిపారు', other: 'ఇతర చర్య నమోదు', notes: 'గమనిక (ఐచ్ఛికం)', notesHint: 'చిన్న గమనిక నమోదు చేయండి', saveAction: 'స్టాక్ చర్యను సేవ్ చేయండి', localOnly: 'ఈ పరికరంలో మాత్రమే సేవ్ అవుతుంది. రికార్డులు అప్‌లోడ్ కావు.', units: 'యూనిట్లు',
    syncTitle: 'సింక్, నోటీసు తాజాదనం', syncHelp: 'స్థానిక రికార్డుల వయస్సు, కార్యకలాపాలను చూడండి.', connection: 'కనెక్షన్', alerts: 'నోటీసు రికార్డులు', demoFreshness: 'ఎంపిక చేసిన CDSCO నోటీసులు జూన్ 2025 వరకు', pending: 'స్థానిక రికార్డులు', lastAttempt: 'చివరి సింక్ ప్రయత్నం', notAttempted: 'ప్రయత్నించలేదు', syncNote: 'ఈ ప్రోటోటైప్‌లో అధికారిక సింక్ సేవ లేదు. తాజా CDSCO నోటీసు కోసం మూల లింక్ తెరవండి.', runSync: 'సింక్ స్థితి చూడండి', syncDone: 'సింక్ సేవ కనెక్ట్ కాలేదు. స్థానిక రికార్డులు మారలేదు.',
    historyTitle: 'ఇటీవలి బ్యాచ్ తనిఖీలు', historyHelp: 'ఈ పరికరంలో సేవ్ చేసిన కార్యకలాపం', activitySearch: 'మందు, తయారీదారు, బ్యాచ్ లేదా ఫలితం వెతకండి', noActivityMatches: 'ఈ వెతుకులాటకు సరిపోయే సేవ్ చేసిన తనిఖీ లేదు.', saved: 'సేవ్ అయ్యాయి', emptyHistory: 'మీ బ్యాచ్ తనిఖీలు ఇక్కడ కనిపిస్తాయి.', alert: 'హెచ్చరిక', review: 'పరిశీలించండి', noMatch: 'సరిపోలలేదు', checks: 'తనిఖీలు', actions: 'చర్యలు', footer: 'బండిల్ చేసిన CDSCO రికార్డులు లైవ్ ఫీడ్ కావు. తాజా సమాచారం కోసం అసలు నోటీసు చూడండి.', safetyFirst: 'భద్రత ముఖ్యం', demoRecord: 'CDSCO కాపీ', demoData: 'స్థానిక కాపీ', newCheck: 'మరో తనిఖీ', recordedActions: 'ఈ నోటీసుపై నమోదు చేసిన చర్యలు',
  },
}

function App() {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('drishti-language')
      return ['en', 'hi', 'bn', 'mr', 'te'].includes(saved) ? saved : 'en'
    } catch {
      return 'en'
    }
  })
  const t = key => copy[language][key] || copy.en[key]
  const [sessionUser, setSessionUser] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [page, setPage] = useState('about')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia('(max-width: 760px)').matches)
  const [alertSearch, setAlertSearch] = useState('')
  const [activitySearch, setActivitySearch] = useState('')
  const [medicine, setMedicine] = useState('')
  const [manufacturer, setManufacturer] = useState('')
  const [batch, setBatch] = useState('')
  const [result, setResult] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState('')
  const [scanNotice, setScanNotice] = useState('')
  const [capturedText, setCapturedText] = useState('')
  const videoRef = useRef(null)
  const [stockActions, setStockActions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('drishti-stock-actions') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const [inventory, setInventory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('drishti-inventory') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const [stockMedicine, setStockMedicine] = useState('')
  const [stockManufacturer, setStockManufacturer] = useState('')
  const [stockBatch, setStockBatch] = useState('')
  const [stockQuantity, setStockQuantity] = useState('')
  const [stockLocation, setStockLocation] = useState('')
  const [stockAction, setStockAction] = useState('Isolated from use')
  const [stockNote, setStockNote] = useState('')
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [syncAttempt, setSyncAttempt] = useState(() => localStorage.getItem('drishti-sync-attempt') || '')
  const [syncMessage, setSyncMessage] = useState('')
  const [checkHistory, setCheckHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('drishti-check-history') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const visibleAlerts = alertSnapshot.filter(record =>
    clean(`${record.medicine} ${record.manufacturer} ${record.batch} ${record.reason} ${record.kind}`).includes(clean(alertSearch)),
  )
  const visibleHistory = checkHistory.filter(item =>
    clean(`${item.medicine} ${item.manufacturer} ${item.batch} ${item.status}`).includes(clean(activitySearch)),
  )
  const affectedStock = result?.status === 'alert'
    ? inventory.filter(item => clean(item.batch) === clean(result.query.batch) && sameLabel(item.medicine, result.query.medicine) && sameLabel(item.manufacturer, result.query.manufacturer))
    : []

  useEffect(() => {
    document.documentElement.lang = language
    try {
      localStorage.setItem('drishti-language', language)
    } catch {
      // The selected language still applies for this session.
    }
  }, [language])

  useEffect(() => {
    if (!scanning) return undefined
    let active = true
    let stream
    let scanTimer

    async function startScanner() {
      if (!('TextDetector' in window)) {
        setScanError(t('scanUnsupported'))
        setScanning(false)
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError(t('cameraUnavailable'))
        setScanning(false)
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
        if (!active) {
          stream.getTracks().forEach(track => track.stop())
          return
        }
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        const detector = new window.TextDetector()
        const scanFrame = async () => {
          if (!active) return
          try {
            const blocks = await detector.detect(videoRef.current)
            const text = blocks.map(block => block.rawValue).filter(Boolean).join('\n')
            if (text) {
              setCapturedText(text)
              const match = text.match(/(?:batch(?:\s*(?:no|number))?|b\.?\s*no\.?|lot(?:\s*(?:no|number))?)\s*[:#-]?\s*([a-z0-9][a-z0-9\/-]{2,})/i)
              if (match) {
                setBatch(match[1])
                setScanNotice(t('scanBatchFound'))
                setScanning(false)
                return
              }
              setScanNotice(t('scanTextCaptured'))
            }
          } catch {
            setScanError(t('scanFailed'))
            setScanning(false)
            return
          }
          scanTimer = window.setTimeout(scanFrame, 750)
        }
        scanTimer = window.setTimeout(scanFrame, 750)
      } catch {
        setScanError(t('cameraFailed'))
        setScanning(false)
      }
    }

    setScanError('')
    startScanner()
    return () => {
      active = false
      window.clearTimeout(scanTimer)
      stream?.getTracks().forEach(track => track.stop())
    }
  }, [scanning, language])

  useEffect(() => {
    try {
      localStorage.setItem('drishti-stock-actions', JSON.stringify(stockActions))
    } catch {
      // Keep the current session usable when local storage is unavailable.
    }
  }, [stockActions])

  useEffect(() => {
    try {
      localStorage.setItem('drishti-inventory', JSON.stringify(inventory))
    } catch {
      // Keep the current session usable when local storage is unavailable.
    }
  }, [inventory])

  useEffect(() => {
    try {
      localStorage.setItem('drishti-check-history', JSON.stringify(checkHistory))
    } catch {
      // Keep the current session usable when local storage is unavailable.
    }
  }, [checkHistory])

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    window.addEventListener('online', flushPendingActions)
    flushPendingActions().catch(() => {})
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
      window.removeEventListener('online', flushPendingActions)
    }
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    if (!medicine.trim() || !manufacturer.trim() || !batch.trim()) return
    const lot = clean(batch)
    const exact = alertSnapshot.find(record => sameLabel(record.medicine, medicine) && (record.manufacturerUnderInvestigation || sameLabel(record.manufacturer, manufacturer)) && clean(record.batch) === lot)
    const close = alertSnapshot.filter(record => sameLabel(record.medicine, medicine) && sameLabel(record.manufacturer, manufacturer) && clean(record.batch) !== lot)
    const nextResult = exact
      ? { status: 'alert', record: exact }
      : close.length
        ? { status: 'close', records: close }
        : { status: 'none' }
    setResult({ ...nextResult, query: { medicine: medicine.trim(), manufacturer: manufacturer.trim(), batch: batch.trim() } })
    setCheckHistory(current => [{
      id: `${Date.now()}`,
      medicine: medicine.trim(),
      manufacturer: manufacturer.trim(),
      batch: batch.trim(),
      status: nextResult.status,
      checkedAt: new Date().toLocaleString(),
    }, ...current].slice(0, 100))
  }

  function resetLookup() {
    setMedicine('')
    setManufacturer('')
    setBatch('')
    setResult(null)
    setScanNotice('')
  }

  function useNotice(record) {
    setMedicine(record.medicine)
    setManufacturer(record.manufacturer)
    setBatch(record.batch)
    setResult(null)
    navigateTo('verify')
  }

  function saveStockAction(event) {
    event.preventDefault()
    if (!result?.record) return
    const quantity = stockQuantity ? Number(stockQuantity) : affectedStock.reduce((total, item) => total + Number(item.quantity), 0)
    const locations = stockLocation.trim() ? [stockLocation.trim()] : affectedStock.map(item => `${item.location} (${item.quantity})`)
    if (!quantity || !locations.length) return
    const actionRecord = {
      id: `${Date.now()}`,
      status: 'action',
      notice: result.record.notice,
      medicine: result.record.medicine,
      manufacturer: result.query.manufacturer,
      batch: result.query.batch,
      quantity,
      locations,
      action: stockAction,
      note: stockNote.trim(),
      recordedAt: new Date().toLocaleString(),
    }
    setStockActions(current => [actionRecord, ...current])
    queueOfflineAction(actionRecord).then(flushPendingActions).catch(() => {})
    setCheckHistory(current => [{ id: `action-${Date.now()}`, medicine: result.query.medicine, manufacturer: result.query.manufacturer, batch: result.query.batch, status: 'action', checkedAt: new Date().toLocaleString(), action: stockAction, quantity, locations }, ...current].slice(0, 100))
    setStockNote('')
    setStockQuantity('')
    setStockLocation('')
  }

  function addInventoryItem(event) {
    event.preventDefault()
    if (!stockMedicine.trim() || !stockManufacturer.trim() || !stockBatch.trim() || Number(stockQuantity) <= 0 || !stockLocation.trim()) return
    setInventory(current => [{
      id: `${Date.now()}`,
      medicine: stockMedicine.trim(),
      manufacturer: stockManufacturer.trim(),
      batch: stockBatch.trim(),
      quantity: Number(stockQuantity),
      location: stockLocation.trim(),
    }, ...current])
    setStockMedicine('')
    setStockManufacturer('')
    setStockBatch('')
    setStockQuantity('')
    setStockLocation('')
  }

  function removeInventoryItem(id) {
    setInventory(current => current.filter(item => item.id !== id))
  }

  function actionLabel(action) {
    const keys = { 'Isolated from use': 'isolate', 'Quarantined for review': 'quarantine', 'Supervisor notified': 'notified', 'Other action recorded': 'other' }
    return keys[action] ? t(keys[action]) : action
  }

  function runDemoSync() {
    if (!isOnline) return
    const attempt = new Date().toISOString()
    localStorage.setItem('drishti-sync-attempt', attempt)
    setSyncAttempt(attempt)
    setSyncMessage(t('syncDone'))
  }

  function handleLogin(event) {
    event.preventDefault()
    if (loginEmail.trim().toLowerCase() !== 'staff@drishti.local' || loginPassword !== 'drishti123') {
      setLoginError(t('loginError'))
      return
    }
    setSessionUser(loginEmail.trim())
    setLoginError('')
    setLoginPassword('')
    setPage('about')
  }

  function handleLogout() {
    setScanning(false)
    setSessionUser('')
    setLoginEmail('')
    setLoginPassword('')
    setPage('about')
  }

  function navigateTo(nextPage) {
    if (nextPage !== 'verify') setScanning(false)
    setPage(nextPage)
    if (window.matchMedia('(max-width: 760px)').matches) setSidebarCollapsed(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!sessionUser) return (
    <main className="login-page">
      <header className="login-header">
        <div className="brand-lockup"><span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span><span className="brand-words"><strong>DRISHTI</strong><small>Drug Recall Intelligence &amp; Safety Tracking Interface</small></span></div>
        <label className="language-control"><span className="sr-only">Language</span><select value={language} onChange={e => setLanguage(e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="mr">मराठी</option><option value="te">తెలుగు</option></select></label>
      </header>
      <section className="login-card">
        <div className="login-eyebrow"><ShieldCheck size={15} /> DRISHTI · HEALTH FACILITY ACCESS</div>
        <h1>{t('loginTitle')}</h1>
        <p>{t('loginHelp')}</p>
        <form onSubmit={handleLogin} className="login-form">
          <label>{t('loginEmail')}<input type="email" autoComplete="username" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} required /></label>
          <label>{t('loginPassword')}<input type="password" autoComplete="current-password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} required /></label>
          {loginError && <p className="login-error" role="alert">{loginError}</p>}
          <button type="submit">{t('loginButton')} <ArrowRight size={16} /></button>
        </form>
        <div className="login-demo"><strong>{t('loginDemo')}</strong><span>staff@drishti.local</span><span>drishti123</span><small>{t('loginWarning')}</small></div>
      </section>
    </main>
  )

  return (
    <div className={`app-frame ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`app-sidebar ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
        <div className="sidebar-brand-row">
          <div className="brand-lockup" title="Drug Recall Intelligence & Safety Tracking Interface"><span className="brand-mark"><Activity size={21} strokeWidth={2.5} /></span><span className="brand-words"><strong>DRISHTI</strong><small>Drug Recall Intelligence &amp; Safety Tracking Interface</small></span></div>
          <button className="sidebar-toggle" type="button" aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setSidebarCollapsed(value => !value)}>{sidebarCollapsed ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}</button>
        </div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <button type="button" className={page === 'about' ? 'active' : ''} aria-current={page === 'about' ? 'page' : undefined} onClick={() => navigateTo('about')} title={t('aboutNav')}><Info size={19} /><span>{t('aboutNav')}</span></button>
          <button type="button" className={page === 'alerts' ? 'active' : ''} aria-current={page === 'alerts' ? 'page' : undefined} onClick={() => navigateTo('alerts')} title={t('alertsNav')}><ShieldCheck size={19} /><span>{t('alertsNav')}</span></button>
          <button type="button" className={page === 'inventory' ? 'active' : ''} aria-current={page === 'inventory' ? 'page' : undefined} onClick={() => navigateTo('inventory')} title={t('inventoryNav')}><PackageCheck size={19} /><span>{t('inventoryNav')}</span></button>
          <button type="button" className={page === 'verify' ? 'active' : ''} aria-current={page === 'verify' ? 'page' : undefined} onClick={() => navigateTo('verify')} title={t('verify')}><Search size={19} /><span>{t('verify')}</span></button>
          <button type="button" className={page === 'sync' ? 'active' : ''} aria-current={page === 'sync' ? 'page' : undefined} onClick={() => navigateTo('sync')} title={t('sync')}><CloudSync size={19} /><span>{t('sync')}</span></button>
          <button type="button" className={page === 'activity' ? 'active' : ''} aria-current={page === 'activity' ? 'page' : undefined} onClick={() => navigateTo('activity')} title={t('activity')}><ClipboardCheck size={19} /><span>{t('activity')}</span></button>
        </nav>
        <div className="sidebar-bottom">
          <label className="language-control"><span className="sr-only">Language / भाषा</span><select value={language} onChange={e => setLanguage(e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="mr">मराठी</option><option value="te">తెలుగు</option></select></label>
          <button type="button" className="logout-button" onClick={handleLogout}><span>{t('logout')}</span><ArrowRight size={16} /></button>
        </div>
      </aside>

      <main className="workspace"><div className="workspace-content">

      {page === 'about' && <>
      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><ShieldCheck size={15} /> {t('eyebrow')}</div>
          <h1>{t('titleA')}<br /><span>{t('titleB')}</span></h1>
          <p>{t('intro')}</p>
          <div className="hero-actions">
            <button type="button" className="hero-primary" onClick={() => navigateTo('verify')}><Search size={19} /> {t('verify')} <ArrowRight size={18} /></button>
            <button type="button" className="hero-secondary" onClick={() => navigateTo('inventory')}><PackageCheck size={19} /> {t('inventoryNav')}</button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <img src={medicineHero} alt="Medicine bottle, carton, and batch verification checks" />
        </div>
      </section>

      <section className="about-panel" aria-labelledby="about-title">
        <div className="about-intro"><div className="heading-icon"><Info size={20} /></div><div><h2 id="about-title">{t('aboutTitle')}</h2><strong>{t('aboutName')}</strong><p>{t('aboutBody')}</p></div></div>
        <div className="how-steps"><div><b>01</b><strong>{t('stepOne')}</strong><span>{t('stepOneHelp')}</span></div><div><b>02</b><strong>{t('stepTwo')}</strong><span>{t('stepTwoHelp')}</span></div><div><b>03</b><strong>{t('stepThree')}</strong><span>{t('stepThreeHelp')}</span></div></div>
        <p className="snapshot-caveat">{t('snapshotCaveat')}</p>
      </section>
      </>}

      {page === 'alerts' && <section className="alert-library" id="alerts" aria-labelledby="alerts-title">
        <div className="library-header"><div><div className="eyebrow"><ShieldCheck size={14} /> CDSCO · OFFLINE SNAPSHOT</div><h2 id="alerts-title">{t('library')}</h2><p>{t('libraryHelp')}</p></div><span className="snapshot-pill">Mar–Jun 2025</span></div>
        <label className="library-search"><Search size={17} /><input value={alertSearch} onChange={e => setAlertSearch(e.target.value)} placeholder={t('librarySearch')} /></label>
        <p className="library-count">{visibleAlerts.length} {t('results')}</p>
        <div className="alert-list">{visibleAlerts.map(record => <article className="alert-entry" key={record.batch}>
          <div className="alert-entry-top"><span className="alert-type">{record.kind}</span><span className="alert-batch">Batch {record.batch}</span></div>
          <h3>{record.medicine}</h3>
          <p className="alert-maker">{record.manufacturer}</p>
          <p className="alert-reason"><strong>{t('finding')}:</strong> {record.reason}</p>
          <div className="alert-meta"><span>{t('manufactured')}: {record.manufactured}</span><span>{t('expiry')}: {record.expiry}</span><span>{t('lab')}: {record.lab}</span></div>
          <div className="alert-entry-footer"><span>{record.notice}</span><a href={record.source} target="_blank" rel="noreferrer">{t('openNotice')} <ArrowRight size={13} /></a></div>
          <button type="button" className="use-notice-button" onClick={() => useNotice(record)}><Search size={14} /> {t('useNotice')}</button>
        </article>)}</div>
        {visibleAlerts.length === 0 && <p className="library-empty">{t('noNoticeMatches')}</p>}
      </section>}

      {page === 'inventory' && <section className="inventory-card" id="inventory" aria-labelledby="inventory-title">
        <div className="inventory-heading"><div className="heading-icon"><PackageCheck size={20} /></div><div><h2 id="inventory-title">{t('inventoryTitle')}</h2><p>{t('inventoryHelp')}</p></div></div>
        <form className="inventory-form" onSubmit={addInventoryItem}>
          <label>{t('medicine')}<input value={stockMedicine} onChange={e => setStockMedicine(e.target.value)} placeholder={t('medicineHint')} required /></label>
          <label>{t('manufacturer')}<input value={stockManufacturer} onChange={e => setStockManufacturer(e.target.value)} placeholder={t('manufacturerHint')} required /></label>
          <label>{t('batch')}<input value={stockBatch} onChange={e => setStockBatch(e.target.value)} placeholder={t('batchHint')} required /></label>
          <label>{t('quantity')}<input type="number" min="1" step="1" value={stockQuantity} onChange={e => setStockQuantity(e.target.value)} placeholder={t('quantityHint')} required /></label>
          <label>{t('location')}<input value={stockLocation} onChange={e => setStockLocation(e.target.value)} placeholder={t('locationHint')} required /></label>
          <button className="inventory-add" type="submit"><PackageCheck size={15} /> {t('saveInventory')}</button>
        </form>
        <div className="inventory-list-heading"><strong>{inventory.length} {t('inventoryCount')}</strong><span>{t('localOnly')}</span></div>
        {inventory.length ? <div className="inventory-list">{inventory.map(item => <div className="inventory-row" key={item.id}><div className="inventory-product"><strong>{item.medicine}</strong><span>{item.manufacturer} · {t('batch')} {item.batch}</span></div><strong className="inventory-quantity">{item.quantity}</strong><span className="inventory-location">{item.location}</span><button type="button" className="inventory-remove" aria-label={`${t('removeInventory')}: ${item.medicine}, ${item.batch}`} onClick={() => removeInventoryItem(item.id)}><Trash2 size={15} /></button></div>)}</div> : <p className="inventory-empty">{t('emptyInventory')}</p>}
      </section>}

      {page === 'verify' && <section className="lookup-card" id="verify" aria-labelledby="lookup-title">
        <div className="card-heading">
          <div className="heading-icon"><ClipboardCheck size={21} /></div>
          <div><h2 id="lookup-title">{t('verifyTitle')}</h2><p>{t('verifyHelp')}</p></div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>{t('medicine')}<input value={medicine} onChange={e => setMedicine(e.target.value)} placeholder={t('medicineHint')} required /></label>
            <label>{t('manufacturer')}<input value={manufacturer} onChange={e => setManufacturer(e.target.value)} placeholder={t('manufacturerHint')} required /></label>
            <label>{t('batch')}<div className="input-with-action"><input value={batch} onChange={e => { setBatch(e.target.value); setScanNotice('') }} placeholder={t('batchHint')} required /><button type="button" className="scan-trigger" onClick={() => { setScanError(''); setScanNotice(''); setCapturedText(''); setScanning(true) }}><ScanText size={16} /> {t('scanButton')}</button></div></label>
          </div>
          {scanning && <div className="scanner-panel"><video ref={videoRef} muted playsInline aria-label={t('scanPrompt')} /><div><strong>{t('scanPrompt')}</strong><span>{t('scanHelp')}</span></div><button type="button" className="scanner-close" aria-label={t('stopScan')} onClick={() => setScanning(false)}><X size={18} /></button></div>}
          {scanError && <p className="scan-message" role="status">{scanError}</p>}
          {scanNotice && <p className="scan-message scan-success" role="status">{scanNotice}</p>}
          {capturedText && <label className="captured-text-label">{t('capturedText')}<textarea value={capturedText} onChange={e => setCapturedText(e.target.value)} rows="3" /></label>}
          <div className="form-footer">
            <p><ShieldCheck size={15} /> {t('localCheck')}</p>
            <button type="submit"><Search size={17} /> {t('check')} <ArrowRight size={16} /></button>
          </div>
        </form>

        {result?.status === 'alert' && <div className="result-box result-alert" role="status">
          <div className="result-icon"><AlertTriangle size={21} /></div>
          <div className="result-copy"><strong>{result.record.manufacturerUnderInvestigation ? t('investigationTitle') : t('alertTitle')}</strong><p>{result.record.medicine} · {result.record.manufacturer} · {t('batch')} {result.record.batch}<br />{result.record.kind} · {result.record.reason}<br />{t('manufactured')}: {result.record.manufactured} · {t('expiry')}: {result.record.expiry} · {t('lab')}: {result.record.lab}</p><ol className="isolation-steps"><li>Stop dispensing this batch and keep it separate.</li><li>Check local stock quantities and storage locations below.</li><li>Record the hold or return action and notify the responsible pharmacist.</li></ol><a className="result-source" href={result.record.source} target="_blank" rel="noreferrer">{t('openNotice')} <ArrowRight size={13} /></a></div>
          <span className="demo-tag">{t('demoRecord')}</span>
        </div>}
        {result?.status === 'alert' && <section className="stock-log" aria-labelledby="stock-log-title">
          <div className="stock-heading"><PackageCheck size={18} /><div><h3 id="stock-log-title">{t('stockTitle')}</h3><p>{t('stockHelp')}</p></div></div>
          {affectedStock.length ? <div className="affected-stock"><strong>{t('affectedStockTitle')} · {affectedStock.reduce((total, item) => total + Number(item.quantity), 0)} {t('unitsInLocations')} {[...new Set(affectedStock.map(item => item.location))].length} {t('locations')}</strong>{affectedStock.map(item => <div className="affected-stock-row" key={item.id}><span>{item.location}</span><b>{item.quantity} {t('units')}</b></div>)}</div> : <div className="affected-stock-empty"><strong>{t('affectedStockNone')}</strong><button type="button" onClick={() => { setStockMedicine(result.query.medicine); setStockManufacturer(result.query.manufacturer); setStockBatch(result.query.batch); navigateTo('inventory') }}>{t('addInventoryLink')} <ArrowRight size={13} /></button></div>}
          <form className="stock-form" onSubmit={saveStockAction}>
            <label>{t('quantity')}<input type="number" min="1" value={stockQuantity} onChange={e => setStockQuantity(e.target.value)} placeholder={affectedStock.length ? String(affectedStock.reduce((total, item) => total + Number(item.quantity), 0)) : t('quantityHint')} /></label>
            <label>{t('location')}<input value={stockLocation} onChange={e => setStockLocation(e.target.value)} placeholder={affectedStock.map(item => item.location).join(', ') || t('locationHint')} /></label>
            <label>{t('action')}<select value={stockAction} onChange={e => setStockAction(e.target.value)}><option value="Quarantined">Quarantined</option><option value="Held for pharmacy review">Held for pharmacy review</option><option value="Returned">Returned</option><option value="Isolated from use">{t('isolate')}</option><option value="Supervisor notified">{t('notified')}</option></select></label>
            <label className="stock-note">{t('notes')}<input value={stockNote} onChange={e => setStockNote(e.target.value)} placeholder={t('notesHint')} /></label>
            <button type="submit" className="stock-save"><PackageCheck size={16} /> {t('logAction')}</button>
          </form>
          <p className="local-storage-note">{t('localOnly')}</p>
          {stockActions.filter(item => item.notice === result.record.notice).length > 0 && <div className="saved-actions"><strong>{t('recordedActions')}</strong>{stockActions.filter(item => item.notice === result.record.notice).map(item => <div className="saved-action" key={item.id}><span><b>{item.quantity} {t('units')}</b> · {(item.locations || [item.location]).filter(Boolean).join(', ')} · {actionLabel(item.action)}{item.note && ` · ${item.note}`}</span><time>{item.recordedAt}</time></div>)}</div>}
        </section>}
        {result?.status === 'close' && <div className="result-box result-close" role="status">
          <div className="result-icon"><Info size={21} /></div>
          <div className="result-copy"><strong>{t('closeTitle')}</strong><p>{t('closeHelp')} Confirm the medicine and manufacturer, then compare the batch number on the pack before taking action.</p><ul>{result.records.map(record => <li key={record.batch}>{record.medicine} · {record.manufacturer} · {t('batch')} {record.batch} ({record.kind}) · <a href={record.source} target="_blank" rel="noreferrer">{t('openNotice')}</a> <button type="button" className="inline-confirm-match" onClick={() => useNotice(record)}>Check this listed batch</button></li>)}</ul></div>
          <span className="demo-tag">{t('demoRecord')}</span>
        </div>}
        {result?.status === 'none' && <div className="result-box" role="status">
          <div className="result-icon"><CheckCircle2 size={21} /></div>
          <div className="result-copy"><strong>{t('noneTitle')}</strong><p>{t('noneHelp')}</p></div>
          <span className="demo-tag">{t('demoData')}</span>
        </div>}
        {result && <div className="result-actions"><button className="reset-button" onClick={resetLookup}>{t('newCheck')}</button></div>}
      </section>}

      {page === 'sync' && <section className="sync-card" id="sync" aria-labelledby="sync-title">
        <div className="sync-title-row"><div className="heading-icon"><CloudSync size={21} /></div><div><h2 id="sync-title">{t('syncTitle')}</h2><p>{t('syncHelp')}</p></div></div>
        <div className="sync-details">
          <div><span>{t('connection')}</span><strong className={isOnline ? 'connection-online' : 'connection-offline'}><i />{isOnline ? t('online').split(' · ')[0] : t('offline').split(' · ')[0]}</strong></div>
          <div><span>{t('alerts')}</span><strong>{t('demoFreshness')}</strong></div>
          <div><span>{t('pending')}</span><strong>{checkHistory.length} {t('checks')} · {stockActions.length} {t('actions')}</strong></div>
          <div><span>{t('lastAttempt')}</span><strong>{syncAttempt ? new Date(syncAttempt).toLocaleString() : t('notAttempted')}</strong></div>
        </div>
        <div className="sync-footer"><p>{syncMessage || t('syncNote')}</p><button type="button" onClick={runDemoSync} disabled={!isOnline}><CloudSync size={16} /> {t('runSync')}</button></div>
      </section>}

      {page === 'activity' && <section className="history-card" id="activity" aria-labelledby="history-title">
        <div className="history-heading"><div><h2 id="history-title">{t('historyTitle')}</h2><p>{t('historyHelp')}</p></div><span>{checkHistory.length} {t('saved')}</span></div>
        <label className="activity-search"><Search size={19} /><input type="search" value={activitySearch} onChange={e => setActivitySearch(e.target.value)} placeholder={t('activitySearch')} aria-label={t('activitySearch')} /></label>
        {checkHistory.length && visibleHistory.length ? <div className="history-list">{visibleHistory.map(item => <article className="history-item" key={item.id}>
          <div className="history-status" data-status={item.status}>{item.status === 'alert' ? t('alert') : item.status === 'close' ? t('review') : item.status === 'action' ? (item.action || 'Action recorded') : t('noMatch')}</div>
          <div className="history-medicine"><strong>{item.medicine}</strong><span>{item.manufacturer} · Batch {item.batch}{item.quantity ? ` · ${item.quantity} units · ${(item.locations || []).join(', ')}` : ''}</span></div>
          <time>{item.checkedAt}</time>
        </article>)}</div> : checkHistory.length ? <p className="history-empty">{t('noActivityMatches')}</p> : <p className="history-empty">{t('emptyHistory')}</p>}
      </section>}

      <footer className="page-footer"><span>DRISHTI <span className="brand-period">·</span> Drug Recall Intelligence &amp; Safety Tracking Interface</span><span>{t('footer')}</span></footer>
      </div></main>
    </div>
  )
}

export default App
