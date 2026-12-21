// Complete EN -> FIL (Filipino / Tagalog) & CEB (Bisaya / Cebuano) phrase pack for:
// - DonorProfileModal.jsx
// - TermsPolicyModal.jsx
// - GovernanceModal.jsx
// - SmartContractModal.jsx

export const MODAL_COMPLIANCE_PHRASE_PAIRS = [
  // =========================================================================
  // 1. DONOR PROFILE MODAL (DonorProfileModal.jsx)
  // =========================================================================
  ['Community', 'Komunidad', 'Komunidad'],
  ['Donor Profile', 'Profile ng Donor', 'Profile sa Donor'],
  ['Loading Donor…', 'Nilo-load ang Donor…', 'Nag-load sa Donor…'],
  ['Anonymous Mode', 'Anonymous Mode', 'Anonymous Mode'],
  ['Verified Donor', 'Beripikadong Donor', 'Beripikadong Donor'],
  ['Verified Contributor', 'Beripikadong Tagapag-ambag', 'Beripikadong Tig-amot'],
  ['You', 'Ikaw', 'Ikaw'],
  ['Donor Profile Unavailable', 'Hindi Mabuksan ang Profile ng Donor', 'Dili Maablihan ang Profile sa Donor'],
  ['Donor profile record not found.', 'Hindi nakita ang tala ng profile ng donor.', 'Wala makita ang rekord sa profile sa donor.'],
  ['Unable to load donor profile.', 'Hindi ma-load ang profile ng donor.', 'Dili ma-load ang profile sa donor.'],
  ['Retry', 'Subukan Muli', 'Sulayi Pag-usab'],
  ['Anonymous Donor Mode Enabled', 'Naka-on ang Anonymous Donor Mode', 'Aktibo ang Anonymous Donor Mode'],
  [
    'This contributor has enabled Anonymous Donor Mode in their privacy settings. Their display profile, social links, and donation history are hidden from public view.',
    'Naka-enable ang Anonymous Donor Mode ng donor na ito sa kanyang privacy settings. Nakatago sa publiko ang kanyang profile, mga social link, at talaan ng donasyon.',
    'Gi-enable niining donor ang Anonymous Donor Mode sa iyang privacy settings. Gitago sa publiko ang iyang profile, mga social link, ug talaan sa donasyon.'
  ],
  [
    'This is how other users see your profile while Anonymous Donor Mode is active.',
    'Ganito nakikita ng ibang user ang iyong profile habang aktibo ang Anonymous Donor Mode.',
    'Ingon niini ang makita sa ubang user sa imong profile samtang aktibo ang Anonymous Donor Mode.'
  ],
  [
    'Verified disaster relief contributor supporting transparent, Sepolia-audited relief campaigns across the Philippines.',
    'Beripikadong donor na sumusuporta sa transparent at naka-audit sa Sepolia na mga kampanya ng tulong sa buong Pilipinas.',
    'Beripikadong donor nga nagsuporta sa transparent ug gi-audit sa Sepolia nga mga kampanya sa tabang sa tibuok Pilipinas.'
  ],
  ['Read more', 'Basahin pa', 'Basaha pa'],
  ['Show less', 'Itago ang sobra', 'Itago ang sobra'],
  ['Total contributed', 'Kabuuang naibigay', 'Kinatibuk-ang naamot'],
  ['100% escrow audited', '100% beripikado sa audit', '100% beripikado sa audit'],
  ['Verified donations', 'Beripikadong donasyon', 'Beripikadong donasyon'],
  ['Sepolia notarized', 'Notaryado sa Sepolia', 'Notaryado sa Sepolia'],
  ['Campaigns supported', 'Mga sinusuportahang kampanya', 'Mga gisuportahang kampanya'],
  ['public relief drives', 'pampublikong kampanya', 'publikong kampanya'],
  ['Campaigns Supported', 'Mga Sinusuportahang Kampanya', 'Mga Gisuportahang Kampanya'],
  ['Verified Donations', 'Mga Beripikadong Donasyon', 'Mga Beripikadong Donasyon'],
  ['No public campaigns yet', 'Wala pang pampublikong kampanya', 'Wala pay publikong kampanya'],
  [
    'Publicly visible campaign contributions made by this donor will appear here.',
    'Dito lalabas ang mga pampublikong donasyon sa kampanya na ginawa ng donor na ito.',
    'Dinhi makita ang mga publikong donasyon sa kampanya nga gihimo niining donor.'
  ],
  ['Completed', 'Tapos na', 'Nahuman na'],
  ['View Campaign', 'Tingnan ang Kampanya', 'Tan-awa ang Kampanya'],
  ['Bank / Card', 'Bangko / Card', 'Bangko / Card'],
  ['No matching public donations', 'Walang tugmang pampublikong donasyon', 'Walay motakdo nga publikong donasyon'],
  [
    'Switch back to All to inspect every verified public donation.',
    'Bumalik sa Lahat upang makita ang bawat beripikadong pampublikong donasyon.',
    'Balik sa Tanan aron makita ang tanang beripikadong publikong donasyon.'
  ],
  [
    'This donor has no publicly listed donations yet.',
    'Wala pang nakalistang pampublikong donasyon ang donor na ito.',
    'Wala pay nakalistang publikong donasyon kining donor.'
  ],
  ['Giving Circle', 'Antas ng Pagbibigay', 'Antas sa Paghatag'],
  ['View Appreciation Certificate', 'Tingnan ang Sertipiko ng Pasasalamat', 'Tan-awa ang Sertipiko sa Pasalamat'],
  [
    "Giving Circle insignia is hidden by this donor's privacy preference.",
    'Nakatago ang badge ng Antas ng Pagbibigay ayon sa privacy setting ng donor na ito.',
    'Gitago ang badge sa Antas sa Paghatag sumala sa privacy setting niining donor.'
  ],
  ['Community Standing', 'Katayuan sa Komunidad', 'Kahimtang sa Komunidad'],
  [
    'Verified BBDRTS donor account participating in transparent Philippine disaster relief.',
    'Beripikadong donor account sa BBDRTS na nakikiisa sa transparent na pagtulong sa sakuna sa Pilipinas.',
    'Beripikadong donor account sa BBDRTS nga nakig-ambit sa transparent nga pagtabang sa katalagman sa Pilipinas.'
  ],
  ['Payment Channels', 'Mga Paraan ng Bayad', 'Mga Paagi sa Bayad'],
  ['Audit & Privacy', 'Audit at Privacy', 'Audit ug Privacy'],
  ['Ledger Network', 'Network ng Talaan', 'Network sa Talaan'],
  ['Visibility Scope', 'Saklaw ng Nakikita', 'Sakop sa Makita'],
  ['Public Donations Only', 'Mga Pampublikong Donasyon Lamang', 'Mga Publikong Donasyon Lamang'],
  ['Contact & Identity', 'Kontak at Pagkakakilanlan', 'Kontak ug Pagkailhanan'],
  ['Private & Protected', 'Pribado at Protektado', 'Pribado ug Protektado'],
  [
    'Totals reflect publicly shared, verified PHP donations only. Anonymous donations and personal contact details are never disclosed.',
    'Ipinapakita lamang ng kabuuan ang mga pampubliko at beripikadong donasyong PHP. Hindi kailanman inilalantad ang mga anonymous na donasyon at pribadong impormasyon.',
    'Gipakita lamang sa kinatibuk-an ang mga publiko ug beripikadong donasyong PHP. Dili gayod ipakita ang mga anonymous nga donasyon ug pribadong detalye.'
  ],
  ['Close donor profile', 'Isara ang profile ng donor', 'Sirhi ang profile sa donor'],
  ['Website', 'Website', 'Website'],
  ['Other Link', 'Ibang Link', 'Ubang Link'],
  ['Link', 'Link', 'Link'],
  ['Recently', 'Kamakailan', 'Bag-o lang'],
  ['Disaster Relief', 'Tulong sa Sakuna', 'Tabang sa Katalagman'],
  ['Charity Drive', 'Kampanyang Pangkawanggawa', 'Kampanyang Pangkawanggawa'],
  ['Emergency Response', 'Tugon sa Emerhensya', 'Tubag sa Emerhensya'],
  ['Community Recovery', 'Pagbangon ng Komunidad', 'Pagbangon sa Komunidad'],
  ['Medical Aid', 'Tulong Medikal', 'Tabang Medikal'],
  ['Food & Water Aid', 'Pagkain at Malinis na Tubig', 'Pagkaon ug Limpyong Tubig'],
  ['Shelter & Evacuation', 'Kanlungan at Ebakwasyon', 'Kapasilongan ug Ebakwasyon'],
  ['Clean Water & Sanitation', 'Malinis na Tubig at Kalinisan', 'Limpyong Tubig ug Kalinisan'],
  ['Fire Recovery', 'Tulong sa Nasunugan', 'Tabang sa Nasunogan'],
  ['Typhoon Relief', 'Tulong sa Bagyo', 'Tabang sa Bagyo'],

  // =========================================================================
  // 2. TERMS & POLICY MODAL (TermsPolicyModal.jsx)
  // =========================================================================
  ['BBDRTS Compliance', 'Pagsunod ng BBDRTS', 'Pagsunod sa BBDRTS'],
  ['Republic of the Philippines', 'Republika ng Pilipinas', 'Republika sa Pilipinas'],
  ['Print / PDF', 'I-print / PDF', 'I-print / PDF'],
  ['Print or save statutory document as PDF', 'I-print o i-save ang opisyal na dokumento bilang PDF', 'I-print o i-save ang opisyal nga dokumento isip PDF'],
  ['User Agreement', 'Kasunduan ng User', 'Kasabotan sa User'],
  ['Terms of Service', 'Mga Tuntunin ng Serbisyo', 'Mga Lagda sa Serbisyo'],
  ['Privacy Policy (RA 10173)', 'Patakaran sa Privacy (RA 10173)', 'Palisiya sa Privacy (RA 10173)'],
  ['Privacy Policy', 'Patakaran sa Privacy', 'Palisiya sa Privacy'],
  ['Aid Integrity & Anti-Fraud', 'Integridad ng Tulong at Laban sa Pandaraya', 'Integridad sa Tabang ug Batok sa Panglimbong'],
  ['Aid Integrity', 'Integridad ng Tulong', 'Integridad sa Tabang'],
  ['Search clauses (e.g. RA 10173, Sepolia)...', 'Maghanap ng sugnay (hal. RA 10173, Sepolia)...', 'Pangita og lagda (pananglitan RA 10173, Sepolia)...'],
  ['Search legal clauses', 'Maghanap ng mga legal na sugnay', 'Pangita og mga legal nga lagda'],
  ['Clear search', 'Burahin ang hinahanap', 'Papasa ang gipangita'],
  ['On this document', 'Sa dokumentong ito', 'Niining dokumento'],
  ['No matching clauses in this tab.', 'Walang tugmang sugnay sa tab na ito.', 'Walay motakdo nga lagda niining tab.'],
  ['Document Record', 'Tala ng Dokumento', 'Rekord sa Dokumento'],
  ['Revision', 'Bersyon', 'Bersyon'],
  ['Version 2.5', 'Bersyon 2.5', 'Bersyon 2.5'],
  ['Effective', 'Epektibo', 'Epektibo'],
  ['December 2026', 'Disyembre 2026', 'Disyembre 2026'],
  ['Jurisdiction', 'Huriskdiksyon', 'Huriskdiksyon'],
  ['Philippines', 'Pilipinas', 'Pilipinas'],
  ['Oversight', 'Tagapangasiwa', 'Tigdumala'],
  ['Official Statutory Document', 'Opisyal na Dokumentong Pampamahalaan', 'Opisyal nga Dokumento sa Pagsunod'],
  ['Clear filter', 'Alisin ang filter', 'Kuhaa ang filter'],
  ['Found in other documents:', 'Nakita sa ibang mga dokumento:', 'Nakita sa ubang mga dokumento:'],
  ['Try searching for:', 'Subukang hanapin ang:', 'Sulayi pagpangita ang:'],
  ['Reset Search', 'I-reset ang Paghahanap', 'I-reset ang Pagpangita'],
  ['Complete statutory disclosure reviewed.', 'Nasuri na ang kumpletong opisyal na pahayag.', 'Nasusi na ang kompletong opisyal nga pahibalo.'],
  [
    'Scroll through the disclosure to review all statutory requirements.',
    'Mag-scroll pababa upang suriin ang lahat ng legal na tuntunin.',
    'I-scroll paubos aron masusi ang tanang legal nga lagda.'
  ],
  ['I Understand & Agree', 'Naiintindihan Ko at Sumasang-ayon', 'Nakasabot Ko ug Miuyon'],
  ['Close legal compliance modal', 'Isara ang modal ng legal na pagsunod', 'Sirhi ang modal sa legal nga pagsunod'],

  // TermsPolicyModal — Summaries & Clause Headings
  [
    'Master operational agreement governing donors, accredited humanitarian NGOs, and platform administrators on BBDRTS.',
    'Pangunahing kasunduan na gumagabay sa mga donor, akreditadong NGO, at administrador ng plataporma sa BBDRTS.',
    'Panguna nga kasabotan nga naggiya sa mga donor, akreditadong NGO, ug administrador sa plataporma sa BBDRTS.'
  ],
  [
    'Gasless Sepolia audit notarization, PHP payment rail routing, immutable proof finality, and prohibited platform conduct.',
    'Libreng pag-notaryo sa Sepolia, pagpoproseso ng bayad sa PHP, hindi mababagong patunay, at mga ipinagbabawal na gawain.',
    'Libreng pag-notaryo sa Sepolia, pagproseso sa bayad nga PHP, dili mausab nga pruweba, ug mga gidili nga buhat.'
  ],
  [
    'Compliance with the Philippine Data Privacy Act of 2012 (RA 10173), personal data handling, account security, and donor privacy controls.',
    'Pagsunod sa Data Privacy Act of 2012 ng Pilipinas (RA 10173), pangangalaga ng personal na datos, seguridad ng account, at mga kontrol sa privacy ng donor.',
    'Pagsunod sa Data Privacy Act of 2012 sa Pilipinas (RA 10173), pagdumala sa personal nga datos, seguridad sa account, ug mga kontrol sa privacy sa donor.'
  ],
  [
    'Zero-tolerance NGO accreditation, AI OCR receipt validation, live hazard radar context, and transparent disbursement accountability.',
    'Mahigpit na akreditasyon ng NGO, pagsusuri ng resibo gamit ang AI OCR, live na mapa ng sakuna, at transparent na pananagutan sa pamamahagi.',
    'Hugot nga akreditasyon sa NGO, pagsusi sa resibo gamit ang AI OCR, live nga mapa sa katalagman, ug transparent nga tulubagon sa pagpanghatag.'
  ],
  ['Preamble & Agreement to Terms', 'Panimula at Pagsang-ayon sa mga Tuntunin', 'Pasiuna ug Pag-uyon sa mga Lagda'],
  ['Classification of Participants', 'Uri ng mga Kalahok', 'Klase sa mga Mipartisipar'],
  ['Code of Conduct & Humanitarian Standard', 'Pamantayan ng Asal at Pagtulong', 'Sumbanan sa Pamatasan ug Pagtanyag og Tabang'],
  ['Platform Role & Limitation of Liability', 'Papel ng Plataporma at Limitasyon ng Pananagutan', 'Papel sa Plataporma ug Limitasyon sa Tulubagon'],
  ['Dispute Resolution & Escalation', 'Paglutas ng Disputa at Pagsusuri', 'Pagsulbad sa Disputa ug Pagsusi'],
  ['Gasless Blockchain Audit Architecture', 'Arkitektura ng Libreng Blockchain Audit', 'Arkitektura sa Libreng Blockchain Audit'],
  ['Immutable Audit Record Finality', 'Hindi Mababagong Tala ng Audit', 'Dili Mausab nga Rekord sa Audit'],
  ['Philippine Multi-Rail Payment Processing', 'Pagpoproseso ng Bayad sa Pilipinas', 'Pagproseso sa Bayad sa Pilipinas'],
  ['Prohibited Activities', 'Mga Ipinagbabawal na Gawain', 'Mga Gidili nga Kalihokan'],
  ['Service Availability & Maintenance Windows', 'Katatagan ng Serbisyo at Maintenance', 'Katatagan sa Serbisyo ug Maintenance'],
  ['Compliance with Republic Act No. 10173', 'Pagsunod sa Republic Act No. 10173', 'Pagsunod sa Republic Act No. 10173'],
  ['Personal Data We Collect', 'Personal na Datos na Kinokolekta Namin', 'Personal nga Datos nga Among Gikolekta'],
  ['Lawful Basis for Processing', 'Legal na Batayan ng Pagproseso', 'Legal nga Basehan sa Pagproseso'],
  ['Account Security & Privacy Controls', 'Seguridad ng Account at mga Kontrol sa Privacy', 'Seguridad sa Account ug mga Kontrol sa Privacy'],
  ['Rights of the Data Subject (RA 10173)', 'Mga Karapatan ng May-ari ng Datos (RA 10173)', 'Mga Katungod sa Tag-iya sa Datos (RA 10173)'],
  ['Data Retention & Account Deletion', 'Pagpapanatili ng Datos at Pagbura ng Account', 'Pagtipig sa Datos ug Pagpapas sa Account'],
  ['Data Protection & Governance Contact', 'Kontak para sa Proteksyon ng Datos at Pamamahala', 'Kontak sa Proteksyon sa Datos ug Pagdumala'],
  ['Four-Pillar Aid Integrity Framework', 'Apat na Haligi ng Integridad ng Tulong', 'Upat ka Haligi sa Integridad sa Tabang'],
  ['Sanctions for Fraudulent Activity', 'Parusa sa Pandaraya', 'Silot sa Panglimbong'],
  ['Reporting Suspicious Activity & Emergency Liaison', 'Pag-uulat ng Kahina-hinalang Gawain at Emerhensya', 'Pagtaho sa Kadudahan nga Kalihokan ug Emerhensya'],

  // TermsPolicyModal — Cards, Bullets, Table Headers & Paragraphs
  ['Verified Relief Donors', 'Mga Beripikadong Donor ng Tulong', 'Mga Beripikadong Donor sa Tabang'],
  ['Accredited Humanitarian NGOs', 'Mga Akreditadong Humanitarian NGO', 'Mga Akreditadong Humanitarian NGO'],
  [
    'Registered individuals and guest supporters contributing PHP monetary aid to verified Philippine disaster campaigns. Registered donors receive verifiable on-chain audit receipts, Giving Circle recognition, privacy controls, and real-time disbursement tracking.',
    'Mga rehistradong indibidwal at panauhing tagasuporta na nagbibigay ng tulong pinansyal sa PHP para sa mga beripikadong kampanya ng sakuna sa Pilipinas. Ang mga rehistradong donor ay nakakatanggap ng beripikadong resibo sa blockchain, pagkilala sa Antas ng Pagbibigay, mga kontrol sa privacy, at live na pagsubaybay sa pamamahagi.',
    'Mga rehistradong indibidwal ug bisita nga nagdonar og tabang pinansyal nga PHP sa beripikadong mga kampanya sa katalagman sa Pilipinas. Ang mga rehistradong donor makadawat og beripikadong resibo sa blockchain, pag-ila sa Antas sa Paghatag, mga kontrol sa privacy, ug live nga pagsubay sa pagpanghatag.'
  ],
  [
    'Non-profit organizations vetted by platform administrators using Securities and Exchange Commission (SEC) registration documents, DSWD accreditation records, and verified official payout accounts. Accredited NGOs manage campaign execution and upload field disbursement proof.',
    'Mga organisasyong sinuri ng mga administrador gamit ang rehistro sa SEC, akreditasyon sa DSWD, at beripikadong opisyal na payout account. Ang mga akreditadong NGO ang namamahala sa kampanya at nag-a-upload ng patunay ng pamamahagi.',
    'Mga organisasyon nga gisusi sa mga administrador gamit ang rehistro sa SEC, akreditasyon sa DSWD, ug beripikadong opisyal nga payout account. Ang mga akreditadong NGO ang nagdumala sa kampanya ug nag-upload sa pruweba sa pagpanghatag.'
  ],
  ['All participants within the BBDRTS ecosystem agree to uphold the following core humanitarian obligations:', 'Sumasang-ayon ang lahat ng kalahok sa BBDRTS na sundin ang mga sumusunod na pangunahing prinsipyo:', 'Miuyon ang tanang mipartisipar sa BBDRTS nga sundon ang mosunod nga nag-unang obligasyon:'],
  ['Monetary-Only Relief Scope:', 'Tulong Pinansyal Lamang:', 'Tabang Pinansyal Lamang:'],
  ['Zero Aid Diversion:', 'Walang Paglihis ng Tulong:', 'Walay Pagtipas sa Tabang:'],
  ['Documented Field Disbursement Proof:', 'Dokumentadong Patunay ng Pamamahagi:', 'Dokumentadong Pruweba sa Pagpanghatag:'],
  ['Non-Partisan & Non-Sectarian Delivery:', 'Walang Kinikilingang Pagtulong:', 'Walay Gidapigan nga Pagtabang:'],
  ['Step 1 — Donor Filing:', 'Hakbang 1 — Pagsusumite ng Donor:', 'Lakang 1 — Pagsumiter sa Donor:'],
  ['Step 2 — NGO Response:', 'Hakbang 2 — Tugon ng NGO:', 'Lakang 2 — Tubag sa NGO:'],
  ['Step 3 — Administrator Review:', 'Hakbang 3 — Pagsusuri ng Administrador:', 'Lakang 3 — Pagsusi sa Administrador:'],
  ['Zero-Wallet Gasless Relayer:', 'Libreng Relayer nang Walang Crypto Wallet:', 'Libreng Relayer nga Walay Crypto Wallet:'],
  ['Instant Checkout (Xendit QR Ph & Cards):', 'Mabilisang Bayad (Xendit QR Ph at Card):', 'Dali nga Bayad (Xendit QR Ph ug Card):'],
  ['Direct NGO QR Transfer with AI OCR Verification:', 'Direktang NGO QR na may AI OCR na Pagsusuri:', 'Direktang NGO QR nga adunay AI OCR nga Pagsusi:'],
  ['Public Etherscan Reconciliation:', 'Pampublikong Pagsusuri sa Etherscan:', 'Publikong Pagsusi sa Etherscan:'],
  ['Users and accredited organizations agree that they shall NOT:', 'Sumasang-ayon ang mga user at akreditadong organisasyon na HINDI gagawin ang mga sumusunod:', 'Miuyon ang mga user ug akreditadong organisasyon nga DILI buhaton ang mosunod:'],
  ['Data Category', 'Kategorya ng Datos', 'Kategorya sa Datos'],
  ['Specific Data Elements', 'Mga Espesipikong Datos', 'Mga Espesipikong Datos'],
  ['Purpose of Processing', 'Layunin ng Pagproseso', 'Tumong sa Pagproseso'],
  ['Identity & Profile Data', 'Datos ng Pagkakakilanlan at Profile', 'Datos sa Pagkailhanan ug Profile'],
  ['Contact & Security Data', 'Datos ng Kontak at Seguridad', 'Datos sa Kontak ug Seguridad'],
  ['Location Data', 'Datos ng Lokasyon', 'Datos sa Lokasyon'],
  ['Donation & Audit Data', 'Datos ng Donasyon at Audit', 'Datos sa Donasyon ug Audit'],
  ['Institutional KYC Data', 'Datos ng KYC ng Organisasyon', 'Datos sa KYC sa Organisasyon'],
  ['Explicit Consent (Section 12.a):', 'Malinaw na Pahintulot (Seksyon 12.a):', 'Klaro nga Pagtugot (Seksyon 12.a):'],
  ['Contractual Necessity (Section 12.b):', 'Pangangailangang Pang-kontrata (Seksyon 12.b):', 'Panginahanglan sa Kontrata (Seksyon 12.b):'],
  ['Legitimate Humanitarian Interest (Section 12.f):', 'Makataong Interes ng Publiko (Seksyon 12.f):', 'Makatawhanong Interes sa Publiko (Seksyon 12.f):'],
  ['Password Hashing & Session Protection:', 'Proteksyon ng Password at Session:', 'Proteksyon sa Password ug Session:'],
  ['Multi-Factor Verification:', 'Multi-Factor na Beripikasyon:', 'Multi-Factor nga Beripikasyon:'],
  ['Anonymous Donor Mode & Badge Privacy:', 'Anonymous Donor Mode at Privacy ng Badge:', 'Anonymous Donor Mode ug Privacy sa Badge:'],
  ['Privacy-Preserving On-Chain Ledger:', 'Pribadong Talaan sa Blockchain:', 'Pribadong Talaan sa Blockchain:'],
  ['Right to be Informed', 'Karapatang Malaman', 'Katungod nga Masayod'],
  ['Right of Access & Portability', 'Karapatang Ma-access at Mai-export', 'Katungod sa Pag-access ug Pag-export'],
  ['Right to Rectification', 'Karapatang Magtama ng Datos', 'Katungod sa Pagtarong sa Datos'],
  ['Right to Erasure (30-Day Grace Period)', 'Karapatang Magbura (30-Araw na Palugit)', 'Katungod sa Pagpapas (30-Adlaw nga Lugway)'],
  ['BBDRTS Governance & Data Privacy Desk', 'Tanggapan ng Pamamahala at Privacy ng BBDRTS', 'Buhatan sa Pagdumala ug Privacy sa BBDRTS'],
  ['Official Email', 'Opisyal na Email', 'Opisyal nga Email'],
  ['Institution', 'Institusyon', 'Institusyon'],
  ['SEC & DSWD Institutional Vetting', 'Pagsusuri ng Rehistro sa SEC at DSWD', 'Pagsusi sa Rehistro sa SEC ug DSWD'],
  ['GIS Hazard Context & Ground Evidence', 'Live na Mapa ng Sakuna at Patunay sa Lugar', 'Live nga Mapa sa Katalagman ug Pruweba sa Dapit'],
  ['AI Vision OCR & Duplicate Reference Inspection', 'AI Vision OCR at Pagsuri ng Dobleng Reference', 'AI Vision OCR ug Pagsusi sa Dobleng Reference'],
  ['Gasless On-Chain Proof & NGO Trust Scoring', 'Libreng Patunay sa Blockchain at NGO Trust Score', 'Libreng Pruweba sa Blockchain ug NGO Trust Score'],
  ['Immediate Campaign Deactivation & Account Suspension:', 'Agarang Pagsasara ng Kampanya at Suspensyon ng Account:', 'Diha-dihang Pagsira sa Kampanya ug Suspensyon sa Account:'],
  ['Public Audit Flagging & Dispute Adjudication:', 'Pagmamarka sa Audit at Paglutas ng Disputa:', 'Pagmarka sa Audit ug Pagsulbad sa Disputa:'],
  ['Law Enforcement & Regulatory Referral:', 'Pagsasangguni sa mga Awtoridad:', 'Pagpasa sa mga Awtoridad:'],
  ['BBDRTS Aid Integrity & Reporting Desk', 'Tanggapan ng Integridad ng Tulong ng BBDRTS', 'Buhatan sa Integridad sa Tabang sa BBDRTS'],
  ['In-Platform Action', 'Aksyon sa Plataporma', 'Aksyon sa Plataporma'],
  ['Confidential Email', 'Kumpidensyal na Email', 'Kompidensyal nga Email'],
  ['National Emergency', 'Pambansang Emerhensya', 'Nasudnong Emerhensya'],
  ['Data Privacy Act of 2012 (Republic Act No. 10173)', 'Data Privacy Act of 2012 (Republic Act No. 10173)', 'Data Privacy Act of 2012 (Republic Act No. 10173)'],
  ['National Privacy Commission (NPC) Implementing Rules & Regulations', 'Mga Panuntunan ng National Privacy Commission (NPC)', 'Mga Lagda sa National Privacy Commission (NPC)'],
  ['We collect only the data strictly required to authenticate accounts, verify donations, and vet accredited organizations:', 'Kinokolekta lamang namin ang datos na kailangan sa pag-verify ng account, donasyon, at mga akreditadong organisasyon:', 'Gikolekta lamang namo ang datos nga gikinahanglan sa pag-verify sa account, donasyon, ug mga akreditadong organisasyon:'],
  ['We process personal data under the legal bases recognized by the Data Privacy Act of 2012:', 'Pinoproseso namin ang personal na datos sa ilalim ng mga legal na batayan ng Data Privacy Act of 2012:', 'Giproseso namo ang personal nga datos ubos sa legal nga mga basehan sa Data Privacy Act of 2012:'],
  ['BBDRTS implements layered technical safeguards alongside user-controlled privacy settings:', 'Nagpapatupad ang BBDRTS ng mga patong na seguridad kasama ang mga kontrol sa privacy ng user:', 'Nagpatuman ang BBDRTS og mga lakang sa seguridad uban sa mga kontrol sa privacy sa user:'],
  ['Registered users can exercise their statutory rights directly through Account Settings or by contacting our platform team:', 'Maaaring gamitin ng mga rehistradong user ang kanilang mga karapatan sa Account Settings o sa pakikipag-ugnayan sa aming team:', 'Mahimong gamiton sa mga rehistradong user ang ilang mga katungod pinaagi sa Account Settings o pagkontak sa among team:'],
  ['For privacy inquiries, data correction requests, or concerns under RA 10173, contact the BBDRTS platform governance team:', 'Para sa mga tanong sa privacy o hiling sa pagwawasto ng datos sa ilalim ng RA 10173, makipag-ugnayan sa aming team:', 'Alang sa mga pangutana sa privacy o hangyo sa pagtarong sa datos ubos sa RA 10173, kontaka ang among team:'],
  ['Any organization, representative, or user found fabricating receipts, misrepresenting disaster operations, or misappropriating relief contributions faces decisive platform sanctions:', 'Ang sinumang organisasyon, kinatawan, o user na mahuling nagpeke ng resibo o nanloko sa donasyon ay haharap sa mahigpit na parusa:', 'Bisan kinsang organisasyon, representante, o user nga masakpang namalsipikar og resibo o nanglimbong sa donasyon mag-atubang og hugot nga silot:'],
  ['If you notice a receipt discrepancy, uncredited transfer, missing disbursement proof, or suspected fraudulent campaign, file a formal Donation Dispute directly from your receipt or contact our Aid Integrity Desk:', 'Kung may mapansing pagkakaiba sa resibo, hindi na-credit na bayad, o kahina-hinalang kampanya, maghain ng Donation Dispute mula sa iyong resibo o makipag-ugnayan sa aming Aid Integrity Desk:', 'Kung adunay makita nga kalainan sa resibo, wala ma-credit nga bayad, o kadudahan nga kampanya, pag-file og Donation Dispute gikan sa imong resibo o kontaka ang among Aid Integrity Desk:'],
  ['File a Donation Dispute directly from any receipt in My Donations', 'Maghain ng Donation Dispute mula sa anumang resibo sa Aking mga Donasyon', 'Pag-file og Donation Dispute gikan sa bisan unsang resibo sa Akong mga Donasyon'],

  // =========================================================================
  // 3. GOVERNANCE MODAL (GovernanceModal.jsx)
  // =========================================================================
  ['BBDRTS Governance', 'Pamamahala ng BBDRTS', 'Pagdumala sa BBDRTS'],
  ['Transparency Standards', 'Mga Pamantayan ng Transparency', 'Mga Sumbanan sa Transparency'],
  ['Platform Charter', 'Karta ng Plataporma', 'Karta sa Plataporma'],
  ['NGO Accreditation', 'Akreditasyon ng NGO', 'Akreditasyon sa NGO'],
  ['Fund Allocation', 'Alokasyon ng Pondo', 'Alokasyon sa Pondo'],
  ['Security & Audit', 'Seguridad at Audit', 'Seguridad ug Audit'],
  ['Institutional Origin', 'Pinagmulang Institusyon', 'Gigikanan nga Institusyon'],
  ['Policy Sections', 'Mga Seksyon ng Patakaran', 'Mga Seksyon sa Palisiya'],
  ['Standard Baseline', 'Pangunahing Pamantayan', 'Nag-unang Sumbanan'],
  ['Platform Fee', 'Bayad sa Plataporma', 'Bayad sa Plataporma'],
  ['0% Commission', '0% Komisyon', '0% Komisyon'],
  ['Accepted Aid', 'Tinatanggap na Tulong', 'Gidawat nga Tabang'],
  ['PHP Monetary Only', 'Salaping PHP Lamang', 'Kwartang PHP Lamang'],
  ['Audit Network', 'Network ng Audit', 'Network sa Audit'],
  ['Legal Alignment', 'Legal na Pagsunod', 'Legal nga Pagsunod'],
  ['Operational Mandate', 'Mandato sa Operasyon', 'Mandato sa Operasyon'],
  ['Humanitarian Transparency Charter', 'Karta ng Transparency sa Pagtulong', 'Karta sa Transparency sa Pagtabang'],
  ['RA 10121 Vetting Protocol', 'Protokol ng Pagsusuri (RA 10121)', 'Protokol sa Pagsusi (RA 10121)'],
  ['NGO Accreditation & Vetting Standards', 'Mga Pamantayan sa Akreditasyon ng NGO', 'Mga Sumbanan sa Akreditasyon sa NGO'],
  ['Budget & Disbursement Rules', 'Mga Patakaran sa Badyet at Pamamahagi', 'Mga Lagda sa Badyet ug Pagpanghatag'],
  ['Fund Allocation & Goal Policies', 'Patakaran sa Alokasyon ng Pondo at Target', 'Palisiya sa Alokasyon sa Pondo ug Target'],
  ['Cryptographic Verification', 'Kriptograpikong Beripikasyon', 'Kriptograpikong Beripikasyon'],
  ['Security Architecture & On-Chain Audit', 'Arkitektura ng Seguridad at Audit sa Blockchain', 'Arkitektura sa Seguridad ug Audit sa Blockchain'],
  ['Capstone Research Attribution', 'Pagkilala sa Pananaliksik ng Capstone', 'Pag-ila sa Panukiduki sa Capstone'],
  ['Institutional & Academic Attribution', 'Pagkilala sa Institusyon at Akademya', 'Pag-ila sa Institusyon ug Akademya'],
  ['Monetary Relief Exclusivity:', 'Tulong Pinansyal Lamang:', 'Tabang Pinansyal Lamang:'],
  ['Role-Based Governance & Separation of Duties', 'Pamamahalang Nakabatay sa Tungkulin', 'Pagdumala Base sa Katungdanan'],
  ['Verified Donors', 'Mga Beripikadong Donor', 'Mga Beripikadong Donor'],
  ['Accredited NGOs', 'Mga Akreditadong NGO', 'Mga Akreditadong NGO'],
  ['Platform Administrators', 'Mga Administrador ng Plataporma', 'Mga Administrador sa Plataporma'],
  ['Securities and Exchange Commission (SEC) Registration', 'Rehistro sa Securities and Exchange Commission (SEC)', 'Rehistro sa Securities and Exchange Commission (SEC)'],
  ['DSWD Accreditation & Authority to Solicit', 'Akreditasyon sa DSWD at Pahintulot sa Paglikom', 'Akreditasyon sa DSWD ug Pagtugot sa Pagpangayo'],
  ['Verified Authorized Signatory & Official Payout Accounts', 'Beripikadong Kinatawan at Opisyal na Payout Account', 'Beripikadong Representante ug Opisyal nga Payout Account'],
  ['Ongoing Field Disbursement Proof & Public Trust Score', 'Patuloy na Patunay ng Pamamahagi at Public Trust Score', 'Padayon nga Pruweba sa Pagpanghatag ug Public Trust Score'],
  ['Goal Completion & Auto-Close Policy', 'Patakaran sa Pagkumpleto ng Target at Auto-Close', 'Palisiya sa Pagkumpleto sa Target ug Auto-Close'],
  ['Partial Target Priority Guidance', 'Gabay sa Prayoridad kapag Hindi Naabot ang Target', 'Giya sa Prayoridad kon Dili Maabot ang Target'],
  ['Distribution Phase & Public Reconciliation', 'Yugto ng Pamamahagi at Pampublikong Pagsusuri', 'Yugto sa Pagpanghatag ug Publikong Pagsusi'],
  ['Transparent Budget Breakdown:', 'Malinaw na Badyet:', 'Klaro nga Badyet:'],
  ['Open Disbursement Proofs:', 'Bukas na Patunay ng Pamamahagi:', 'Abierto nga Pruweba sa Pagpanghatag:'],
  ['Dispute Accountability:', 'Pananagutan sa Disputa:', 'Tulubagon sa Disputa:'],
  ['Xendit QR Ph & Direct NGO Routing', 'Xendit QR Ph at Direktang Pagpapadala sa NGO', 'Xendit QR Ph ug Direktang Pagpadala sa NGO'],
  ['Account & Session Security', 'Seguridad ng Account at Session', 'Seguridad sa Account ug Session'],
  ['Active Audit Smart Contract · Ethereum Sepolia', 'Aktibong Audit Smart Contract · Ethereum Sepolia', 'Aktibong Audit Smart Contract · Ethereum Sepolia'],
  ['Official Governance & Research Contact:', 'Opisyal na Kontak ng Pamamahala at Pananaliksik:', 'Opisyal nga Kontak sa Pagdumala ug Panukiduki:'],
  ['Read Full Legal Disclosures & Privacy Policy', 'Basahin ang Buong Legal na Pahayag at Patakaran sa Privacy', 'Basaha ang Tibuok Legal nga Pahibalo ug Palisiya sa Privacy'],
  ['Close platform policies modal', 'Isara ang modal ng patakaran', 'Sirhi ang modal sa palisiya'],
  [
    'Core operating principles, PHP monetary-only scope, and strict role separation governing every participant on BBDRTS.',
    'Mga pangunahing prinsipyo ng operasyon, saklaw ng tulong pinansyal sa PHP, at malinaw na paghihiwalay ng tungkulin sa BBDRTS.',
    'Mga panguna nga prinsipyo sa operasyon, sakop sa tabang pinansyal nga PHP, ug klaro nga pagbulag sa katungdanan sa BBDRTS.'
  ],
  [
    'Four-stage institutional screening every non-profit must complete before publishing disaster relief campaigns.',
    'Apat na yugtong pagsusuri na kailangang ipasa ng bawat organisasyon bago maglunsad ng kampanya ng tulong.',
    'Upat ka hugna nga pagsusi nga kinahanglang ipasar sa matag organisasyon sa dili pa maglunsad og kampanya sa tabang.'
  ],
  [
    'How campaign budgets, funding targets, partial-target drives, and post-campaign field disbursements are governed.',
    'Paano pinamamahalaan ang badyet ng kampanya, mga target na pondo, at pamamahagi ng tulong sa komunidad.',
    'Giunsa pagdumala ang badyet sa kampanya, mga target nga pondo, ug pagpanghatag sa tabang sa komunidad.'
  ],
  [
    'Gasless Ethereum Sepolia notarization, AI Vision OCR receipt checks, and verified smart contract credentials.',
    'Libreng pag-notaryo sa Ethereum Sepolia, pagsusuri ng resibo gamit ang AI Vision OCR, at beripikadong detalye ng smart contract.',
    'Libreng pag-notaryo sa Ethereum Sepolia, pagsusi sa resibo gamit ang AI Vision OCR, ug beripikadong detalye sa smart contract.'
  ],
  [
    'Academic research foundation behind the Blockchain-Based Donation & Relief Transparency System.',
    'Akademikong pananaliksik sa likod ng Blockchain-Based Donation & Relief Transparency System.',
    'Akademikong panukiduki luyo sa Blockchain-Based Donation & Relief Transparency System.'
  ],

  // =========================================================================
  // 4. SMART CONTRACT MODAL (SmartContractModal.jsx)
  // =========================================================================
  ['BBDRTS On-Chain', 'BBDRTS sa Blockchain', 'BBDRTS sa Blockchain'],
  ['Smart Contract Verification', 'Beripikasyon ng Smart Contract', 'Beripikasyon sa Smart Contract'],
  ['Smart Contract Specifications', 'Mga Detalye ng Smart Contract', 'Mga Detalye sa Smart Contract'],
  [
    'Cryptographic audit parameters and gasless Ethereum Sepolia relayer verification details.',
    'Mga kriptograpikong detalye ng audit at libreng beripikasyon sa Ethereum Sepolia relayer.',
    'Mga kriptograpikong detalye sa audit ug libreng beripikasyon sa Ethereum Sepolia relayer.'
  ],
  ['Contract Source', 'Pinagmulang Kontrata', 'Tinubdan sa Kontrata'],
  ['Network & Chain ID', 'Network at Chain ID', 'Network ug Chain ID'],
  ['Compiler & License', 'Compiler at Lisensya', 'Compiler ug Lisensya'],
  ['Deployed Contract Address', 'Address ng Smart Contract', 'Address sa Smart Contract'],
  ['Institutional Blockchain Guarantees', 'Mga Garantiya ng Blockchain', 'Mga Garantiya sa Blockchain'],
  ['0% BBDRTS Commission & Gasless Notarization', '0% Komisyon sa BBDRTS at Libreng Notarisasyon', '0% Komisyon sa BBDRTS ug Libreng Notarisasyon'],
  [
    'BBDRTS charges 0% platform commission and sponsors all Ethereum Sepolia gas fees through the platform relayer. Standard third-party processing fees from Xendit (Instant QR Ph) or your bank/e-wallet may apply.',
    'Walang 0% komisyon ang BBDRTS at sinasagot ng plataporma ang lahat ng gas fee sa Ethereum Sepolia. Maaaring may karaniwang bayad sa proseso ang Xendit (Instant QR Ph) o ang iyong bangko/e-wallet.',
    'Walay 0% komisyon ang BBDRTS ug gisal-ot sa plataporma ang tanang gas fee sa Ethereum Sepolia. Mahimong adunay kasagarang bayad sa proseso ang Xendit (Instant QR Ph) o ang imong bangko/e-wallet.'
  ],
  ['Immutable Event Logs', 'Hindi Mababagong Talaan ng Kaganapan', 'Dili Mausab nga Talaan sa Panghitabo'],
  [
    'Every verified PHP donation and NGO disbursement proof emits permanent, indexed EVM audit logs on Sepolia—preventing silent retroactive modification or deletion.',
    'Bawat beripikadong donasyon sa PHP at patunay ng pamamahagi ng NGO ay gumagawa ng permanenteng tala sa Sepolia—kaya hindi ito maaaring baguhin o burahin nang palihim.',
    'Matag beripikadong donasyon nga PHP ug pruweba sa pagpanghatag sa NGO naghimo og permanenteng rekord sa Sepolia—aron dili kini mausab o mapapas sa tago.'
  ],
  ['Open Public Auditability', 'Bukas na Pampublikong Pagsusuri', 'Abierto nga Publikong Pagsusi'],
  [
    'Donors, disaster response agencies, and independent auditors can verify notarized transaction hashes directly on Sepolia Etherscan without platform permission or a crypto wallet.',
    'Maaaring suriin ng mga donor, ahensya ng sakuna, at independiyenteng auditor ang mga transaction hash nang direkta sa Sepolia Etherscan kahit walang crypto wallet.',
    'Mahimong susihon sa mga donor, ahensya sa katalagman, ug independenteng auditor ang mga transaction hash direkta sa Sepolia Etherscan bisan walay crypto wallet.'
  ],
  ['Inspect on Sepolia Etherscan', 'Suriin sa Sepolia Etherscan', 'Susiha sa Sepolia Etherscan'],
  ['Smart contract address copied to clipboard!', 'Nakopya na ang address ng smart contract!', 'Nakopya na ang address sa smart contract!'],
  ['Close smart contract verification modal', 'Isara ang modal ng smart contract', 'Sirhi ang modal sa smart contract'],

  // =========================================================================
  // 5. FOOTER & SHARED LINKS
  // =========================================================================
  ['Receipt & Ledger Verification', 'Beripikasyon ng Resibo at Talaan', 'Beripikasyon sa Resibo ug Talaan'],
  ['Fund Allocation Policy', 'Patakaran sa Alokasyon ng Pondo', 'Palisiya sa Alokasyon sa Pondo'],
  ['NGO Vetting Standards', 'Mga Pamantayan sa Pagsusuri ng NGO', 'Mga Sumbanan sa Pagsusi sa NGO'],
  ['Press Esc to close', 'Pindutin ang Esc upang isara', 'Pindota ang Esc aron isira'],
  ['Close (Esc)', 'Isara (Esc)', 'Sirhi (Esc)'],

  // =========================================================================
  // 6. FULL BODY PROSE & TABLE CELLS (TermsPolicyModal & GovernanceModal)
  // =========================================================================
  ['Welcome to the', 'Maligayang pagdating sa', 'Maayong pag-abot sa'],
  [
    '. By accessing this application, creating a donor or institutional account, contributing Philippine Peso (PHP) relief funds via supported digital payment rails (Xendit QR Ph, GCash, Maya, Cards, and Bank Transfer), or publishing disaster relief campaigns, you agree to be bound by this Agreement under the laws of the Republic of the Philippines.',
    '. Sa paggamit ng aplikasyong ito, paggawa ng account, pagbibigay ng donasyong PHP sa pamamagitan ng mga digital payment channel (Xendit QR Ph, GCash, Maya, Card, at Bank Transfer), o paglulunsad ng kampanya ng tulong, sumasang-ayon ka sa Kasunduang ito sa ilalim ng batas ng Republika ng Pilipinas.',
    '. Pinaagi sa paggamit niining aplikasyon, paghimo og account, pagdonar og PHP pinaagi sa mga digital payment rail (Xendit QR Ph, GCash, Maya, Card, ug Bank Transfer), o paglunsad og kampanya sa tabang, miuyon ka niining Kasabotan ubos sa balaod sa Republika sa Pilipinas.'
  ],
  [
    'If you register on behalf of a Non-Governmental Organization (NGO), Foundation, or Humanitarian Unit, you represent and warrant that your organization is duly constituted under',
    'Kung nagrerehistro ka para sa isang Non-Governmental Organization (NGO), Foundation, o Humanitarian Unit, pinatutunayan mo na ang iyong organisasyon ay legal na nakarehistro sa ilalim ng',
    'Kon nagparehistro ka alang sa usa ka Non-Governmental Organization (NGO), Foundation, o Humanitarian Unit, gipamatud-an nimo nga legal nga narehistro ang imong organisasyon ubos sa'
  ],
  [
    'and that you hold authorized signatory capacity to submit accreditation documents and operate relief campaigns on its behalf.',
    'at ikaw ay may pahintulot na magsumite ng mga dokumento ng akreditasyon at magpatakbo ng mga kampanya ng tulong para dito.',
    'ug ikaw adunay awtoridad sa pagsumiter sa mga dokumento sa akreditasyon ug pagpadagan sa mga kampanya sa tabang alang niini.'
  ],
  [
    'BBDRTS exclusively facilitates Philippine Peso (PHP) monetary contributions directed toward emergency food, potable water, shelter, medical aid, and community recovery as published in each campaign allocation breakdown. Physical in-kind collections are not coordinated through the platform.',
    'Tanging donasyong salapi sa Philippine Peso (PHP) lamang ang pinoproseso ng BBDRTS para sa pagkain, malinis na tubig, kanlungan, tulong medikal, at pagbangon ng komunidad. Hindi saklaw ng plataporma ang koleksyon ng mga pisikal na bagay.',
    'Kwartang Philippine Peso (PHP) lamang ang gidawat sa BBDRTS alang sa pagkaon, limpyong tubig, kapasilongan, tabang medikal, ug pagbangon sa komunidad. Dili apil sa plataporma ang pisikal nga mga butang.'
  ],
  [
    '100% of verified campaign contributions received by an accredited NGO must be utilized strictly for the declared disaster relief purpose and beneficiary communities.',
    '100% ng mga beripikadong donasyon na natanggap ng akreditadong NGO ay dapat gamitin lamang para sa idineklarang layunin ng tulong sa sakuna at mga komunidad na benepisyaryo.',
    '100% sa mga beripikadong donasyon nga nadawat sa akreditadong NGO kinahanglang gamiton lamang alang sa gideklara nga katuyoan sa tabang ug mga benepisyaryong komunidad.'
  ],
  [
    'Accredited NGOs are required to submit field disbursement records—including expenditure summaries, beneficiary counts, receipts, and photographic evidence—which are publicly displayed and anchored onto Ethereum Sepolia.',
    'Kinakailangang magsumite ang mga akreditadong NGO ng tala ng pamamahagi—kabilang ang buod ng gastos, bilang ng natulungan, mga resibo, at larawan—na ipinapakita sa publiko at nino-notaryo sa Ethereum Sepolia.',
    'Kinahanglang mosumiter ang mga akreditadong NGO og rekord sa pagpanghatag—lakip ang sumada sa gasto, gidaghanon sa natabangan, mga resibo, ug hulagway—nga makita sa publiko ug gi-notaryo sa Ethereum Sepolia.'
  ],
  [
    'Disaster assistance must be delivered purely on humanitarian need without discrimination based on political affiliation, religion, ethnicity, or social status.',
    'Ang tulong sa sakuna ay dapat ibigay batay lamang sa pangangailangan nang walang kinikilingang politika, relihiyon, lahi, o katayuan sa buhay.',
    'Ang tabang sa katalagman kinahanglang ihatag base lamang sa panginahanglan nga walay gidapigan nga politika, relihiyon, kaliwat, o kahimtang sa kinabuhi.'
  ],
  [
    'BBDRTS operates as a non-custodial transparency, verification, and public audit registry. While BBDRTS conducts SEC/DSWD document review, AI Vision OCR receipt inspection, duplicate reference checks, and gasless Sepolia audit anchoring, physical disaster relief logistics and direct fiduciary handling of funds are performed by the accredited NGO.',
    'Gumagana ang BBDRTS bilang non-custodial na plataporma ng transparency, beripikasyon, at pampublikong audit. Habang sinusuri ng BBDRTS ang mga dokumento ng SEC/DSWD, AI Vision OCR ng resibo, at pag-notaryo sa Sepolia, ang aktwal na pamamahagi at paghawak ng pondo ay tungkulin ng akreditadong NGO.',
    'Nag-operate ang BBDRTS isip non-custodial nga sistema sa transparency, beripikasyon, ug publikong audit. Samtang gisusi sa BBDRTS ang dokumento sa SEC/DSWD, AI Vision OCR sa resibo, ug pag-notaryo sa Sepolia, ang aktuwal nga pagpanghatag ug pagdumala sa pondo iya sa akreditadong NGO.'
  ],
  [
    'BBDRTS shall not be held liable for delays or service interruptions caused by force majeure, severe tropical cyclones, regional power blackouts, third-party payment gateway downtime, or telecommunications disruptions during active calamities.',
    'Hindi mananagot ang BBDRTS sa mga pagkaantala o pagkawala ng serbisyo dulot ng matinding bagyo, kawalan ng kuryente, aberya sa third-party payment gateway, o pagputol ng komunikasyon sa panahon ng sakuna.',
    'Dili manubag ang BBDRTS sa mga kalangan o pagkaputol sa serbisyo tungod sa kusog nga bagyo, brownout, aberya sa third-party payment gateway, o pagkaputol sa komunikasyon panahon sa katalagman.'
  ],
  ['BBDRTS provides an integrated, auditable', 'Nagbibigay ang BBDRTS ng malinaw at masusuring', 'Naghatag ang BBDRTS og klaro ug masusi nga'],
  ['In-Platform Donation Dispute Resolution Workflow', 'Proseso ng Paglutas ng Disputa sa Donasyon', 'Proseso sa Pagsulbad sa Disputa sa Donasyon'],
  ['for uncredited transfers, receipt discrepancies, or suspected campaign irregularities:', 'para sa hindi na-credit na bayad, pagkakaiba sa resibo, o pinaghihinalaang iregularidad sa kampanya:', 'alang sa wala ma-credit nga bayad, kalainan sa resibo, o gidudahang iregularidad sa kampanya:'],
  ['Donors may submit a formal dispute directly from their receipt or donation record with supporting payment proof.', 'Maaaring magsumite ang donor ng pormal na disputa mula sa kanyang resibo kasama ang patunay ng bayad.', 'Mahimong mosumiter ang donor og pormal nga disputa gikan sa iyang resibo uban ang pruweba sa bayad.'],
  ['The receiving accredited NGO is notified in real time and required to submit reconciliation evidence or an official response.', 'Agad na aabisuhan ang akreditadong NGO at kailangang magsumite ng patunay o opisyal na tugon.', 'Diha-diha dayon pahibaloon ang akreditadong NGO ug kinahanglang mosumiter og pruweba o opisyal nga tubag.'],
  ['Platform administrators review all submitted evidence, issue a binding platform resolution, and record the outcome on the audit log.', 'Sinusuri ng mga administrador ang lahat ng ebidensya, naglalabas ng pinal na desisyon sa plataporma, at itinatala ito sa audit log.', 'Gisusi sa mga administrador ang tanang ebidensya, nagpagawas og pinal nga desisyon sa plataporma, ug gitipigan kini sa audit log.'],
  ['Unresolved legal controversies beyond platform governance remain subject to applicable laws and courts of the Republic of the Philippines.', 'Ang mga hindi nalutas na legal na usapin ay sasailalim sa mga batas at hukuman ng Republika ng Pilipinas.', 'Ang mga wala masulbad nga legal nga kaso magpailalom sa mga balaod ug korte sa Republika sa Pilipinas.'],
  ['BBDRTS uses an Ethereum smart contract deployed on the', 'Gumagamit ang BBDRTS ng Ethereum smart contract sa', 'Naggamit ang BBDRTS og Ethereum smart contract sa'],
  ['strictly as a', 'bilang isang', 'isip usa ka'],
  ['public, tamper-evident transparency and audit ledger', 'pampubliko at hindi mababagong talaan ng transparency at audit', 'publiko ug dili mausab nga talaan sa transparency ug audit'],
  ['. All contributions are made in Philippine Pesos (PHP)—donors and NGOs are never required to buy cryptocurrency, hold private keys, or install browser wallets.', '. Lahat ng donasyon ay nasa Philippine Pesos (PHP)—hindi kailangang bumili ng cryptocurrency o gumamit ng crypto wallet ang mga donor at NGO.', '. Ang tanang donasyon naa sa Philippine Pesos (PHP)—dili kinahanglan mopalit og cryptocurrency o mogamit og crypto wallet ang mga donor ug NGO.'],
  [
    'The BBDRTS backend relayer automatically covers all Sepolia network gas fees and anchors verified PHP donation proofs and NGO field disbursement records on-chain for open public inspection.',
    'Awtomatikong sinasagot ng BBDRTS relayer ang lahat ng gas fee sa Sepolia at inilalagay sa blockchain ang mga beripikadong patunay ng donasyon at pamamahagi para masuri ng publiko.',
    'Awtomatikong gibayran sa BBDRTS relayer ang tanang gas fee sa Sepolia ug gibutang sa blockchain ang mga beripikadong pruweba sa donasyon ug pagpanghatag aron masusi sa publiko.'
  ],
  [
    'Once a verified PHP donation or NGO disbursement milestone is notarized onto the Ethereum Sepolia ledger, its transaction hash and cryptographic audit footprint are permanent and cannot be silently altered or erased by any administrator or organization.',
    'Kapag nailagay na sa Ethereum Sepolia ang isang beripikadong donasyon o pamamahagi ng NGO, permanente na ang transaction hash nito at hindi maaaring baguhin o burahin nang palihim.',
    'Kon mabutang na sa Ethereum Sepolia ang beripikadong donasyon o pagpanghatag sa NGO, permanente na ang transaction hash niini ug dili na mausab o mapapas sa tago.'
  ],
  [
    'To keep disaster giving accessible nationwide, BBDRTS supports Philippine Peso transfers across GCash, Maya, Bank Transfer, and Debit/Credit Cards through two verified flows:',
    'Upang maging madali ang pagtulong sa buong bansa, sinusuportahan ng BBDRTS ang bayad sa PHP gamit ang GCash, Maya, Bank Transfer, at Card sa dalawang beripikadong paraan:',
    'Aron sayon ang pagtabang sa tibuok nasud, gisuportahan sa BBDRTS ang bayad nga PHP pinaagi sa GCash, Maya, Bank Transfer, ug Card sa duha ka beripikadong paagi:'
  ],
  [
    'Automated payment confirmation settles via Xendit with 0% BBDRTS platform commission (standard third-party payment gateway processing fees may apply).',
    'Awtomatikong kumpirmasyon ng bayad sa pamamagitan ng Xendit na may 0% komisyon sa BBDRTS (maaaring may karaniwang bayad sa proseso ang payment gateway).',
    'Awtomatikong kumpirmasyon sa bayad pinaagi sa Xendit nga walay 0% komisyon sa BBDRTS (mahimong adunay kasagarang bayad sa proseso ang payment gateway).'
  ],
  [
    'Donors may transfer directly to an accredited NGO’s official GCash, Maya, or Bank QR account and upload their receipt. Our automated AI Vision OCR extracts key receipt fields and checks for duplicate reference numbers prior to NGO confirmation and on-chain notarization.',
    'Maaaring magpadala nang direkta sa opisyal na GCash, Maya, o Bank QR ng akreditadong NGO at mag-upload ng resibo. Sinusuri ng AI Vision OCR ang mga detalye at tinitingnan kung doble ang reference number bago kumpirmahin ng NGO at i-notaryo sa blockchain.',
    'Mahimong mopadala direkta sa opisyal nga GCash, Maya, o Bank QR sa akreditadong NGO ug mag-upload og resibo. Gisusi sa AI Vision OCR ang mga detalye ug tan-awon kon doble ang reference number sa dili pa kumpirmahon sa NGO ug i-notaryo sa blockchain.'
  ],
  [
    'Every confirmed donation and NGO field disbursement receives a verifiable Sepolia transaction hash accessible directly on Etherscan.',
    'Bawat nakumpirmang donasyon at pamamahagi ng NGO ay may beripikadong Sepolia transaction hash na makikita nang direkta sa Etherscan.',
    'Matag nakumpirmang donasyon ug pagpanghatag sa NGO adunay beripikadong Sepolia transaction hash nga makita direkta sa Etherscan.'
  ],
  ['Upload fabricated, recycled, or edited disaster aftermath photos or disbursement proof images.', 'Mag-upload ng peke, inulit, o inedit na larawan ng sakuna o patunay ng pamamahagi.', 'Mag-upload og peke, giusab, o gi-edit nga hulagway sa katalagman o pruweba sa pagpanghatag.'],
  ['Submit counterfeit, altered, or previously used GCash, Maya, or bank transfer receipts to claim duplicate credits.', 'Magsumite ng peke, binago, o nagamit nang resibo ng GCash, Maya, o bangko upang makakuha ng dobleng credit.', 'Mosumiter og peke, giusab, o nagamit na nga resibo sa GCash, Maya, o bangko aron makakuha og dobleng credit.'],
  ['Misrepresent SEC registration, DSWD accreditation, authorized signatory identity, or official NGO payout accounts.', 'Magsinungaling tungkol sa rehistro sa SEC, akreditasyon sa DSWD, kinatawan, o opisyal na payout account ng NGO.', 'Mamalsipikar sa rehistro sa SEC, akreditasyon sa DSWD, representante, o opisyal nga payout account sa NGO.'],
  ['Use BBDRTS for money laundering, structured deposits, or illicit financing prohibited under the Philippine Anti-Money Laundering Act (RA 9160).', 'Gamitin ang BBDRTS sa money laundering o ilegal na transaksyon na ipinagbabawal sa Anti-Money Laundering Act (RA 9160).', 'Gamiton ang BBDRTS sa money laundering o ilegal nga transaksyon nga gidili ubos sa Anti-Money Laundering Act (RA 9160).'],
  ['Attempt unauthorized access, credential stuffing, API abuse, automated scraping of user records, or injection of malicious payloads into uploads.', 'Subukang pumasok nang walang pahintulot, mang-abuso ng API, mangolekta ng datos ng user, o mag-upload ng malisyosong file.', 'Mosulay og walay pagtugot nga pagsulod, pag-abuso sa API, pagkuha sa datos sa user, o pag-upload og malisyosong file.'],
  [
    'BBDRTS aims for continuous availability during disaster emergencies and provides advance notice for scheduled platform maintenance windows. In the event of temporary backend downtime, all previously notarized donation and disbursement proofs remain independently verifiable on the public Ethereum Sepolia explorer.',
    'Layunin ng BBDRTS ang tuloy-tuloy na serbisyo sa panahon ng sakuna at nagbibigay ng paunang abiso para sa nakatakdang maintenance. Kahit pansamantalang bumaba ang server, ang lahat ng na-notaryong patunay ay maaari pa ring suriin sa Sepolia Etherscan.',
    'Tumong sa BBDRTS ang padayon nga serbisyo panahon sa katalagman ug naghatag og abiso daan alang sa nakatakdang maintenance. Bisan og temporaryong mohunong ang server, ang tanang na-notaryo nga pruweba masusi gihapon sa Sepolia Etherscan.'
  ],
  ['Clear disclosure of what personal data is collected, how receipts are verified, and what appears on public audit feeds.', 'Malinaw na paglalahad ng kinokolektang datos, paano sinusuri ang resibo, at ano ang makikita sa pampublikong talaan.', 'Klaro nga pagpahibalo sa gikolektang datos, giunsa pagsusi ang resibo, ug unsa ang makita sa publikong talaan.'],
  ['Download a structured JSON export of your profile, donations, and activity history anytime from Account Settings.', 'Mag-download ng JSON copy ng iyong profile, mga donasyon, at aktibidad anumang oras sa Account Settings.', 'Pag-download og JSON copy sa imong profile, mga donasyon, ug kalihokan bisan kanus-a sa Account Settings.'],
  ['Update your display name, bio, location, avatar, social links, and privacy preferences directly in your account.', 'I-update ang iyong pangalan, bio, lokasyon, avatar, social links, at privacy settings direkta sa iyong account.', 'I-update ang imong ngalan, bio, lokasyon, avatar, social links, ug privacy settings direkta sa imong account.'],
  ['Schedule account deletion with a 30-day cancellation grace period; immutable on-chain audit hashes remain anonymized for public integrity.', 'Magtakda ng pagbura ng account na may 30-araw na palugit upang makansela; mananatiling naka-anonymize ang mga audit hash sa blockchain.', 'Pagtakda og pagpapas sa account nga may 30 ka adlaw nga lugway aron makansela; magpabiling anonymous ang mga audit hash sa blockchain.'],
  ['Organizations undergo administrator review of SEC Non-Profit Registration, DSWD accreditation records, authorized signatory details, and verified official payout accounts before publishing campaigns.', 'Sumasailalim ang mga organisasyon sa pagsusuri ng administrador sa rehistro sa SEC, akreditasyon sa DSWD, kinatawan, at opisyal na payout account bago makapaglunsad ng kampanya.', 'Mopailalom ang mga organisasyon sa pagsusi sa administrador sa rehistro sa SEC, akreditasyon sa DSWD, representante, ug opisyal nga payout account sa dili pa makalunsad og kampanya.'],
  ['Campaigns are mapped using Philippine PSGC location data alongside live USGS Earthquake, NASA EONET, and Open-Meteo weather/radar telemetry, backed by NGO-submitted disaster aftermath and field delivery photos.', 'Naka-mapa ang mga kampanya gamit ang PSGC location data kasama ang live na datos mula sa USGS, NASA EONET, at Open-Meteo, at sinusuportahan ng mga larawan mula sa NGO.', 'Gi-mapa ang mga kampanya gamit ang PSGC location data uban sa live nga datos gikan sa USGS, NASA EONET, ug Open-Meteo, ug gisuportahan sa mga hulagway gikan sa NGO.'],
  ['Uploaded GCash, Maya, and bank payment slips are scanned by automated Vision OCR and checked against recorded reference numbers to flag forged, mismatched, or recycled receipts.', 'Sinusuri ng automated Vision OCR ang mga in-upload na resibo ng GCash, Maya, at bangko at ikinukumpara ang reference number upang matukoy ang peke o inulit na resibo.', 'Gisusi sa automated Vision OCR ang mga gi-upload nga resibo sa GCash, Maya, ug bangko ug gitandi ang reference number aron mailhan ang peke o giusab nga resibo.'],
  ['Confirmed donations and documented NGO field disbursements are notarized gaslessly on Ethereum Sepolia and reflected in each organization’s public Trust Score and audit trail.', 'Ang mga nakumpirmang donasyon at pamamahagi ng NGO ay libre at awtomatikong nino-notaryo sa Ethereum Sepolia at makikita sa pampublikong Trust Score ng organisasyon.', 'Ang mga nakumpirmang donasyon ug pagpanghatag sa NGO libre ug awtomatikong gi-notaryo sa Ethereum Sepolia ug makita sa publikong Trust Score sa organisasyon.'],
  ['Administrators immediately halt affected campaigns, revoke NGO accreditation status, and suspend offending accounts across the platform.', 'Agad na ihihinto ng mga administrador ang apektadong kampanya, babawiin ang akreditasyon ng NGO, at sususpindihin ang lumabag na account.', 'Diha-diha dayon ihunong sa mga administrador ang apektadong kampanya, bawion ang akreditasyon sa NGO, ug suspindihon ang nakalapas nga account.'],
  ['Disputed transactions and governance actions are preserved in the platform audit trail so affected donors and oversight bodies have a complete evidentiary record.', 'Pinananatili sa audit trail ang mga pinagtatalunang transaksyon at aksyon upang may kumpletong ebidensya ang mga donor at tagapangasiwa.', 'Gitipigan sa audit trail ang mga gidiskusyonang transaksyon ug aksyon aron adunay kompletong ebidensya ang mga donor ug tigdumala.'],
  ['Documented fraud evidence may be referred to the Philippine National Police Anti-Cybercrime Group (PNP-ACG), the National Bureau of Investigation (NBI) Cybercrime Division, SEC, or DSWD for investigation under RA 10175 (Cybercrime Prevention Act) and Article 315 of the Revised Penal Code (Estafa).', 'Ang dokumentadong ebidensya ng pandaraya ay maaaring isumbong sa PNP-ACG, NBI Cybercrime Division, SEC, o DSWD sa ilalim ng RA 10175 at Artikulo 315 ng Revised Penal Code (Estafa).', 'Ang dokumentadong ebidensya sa panglimbong mahimong ipasa sa PNP-ACG, NBI Cybercrime Division, SEC, o DSWD alang sa imbestigasyon ubos sa RA 10175 ug Artikulo 315 sa Revised Penal Code (Estafa).'],

  // GovernanceModal body cards
  [
    'BBDRTS exclusively processes Philippine Peso (PHP) monetary relief donations across GCash, Maya, Bank/InstaPay, and Card channels. Physical in-kind goods collections are outside the scope of the platform.',
    'Tanging donasyong salapi sa Philippine Peso (PHP) lamang ang pinoproseso ng BBDRTS sa GCash, Maya, Bangko/InstaPay, at Card. Hindi saklaw ng plataporma ang koleksyon ng mga pisikal na bagay.',
    'Kwartang Philippine Peso (PHP) lamang ang giproseso sa BBDRTS pinaagi sa GCash, Maya, Bangko/InstaPay, ug Card. Dili sakop sa plataporma ang koleksyon sa pisikal nga mga butang.'
  ],
  [
    'Contribute PHP aid, inspect public campaign ledgers, receive verifiable digital & on-chain audit receipts, control privacy settings, and file formal donation disputes.',
    'Magbigay ng tulong sa PHP, suriin ang pampublikong talaan, tumanggap ng beripikadong resibo sa blockchain, kontrolin ang privacy, at maghain ng disputa.',
    'Modonar og tabang nga PHP, mosusi sa publikong talaan, modawat og beripikadong resibo sa blockchain, mokontrol sa privacy, ug mo-file og disputa.'
  ],
  [
    'Publish itemized disaster relief campaigns, verify direct QR transfers, execute ground aid distribution, and upload documented field disbursement proofs.',
    'Maglunsad ng kampanya ng tulong na may malinaw na badyet, mag-verify ng direktang QR transfer, mamahagi ng tulong, at mag-upload ng patunay ng pamamahagi.',
    'Maglunsad og kampanya sa tabang nga adunay klarong badyet, mo-verify sa direktang QR transfer, manghatag og tabang, ug mag-upload og pruweba sa pagpanghatag.'
  ],
  [
    'Review SEC/DSWD accreditation dossiers, adjudicate escalated donation disputes, oversee system audit logs, and manage emergency campaign suspensions or maintenance windows.',
    'Suriin ang mga dokumento ng SEC/DSWD, lutasin ang mga disputa sa donasyon, subaybayan ang mga audit log, at pamahalaan ang suspensyon ng kampanya o maintenance.',
    'Mosusi sa mga dokumento sa SEC/DSWD, mosulbad sa mga disputa sa donasyon, mobantay sa mga audit log, ug modumala sa suspensyon sa kampanya o maintenance.'
  ],
  [
    "Submission and administrator verification of the organization's SEC Registration Number and official SEC Certificate of Incorporation.",
    'Pagsusumite at pagsusuri ng administrador sa SEC Registration Number at opisyal na SEC Certificate of Incorporation ng organisasyon.',
    'Pagsumiter ug pagsusi sa administrador sa SEC Registration Number ug opisyal nga SEC Certificate of Incorporation sa organisasyon.'
  ],
  [
    'Cross-checking of Department of Social Welfare and Development (DSWD) accreditation records authorizing public humanitarian relief drives.',
    'Pagsusuri sa mga tala ng akreditasyon mula sa DSWD na nagpapahintulot sa pampublikong paglikom ng tulong.',
    'Pagsusi sa mga rekord sa akreditasyon gikan sa DSWD nga nagtugot sa publikong pagpangayo og tabang.'
  ],
  [
    'Identity verification of the authorized NGO representative and binding of official institutional GCash, Maya, and bank accounts used to receive campaign funds.',
    'Beripikasyon ng kinatawan ng NGO at pagtatali ng opisyal na GCash, Maya, at bank account na tatanggap ng pondo ng kampanya.',
    'Beripikasyon sa representante sa NGO ug pagtino sa opisyal nga GCash, Maya, ug bank account nga modawat sa pondo sa kampanya.'
  ],
  [
    "Continuous accountability through uploaded disbursement summaries, beneficiary reach counts, receipts, and field photos—directly tracked in each NGO's public Trust Score.",
    'Patuloy na pananagutan sa pamamagitan ng pag-upload ng buod ng pamamahagi, bilang ng natulungan, resibo, at larawan—na makikita sa public Trust Score ng bawat NGO.',
    'Padayon nga tulubagon pinaagi sa pag-upload sa sumada sa pagpanghatag, gidaghanon sa natabangan, resibo, ug hulagway—nga makita sa public Trust Score sa matag NGO.'
  ],
  [
    'Every relief campaign launched on BBDRTS includes an itemized fund allocation plan before going live. The following operational rules govern campaign targets, deadlines, and field reporting:',
    'Bawat kampanya sa BBDRTS ay may malinaw na plano ng badyet bago ilunsad. Ang mga sumusunod na patakaran ang gumagabay sa target, deadline, at pag-uulat:',
    'Matag kampanya sa BBDRTS adunay klaro nga plano sa badyet sa dili pa ilunsad. Ang mosunod nga mga lagda naggiya sa target, deadline, ug pagtaho:'
  ],
  [
    'NGOs may configure campaigns to automatically close upon reaching 100% of their PHP target. Where an emergency drive remains open to support expanding needs, all contributions beyond target remain fully logged on the public ledger and require corresponding field disbursement proof.',
    'Maaaring itakda ng NGO na awtomatikong magsara ang kampanya kapag naabot ang 100% ng target. Kung mananatiling bukas para sa dagdag na tulong, lahat ng sobrang donasyon ay nakatala pa rin sa pampublikong ledger at nangangailangan ng patunay ng pamamahagi.',
    'Mahimong itakda sa NGO nga awtomatikong mosira ang kampanya kon maabot ang 100% sa target. Kon magpabiling abli alang sa dugang tabang, ang tanang sobra nga donasyon nakatala gihapon sa publikong ledger ug nanginahanglan og pruweba sa pagpanghatag.'
  ],
  [
    'If a campaign reaches its fundraising deadline below 100% of its target, collected donations are never frozen or forfeited. NGOs deploy available funds by survival priority: Food & Clean Water first, followed by Medical Aid, Shelter, and Recovery.',
    'Kung dumating ang deadline nang hindi umabot sa 100% ang target, hindi kailanman hinaharang ang nalikom na pondo. Ipinamamahagi ito ng NGO ayon sa prayoridad: Pagkain at Malinis na Tubig muna, kasunod ang Tulong Medikal, Kanlungan, at Pagbangon.',
    'Kon moabot ang deadline nga wala makaabot sa 100% ang target, dili gayod mapugngan ang natigom nga pondo. Giapod-apod kini sa NGO sumala sa prayoridad: Pagkaon ug Limpyong Tubig una, sundan sa Tabang Medikal, Kapasilongan, ug Pagbangon.'
  ],
  [
    'BBDRTS combines familiar Philippine payment channels with cryptographic public verification on Ethereum Sepolia so any citizen, donor, or auditor can independently confirm relief records without needing a crypto wallet.',
    'Pinagsasama ng BBDRTS ang mga kilalang paraan ng bayad sa Pilipinas at pampublikong beripikasyon sa Ethereum Sepolia upang masuri ng sinuman ang mga tala ng tulong nang walang crypto wallet.',
    'Gihiusa sa BBDRTS ang pamilyar nga mga paagi sa bayad sa Pilipinas ug publikong beripikasyon sa Ethereum Sepolia aron masusi ni bisan kinsa ang rekord sa tabang nga walay crypto wallet.'
  ],
  [
    'Instant QR Ph donations settle via Xendit (standard third-party gateway fees apply) and Direct QR transfers route straight to verified NGO accounts with 0% BBDRTS commission.',
    'Ang mabilisang QR Ph ay pinoproseso ng Xendit (may karaniwang gateway fee) at ang Direct QR ay direkta sa beripikadong account ng NGO na may 0% komisyon sa BBDRTS.',
    'Ang dali nga QR Ph giproseso sa Xendit (adunay kasagarang gateway fee) ug ang Direct QR direkta sa beripikadong account sa NGO nga walay 0% komisyon sa BBDRTS.'
  ],
  [
    'Uploaded GCash, Maya, and bank receipts are scanned by automated Vision OCR and checked for duplicate reference numbers before NGO confirmation and on-chain notarization.',
    'Sinusuri ng Vision OCR ang mga in-upload na resibo ng GCash, Maya, at bangko at tinitiyak na walang dobleng reference number bago kumpirmahin ng NGO at i-notaryo sa blockchain.',
    'Gisusi sa Vision OCR ang mga gi-upload nga resibo sa GCash, Maya, ug bangko ug gisiguro nga walay dobleng reference number sa dili pa kumpirmahon sa NGO ug i-notaryo sa blockchain.'
  ],
  [
    'Protected with bcrypt password hashing, signed JWT sessions with active session/device revocation, TOTP Authenticator App 2FA with recovery codes, and Email OTP verification.',
    'Protektado gamit ang bcrypt password hashing, JWT session na may pagtanggal ng aktibong device, TOTP Authenticator App 2FA na may recovery code, at Email OTP.',
    'Gipanalipdan gamit ang bcrypt password hashing, JWT session nga adunay pagtangtang sa aktibong device, TOTP Authenticator App 2FA nga may recovery code, ug Email OTP.'
  ],
  [
    'This research demonstrates how gasless Ethereum Sepolia audit anchoring, Philippine PHP digital payment rails (Xendit QR Ph, GCash, Maya, and Bank transfers), AI Vision OCR receipt checks, and real-time GIS hazard mapping (USGS, NASA EONET, and Open-Meteo) work together to strengthen public trust and accountability during typhoons, earthquakes, volcanic unrest, and flooding.',
    'Ipinapakita ng pananaliksik na ito kung paano nagsasama-sama ang libreng pag-notaryo sa Ethereum Sepolia, mga digital payment rail sa Pilipinas (Xendit QR Ph, GCash, Maya, at Bank transfer), AI Vision OCR ng resibo, at live na mapa ng sakuna (USGS, NASA EONET, at Open-Meteo) upang palakasin ang tiwala at transparency sa panahon ng bagyo, lindol, pagsabog ng bulkan, at baha.',
    'Gipakita niining panukiduki kon giunsa paghiusa ang libreng pag-notaryo sa Ethereum Sepolia, mga digital payment rail sa Pilipinas (Xendit QR Ph, GCash, Maya, ug Bank transfer), AI Vision OCR sa resibo, ug live nga mapa sa katalagman (USGS, NASA EONET, ug Open-Meteo) aron mapalig-on ang pagsalig ug transparency panahon sa bagyo, linog, pagbuto sa bulkan, ug baha.'
  ],

  // =========================================================================
  // 5. COMMUNITY REPORTING & ADMIN SAFETY QUEUE (ReportModal & AdminReportsPanel)
  // =========================================================================
  ['Aid Integrity', 'Integridad ng Tulong', 'Integridad sa Tabang'],
  ['Report', 'I-report', 'I-report'],
  ['Report Campaign', 'I-report ang Kampanya', 'I-report ang Kampanya'],
  ['Report Organization', 'I-report ang Organisasyon', 'I-report ang Organisasyon'],
  ['Report Donor Profile', 'I-report ang Profile ng Donor', 'I-report ang Profile sa Donor'],
  ['Submit Report', 'Isumite ang Report', 'Isumite ang Report'],
  ['Submitting...', 'Isinusumite...', 'Gisumite...'],
  ['Report Submitted for Review', 'Naisumite ang Report para sa Pagsusuri', 'Nasumite ang Report alang sa Pagsusi'],
  [
    'Thank you for helping protect the integrity of Philippine disaster relief on BBDRTS. Administrators have been notified and will review this privately.',
    'Salamat sa pagtulong na maprotektahan ang integridad ng tulong pang-sakuna sa BBDRTS. Naabisuhan na ang mga administrador at susuriin nila ito nang pribado.',
    'Salamat sa pagtabang nga mapanalipdan ang integridad sa tabang sa katalagman sa BBDRTS. Gipahibalo na ang mga administrador ug susihon nila kini nga pribado.'
  ],
  ['Reference Ticket', 'Ticket ng Sanggunian', 'Reference Ticket'],
  ['Done', 'Tapos na', 'Human na'],
  ['Sign In Required', 'Kailangang Mag-sign In', 'Kinahanglan Mag-sign In'],
  [
    'To prevent spam and allow administrators to notify you when your report is reviewed, please sign in before flagging a campaign, NGO, or donor profile.',
    'Upang maiwasan ang spam at maabisuhan ka ng mga administrador kapag nasuri ang iyong report, mangyaring mag-sign in bago mag-report ng kampanya, NGO, o donor profile.',
    'Aron malikayan ang spam ug mapahibalo ka sa mga administrador kon masusi na ang imong report, palihog pag-sign in sa dili pa mo-report og kampanya, NGO, o donor profile.'
  ],
  ['Sign In to Report', 'Mag-sign In upang Mag-report', 'Pag-sign In aron Mo-report'],
  ['Reason for Report', 'Dahilan ng Pag-report', 'Hinungdan sa Pag-report'],
  ['Supporting Details', 'Mga Detalye ng Suporta', 'Mga Detalye sa Suporta'],
  [
    'Describe what appears suspicious, inaccurate, or harmful (minimum 15 characters)...',
    'Ilarawan kung ano ang kahina-hinala, mali, o nakakapinsala (hindi bababa sa 15 karakter)...',
    'Ihulagway kon unsa ang kadudahan, sayop, o makadaot (labing menos 15 ka karakter)...'
  ],
  [
    'Reports are reviewed privately by platform administrators. Submitting a report does not automatically suspend a campaign or account without verification.',
    'Pribadong sinusuri ng mga administrador ang mga report. Ang pagsusumite ng report ay hindi awtomatikong nagsususpinde ng kampanya o account nang walang beripikasyon.',
    'Pribado nga gisusi sa mga administrador ang mga report. Ang pagsumite og report dili awtomatikong mosuspinde sa kampanya o account nga walay beripikasyon.'
  ],
  ['Please select a reason for this report.', 'Mangyaring pumili ng dahilan para sa report na ito.', 'Palihog pagpili og hinungdan alang niining report.'],
  ['Please provide at least 15 characters describing your concern.', 'Mangyaring magbigay ng hindi bababa sa 15 karakter na naglalarawan sa iyong alalahanin.', 'Palihog paghatag og labing menos 15 ka karakter nga naghulagway sa imong kabalaka.'],
  ['Please sign in to submit a safety report.', 'Mangyaring mag-sign in upang makapagsumite ng safety report.', 'Palihog pag-sign in aron makasumite og safety report.'],
  ['Suspected Fraud or Scam', 'Hinihinalang Panloloko o Scam', 'Gidudahang Panglimbong o Scam'],
  ['Deceptive fundraising, fake crisis, or fund diversion concern.', 'Mapanlinlang na pangangalap ng pondo, pekeng sakuna, o maling paggamit ng pondo.', 'Malimbongong pagpangayo og pondo, pekeng katalagman, o sayop nga paggamit sa pondo.'],
  ['Fake or Recycled Disaster Photos', 'Peke o Inulit na Larawan ng Sakuna', 'Peke o Gibalik-balik nga Hulagway sa Katalagman'],
  ['Images appear altered, AI-generated, or taken from unrelated events.', 'Ang mga larawan ay mukhang binago, gawa ng AI, o mula sa ibang pangyayari.', 'Ang mga hulagway murag giusab, hinimo sa AI, o gikan sa laing panghitabo.'],
  ['Misleading Budget or Allocation', 'Mapanlinlang na Badyet o Alokasyon', 'Malimbongong Badyet o Alokasyon'],
  ['Unrealistic target amount or unclear expense breakdown.', 'Hindi makatotohanang target o malabong detalye ng gastusin.', 'Dili realistiko nga target o dili klaro nga detalye sa galastohan.'],
  ['Missing Disbursement Proof', 'Walang Patunay ng Pamamahagi', 'Walay Pruweba sa Pagpanghatag'],
  ['Concluded campaign lacks transparent ground delivery documentation.', 'Ang natapos na kampanya ay walang malinaw na dokumentasyon ng pamamahagi.', 'Ang nahuman nga kampanya walay klaro nga dokumentasyon sa pagpanghatag.'],
  ['Duplicate Campaign', 'Dobleng Kampanya', 'Dobleng Kampanya'],
  ['Appears to copy another active campaign on the platform.', 'Mukhang kumokopya ng isa pang aktibong kampanya sa plataporma.', 'Murag nangopya og laing aktibong kampanya sa plataporma.'],
  ['Inappropriate Content', 'Hindi Angkop na Nilalaman', 'Dili Angay nga Sulod'],
  ['Offensive, harmful, or non-humanitarian campaign content.', 'Nakasasakit, nakakapinsala, o hindi makataong nilalaman ng kampanya.', 'Makapasakit, makadaot, o dili makatawhanon nga sulod sa kampanya.'],
  ['Impersonation', 'Pagpapanggap sa Iba', 'Pagpakaaron-ingnon'],
  ['Posing as a legitimate charity, government body, or another NGO.', 'Nagpapanggap bilang lehitimong charity, ahensya ng gobyerno, o ibang NGO.', 'Nagpakaaron-ingnon nga lehitimong charity, ahensya sa gobyerno, o laing NGO.'],
  ['Questionable SEC/DSWD Credentials', 'Kahina-hinalang Kredensyal sa SEC/DSWD', 'Kadudahang Kredensyal sa SEC/DSWD'],
  ['Registration details or permits appear invalid or expired.', 'Ang mga detalye ng rehistro o permit ay mukhang hindi wasto o paso na.', 'Ang mga detalye sa rehistro o permit murag dili balido o paso na.'],
  ['Suspicious Payout Account', 'Kahina-hinalang Payout Account', 'Kadudahang Payout Account'],
  ['GCash, Maya, or bank account does not match the official NGO name.', 'Ang GCash, Maya, o bank account ay hindi tugma sa opisyal na pangalan ng NGO.', 'Ang GCash, Maya, o bank account dili motugma sa opisyal nga ngalan sa NGO.'],
  ['Unfulfilled Relief Commitments', 'Hindi Natupad na Pangakong Tulong', 'Wala Matuman nga Saad sa Tabang'],
  ['Pattern of unverified or undelivered relief commitments.', 'Paulit-ulit na hindi beripikado o hindi naibigay na pangakong tulong.', 'Balik-balik nga dili beripikado o wala nahatod nga saad sa tabang.'],
  ['Unethical or Partisan Conduct', 'Hindi Etikal o May Kinikilingang Asal', 'Dili Etikal o May Gidapigan nga Pamatasan'],
  ['Political conditioning, extortion, or discriminatory aid distribution.', 'May kondisyong pulitikal, pangingikil, o may diskriminasyon sa pamamahagi ng tulong.', 'May kondisyong politikal, pangilkil, o diskriminasyon sa pagpanghatag og tabang.'],
  ['Offensive Name, Bio, or Avatar', 'Nakasasakit na Pangalan, Bio, o Avatar', 'Makapasakit nga Ngalan, Bio, o Avatar'],
  ['Contains hate speech, profanity, or inappropriate imagery.', 'Naglalaman ng mapoot na salita, pagmumura, o hindi angkop na larawan.', 'Adunay mapungtanong pulong, pamalikas, o dili angay nga hulagway.'],
  ['Spam or Malicious Social Links', 'Spam o Mapanganib na Social Link', 'Spam o Makadaot nga Social Link'],
  ['Profile links promote scams, phishing, or commercial spam.', 'Ang mga link sa profile ay nagpo-promote ng scam, phishing, o spam.', 'Ang mga link sa profile nag-promote og scam, phishing, o spam.'],
  ['Impersonating a public official, NGO representative, or another user.', 'Nagpapanggap bilang opisyal ng publiko, kinatawan ng NGO, o ibang user.', 'Nagpakaaron-ingnon nga opisyal sa publiko, representante sa NGO, o laing user.'],
  ['Harassment or Abusive Behavior', 'Panliligalig o Mapang-abusong Asal', 'Panghasi o Mapang-abuso nga Pamatasan'],
  ['Abusive or harmful profile messaging directed at the community.', 'Mapang-abuso o nakakapinsalang mensahe sa profile laban sa komunidad.', 'Mapang-abuso o makadaot nga mensahe sa profile batok sa komunidad.'],
  ['Safety Reports', 'Mga Safety Report', 'Mga Safety Report'],
  ['Community Trust & Safety Reports', 'Mga Report ng Tiwala at Kaligtasan ng Komunidad', 'Mga Report sa Pagsalig ug Kaluwasan sa Komunidad'],
  [
    'Review community-flagged relief campaigns, NGO profiles, and donor accounts, log governance findings, and enforce platform integrity.',
    'Suriin ang mga na-report na kampanya, profile ng NGO, at account ng donor, itala ang resulta ng imbestigasyon, at ipatupad ang integridad ng plataporma.',
    'Susiha ang mga gi-report nga kampanya, profile sa NGO, ug account sa donor, itala ang resulta sa imbestigasyon, ug ipatuman ang integridad sa plataporma.'
  ],
  ['Open Reports', 'Bukas na Report', 'Abli nga Report'],
  ['Awaiting triage', 'Naghihintay ng pagsusuri', 'Naghulat sa pagsusi'],
  ['Active investigation', 'Kasalukuyang iniimbestigahan', 'Karon giimbestigahan'],
  ['Action completed', 'Tapos na ang aksyon', 'Nahuman na ang aksyon'],
  ['Total Reports', 'Kabuuang Report', 'Kinatibuk-ang Report'],
  ['All Targets', 'Lahat ng Target', 'Tanang Target'],
  ['Search ticket, target, reporter...', 'Maghanap ng ticket, target, nag-report...', 'Pangita og ticket, target, nag-report...'],
  ['Loading community safety reports...', 'Nilo-load ang mga safety report ng komunidad...', 'Nag-load sa mga safety report sa komunidad...'],
  ['No safety reports match the current filter', 'Walang safety report na tumugma sa kasalukuyang filter', 'Walay safety report nga nitugma sa kasamtangang filter'],
  [
    'Community reports submitted against campaigns, NGOs, or donor profiles will appear here in real time.',
    'Lalabas dito nang real-time ang mga report ng komunidad laban sa mga kampanya, NGO, o profile ng donor.',
    'Mopakita dinhi sa real-time ang mga report sa komunidad batok sa mga kampanya, NGO, o profile sa donor.'
  ],
  ['Ticket', 'Ticket', 'Ticket'],
  ['Reported Target', 'Inireport na Target', 'Gi-report nga Target'],
  ['Reason', 'Dahilan', 'Hinungdan'],
  ['Reporter', 'Nag-report', 'Nag-report'],
  ['Filed', 'Isinumite', 'Gisumite'],
  ['Review', 'Suriin', 'Susiha'],
  ['Safety Report Review', 'Pagsusuri ng Safety Report', 'Pagsusi sa Safety Report'],
  ['Target', 'Target', 'Target'],
  ['Reported By', 'Inireport Ni', 'Gi-report Ni'],
  ['Submitted', 'Isinumite', 'Gisumite'],
  ['Reporter Details', 'Mga Detalye ng Nag-report', 'Mga Detalye sa Nag-report'],
  ['Governance Action', 'Aksyon ng Pamamahala', 'Aksyon sa Pagdumala'],
  ['e.g. Warning Issued, No Violation Found', 'hal. Nagbigay ng Babala, Walang Nakitang Paglabag', 'pananglitan: Naghatag og Pasidaan, Walay Nakitang Kalapasan'],
  ['Also suspend / deactivate this campaign immediately', 'Suspindihin / isara rin agad ang kampanyang ito', 'Suspindihon / sirhan usab dayon kini nga kampanya'],
  ['Admin Resolution Notes', 'Mga Tala ng Resolusyon ng Admin', 'Mga Tala sa Resolusyon sa Admin'],
  [
    'Document review findings (included in audit log and reporter closure notice)...',
    'Itala ang mga natuklasan sa pagsusuri (kasama sa audit log at abiso sa nag-report)...',
    'Itala ang mga nakita sa pagsusi (apil sa audit log ug pahibalo sa nag-report)...'
  ],
  ['Save Decision', 'I-save ang Desisyon', 'I-save ang Desisyon'],
  ['0% BBDRTS Fee', '0% Bayad sa BBDRTS', '0% Bayad sa BBDRTS'],
  ['Select a preset or enter an amount', 'Pumili ng halaga o mag-type ng donasyon', 'Pagpili og kantidad o pag-type og donasyon'],
  ['Switch to ₱0 Direct QR', 'Lumipat sa ₱0 Direct QR', 'Balhin sa ₱0 Direct QR'],
  ['Direct QR · AI scan', 'Direktang QR · AI scan', 'Direktang QR · AI scan'],
  ['Dynamic QR Ph · Instant', 'Dynamic QR Ph · Agaran', 'Dynamic QR Ph · Diha-diha'],
  ['Cover processing fee', 'Sagutin ang processing fee', 'Abagahon ang processing fee'],
  ['Exact budget', 'Eksaktong badyet', 'Eksaktong badyet'],
  ['You pay the Xendit fee so 100% reaches the NGO', 'Ikaw ang magbabayad ng Xendit fee para 100% ang matanggap ng NGO', 'Ikaw ang mobayad sa Xendit fee aron 100% ang madawat sa NGO'],
  ['Deduct fee from your total so you pay the exact amount', 'Ibawas ang fee sa kabuuan para eksaktong halaga lang ang bayaran', 'Ibuhin ang fee sa kinatibuk-an aron eksaktong kantidad lang ang bayran'],
  ['Max ₱50,000 · QR Ph', 'Max ₱50,000 · QR Ph', 'Max ₱50,000 · QR Ph'],
  ['QR Ph max is ₱50,000 per transfer — lower amount or switch to Direct QR', 'Hanggang ₱50,000 bawat transfer sa QR Ph — bawasan o lumipat sa Direct QR', 'Hangtod ₱50,000 matag transfer sa QR Ph — pakunhori o balhin sa Direct QR'],
  ['Exceeds ₱50,000 QR Ph cap — turn off Cover fee or lower amount', 'Lagpas sa ₱50,000 limit ng QR Ph — i-off ang Cover fee o bawasan ang halaga', 'Milapas sa ₱50,000 limit sa QR Ph — i-off ang Cover fee o pakunhori ang kantidad'],
  // ── FilterableExportModal (Geist V4) ──
  ['Filter your verified donations by date, payment channel, category, or campaign', 'I-filter ang iyong mga beripikadong donasyon ayon sa petsa, paraan ng bayad, kategorya, o kampanya', 'I-filter ang imong mga beripikadong donasyon pinaagi sa petsa, paagi sa bayad, kategorya, o kampanya'],
  ['Filter by date range, payment channel, category, campaign, or keyword before exporting', 'I-filter ayon sa petsa, paraan ng bayad, kategorya, kampanya, o keyword bago i-export', 'I-filter pinaagi sa petsa, paagi sa bayad, kategorya, kampanya, o keyword sa dili pa i-export'],
  ['Filter platform-wide transactions by date, channel, category, campaign, or status', 'I-filter ang mga transaksyon sa plataporma ayon sa petsa, channel, kategorya, kampanya, o status', 'I-filter ang mga transaksyon sa plataporma pinaagi sa petsa, channel, kategorya, kampanya, o status'],
  ['Reporting period', 'Saklaw ng petsa', 'Sakop sa petsa'],
  ['Payment channel', 'Paraan ng pagbabayad', 'Paagi sa pagbayad'],
  ['Campaign category', 'Kategorya ng kampanya', 'Kategorya sa kampanya'],
  ['Search filter', 'Filter sa paghahanap', 'Filter sa pagpangita'],
  ['Keyword filter', 'Filter ng keyword', 'Filter sa keyword'],
  ['Optional', 'Opsyonal', 'Opsyonal'],
  ['EXPORT PREVIEW', 'PREVIEW NG EXPORT', 'PREVIEW SA EXPORT'],
  ['OUTPUT FORMAT', 'FORMAT NG FILE', 'FORMAT SA FILE'],
  ['Filtered total volume', 'Kabuuang halagang na-filter', 'Kinatibuk-ang kantidad nga gi-filter'],
  ['Matched audit events', 'Mga tumugmang audit event', 'Mga mitakdong audit event'],
  ['Reset filters', 'I-reset ang mga filter', 'I-reset ang mga filter'],
  ['Export Excel (.xlsx)', 'I-export ang Excel (.xlsx)', 'I-export ang Excel (.xlsx)'],
  ['Export CSV (.csv)', 'I-export ang CSV (.csv)', 'I-export ang CSV (.csv)'],
  ['Open Printable PDF', 'Buksan ang Napi-print na PDF', 'Ablihi ang Ma-print nga PDF'],
  ['No matching records', 'Walang katugmang tala', 'Walay mitakdong rekord'],
  ['Account-wide', 'Buong account', 'Tibuok account'],
  ['Anonymous · Account-wide', 'Anonymous · Buong account', 'Anonymous · Tibuok account'],
  ['Managed in Settings — all your donations are private', 'Pinamamahalaan sa Settings — pribado ang lahat ng iyong donasyon', 'Gidumala sa Settings — pribado ang tanan nimong donasyon'],
  ['Hide your name for this donation only', 'Itago ang iyong pangalan para sa donasyong ito lamang', 'Itago ang imong ngalan alang niining donasyon lamang'],
  ['Hide your name across your public profile, leaderboard, and all donations.', 'Itago ang iyong pangalan sa pampublikong profile, leaderboard, at lahat ng donasyon.', 'Itago ang imong ngalan sa publikong profile, leaderboard, ug tanang donasyon.']
];
