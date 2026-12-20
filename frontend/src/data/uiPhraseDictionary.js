// Comprehensive EN -> FIL (Filipino / Tagalog) & CEB (Bisaya / Cebuano) UI Translation Engine
// Translates system chrome, tabs, forms, modals, filters, status pills, charts, and notifications
// while strictly preserving campaign titles, NGO/donor proper names, Peso amounts, and blockchain hashes.

import { EXTENDED_PHRASE_PAIRS } from './uiPhrasePacks.js';
import { TOUR_PHRASE_PAIRS } from './tourTranslations.js';
import { MODAL_COMPLIANCE_PHRASE_PAIRS } from './modalComplianceTranslations.js';

// Exact UI phrase dictionary (case-insensitive lookup via normalized key)
const PHRASE_PAIRS = [
  // ── Global / Common Actions ──
  ['Save', 'I-save', 'I-save'],
  ['Save Changes', 'I-save ang mga Pagbabago', 'I-save ang mga Kausaban'],
  ['Saving...', 'Nagse-save...', 'Nag-save...'],
  ['Cancel', 'Kanselahin', 'Kanselahon'],
  ['Close', 'Isara', 'Sirhi'],
  ['Back', 'Bumalik', 'Balik'],
  ['Next', 'Susunod', 'Sunod'],
  ['Previous', 'Nakaraan', 'Miagi'],
  ['Continue', 'Magpatuloy', 'Padayon'],
  ['Submit', 'Isumite', 'Isumite'],
  ['Confirm', 'Kumpirmahin', 'Kumpirmaha'],
  ['Edit', 'I-edit', 'Usba'],
  ['Delete', 'Burahin', 'Papasa'],
  ['Remove', 'Alisin', 'Kuhaa'],
  ['Clear', 'Burahin', 'Papasa'],
  ['Clear all', 'Burahin lahat', 'Papasa tanan'],
  ['Reset', 'I-reset', 'I-reset'],
  ['Reset All Filters', 'I-reset ang Lahat ng Filter', 'I-reset Tanan nga Filter'],
  ['Apply', 'Ilapat', 'Ipatuman'],
  ['Apply Filters', 'Ilapat ang Filter', 'Ipatuman ang Filter'],
  ['Copy', 'Kopyahin', 'Kopyaha'],
  ['Copied', 'Nakopya na', 'Nakopya na'],
  ['Copied!', 'Nakopya na!', 'Nakopya na!'],
  ['Share', 'Ibahagi', 'Ipaambit'],
  ['Download', 'I-download', 'I-download'],
  ['Print', 'I-print', 'I-print'],
  ['Refresh', 'I-refresh', 'I-refresh'],
  ['Sync', 'I-sync', 'I-sync'],
  ['Syncing...', 'Nag-si-sync...', 'Nag-sync...'],
  ['Loading...', 'Naglo-load...', 'Nag-load...'],
  ['Search', 'Maghanap', 'Pangitaa'],
  ['Filter', 'Salain', 'Salain'],
  ['Filters', 'Mga Filter', 'Mga Filter'],
  ['All', 'Lahat', 'Tanan'],
  ['View', 'Tingnan', 'Tan-awa'],
  ['View all', 'Tingnan lahat', 'Tan-awa tanan'],
  ['View Details', 'Tingnan ang Detalye', 'Tan-awa ang Detalye'],
  ['Open', 'Buksan', 'Ablihi'],
  ['Done', 'Tapos na', 'Human na'],
  ['Yes', 'Oo', 'Oo'],
  ['No', 'Hindi', 'Dili'],
  ['Optional', 'Opsyonal', 'Opsyonal'],
  ['Required', 'Kailangan', 'Gikinahanglan'],
  ['Enabled', 'Naka-enable', 'Aktibo'],
  ['Disabled', 'Naka-disable', 'Gipalong'],
  ['Active', 'Aktibo', 'Aktibo'],
  ['Inactive', 'Hindi Aktibo', 'Dili Aktibo'],
  ['Pending', 'Nakabinbin', 'Nagpaabot'],
  ['Approved', 'Naaprubahan', 'Naaprubahan'],
  ['Rejected', 'Tinanggihan', 'Gisalikway'],
  ['Verified', 'Beripikado', 'Beripikado'],
  ['Concluded', 'Tapos na', 'Nahuman na'],
  ['Disbursing', 'Ipinapamahagi', 'Giapod-apod na'],
  ['Disbursed', 'Naipamahagi na', 'Naapod-apod na'],
  ['Closed', 'Sarado', 'Sirado'],
  ['Resolved', 'Nalutas na', 'Nasulbad na'],
  ['Dismissed', 'Ibinasura', 'Gisalikway'],
  ['Status', 'Katayuan', 'Kahimtang'],
  ['Date', 'Petsa', 'Petsa'],
  ['Amount', 'Halaga', 'Kantidad'],
  ['Method', 'Paraan', 'Paagi'],
  ['Reference', 'Sanggunian', 'Reference'],
  ['Actions', 'Mga Aksyon', 'Mga Aksyon'],
  ['Details', 'Mga Detalye', 'Mga Detalye'],
  ['Notes', 'Mga Tala', 'Mga Tala'],
  ['Category', 'Kategorya', 'Kategorya'],
  ['Location', 'Lokasyon', 'Lokasyon'],
  ['Province', 'Lalawigan', 'Probinsya'],
  ['City / Municipality', 'Lungsod / Munisipyo', 'Dakbayan / Lungsod'],
  ['Barangay', 'Barangay', 'Barangay'],
  ['Learn more', 'Alamin pa', 'Hibaloi pa'],

  // ── Header & Account Hub ──
  ['Live', 'Aktibo', 'Aktibo'],
  ['Notifications', 'Mga Abiso', 'Mga Pahibalo'],
  ['Protocol Notifications & Alerts', 'Mga Abiso at Alerto ng Protocol', 'Mga Pahibalo ug Alerto sa Protocol'],
  ['Profile & Settings', 'Profile at Settings', 'Profile ug Settings'],
  ['Live Donations', 'Mga Live na Donasyon', 'Mga Live nga Donasyon'],
  ['Organization Profile', 'Profile ng Organisasyon', 'Profile sa Organisasyon'],
  ['Log Out', 'Mag-log Out', 'Mag-log Out'],
  ['Gasless Sepolia Audit', 'Libreng Sepolia Audit', 'Libreng Sepolia Audit'],
  ['Workspace', 'Workspace', 'Workspace'],
  ['Account', 'Account', 'Account'],
  ['Emergency Alert', 'Alerto sa Emerhensya', 'Alerto sa Emerhensya'],
  ['Notice Active', 'May Aktibong Abiso', 'Naay Aktibong Pahibalo'],
  ['Advisory Active', 'May Aktibong Paalala', 'Naay Aktibong Pahinumdom'],
  ['Show ▾', 'Ipakita ▾', 'Ipakita ▾'],

  // ── Notification Center (Complete Panel + Detail Modal + Menu) ──
  ['Trash Bin', 'Basurahan', 'Basurahan'],
  ['Trash', 'Basurahan', 'Basurahan'],
  ['Inbox', 'Inbox', 'Inbox'],
  ['Unread', 'Hindi pa nabasa', 'Wala pa mabasa'],
  ['Mark all read', 'Markahang nabasa lahat', 'Markahi nga nabasa tanan'],
  ['Empty Trash', 'Alisin Lahat sa Basurahan', 'Haw-asi ang Basurahan'],
  ['Auto-purged after 30 days', 'Awtomatikong mabubura pagkalipas ng 30 araw', 'Awtomatikong mapapas human sa 30 ka adlaw'],
  ['Donations', 'Mga Donasyon', 'Mga Donasyon'],
  ['Relief Proofs', 'Mga Patunay ng Tulong', 'Mga Pruweba sa Tabang'],
  ['Disbursements', 'Mga Pamamahagi', 'Mga Pagpanghatag'],
  ['Campaigns', 'Mga Kampanya', 'Mga Kampanya'],
  ['SEC Accreditation', 'SEC Accreditation', 'SEC Accreditation'],
  ['KYC Approvals', 'Pag-apruba ng KYC', 'Pag-apruba sa KYC'],
  ['Broadcasts', 'Mga Broadcast', 'Mga Broadcast'],
  ['Security', 'Seguridad', 'Seguridad'],
  ['System', 'Sistema', 'Sistema'],
  ['Ledger', 'Talaan', 'Talaan'],
  ['You are completely up to date with protocol events.', 'Wala nang bagong abiso. Kumpleto na ang iyong mga update.', 'Wala nay bag-ong pahibalo. Kompleto na ang imong mga update.'],
  ['Trash is empty. Deleted notifications will appear here for 30 days.', 'Walang laman ang basurahan. Dito lalabas sa loob ng 30 araw ang mga binurang abiso.', 'Walay sulod ang basurahan. Dinhi makita sulod sa 30 ka adlaw ang mga gipapas nga pahibalo.'],
  ['No notifications.', 'Walang mga abiso.', 'Walay mga pahibalo.'],
  ['No unread notifications.', 'Walang hindi pa nababasang abiso.', 'Walay wala pa mabasang pahibalo.'],
  ['No deleted notifications.', 'Walang binurang abiso.', 'Walay gipapas nga pahibalo.'],
  ['Open Related View', 'Buksan ang Kaugnay na Pahina', 'Ablihi ang Nalambigit nga Panid'],
  ['Mark as Read', 'Markahan bilang Nabasa', 'Markahi nga Nabasa'],
  ['Mark as Unread', 'Markahan bilang Hindi Nabasa', 'Markahi nga Wala Mabasa'],
  ['Copy Message', 'Kopyahin ang Mensahe', 'Kopyaha ang Mensahe'],
  ['Move to Trash', 'Ilipat sa Basurahan', 'Ibalhin sa Basurahan'],
  ['Restore to Inbox', 'Ibalik sa Inbox', 'Ibalik sa Inbox'],
  ['Delete Forever', 'Burahin nang Tuluyan', 'Papasa sa Hangtod'],
  ['Load older notifications', 'Magpakita ng mas lumang abiso', 'Ipakita ang mas daang pahibalo'],
  ['In Trash Bin', 'Nasa Basurahan', 'Naa sa Basurahan'],
  ['Temporary 30-Day Trash Bin', 'Pansamantalang 30-Araw na Basurahan', 'Temporaryo nga 30-Adlaw nga Basurahan'],
  ['This notification is stored in Trash. You can restore it to your inbox anytime within 30 days. After 30 days, it is permanently deleted.', 'Nakatago ang abisong ito sa Basurahan. Maaari mo itong ibalik sa inbox sa loob ng 30 araw bago ito tuluyang mabura.', 'Gitipigan kini nga pahibalo sa Basurahan. Mahimo nimo kini ibalik sa inbox sulod sa 30 ka adlaw sa dili pa kini mapapas sa hangtod.'],
  ['Cryptographically Anchored Event • Philippine BBDRTS Protocol', 'Beripikadong Kaganapan sa Blockchain • Philippine BBDRTS Protocol', 'Beripikadong Panghitabo sa Blockchain • Philippine BBDRTS Protocol'],
  ['Donation Activity', 'Aktibidad ng Donasyon', 'Kalihokan sa Donasyon'],
  ['Relief Disbursed to Beneficiaries', 'Naipamahaging Tulong sa mga Benepisyaryo', 'Naapod-apod nga Tabang sa mga Benepisyaryo'],
  ['Disaster Relief Campaign', 'Kampanya para sa Tulong sa Sakuna', 'Kampanya sa Tabang sa Katalagman'],
  ['Relief Milestone Verified', 'Beripikadong Milestone ng Tulong', 'Beripikadong Milestone sa Tabang'],
  ['Proof-of-Delivery Evidence', 'Patunay ng Pamamahagi ng Tulong', 'Pruweba sa Paghatod sa Tabang'],
  ['SEC Accreditation & Governance', 'SEC Accreditation at Pamamahala', 'SEC Accreditation ug Pagdumala'],
  ['Protocol Security Alert', 'Alerto sa Seguridad ng Protocol', 'Alerto sa Seguridad sa Protocol'],
  ['Account Lifecycle', 'Katayuan ng Account', 'Kahimtang sa Account'],
  ['Relief Disbursement', 'Pamamahagi ng Tulong', 'Pagpanghatag sa Tabang'],
  ['Broadcast Announcement', 'Pangkalahatang Anunsyo', 'Kinatibuk-ang Pahibalo'],
  ['Platform Notice', 'Abiso ng Plataporma', 'Pahibalo sa Plataporma'],
  ['Donation', 'Donasyon', 'Donasyon'],
  ['Disbursement', 'Pamamahagi', 'Pagpanghatag'],
  ['Campaign', 'Kampanya', 'Kampanya'],
  ['Milestone', 'Milestone', 'Milestone'],
  ['Relief Proof', 'Patunay ng Tulong', 'Pruweba sa Tabang'],
  ['Emergency', 'Emerhensya', 'Emerhensya'],
  ['Broadcast', 'Broadcast', 'Broadcast'],
  ['System Notice', 'Abiso ng Sistema', 'Pahibalo sa Sistema'],
  ['View My Donations', 'Tingnan ang Aking mga Donasyon', 'Tan-awa ang Akong mga Donasyon'],
  ['View Financial Ledger', 'Tingnan ang Talaan ng Pondo', 'Tan-awa ang Talaan sa Pondo'],
  ['Manage My Campaigns', 'Pamahalaan ang Aking mga Kampanya', 'Dumalaa ang Akong mga Kampanya'],
  ['View Relief Campaigns', 'Tingnan ang mga Kampanya', 'Tan-awa ang mga Kampanya'],
  ['Audit Disbursements', 'Suriin ang mga Pamamahagi', 'Susiha ang mga Pagpanghatag'],
  ['View Campaigns & Proofs', 'Tingnan ang mga Kampanya at Patunay', 'Tan-awa ang mga Kampanya ug Pruweba'],
  ['View Relief Proofs', 'Tingnan ang mga Patunay ng Tulong', 'Tan-awa ang mga Pruweba sa Tabang'],
  ['Review KYC Approvals', 'Suriin ang mga Pag-apruba ng KYC', 'Susiha ang mga Pag-apruba sa KYC'],
  ['View SEC Accreditation', 'Tingnan ang SEC Accreditation', 'Tan-awa ang SEC Accreditation'],
  ['View Accredited NGOs', 'Tingnan ang mga Akreditadong NGO', 'Tan-awa ang mga Akreditadong NGO'],
  ['Security Settings', 'Settings ng Seguridad', 'Settings sa Seguridad'],
  ['Manage Broadcasts', 'Pamahalaan ang mga Broadcast', 'Dumalaa ang mga Broadcast'],
  ['View Relief Radar', 'Tingnan ang Mapa ng Sakuna', 'Tan-awa ang Mapa sa Katalagman'],
  ['View Activity Logs', 'Tingnan ang Talaan ng Aktibidad', 'Tan-awa ang Talaan sa Kalihokan'],
  ['View Dashboard', 'Tingnan ang Dashboard', 'Tan-awa ang Dashboard'],
  ['Just now', 'Ngayon lang', 'Karon pa lang'],
  ['All notifications marked as read.', 'Minarkahang nabasa na ang lahat ng abiso.', 'Gimarkahan na nga nabasa tanan nga pahibalo.'],
  ['Inbox Updated', 'Na-update ang Inbox', 'Na-update ang Inbox'],
  ['Moved to Trash (30-day retention)', 'Inilipat sa Basurahan (30 araw bago mabura)', 'Gibalhin sa Basurahan (30 ka adlaw sa dili pa mapapas)'],
  ['Notification Trashed', 'Inilipat sa Basurahan', 'Gibalhin sa Basurahan'],
  ['Undo', 'Ibalik', 'Ibalik'],
  ['Notification restored to Inbox.', 'Naibalik na ang abiso sa Inbox.', 'Nabalik na ang pahibalo sa Inbox.'],
  ['Notification Restored', 'Naibalik ang Abiso', 'Nabalik ang Pahibalo'],
  ['Notification permanently deleted.', 'Tuluyan nang nabura ang abiso.', 'Napapas na sa hangtod ang pahibalo.'],
  ['Deleted', 'Nabura na', 'Napapas na'],
  ['Trash emptied permanently.', 'Tuluyan nang naubos ang laman ng Basurahan.', 'Nahaw-asan na sa hangtod ang Basurahan.'],
  ['Trash Emptied', 'Malinis na ang Basurahan', 'Limpyo na ang Basurahan'],
  ['Notification text copied to clipboard!', 'Nakopya na ang teksto ng abiso!', 'Nakopya na ang teksto sa pahibalo!'],
  ['Reference hash copied to clipboard!', 'Nakopya na ang reference hash!', 'Nakopya na ang reference hash!'],

  // ── Settings Panel (All 4 Tabs: Profile, Security, Preferences, Protocol & Health) ──
  ['Account Settings', 'Settings ng Account', 'Settings sa Account'],
  ['Profile', 'Profile', 'Profile'],
  ['Preferences', 'Mga Kagustuhan', 'Mga Gusto'],
  ['Protocol & Health', 'Protocol at Kalusugan ng Sistema', 'Protocol ug Kahimtang sa Sistema'],
  ['Identity & Profile', 'Pagkakakilanlan at Profile', 'Pagkailhanan ug Profile'],
  ['Personal Information', 'Personal na Impormasyon', 'Personal nga Impormasyon'],
  ['Display Name', 'Pangalan na Ipinapakita', 'Ngalan nga Makita'],
  ['Full Name', 'Buong Pangalan', 'Tibuok Ngalan'],
  ['Email Address', 'Email Address', 'Email Address'],
  ['Account Role', 'Tungkulin ng Account', 'Katungdanan sa Account'],
  ['System ID', 'System ID', 'System ID'],
  ['Edit Profile', 'I-edit ang Profile', 'Usba ang Profile'],
  ['Upload Avatar', 'Mag-upload ng Larawan', 'Mag-upload og Hulagway'],
  ['Change Avatar', 'Palitan ang Larawan', 'Ilisi ang Hulagway'],
  ['Password & Security', 'Password at Seguridad', 'Password ug Seguridad'],
  ['Change Password', 'Palitan ang Password', 'Ilisi ang Password'],
  ['Current Password', 'Kasalukuyang Password', 'Kasamtangang Password'],
  ['New Password', 'Bagong Password', 'Bag-ong Password'],
  ['Confirm New Password', 'Kumpirmahin ang Bagong Password', 'Kumpirmaha ang Bag-ong Password'],
  ['Update Password', 'I-update ang Password', 'I-update ang Password'],
  ['Two-Factor Authentication', 'Two-Factor Authentication', 'Two-Factor Authentication'],
  ['Privacy & Anonymity', 'Pribasiya at Pagiging Anonymous', 'Pribasiya ug Pagka-Anonymous'],
  ['Default Anonymous Giving', 'Anonymous na Pagbibigay bilang Default', 'Anonymous nga Paghatag isip Default'],
  ['Hide your name on public donation feeds by default.', 'Itago ang iyong pangalan sa pampublikong talaan ng donasyon bilang default.', 'Tagoa ang imong ngalan sa publikong talaan sa donasyon isip default.'],
  ['Anonymous Donor', 'Hindi Kilalang Donor', 'Wala Mailhing Donor'],
  ['Appearance & Interface', 'Hitsura at Interface', 'Panagway ug Interface'],
  ['Customize theme, dashboard clarity, text scaling, and display language. Saved automatically.', 'I-customize ang tema, linaw ng dashboard, laki ng teksto, at wika. Awtomatikong nase-save.', 'Usba ang tema, kasayon sa dashboard, gidak-on sa teksto, ug pinulongan. Awtomatikong ma-save.'],
  ['Theme', 'Tema', 'Tema'],
  ['Light', 'Maliwanag', 'Hayag'],
  ['Dark', 'Madilim', 'Ngitngit'],
  ['System', 'System', 'System'],
  ['Interface Mode', 'Ayos ng Interface', 'Ayos sa Interface'],
  ['Interface Density', 'Ayos ng Interface', 'Ayos sa Interface'],
  ['Standard', 'Standard', 'Standard'],
  ['Simplified', 'Simplified', 'Simplified'],
  ['Text Size', 'Laki ng Teksto', 'Gidak-on sa Teksto'],
  ['Compact', 'Siksik (Compact)', 'Compact'],
  ['Large', 'Malaki (Large)', 'Dako'],
  ['Extra Large', 'Pinakamalaki', 'Pinakadako'],
  ['Accessibility & Display', 'Accessibility at Display', 'Accessibility ug Display'],
  ['Motion, contrast, and bandwidth controls for comfortable viewing.', 'Kontrol sa galaw, linaw ng kulay, at data para sa mas komportableng pagtingin.', 'Kontrol sa lihok, kaklaro sa kolor, ug data alang sa mas hayahay nga pagtan-aw.'],
  ['Workspace Setup', 'Setup ng Workspace', 'Setup sa Workspace'],
  ['Accent Color', 'Kulay ng Tema', 'Kolor sa Tema'],
  ['Applies to the BBDRTS logo, active sidebar, icons, switches, badges, and highlights.', 'Inilalapat sa logo ng BBDRTS, aktibong sidebar, mga icon, switch, badge, at highlight.', 'Gipadapat sa logo sa BBDRTS, aktibong sidebar, mga icon, switch, badge, ug highlight.'],
  ['Customize the highlight color used for icons, active indicators, badges, switches, and focus rings.', 'Piliin ang pangunahing kulay para sa mga icon, aktibong tab, badge, switch, at highlight sa buong sistema.', 'Pilia ang nag-unang kolor alang sa mga icon, aktibong tab, badge, switch, ug highlight sa tibuok sistema.'],
  ['Default relief teal', 'Default na kulay ng sistema', 'Default nga kolor sa sistema'],
  ['Institutional blue', 'Malinis na asul', 'Limpyo nga asul'],
  ['Modern studio purple', 'Modernong lila', 'Modernong ube'],
  ['Crisp arctic cyan', 'Matingkad na cyan', 'Klaro nga cyan'],
  ['Warm civic gold', 'Mainit na ginto', 'Mainit nga bulawan'],
  ['High-visibility rose', 'Matingkad na pula', 'Klaro nga pula'],
  ['Re-run Setup Wizard', 'Buksan Muli ang Setup Wizard', 'Ablihi Pag-usab ang Setup Wizard'],
  ['Protocol & Smart Contract', 'Protocol at Smart Contract', 'Protocol ug Smart Contract'],
  ['Contract Address', 'Address ng Smart Contract', 'Address sa Smart Contract'],
  ['Network Protocol', 'Network Protocol', 'Network Protocol'],
  ['Supported PHP Rails', 'Mga Paraan ng Pagbabayad sa PHP', 'Mga Paagi sa Pagbayad sa PHP'],
  ['Gas Fees for Users', 'Bayad sa Gas para sa User', 'Bayad sa Gas alang sa User'],
  ['₱0 · Sponsored by BBDRTS Relayer', '₱0 · Sagot ng BBDRTS Relayer', '₱0 · Sagot sa BBDRTS Relayer'],
  ['Independently verifiable public ledger powered by OpenZeppelin smart contracts.', 'Pampublikong talaan na maaaring suriin ng sinuman gamit ang OpenZeppelin smart contracts.', 'Publikong talaan nga masusi ni bisan kinsa gamit ang OpenZeppelin smart contracts.'],
  ['View on Etherscan', 'Tingnan sa Etherscan', 'Tan-awa sa Etherscan'],
  ['System & Infrastructure Health', 'Katayuan ng Sistema at Imprastraktura', 'Kahimtang sa Sistema ug Imprastraktura'],
  ['Real-time operational status of RPC gateways, smart contracts, and ledger databases.', 'Real-time na katayuan ng mga RPC gateway, smart contract, at database ng talaan.', 'Real-time nga kahimtang sa mga RPC gateway, smart contract, ug database sa talaan.'],
  ['All Systems Operational', 'Gumagana ang Lahat ng Sistema', 'Nagtrabaho Tanan nga Sistema'],
  ['Connected & Operational', 'Konektado at Gumagana', 'Konektado ug Nagtrabaho'],
  ['Synchronized', 'Naka-sync', 'Naka-sync'],
  ['Authentication Session', 'Sesyon ng Login', 'Sesyon sa Login'],
  ['JWT Encrypted · Active', 'Naka-encrypt sa JWT · Aktibo', 'Naka-encrypt sa JWT · Aktibo'],
  ['Danger Zone', 'Kritikal na Aksyon', 'Kritikal nga Aksyon'],
  ['Sign Out', 'Mag-log Out', 'Mag-log Out'],
  ['Sign Out All Devices', 'Mag-log Out sa Lahat ng Device', 'Mag-log Out sa Tanang Device'],

  // ── Campaign Cards, Filters, Sort & Details Modal ──
  ['Sort by', 'Ayusin ayon sa', 'Han-aya pinaagi sa'],
  ['Most Urgent', 'Pinaka-apurahan', 'Pinakadinalian'],
  ['Most Funded', 'Pinakamalaking Nalikom', 'Pinakadako og Natigom'],
  ['Newest', 'Pinakabago', 'Pinakabag-o'],
  ['Newest First', 'Pinakabago Muna', 'Pinakabag-o Una'],
  ['Oldest First', 'Pinakaluma Muna', 'Pinakadaan Una'],
  ['Highest Amount', 'Pinakamalaking Halaga', 'Pinakadako nga Kantidad'],
  ['Lowest Amount', 'Pinakamaliit na Halaga', 'Pinakagamay nga Kantidad'],
  ['Ending Soon', 'Malapit nang Matapos', 'Hapit na Mahuman'],
  ['Least Funded', 'Pinakamaliit ang Nalikom', 'Pinakagamay og Natigom'],
  ['Track', 'Subaybayan', 'Bantayi'],
  ['Tracking', 'Sinusubaybayan', 'Gibantayan'],
  ['Tracked', 'Sinusubaybayan', 'Gibantayan'],
  ['All Channels', 'Lahat ng Paraan', 'Tanan nga Paagi'],
  ['Every payment method', 'Lahat ng paraan ng pagbabayad', 'Tanan nga paagi sa pagbayad'],
  ['GCash e-wallet transfers', 'Mga padala sa GCash e-wallet', 'Mga padala sa GCash e-wallet'],
  ['Maya e-wallet transfers', 'Mga padala sa Maya e-wallet', 'Mga padala sa Maya e-wallet'],
  ['QR Ph, cards & bank rails', 'QR Ph, mga card at bank transfer', 'QR Ph, mga card ug bank transfer'],
  ['About this campaign', 'Tungkol sa kampanyang ito', 'Mahitungod niining kampanya'],
  ['Funding Progress', 'Progreso ng Pondo', 'Progreso sa Pondo'],
  ['Donations received', 'Natanggap na donasyon', 'Nadawat nga donasyon'],
  ['Target delivery', 'Target na petsa ng pamamahagi', 'Target nga petsa sa pagpanghatag'],
  ['Ground location', 'Lokasyon sa lugar', 'Lokasyon sa dapit'],
  ['GPS verified', 'Beripikado ang GPS', 'Beripikado ang GPS'],
  ['Copy GPS', 'Kopyahin ang GPS', 'Kopyaha ang GPS'],
  ['Fund Allocation', 'Alokasyon ng Pondo', 'Alokasyon sa Pondo'],
  ['Planned Relief Breakdown', 'Plano ng Pamamahagi ng Tulong', 'Plano sa Pagpanghatag sa Tabang'],
  ['Beneficiary Impact', 'Epekto sa mga Benepisyaryo', 'Epekto sa mga Benepisyaryo'],
  ['Sepolia verified', 'Beripikado sa Sepolia', 'Beripikado sa Sepolia'],
  ['Fundraising window closed.', 'Sarado na ang pagtanggap ng donasyon.', 'Sirado na ang pagdawat og donasyon.'],
  ['New donations are locked while the organization completes relief disbursement with Sepolia proof.', 'Naka-lock na ang bagong donasyon habang tinatapos ng organisasyon ang pamamahagi na may patunay sa Sepolia.', 'Naka-lock na ang bag-ong donasyon samtang gitapos sa organisasyon ang pagpanghatag nga may pruweba sa Sepolia.'],
  ['Received in Philippine Peso', 'Natanggap sa Philippine Peso', 'Nadawat sa Philippine Peso'],
  ['Accredited NGOs', 'Mga Akreditadong NGO', 'Mga Akreditadong NGO'],
  ['Accredited Humanitarian NGOs', 'Mga Akreditadong NGO', 'Mga Akreditadong NGO'],
  ['NGO Trust Level', 'Antas ng Tiwala sa NGO', 'Lebel sa Pagsalig sa NGO'],
  ['Trust Level', 'Antas ng Tiwala', 'Lebel sa Pagsalig'],
  ['Trust Score', 'Puntos ng Tiwala', 'Puntos sa Pagsalig'],
  ['Verified NGO', 'Beripikadong NGO', 'Beripikadong NGO'],
  ['Verified Organization', 'Beripikadong Organisasyon', 'Beripikadong Organisasyon'],

  // ── Donation Checkout, Receipts, Disputes & Proofs ──
  ['Official Audit Voucher', 'Opisyal na Audit Voucher', 'Opisyal nga Audit Voucher'],
  ['Print / Save PDF', 'I-print / I-save bilang PDF', 'I-print / I-save isip PDF'],
  ['Verify on Sepolia', 'Suriin sa Sepolia', 'Susiha sa Sepolia'],
  ['File Dispute', 'Mag-file ng Disputa', 'Mag-file og Disputa'],
  ['Report Discrepancy', 'Iulat ang Pagkakaiba', 'I-report ang Kalainan'],
  ['Dispute Submitted', 'Naisumite ang Disputa', 'Nasumiter ang Disputa'],
  ['View Ruling', 'Tingnan ang Pasya', 'Tan-awa ang Desisyon'],
  ['View Response', 'Tingnan ang Tugon', 'Tan-awa ang Tubag'],
  ['Donor Audit Disputes', 'Mga Disputa sa Audit ng Donor', 'Mga Disputa sa Audit sa Donor'],
  ['Pending Verification', 'Naghihintay ng Beripikasyon', 'Nagpaabot sa Beripikasyon'],
  ['Pending Review', 'Naghihintay ng Pagsusuri', 'Nagpaabot sa Pagsusi'],
  ['Under Review', 'Sinusuri pa', 'Gisusi pa'],
  ['Confirmed', 'Kumpirmado', 'Kumpirmado'],
  ['Confirm Donation', 'Kumpirmahin ang Donasyon', 'Kumpirmaha ang Donasyon'],
  ['Confirm & Credit', 'Kumpirmahin at I-credit', 'Kumpirmaha ug I-credit'],
  ['Upload Payment Slip', 'Mag-upload ng Resibo ng Bayad', 'Mag-upload og Resibo sa Bayad'],
  ['Reference Number', 'Numero ng Reference', 'Numero sa Reference'],
  ['Donation Amount', 'Halaga ng Donasyon', 'Kantidad sa Donasyon'],
  ['Payment Method', 'Paraan ng Pagbabayad', 'Paagi sa Pagbayad'],
  ['Select Payment Method', 'Pumili ng Paraan ng Pagbabayad', 'Pagpili og Paagi sa Pagbayad'],
  ['Anonymous Donation', 'Anonymous na Donasyon', 'Anonymous nga Donasyon'],
  ['Disbursement Proofs', 'Mga Patunay ng Pamamahagi', 'Mga Pruweba sa Pagpanghatag'],
  ['Ground Delivery Photos', 'Mga Larawan ng Pamamahagi', 'Mga Hulagway sa Pagpanghatag'],
  ['Official Receipts', 'Mga Opisyal na Resibo', 'Mga Opisyal nga Resibo'],
  ['Donation Receipt', 'Resibo ng Donasyon', 'Resibo sa Donasyon'],
  ['Verified Receipt', 'Beripikadong Resibo', 'Beripikadong Resibo'],
  ['No personal contributions recorded yet.', 'Wala pang naitalang personal na donasyon.', 'Wala pay natala nga personal nga donasyon.'],
  ['No receipts match your filters', 'Walang resibong tumugma sa filter', 'Walay resibo nga mitakdo sa filter'],

  // ── Relief Radar & Map Controls ──
  ['Tactical', 'Taktikal', 'Taktikal'],
  ['Terrain', 'Lupain', 'Yuta'],
  ['Satellite', 'Satellite', 'Satellite'],
  ['Street', 'Kalsada', 'Dalan'],
  ['Vector', 'Vector', 'Vector'],
  ['Center', 'Igitna', 'Itunga'],
  ['Fullscreen', 'Buong Screen', 'Tibuok Screen'],
  ['Exit Fullscreen', 'Lumabas sa Buong Screen', 'Gawas sa Tibuok Screen'],
  ['Support Mission', 'Suportahan ang Misyon', 'Suportahi ang Misyon'],
  ['All Provinces', 'Lahat ng Lalawigan', 'Tanan nga Probinsya'],
  ['SEVERITY', 'TINDI', 'KAGRABE'],
  ['Active Relief Corridors', 'Mga Aktibong Sona ng Tulong', 'Mga Aktibong Sona sa Tabang'],

  // ── NGO Dashboard Sub-tabs & Analytics ──
  ['Analytics & Reports', 'Analitika at mga Ulat', 'Analitika ug mga Report'],
  ['Export Report', 'I-export ang Ulat', 'I-export ang Report'],
  ['Export Excel / CSV / PDF', 'I-export sa Excel / CSV / PDF', 'I-export sa Excel / CSV / PDF'],
  ['Declare Direct Deposit', 'Magtala ng Direktang Deposito', 'Pagtala og Direktang Deposito'],
  ['Payout Channels', 'Mga Account na Tatanggap ng Pondo', 'Mga Account nga Modawat sa Pondo'],
  ['Campaign Title', 'Pamagat ng Kampanya', 'Titulo sa Kampanya'],
  ['Campaign Description', 'Paglalarawan ng Kampanya', 'Deskripsyon sa Kampanya'],
  ['Funding Goal (PHP)', 'Target na Pondo (PHP)', 'Target nga Pondo (PHP)'],
  ['Target Beneficiaries', 'Target na Benepisyaryo', 'Target nga Benepisyaryo'],
  ['Target Delivery Date', 'Target na Petsa ng Pamamahagi', 'Target nga Petsa sa Pagpanghatag'],
  ['Urgency Level', 'Antas ng Pangangailangan', 'Lebel sa Panginahanglan'],
  ['Upload Cover Photo', 'Mag-upload ng Larawan', 'Mag-upload og Hulagway'],
  ['Deploy Relief Campaign', 'Ilunsad ang Kampanya', 'Ilunsad ang Kampanya'],
  ['Donor Honor Roll', 'Talaan ng mga Donor', 'Listahan sa mga Donor'],
  ['Top Donors', 'Mga Nangungunang Donor', 'Mga Nag-unang Donor'],
  ['Top Organizations', 'Mga Nangungunang Organisasyon', 'Mga Nag-unang Organisasyon'],
  ['Live Donation Tracker', 'Live na Talaan ng Donasyon', 'Live nga Talaan sa Donasyon'],
  ['Recent Contributions', 'Mga Kamakailang Donasyon', 'Mga Bag-ong Donasyon'],
  ['Contribution Timeline', 'Kasaysayan ng Donasyon', 'Kasaysayan sa Donasyon'],
  ['Donation Activity Over Time', 'Daloy ng Donasyon sa Panahon', 'Dagan sa Donasyon sa Panahon'],
  ['Guided Tutorial', 'Gabay sa Paggamit', 'Giya sa Paggamit'],
  ['Need help?', 'Kailangan ng tulong?', 'Nagkinahanglan og tabang?'],
  ['Ask ReliefAI...', 'Magtanong sa ReliefAI...', 'Pangutana sa ReliefAI...'],
  ['Search campaigns, NGOs, provinces, or tags...', 'Maghanap ng kampanya, NGO, lalawigan, o tag...', 'Pangita og kampanya, NGO, probinsya, o tag...'],
  ['Search campaign, TX hash, or reference...', 'Maghanap ng kampanya, TX hash, o reference...', 'Pangita og kampanya, TX hash, o reference...'],
  ['Search campaign tags...', 'Maghanap ng tag...', 'Pangita og tag...'],
  ['Search NGOs...', 'Maghanap ng NGO...', 'Pangita og NGO...'],

  // ── Additional Settings, Profile, Checkout, KYC & Modal Labels ──
  ['Reset Filters', 'I-reset ang Filter', 'I-reset ang Filter'],
  ['Replace', 'Palitan', 'Ilisi'],
  ['Bank / Card', 'Bangko / Card', 'Bangko / Card'],
  ['Audit Proof', 'Patunay ng Audit', 'Pruweba sa Audit'],
  ['Official Donation Receipt', 'Opisyal na Resibo ng Donasyon', 'Opisyal nga Resibo sa Donasyon'],
  ['Verified On-Chain', 'Beripikado sa Blockchain', 'Beripikado sa Blockchain'],
  ['On-Chain', 'On-Chain', 'On-Chain'],
  ['Recipient', 'Tatanggap', 'Modawat'],
  ['QR attached', 'May nakakabit na QR', 'Naay QR nga gitaod'],
  ['Inspect', 'Suriin', 'Susiha'],
  ['Pending submission', 'Naghihintay ng pagsusumite', 'Nagpaabot sa pagsumiter'],
  ['Disable 2FA', 'I-disable ang 2FA', 'I-disable ang 2FA'],
  ['Enable 2FA', 'I-enable ang 2FA', 'I-enable ang 2FA'],
  ['Donate anonymously', 'Mag-donate nang hindi nagpapakilala', 'Pagdonar nga walay ngalan'],
  ['Hide your name on the public campaign ledger', 'Itago ang iyong pangalan sa pampublikong talaan ng kampanya', 'Tagoa ang imong ngalan sa publikong talaan sa kampanya'],
  ['BBDRTS fee', 'Bayad sa BBDRTS', 'Bayad sa BBDRTS'],
  ['Audit ledger', 'Talaan ng Audit', 'Talaan sa Audit'],
  ['Donation Amount (PHP)', 'Halaga ng Donasyon (PHP)', 'Kantidad sa Donasyon (PHP)'],
  ['Deactivating Campaign', 'Isinasara ang Kampanya', 'Gisirado ang Kampanya'],
  ['Official Verification Document / Press Release', 'Opisyal na Dokumento ng Beripikasyon', 'Opisyal nga Dokumento sa Beripikasyon'],
  ['Field evidence', 'Ebidensya mula sa lugar', 'Ebidensya gikan sa dapit'],
  ['Donate to Campaign', 'Mag-donate sa Kampanya', 'Pagdonar sa Kampanya'],
  ['Response desk', 'Sentro ng Pagtugon', 'Sentro sa Pagtubag'],
  ['SEC Registration Number', 'Numero ng Rehistro sa SEC', 'Numero sa Rehistro sa SEC'],
  ['BIR Tax Identification (TIN)', 'BIR Tax Identification (TIN)', 'BIR Tax Identification (TIN)'],
  ['Registered Office Address', 'Address ng Rehistradong Opisina', 'Address sa Rehistradong Opisina'],
  ['On file', 'Nakatago sa talaan', 'Nakatala na'],
  ['ID Type', 'Uri ng ID', 'Klase sa ID'],
  ['Document Number', 'Numero ng Dokumento', 'Numero sa Dokumento'],
  ['Public Profile', 'Pampublikong Profile', 'Publikong Profile'],
  ['Contact Number', 'Numero ng Telepono', 'Numero sa Telepono'],
  ['About / Bio', 'Tungkol sa Akin / Bio', 'Mahitungod Kanako / Bio'],
  ['Optional details', 'Mga opsyonal na detalye', 'Opsyonal nga mga detalye'],
  ['Public Visibility', 'Pampublikong Pagkakakilanlan', 'Publikong Pagkailhanan'],
  ['Anonymous Donor Mode', 'Anonymous Donor Mode', 'Anonymous Donor Mode'],
  ['Mask your name on public donor feeds.', 'Itago ang iyong pangalan sa pampublikong talaan ng mga donor.', 'Tagoa ang imong ngalan sa publikong listahan sa mga donor.'],
  ['Regulatory Accreditation', 'Akreditasyon mula sa Pamahalaan', 'Akreditasyon gikan sa Gobyerno'],
  ['Not configured', 'Hindi pa naka-set', 'Wala pa ma-set'],
  ['Update regulatory IDs via Edit Profile.', 'I-update ang iyong mga regulatory ID sa Edit Profile.', 'I-update ang imong mga regulatory ID sa Edit Profile.'],
  ['Payout Receiving Rails', 'Mga Account na Tatanggap ng Donasyon', 'Mga Account nga Modawat og Donasyon'],
  ['Gasless Relayer Active', 'Aktibo ang Libreng Relayer', 'Aktibo ang Libreng Relayer'],
  ['Public Organization Profile Studio', 'Studio ng Pampublikong Profile ng NGO', 'Studio sa Publikong Profile sa NGO'],
  ['Preview Public Profile', 'Silipin ang Pampublikong Profile', 'Tan-awa ang Publikong Profile'],
  ['Headquarters Address', 'Address ng Punong Tanggapan', 'Address sa Punong Opisina'],
  ['HQ Landmark / Logistics Base', 'Palatandaan ng Opisina / Logistics Base', 'Palatandaan sa Opisina / Logistics Base'],
  ['Primary Disaster Response Focus Areas', 'Pangunahing Saklaw ng Pagtugon sa Sakuna', 'Nag-unang Sakop sa Pagtubag sa Katalagman'],
  ['Dispatch Mobile Contact', 'Numero ng Dispatch Mobile', 'Numero sa Dispatch Mobile'],
  ['Official Website URL', 'Opisyal na Website URL', 'Opisyal nga Website URL'],
  ['Official Social Media Page', 'Opisyal na Social Media Page', 'Opisyal nga Social Media Page'],
  ['Hero Cover Banner URL', 'URL ng Cover Banner', 'URL sa Cover Banner'],
  ['Upload QR', 'Mag-upload ng QR', 'Mag-upload og QR'],
  ['Active defaults auto-route to donor checkout', 'Awtomatikong ginagamit sa checkout ng donor', 'Awtomatikong gigamit sa checkout sa donor'],
  ['No Reusable QR Codes Yet', 'Wala Pang Naka-save na QR Code', 'Wala Pay Naka-save nga QR Code'],
  ['Upload First QR Code', 'Mag-upload ng Unang QR Code', 'Mag-upload og Unang QR Code'],
  ['Enlarge', 'Palakihin', 'Padak-a'],
  ['Set as Active Default', 'Gawing Pangunahing Default', 'Himuong Nag-unang Default'],
  ['Replace on All Campaigns', 'Palitan sa Lahat ng Kampanya', 'Ilisi sa Tanan nga Kampanya'],
  ['Download Voucher', 'I-download ang Voucher', 'I-download ang Voucher'],
  ['Gasless Sepolia Audit Contract', 'Libreng Sepolia Audit Contract', 'Libreng Sepolia Audit Contract'],
  ['Relayer Active', 'Aktibo ang Relayer', 'Aktibo ang Relayer'],
  ['Public Audit Contract', 'Pampublikong Audit Contract', 'Publikong Audit Contract'],
  ['Backdrop Blur Effects', 'Epekto ng Backdrop Blur', 'Epekto sa Backdrop Blur'],
  ['Translucent surfaces on top bars and modals.', 'Banayad na transparent na disenyo sa top bar at mga modal.', 'Hinay nga transparent nga disenyo sa top bar ug mga modal.'],
  ['Email Contribution Receipts', 'Mga Resibo ng Donasyon sa Email', 'Mga Resibo sa Donasyon sa Email'],
  ['Urgent Calamity Alerts', 'Mga Agarang Alerto sa Sakuna', 'Mga Dinaliang Alerto sa Katalagman'],
  ['Interactive Walkthrough', 'Gabay sa Paggamit ng Portal', 'Giya sa Paggamit sa Portal'],
  ['Replay the guided tour for your portal.', 'Ulitin ang gabay na tour para sa iyong portal.', 'Balika ang giya nga tour alang sa imong portal.'],
  ['Replay Tour', 'Ulitin ang Tour', 'Balika ang Tour'],
  ['Change Email', 'Palitan ang Email', 'Ilisi ang Email'],
  ['Your Account', 'Iyong Account', 'Imong Account'],
  ['Security & Sessions', 'Seguridad at mga Sesyon', 'Seguridad ug mga Sesyon'],
  ['Notification Preferences', 'Mga Kagustuhan sa Abiso', 'Mga Gusto sa Pahibalo'],
  ['Privacy Controls', 'Kontrol sa Pribasiya', 'Kontrol sa Pribasiya'],
  ['Saved QR Vouchers', 'Mga Naka-save na QR Voucher', 'Mga Naka-save nga QR Voucher']
];

// Build O(1) normalized lookup tables (merging core + deep-scanned extended phrase packs)
function normalizeLookupKey(s) {
  return String(s || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const EXACT_MAP = { fil: new Map(), ceb: new Map() };
for (const [en, fil, ceb] of [...PHRASE_PAIRS, ...EXTENDED_PHRASE_PAIRS, ...TOUR_PHRASE_PAIRS, ...MODAL_COMPLIANCE_PHRASE_PAIRS]) {
  const key = normalizeLookupKey(en);
  if (!key) continue;
  if (!EXACT_MAP.fil.has(key)) EXACT_MAP.fil.set(key, fil);
  if (!EXACT_MAP.ceb.has(key)) EXACT_MAP.ceb.set(key, ceb);
}

// Parameterized regex templates for dynamic counts, dates, progress, and statuses
const REGEX_TEMPLATES = [
  // Relative times
  {
    re: /^(\d+)m ago$/i,
    fil: (_, n) => `${n} min nakalipas`,
    ceb: (_, n) => `${n} min ang milabay`
  },
  {
    re: /^(\d+)h ago$/i,
    fil: (_, n) => `${n} oras nakalipas`,
    ceb: (_, n) => `${n} oras ang milabay`
  },
  {
    re: /^(\d+)d ago$/i,
    fil: (_, n) => `${n} araw nakalipas`,
    ceb: (_, n) => `${n} adlaw ang milabay`
  },
  {
    re: /^(\d+)w ago$/i,
    fil: (_, n) => `${n} linggo nakalipas`,
    ceb: (_, n) => `${n} semana ang milabay`
  },
  {
    re: /^(\d+)mo ago$/i,
    fil: (_, n) => `${n} buwan nakalipas`,
    ceb: (_, n) => `${n} bulan ang milabay`
  },
  {
    re: /^(\d+)y ago$/i,
    fil: (_, n) => `${n} taon nakalipas`,
    ceb: (_, n) => `${n} tuig ang milabay`
  },
  // Notification counters & badges
  {
    re: /^(\d+)\s+New$/i,
    fil: (_, n) => `${n} Bago`,
    ceb: (_, n) => `${n} Bag-o`
  },
  {
    re: /^(\d+)\s+items?$/i,
    fil: (_, n) => `${n} aytem`,
    ceb: (_, n) => `${n} ka butang`
  },
  {
    re: /^(\d+)d left$/i,
    fil: (_, n) => `${n} araw natitira`,
    ceb: (_, n) => `${n} adlaw nahibilin`
  },
  {
    re: /^(\d+)\s+days? left$/i,
    fil: (_, n) => `${n} araw natitira`,
    ceb: (_, n) => `${n} ka adlaw nahibilin`
  },
  {
    re: /^No\s+([a-z_\s]+?)\s+notifications\.$/i,
    fil: () => 'Walang mga abiso sa kategoryang ito.',
    ceb: () => 'Walay mga pahibalo niining kategorya.'
  },
  // Campaign counts & progress
  {
    re: /^(\d[\d,]*)\s+donations?$/i,
    fil: (_, n) => `${n} donasyon`,
    ceb: (_, n) => `${n} ka donasyon`
  },
  {
    re: /^(\d[\d,]*)\s+photos?$/i,
    fil: (_, n) => `${n} larawan`,
    ceb: (_, n) => `${n} ka hulagway`
  },
  {
    re: /^(\d[\d,]*)\s+Causes$/i,
    fil: (_, n) => `${n} Kampanya`,
    ceb: (_, n) => `${n} ka Kampanya`
  },
  {
    re: /^(\d+(?:\.\d+)?)%\s+funded$/i,
    fil: (_, pct) => `${pct}% nalikom`,
    ceb: (_, pct) => `${pct}% natigom`
  },
  {
    re: /^raised of\s+(₱[\d,]+(?:\.\d+)?)\s+goal$/i,
    fil: (_, goal) => `nalikom sa ${goal} na target`,
    ceb: (_, goal) => `natigom sa ${goal} nga target`
  },
  {
    re: /^raised of\s+(₱[\d,]+(?:\.\d+)?)$/i,
    fil: (_, goal) => `nalikom sa ${goal}`,
    ceb: (_, goal) => `natigom sa ${goal}`
  },
  {
    re: /^(₱[\d,]+(?:\.\d+)?)\s+left$/i,
    fil: (_, amt) => `${amt} pang kulang`,
    ceb: (_, amt) => `${amt} pa ang kulang`
  },
  {
    re: /^Due\s+(.+)$/i,
    fil: (_, d) => `Hanggang ${d}`,
    ceb: (_, d) => `Hangtod ${d}`
  },
  {
    re: /^(\d+)\s+more\s+tags?$/i,
    fil: (_, n) => `+${n} pang tag`,
    ceb: (_, n) => `+${n} pa ka tag`
  },
  {
    re: /^Page\s+(\d+)\s+of\s+(\d+)$/i,
    fil: (_, cur, tot) => `Pahina ${cur} sa ${tot}`,
    ceb: (_, cur, tot) => `Panid ${cur} sa ${tot}`
  },
  {
    re: /^Showing\s+(\d+)\s+of\s+(\d+)\s+campaigns$/i,
    fil: (_, a, b) => `Ipinapakita ang ${a} sa ${b} kampanya`,
    ceb: (_, a, b) => `Gipakita ang ${a} sa ${b} ka kampanya`
  },
  {
    re: /^Active\s+\((\d+)\)$/i,
    fil: (_, n) => `Aktibo (${n})`,
    ceb: (_, n) => `Aktibo (${n})`
  },
  {
    re: /^Concluded\s+\((\d+)\)$/i,
    fil: (_, n) => `Tapos na (${n})`,
    ceb: (_, n) => `Nahuman na (${n})`
  },
  {
    re: /^All Drives\s+\((\d+)\)$/i,
    fil: (_, n) => `Lahat ng Kampanya (${n})`,
    ceb: (_, n) => `Tanan nga Kampanya (${n})`
  },
  {
    re: /^View all\s+(\d+)\s+notarized receipts$/i,
    fil: (_, n) => `Tingnan lahat ng ${n} notaryadong resibo`,
    ceb: (_, n) => `Tan-awa tanan nga ${n} notaryadong resibo`
  },
  {
    re: /^View Relief Proof\s+\((₱[\d,]+(?:\.\d+)?)\)$/i,
    fil: (_, amt) => `Tingnan ang Patunay ng Tulong (${amt})`,
    ceb: (_, amt) => `Tan-awa ang Pruweba sa Tabang (${amt})`
  },
  {
    re: /^(\d+)\s+active$/i,
    fil: (_, n) => `${n} aktibo`,
    ceb: (_, n) => `${n} aktibo`
  },
  {
    re: /^(\d+)\s+concluded$/i,
    fil: (_, n) => `${n} tapos na`,
    ceb: (_, n) => `${n} nahuman na`
  },
  {
    re: /^(\d+)%\s+of combined relief goals$/i,
    fil: (_, pct) => `${pct}% ng kabuuang target na pondo`,
    ceb: (_, pct) => `${pct}% sa kinatibuk-ang target nga pondo`
  },
  {
    re: /^(\d+)\s+donations?\s+·\s+(\d+)%\s+of total$/i,
    fil: (_, n, pct) => `${n} donasyon · ${pct}% ng kabuuan`,
    ceb: (_, n, pct) => `${n} ka donasyon · ${pct}% sa kinatibuk-an`
  },
  {
    re: /^Organized by\s+(.+)$/i,
    fil: (_, org) => `Pinamamahalaan ng ${org}`,
    ceb: (_, org) => `Gidumala sa ${org}`
  },
  {
    re: /^Goal:\s*(₱[\d,]+(?:\.\d+)?)$/i,
    fil: (_, amt) => `Target: ${amt}`,
    ceb: (_, amt) => `Target: ${amt}`
  },
  {
    re: /^~?(\d[\d,]*)\s+families funded\s+\(of\s+(\d[\d,]*)\s+target\)$/i,
    fil: (_, a, b) => `~${a} pamilya ang natulungan (sa ${b} target)`,
    ceb: (_, a, b) => `~${a} ka pamilya ang natabangan (sa ${b} target)`
  },
  {
    re: /^Step\s+(\d+)\s+of\s+(\d+)$/i,
    fil: (_, a, b) => `Hakbang ${a} ng ${b}`,
    ceb: (_, a, b) => `Lakang ${a} sa ${b}`
  },
  {
    re: /^(\d+)-step spotlight tour$/i,
    fil: (_, n) => `${n}-hakbang na gabay sa paggamit`,
    ceb: (_, n) => `${n}-lakang nga giya sa paggamit`
  },
  {
    re: /^BBDRTS\s*·\s*(.+)$/i,
    fil: (_, rest) => {
      const t = translateUiText(rest, 'fil');
      return t !== rest ? `BBDRTS · ${t}` : null;
    },
    ceb: (_, rest) => {
      const t = translateUiText(rest, 'ceb');
      return t !== rest ? `BBDRTS · ${t}` : null;
    }
  },
  {
    re: /^(.+?)\s+Walkthrough$/i,
    fil: (_, role) => `Gabay sa ${translateUiText(role, 'fil')}`,
    ceb: (_, role) => `Giya sa ${translateUiText(role, 'ceb')}`
  },
  {
    re: /^(.+?)\s+Guide$/i,
    fil: (_, name) => `Gabay: ${translateUiText(name, 'fil')}`,
    ceb: (_, name) => `Giya: ${translateUiText(name, 'ceb')}`
  },
  {
    re: /^Page guide for\s+(.+)$/i,
    fil: (_, name) => `Gabay sa pahina para sa ${translateUiText(name, 'fil')}`,
    ceb: (_, name) => `Giya sa panid alang sa ${translateUiText(name, 'ceb')}`
  },
  {
    re: /^Open page guide for\s+(.+)$/i,
    fil: (_, name) => `Buksan ang gabay sa pahina para sa ${translateUiText(name, 'fil')}`,
    ceb: (_, name) => `Ablihi ang giya sa panid alang sa ${translateUiText(name, 'ceb')}`
  },
  {
    re: /^Explore the features and live controls available on\s+(.+)\.$/i,
    fil: (_, name) => `Tuklasin ang mga feature at live na kontrol na magagamit sa ${translateUiText(name, 'fil')}.`,
    ceb: (_, name) => `Susiha ang mga feature ug live nga kontrol nga magamit sa ${translateUiText(name, 'ceb')}.`
  },
  {
    re: /^(\d+)\s+remaining$/i,
    fil: (_, n) => `${n} natitira`,
    ceb: (_, n) => `${n} nahibilin`
  },
  {
    re: /^(\d+)\s+selected$/i,
    fil: (_, n) => `${n} napili`,
    ceb: (_, n) => `${n} napili`
  },
  {
    re: /^(\d+)\s+results?$/i,
    fil: (_, n) => `${n} resulta`,
    ceb: (_, n) => `${n} ka resulta`
  },
  {
    re: /^●\s+(.+)$/,
    fil: (_, rest) => {
      const t = translateUiText(rest, 'fil');
      return t !== rest ? `● ${t}` : null;
    },
    ceb: (_, rest) => {
      const t = translateUiText(rest, 'ceb');
      return t !== rest ? `● ${t}` : null;
    }
  },
  {
    re: /^Member since\s+(.+)$/i,
    fil: (_, dateStr) => `Miyembro mula ${dateStr}`,
    ceb: (_, dateStr) => `Miyembro sukad ${dateStr}`
  },
  {
    re: /^(\d[\d,]*)\s+donations?$/i,
    fil: (_, n) => `${n} donasyon`,
    ceb: (_, n) => `${n} ka donasyon`
  },
  {
    re: /^\((\d[\d,]*)\s+donations?\)$/i,
    fil: (_, n) => `(${n} donasyon)`,
    ceb: (_, n) => `(${n} ka donasyon)`
  },
  {
    re: /^No matches in\s+(.+)$/i,
    fil: (_, doc) => `Walang nakitang tugma sa ${translateUiText(doc, 'fil')}`,
    ceb: (_, doc) => `Walay nakit-ang motakdo sa ${translateUiText(doc, 'ceb')}`
  },
  {
    re: /^View\s+(.+?)'s public profile$/i,
    fil: (_, name) => `Tingnan ang pampublikong profile ni ${name}`,
    ceb: (_, name) => `Tan-awa ang publikong profile ni ${name}`
  }
];

function lookupSingle(norm, map, lang, rawTrimmed = '') {
  if (!norm) return null;

  // 1. Direct exact phrase match
  const exact = map.get(norm);
  if (exact) return exact;

  // 2. Trailing colon (e.g. "Managing NGO:" -> "Namamahalang NGO:")
  if (norm.endsWith(':')) {
    const base = map.get(norm.slice(0, -1).trim());
    if (base) return `${base}:`;
  }

  // 3. Trailing arrow variant (e.g. "View all →" or "Sepolia Etherscan ↗")
  const arrowMatch = norm.match(/^(.+?)\s*([→↗▾▸‹›])$/);
  if (arrowMatch) {
    const base = map.get(arrowMatch[1].trim());
    if (base) return `${base} ${arrowMatch[2]}`;
  }

  // 4. Parenthetical count suffix (e.g. "Donations (5)", "Pending (3)", "Active (12)")
  const countMatch = norm.match(/^(.+?)\s*\((\d[\d,]*)\)$/);
  if (countMatch) {
    const base = map.get(countMatch[1].trim());
    if (base) return `${base} (${countMatch[2]})`;
  }

  // 5. Parameterized regex template match (preserve original casing for captured proper names)
  const regexSource = (rawTrimmed || norm).replace(/\s+/g, ' ').trim();
  for (const tpl of REGEX_TEMPLATES) {
    const m = regexSource.match(tpl.re);
    if (m) {
      const fn = tpl[lang];
      if (fn) {
        const out = fn(...m);
        if (out) return out;
      }
    }
  }

  return null;
}

/**
 * Translate a UI text string if it matches a known system phrase, composite badge, or template.
 * Returns the original string untouched if not a known system UI phrase
 * (guarantees campaign titles, org names, donor names, emails, and hashes are never corrupted).
 */
export function translateUiText(raw, lang = 'en') {
  if (!raw || typeof raw !== 'string' || lang === 'en') return raw;
  const map = EXACT_MAP[lang];
  if (!map) return raw;

  const leading = raw.match(/^\s*/)?.[0] || '';
  const trailing = raw.match(/\s*$/)?.[0] || '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 520) return raw;

  // Never touch hashes, URLs, emails, pure numbers/currency
  if (
    /^0x[a-f0-9]+/i.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ||
    /^[₱$€£+\-.,\d\s%()/:·•]+$/.test(trimmed)
  ) {
    return raw;
  }

  const norm = normalizeLookupKey(trimmed);

  // Direct / colon / arrow / count / regex lookup
  const hit = lookupSingle(norm, map, lang, trimmed);
  if (hit) return `${leading}${hit}${trailing}`;

  // Composite dot/bullet separated badges (e.g. "Active · OpenZeppelin" or "0% Commission · Verified")
  const sepMatch = trimmed.match(/\s([·•])\s/);
  if (sepMatch) {
    const sep = sepMatch[1];
    const parts = trimmed.split(new RegExp(`\\s*${sep}\\s*`));
    if (parts.length >= 2 && parts.length <= 5) {
      let changedCount = 0;
      const mapped = parts.map((p) => {
        const pNorm = normalizeLookupKey(p);
        const t = lookupSingle(pNorm, map, lang, p.trim());
        if (t && t.toLowerCase() !== pNorm) {
          changedCount += 1;
          return t;
        }
        return p;
      });
      if (changedCount > 0) {
        return `${leading}${mapped.join(` ${sep} `)}${trailing}`;
      }
    }
  }

  return raw;
}

/**
 * Localizes system-generated Notification titles & messages (preserving campaign titles,
 * organization names, Peso amounts, and reference codes verbatim).
 */
export function localizeNotificationContent(title = '', message = '', lang = 'en') {
  if (lang === 'en') return { title, message };
  const isFil = lang === 'fil';

  let outTitle = String(title || '');
  let outMsg = String(message || '');

  // ── Title templates ──
  const titleRules = [
    [
      /^Welcome to BBDRTS Protocol$/i,
      () => (isFil ? 'Maligayang Pagdating sa BBDRTS Protocol' : 'Maayong Pag-abot sa BBDRTS Protocol')
    ],
    [
      /^SEC Anti-Bias Compliance Active$/i,
      () => (isFil ? 'Aktibo ang Pagsusuring SEC Anti-Bias' : 'Aktibo ang Pagsusi sa SEC Anti-Bias')
    ],
    [
      /^Organization Account Activated$/i,
      () => (isFil ? 'Aktibo na ang Account ng Organisasyon' : 'Aktibo na ang Account sa Organisasyon')
    ],
    [
      /^Gasless Blockchain Audit Trail Active$/i,
      () => (isFil ? 'Aktibo ang Libreng Blockchain Audit Trail' : 'Aktibo ang Libreng Blockchain Audit Trail')
    ],
    [
      /^Compliance Audit Desk Online$/i,
      () => (isFil ? 'Online ang Compliance Audit Desk' : 'Online ang Compliance Audit Desk')
    ],
    [
      /^Sepolia EVM Node Connected$/i,
      () => (isFil ? 'Konektado ang Sepolia EVM Node' : 'Konektado ang Sepolia EVM Node')
    ],
    [
      /^Relief Disbursed:\s*(.+)$/i,
      (_, camp) => (isFil ? `Naipamahaging Tulong: ${camp}` : `Naapod-apod nga Tabang: ${camp}`)
    ],
    [
      /^Instant Donation Verified:\s*(₱[\d,]+(?:\.\d+)?)\s+via\s+(.+)$/i,
      (_, amt, method) =>
        isFil
          ? `Beripikadong Donasyon: ${amt} gamit ang ${method}`
          : `Beripikadong Donasyon: ${amt} pinaagi sa ${method}`
    ],
    [
      /^Direct Deposit Matched & Verified:\s*(₱[\d,]+(?:\.\d+)?)$/i,
      (_, amt) =>
        isFil
          ? `Naitugma at Beripikado ang Deposito: ${amt}`
          : `Nitakdo ug Beripikado ang Deposito: ${amt}`
    ],
    [
      /^New\s+(.+?)\s+Slip Awaiting Verification$/i,
      (_, method) =>
        isFil
          ? `Bagong Resibo ng ${method} na Naghihintay ng Beripikasyon`
          : `Bag-ong Resibo sa ${method} nga Nagpaabot og Beripikasyon`
    ],
    [
      /^Donation Verification Failed:\s*(.+)$/i,
      (_, method) =>
        isFil
          ? `Hindi Nakumpirma ang Donasyon: ${method}`
          : `Wala Makumpirma ang Donasyon: ${method}`
    ],
    [
      /^Discrepancy Alert:\s*Credited\s+(₱[\d,]+(?:\.\d+)?)\s+Instead of\s+(₱[\d,]+(?:\.\d+)?)\s*\(([-+]?₱[\d,]+(?:\.\d+)?)\s*(Shortage|Over-Credit)\)$/i,
      (_, cred, decl, diff, kind) => {
        const isShort = kind.toLowerCase() === 'shortage';
        return isFil
          ? `Alerto sa Pagkakaiba: Na-credit ang ${cred} imbes na ${decl} (${diff} ${isShort ? 'Kulang' : 'Sobra'})`
          : `Alerto sa Kalainan: Na-credit ang ${cred} imbes nga ${decl} (${diff} ${isShort ? 'Kulang' : 'Sobra'})`;
      }
    ],
    [
      /^Donation Verified:\s*(₱[\d,]+(?:\.\d+)?)\s+via\s+(.+)$/i,
      (_, amt, method) =>
        isFil
          ? `Beripikadong Donasyon: ${amt} gamit ang ${method}`
          : `Beripikadong Donasyon: ${amt} pinaagi sa ${method}`
    ],
    [
      /^Donation Verified(?:[:\s-]+(.+))?$/i,
      (_, rest) =>
        rest
          ? `Beripikadong Donasyon: ${rest}`
          : 'Beripikadong Donasyon'
    ],
    [
      /^NGO Credit\s+(Shortage|Over-Credit)\s+Flagged\s*\(([^)]+)\)$/i,
      (_, kind, diff) => {
        const isShort = kind.toLowerCase() === 'shortage';
        return isFil
          ? `May Na-flag na ${isShort ? 'Kulang' : 'Sobra'} sa Credit ng NGO (${diff})`
          : `May Na-flag nga ${isShort ? 'Kulang' : 'Sobra'} sa Credit sa NGO (${diff})`;
      }
    ],
    [
      /^Audit Dispute Filed\s*\(([^)]+)\):\s*(.+)$/i,
      (_, code, kind) =>
        isFil
          ? `Bagong Disputa sa Audit (${code}): ${translateUiText(kind, 'fil')}`
          : `Bag-ong Disputa sa Audit (${code}): ${translateUiText(kind, 'ceb')}`
    ],
    [
      /^NGO Counter-Proof Submitted\s*\(([^)]+)\)$/i,
      (_, code) =>
        isFil
          ? `Nagsumite ang NGO ng Patunay (${code})`
          : `Misumiter ang NGO og Pruweba (${code})`
    ],
    [
      /^Audit Dispute\s+(\S+)\s+Closed:\s*(.+)$/i,
      (_, code, st) =>
        isFil
          ? `Isinara ang Disputa ${code}: ${translateUiText(st, 'fil')}`
          : `Gisirado ang Disputa ${code}: ${translateUiText(st, 'ceb')}`
    ],
    [
      /^Accreditation Approved \(AI Vision\)$/i,
      () => (isFil ? 'Naaprubahan ang Akreditasyon (AI Vision)' : 'Naaprubahan ang Akreditasyon (AI Vision)')
    ],
    [
      /^Accreditation Verification Notice$/i,
      () => (isFil ? 'Abiso sa Beripikasyon ng Akreditasyon' : 'Pahibalo sa Beripikasyon sa Akreditasyon')
    ],
    [
      /^SEC Accreditation\s+(Approved|Rejected|Pending)$/i,
      (_, st) => {
        const mapSt = {
          approved: isFil ? 'Naaprubahan' : 'Naaprubahan',
          rejected: isFil ? 'Tinanggihan' : 'Gisalikway',
          pending: isFil ? 'Nakabinbin' : 'Nagpaabot'
        };
        return `SEC Accreditation: ${mapSt[st.toLowerCase()] || st}`;
      }
    ],
    [
      /^Donor Audit Dispute Logged\s*\(([^)]+)\)$/i,
      (_, code) => (isFil ? `Naitala ang Disputa ng Donor (${code})` : `Natala ang Disputa sa Donor (${code})`)
    ],
    [
      /^NGO Responded to Dispute\s+(.+)$/i,
      (_, code) => (isFil ? `Tumugon ang NGO sa Disputa ${code}` : `Mitubag ang NGO sa Disputa ${code}`)
    ],
    [
      /^Audit Dispute\s+([^:]+):\s*(.+)$/i,
      (_, code, st) => (isFil ? `Disputa sa Audit ${code}: ${translateUiText(st, 'fil')}` : `Disputa sa Audit ${code}: ${translateUiText(st, 'ceb')}`)
    ],
    [
      /^Audit Dispute\s+(\S+)\s+Adjusted & Closed$/i,
      (_, code) => (isFil ? `Disputa ${code}: Inayos at Isinara` : `Disputa ${code}: Gi-adjust ug Gisirado`)
    ]
  ];

  for (const [re, fn] of titleRules) {
    const m = outTitle.match(re);
    if (m) {
      outTitle = fn(...m);
      break;
    }
  }

  // ── Message body templates ──
  const msgRules = [
    [
      /^Your verified donor account is active\. You can now contribute to transparent relief campaigns and verify immutable Sepolia blockchain receipts\.?$/i,
      () =>
        isFil
          ? 'Aktibo na ang iyong beripikadong donor account. Maaari ka nang magbigay sa mga kampanya at suriin ang mga resibo sa Sepolia blockchain.'
          : 'Aktibo na ang imong beripikadong donor account. Mahimo na ka modonar sa mga kampanya ug susihon ang mga resibo sa Sepolia blockchain.'
    ],
    [
      /^All accredited humanitarian organizations are verified under Republic Act 11232 by the Admin Compliance Desk\.?$/i,
      () =>
        isFil
          ? 'Ang lahat ng akreditadong organisasyon ay beripikado sa ilalim ng Republic Act 11232 ng Admin Compliance Desk.'
          : 'Ang tanang akreditadong organisasyon beripikado ubos sa Republic Act 11232 sa Admin Compliance Desk.'
    ],
    [
      /^Your non-profit dashboard is ready\. Submit or review SEC registration to deploy verified disaster relief operations\.?$/i,
      () =>
        isFil
          ? 'Handa na ang iyong NGO dashboard. Isumite o suriin ang SEC registration upang makapaglunsad ng beripikadong kampanya.'
          : 'Andam na ang imong NGO dashboard. Isumite o susiha ang SEC registration aron makalunsad og beripikadong kampanya.'
    ],
    [
      /^All verified PHP donations and relief disbursements are notarized gaslessly on Ethereum Sepolia\.?$/i,
      () =>
        isFil
          ? 'Lahat ng beripikadong donasyon sa PHP at pamamahagi ng tulong ay nakatala nang libre sa Ethereum Sepolia.'
          : 'Tanan nga beripikadong donasyon sa PHP ug pagpanghatag sa tabang nakatala nga libre sa Ethereum Sepolia.'
    ],
    [
      /^(.+?)\s+disbursed\s+(₱[\d,]+(?:\.\d+)?)\s+directly to\s+(.+?)\.(.*)$/i,
      (_, org, amt, ben, rest) =>
        isFil
          ? `Direktang ipinamahagi ng ${org} ang ${amt} para sa ${ben}.${rest ? ' Beripikado ang patunay at larawan sa Sepolia.' : ''}`
          : `Direktang giapod-apod sa ${org} ang ${amt} alang sa ${ben}.${rest ? ' Beripikado ang pruweba ug hulagway sa Sepolia.' : ''}`
    ],
    [
      /^Your\s+(₱[\d,]+(?:\.\d+)?)\s+contribution to\s+("[^"]+")\s*(.*)$/i,
      (_, amt, camp, rest) => {
        const refMatch = rest.match(/Ref(?:erence)?:\s*([\w-]+)/i);
        const refPart = refMatch ? ` (Ref: ${refMatch[1]})` : '';
        return isFil
          ? `Beripikado na ang iyong kontribusyon na ${amt} para sa ${camp}${refPart} at naitala sa Sepolia blockchain.`
          : `Beripikado na ang imong kontribusyon nga ${amt} alang sa ${camp}${refPart} ug natala sa Sepolia blockchain.`;
      }
    ],
    [
      /^Received a new payment slip of\s+(₱[\d,]+(?:\.\d+)?)\s+for\s+("[^"]+")\s+via\s+([^.]+)\.(.*)$/i,
      (_, amt, camp, method, rest) =>
        isFil
          ? `Nakatanggap ng bagong resibo na ${amt} para sa ${camp} gamit ang ${method}.${rest}`
          : `Nakadawat og bag-ong resibo nga ${amt} alang sa ${camp} pinaagi sa ${method}.${rest}`
    ],
    [
      /^Your donation slip for\s+("[^"]+")\s+could not be confirmed by\s+([^.]+)\.(.*)$/i,
      (_, camp, org, rest) =>
        isFil
          ? `Hindi nakumpirma ng ${org} ang iyong resibo para sa ${camp}.${rest}`
          : `Wala makumpirma sa ${org} ang imong resibo alang sa ${camp}.${rest}`
    ],
    [
      /^The NGO received and logged your\s+(₱[\d,]+(?:\.\d+)?)\s+(.+?)\s+transfer\s+for\s+("[^"]+").*$/i,
      (_, amt, method, camp) =>
        isFil
          ? `Natanggap at naitala ng NGO ang iyong ${amt} (${method}) na padala para sa ${camp}.`
          : `Nadawat ug natala sa NGO ang imong ${amt} (${method}) nga padala alang sa ${camp}.`
    ],
    [
      /^(.+?)\s+has verified and confirmed receipt of your contribution for\s+("[^"]+")\.\s*Amount Credited to Campaign:\s*(₱[\d,]+(?:\.\d+)?)\.(.*)$/i,
      (_, org, camp, amt, rest) => {
        const refMatch = rest.match(/Ref:\s*([\w-]+)/i);
        const refPart = refMatch ? ` (Ref: ${refMatch[1]})` : '';
        return isFil
          ? `Kinumpirma at beripikado ng ${org} ang iyong kontribusyon para sa ${camp}. Halagang Na-credit: ${amt}. Nakatala sa blockchain ledger${refPart}.`
          : `Gikumpirma ug beripikado sa ${org} ang imong kontribusyon alang sa ${camp}. Kantidad nga Na-credit: ${amt}. Nakatala sa blockchain ledger${refPart}.`;
      }
    ],
    [
      /^ALERT:\s*(.+?)\s+credited\s+(₱[\d,]+(?:\.\d+)?)\s+for\s+("[^"]+"),\s*which is\s+(₱[\d,]+(?:\.\d+)?)\s+(LESS|MORE)\s+than your declared\s+(₱[\d,]+(?:\.\d+)?)\s+via\s+([^(]+)\(([^)]+)\)\.(.*)$/i,
      (_, org, cred, camp, diff, dir, decl, method, ref) => {
        const isLess = dir.toUpperCase() === 'LESS';
        return isFil
          ? `ALERTO: Na-credit ng ${org} ang ${cred} para sa ${camp}, na mas ${isLess ? 'mababa' : 'mataas'} nang ${diff} kumpara sa idineklara mong ${decl} sa ${method.trim()} (${ref}). Nakatala ito sa Sepolia. Buksan ang Aking mga Donasyon upang suriin o mag-file ng disputa.`
          : `ALERTO: Na-credit sa ${org} ang ${cred} alang sa ${camp}, nga mas ${isLess ? 'ubos' : 'taas'} og ${diff} kaysa sa imong gideklarang ${decl} sa ${method.trim()} (${ref}). Nakatala kini sa Sepolia. Ablihi ang Akong mga Donasyon aron susihon o mag-file og disputa.`;
      }
    ],
    [
      /^An administrator updated your dispute for\s+("[^"]+")\s+to\s+([^.]+)\.(.*)$/i,
      (_, camp, st, rest) =>
        isFil
          ? `In-update ng administrator ang iyong disputa para sa ${camp} sa katayuang ${translateUiText(st, 'fil')}.${rest}`
          : `Gi-update sa administrator ang imong disputa alang sa ${camp} ngadto sa ${translateUiText(st, 'ceb')}.${rest}`
    ],
    [
      /^(.+?)\s+submitted an audit response(.*?)for\s+("[^"]+").*$/i,
      (_, org, ev, camp) =>
        isFil
          ? `Nagsumite ang ${org} ng tugon sa audit${ev.includes('proof') ? ' at patunay' : ''} para sa ${camp}.`
          : `Misumiter ang ${org} og tubag sa audit${ev.includes('proof') ? ' ug pruweba' : ''} alang sa ${camp}.`
    ],
    [
      /^Governance review for\s+("[^"]+")\s*(.*)$/i,
      (_, camp, rest) =>
        isFil
          ? `Tapos na ang pagsusuri ng Admin para sa ${camp}. ${rest}`
          : `Nahuman na ang pagsusi sa Admin alang sa ${camp}. ${rest}`
    ],
    [
      /^Congratulations!\s*(.+?)\s+has been approved(.*)$/i,
      (_, org) =>
        isFil
          ? `Binabati ka! Naaprubahan na ang akreditasyon ng ${org} sa ilalim ng Republic Act 11232. Maaari ka nang maglunsad ng beripikadong kampanya.`
          : `Pahalipay! Naaprubahan na ang akreditasyon sa ${org} ubos sa Republic Act 11232. Mahimo ka nang maglunsad og beripikadong kampanya.`
    ]
  ];

  for (const [re, fn] of msgRules) {
    const m = outMsg.match(re);
    if (m) {
      outMsg = fn(...m);
      break;
    }
  }

  return { title: outTitle, message: outMsg };
}
