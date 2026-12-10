import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import PH_PROVINCES_GEOJSON from '../data/philippines_provinces.json';
import { getWorkspaceStrings } from '../data/workspaceTranslations';
import { computeBeneficiaryImpact } from '../utils/beneficiaryImpact';
import './DisasterRadarHeatmap.css';

// ── Philippine Geographical Centroids & Region Lookups (All 82 Official Provinces) ────
const PH_LOCATIONS = {
  // ── Region I – Ilocos Region ──
  'ilocos norte': { name: 'Ilocos Norte', region: 'Ilocos Region (Region I)', lat: 18.1960, lng: 120.5927 },
  'ilocos sur': { name: 'Ilocos Sur', region: 'Ilocos Region (Region I)', lat: 17.5705, lng: 120.3871 },
  'la union': { name: 'La Union', region: 'Ilocos Region (Region I)', lat: 16.6159, lng: 120.3209 },
  'pangasinan': { name: 'Pangasinan', region: 'Ilocos Region (Region I)', lat: 15.9758, lng: 120.3484 },

  // ── Region II – Cagayan Valley ──
  'batanes': { name: 'Batanes', region: 'Cagayan Valley (Region II)', lat: 20.4485, lng: 121.9708 },
  'cagayan': { name: 'Cagayan', region: 'Cagayan Valley (Region II)', lat: 17.6132, lng: 121.7270 },
  'isabela': { name: 'Isabela', region: 'Cagayan Valley (Region II)', lat: 16.9754, lng: 121.8107 },
  'nueva vizcaya': { name: 'Nueva Vizcaya', region: 'Cagayan Valley (Region II)', lat: 16.3225, lng: 121.1444 },
  'quirino': { name: 'Quirino', region: 'Cagayan Valley (Region II)', lat: 16.2750, lng: 121.5750 },

  // ── Region III – Central Luzon ──
  'aurora': { name: 'Aurora', region: 'Central Luzon (Region III)', lat: 15.7500, lng: 121.5500 },
  'bataan': { name: 'Bataan', region: 'Central Luzon (Region III)', lat: 14.6417, lng: 120.4770 },
  'bulacan': { name: 'Bulacan', region: 'Central Luzon (Region III)', lat: 14.8527, lng: 120.8160 },
  'nueva ecija': { name: 'Nueva Ecija', region: 'Central Luzon (Region III)', lat: 15.4865, lng: 120.9702 },
  'pampanga': { name: 'Pampanga', region: 'Central Luzon (Region III)', lat: 15.0343, lng: 120.6844 },
  'tarlac': { name: 'Tarlac', region: 'Central Luzon (Region III)', lat: 15.4802, lng: 120.5979 },
  'zambales': { name: 'Zambales', region: 'Central Luzon (Region III)', lat: 15.3167, lng: 120.0667 },

  // ── Region IV-A – CALABARZON ──
  'batangas': { name: 'Batangas', region: 'CALABARZON (Region IV-A)', lat: 13.7565, lng: 121.0583 },
  'cavite': { name: 'Cavite', region: 'CALABARZON (Region IV-A)', lat: 14.2833, lng: 120.9167 },
  'laguna': { name: 'Laguna', region: 'CALABARZON (Region IV-A)', lat: 14.2691, lng: 121.3986 },
  'quezon': { name: 'Quezon', region: 'CALABARZON (Region IV-A)', lat: 14.0269, lng: 121.9248 },
  'rizal': { name: 'Rizal', region: 'CALABARZON (Region IV-A)', lat: 14.6037, lng: 121.3084 },

  // ── Region IV-B – MIMAROPA ──
  'marinduque': { name: 'Marinduque', region: 'MIMAROPA (Region IV-B)', lat: 13.4167, lng: 121.9000 },
  'occidental mindoro': { name: 'Occidental Mindoro', region: 'MIMAROPA (Region IV-B)', lat: 13.0000, lng: 120.9167 },
  'oriental mindoro': { name: 'Oriental Mindoro', region: 'MIMAROPA (Region IV-B)', lat: 13.1500, lng: 121.3000 },
  'palawan': { name: 'Palawan', region: 'MIMAROPA (Region IV-B)', lat: 9.8349, lng: 118.7384 },
  'romblon': { name: 'Romblon', region: 'MIMAROPA (Region IV-B)', lat: 12.5500, lng: 122.2833 },

  // ── Region V – Bicol Region ──
  'albay': { name: 'Albay', region: 'Bicol Region (Region V)', lat: 13.1391, lng: 123.7438 },
  'camarines norte': { name: 'Camarines Norte', region: 'Bicol Region (Region V)', lat: 14.1167, lng: 122.9500 },
  'camarines sur': { name: 'Camarines Sur', region: 'Bicol Region (Region V)', lat: 13.6218, lng: 123.1948 },
  'catanduanes': { name: 'Catanduanes', region: 'Bicol Region (Region V)', lat: 13.7667, lng: 124.2333 },
  'masbate': { name: 'Masbate', region: 'Bicol Region (Region V)', lat: 12.3700, lng: 123.6300 },
  'sorsogon': { name: 'Sorsogon', region: 'Bicol Region (Region V)', lat: 12.9738, lng: 124.0058 },

  // ── Region VI – Western Visayas ──
  'aklan': { name: 'Aklan', region: 'Western Visayas (Region VI)', lat: 11.7076, lng: 122.3662 },
  'antique': { name: 'Antique', region: 'Western Visayas (Region VI)', lat: 10.7500, lng: 122.0000 },
  'capiz': { name: 'Capiz', region: 'Western Visayas (Region VI)', lat: 11.5853, lng: 122.7511 },
  'guimaras': { name: 'Guimaras', region: 'Western Visayas (Region VI)', lat: 10.5667, lng: 122.5833 },
  'iloilo': { name: 'Iloilo', region: 'Western Visayas (Region VI)', lat: 10.7202, lng: 122.5621 },

  // ── Region VII – Central Visayas ──
  'bohol': { name: 'Bohol', region: 'Central Visayas (Region VII)', lat: 9.8500, lng: 124.2000 },
  'cebu': { name: 'Cebu', region: 'Central Visayas (Region VII)', lat: 10.3157, lng: 123.8854 },
  'siquijor': { name: 'Siquijor', region: 'Central Visayas (Region VII)', lat: 9.2000, lng: 123.5500 },

  // ── Region VIII – Eastern Visayas ──
  'biliran': { name: 'Biliran', region: 'Eastern Visayas (Region VIII)', lat: 11.5500, lng: 124.5000 },
  'eastern samar': { name: 'Eastern Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.6000, lng: 125.4500 },
  'leyte': { name: 'Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.9500, lng: 124.8500 },
  'northern samar': { name: 'Northern Samar', region: 'Eastern Visayas (Region VIII)', lat: 12.4500, lng: 124.6500 },
  'samar': { name: 'Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.7500, lng: 124.9500 },
  'southern leyte': { name: 'Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.2500, lng: 124.9500 },

  // ── Region IX – Zamboanga Peninsula ──
  'sulu': { name: 'Sulu', region: 'Zamboanga Peninsula (Region IX)', lat: 6.0000, lng: 121.0000 },
  'zamboanga del norte': { name: 'Zamboanga del Norte', region: 'Zamboanga Peninsula (Region IX)', lat: 8.2500, lng: 123.0000 },
  'zamboanga del sur': { name: 'Zamboanga del Sur', region: 'Zamboanga Peninsula (Region IX)', lat: 7.8000, lng: 123.2500 },
  'zamboanga sibugay': { name: 'Zamboanga Sibugay', region: 'Zamboanga Peninsula (Region IX)', lat: 7.7500, lng: 122.7500 },

  // ── Region X – Northern Mindanao ──
  'bukidnon': { name: 'Bukidnon', region: 'Northern Mindanao (Region X)', lat: 8.1575, lng: 125.1278 },
  'camiguin': { name: 'Camiguin', region: 'Northern Mindanao (Region X)', lat: 9.1736, lng: 124.7297 },
  'lanao del norte': { name: 'Lanao del Norte', region: 'Northern Mindanao (Region X)', lat: 8.0000, lng: 124.0000 },
  'misamis occidental': { name: 'Misamis Occidental', region: 'Northern Mindanao (Region X)', lat: 8.3500, lng: 123.7500 },
  'misamis oriental': { name: 'Misamis Oriental', region: 'Northern Mindanao (Region X)', lat: 8.4542, lng: 124.6319 },

  // ── Region XI – Davao Region ──
  'davao de oro': { name: 'Davao de Oro', region: 'Davao Region (Region XI)', lat: 7.6000, lng: 126.0000 },
  'davao del norte': { name: 'Davao del Norte', region: 'Davao Region (Region XI)', lat: 7.5700, lng: 125.7500 },
  'davao del sur': { name: 'Davao del Sur', region: 'Davao Region (Region XI)', lat: 6.8500, lng: 125.3500 },
  'davao occidental': { name: 'Davao Occidental', region: 'Davao Region (Region XI)', lat: 6.0000, lng: 125.6000 },
  'davao oriental': { name: 'Davao Oriental', region: 'Davao Region (Region XI)', lat: 7.3000, lng: 126.3000 },

  // ── Region XII – SOCCSKSARGEN ──
  'cotabato': { name: 'Cotabato', region: 'SOCCSKSARGEN (Region XII)', lat: 7.2000, lng: 124.9000 },
  'sarangani': { name: 'Sarangani', region: 'SOCCSKSARGEN (Region XII)', lat: 5.9500, lng: 125.1000 },
  'south cotabato': { name: 'South Cotabato', region: 'SOCCSKSARGEN (Region XII)', lat: 6.2500, lng: 124.8500 },
  'sultan kudarat': { name: 'Sultan Kudarat', region: 'SOCCSKSARGEN (Region XII)', lat: 6.6000, lng: 124.4000 },

  // ── Region XIII – Caraga ──
  'agusan del norte': { name: 'Agusan del Norte', region: 'Caraga (Region XIII)', lat: 8.9475, lng: 125.5406 },
  'agusan del sur': { name: 'Agusan del Sur', region: 'Caraga (Region XIII)', lat: 8.5000, lng: 125.8000 },
  'dinagat islands': { name: 'Dinagat Islands', region: 'Caraga (Region XIII)', lat: 10.1300, lng: 125.6000 },
  'surigao del norte': { name: 'Surigao del Norte', region: 'Caraga (Region XIII)', lat: 9.7892, lng: 125.4957 },
  'surigao del sur': { name: 'Surigao del Sur', region: 'Caraga (Region XIII)', lat: 8.6500, lng: 126.1500 },

  // ── BARMM ──
  'basilan': { name: 'Basilan', region: 'BARMM', lat: 6.5500, lng: 122.0000 },
  'lanao del sur': { name: 'Lanao del Sur', region: 'BARMM', lat: 7.8500, lng: 124.3000 },
  'maguindanao del norte': { name: 'Maguindanao del Norte', region: 'BARMM', lat: 7.2000, lng: 124.2500 },
  'maguindanao del sur': { name: 'Maguindanao del Sur', region: 'BARMM', lat: 6.9500, lng: 124.5000 },
  'tawi-tawi': { name: 'Tawi-Tawi', region: 'BARMM', lat: 5.1500, lng: 120.0000 },

  // ── Cordillera Administrative Region (CAR) ──
  'abra': { name: 'Abra', region: 'Cordillera Administrative Region (CAR)', lat: 17.6000, lng: 120.7500 },
  'apayao': { name: 'Apayao', region: 'Cordillera Administrative Region (CAR)', lat: 18.0000, lng: 121.2500 },
  'benguet': { name: 'Benguet', region: 'Cordillera Administrative Region (CAR)', lat: 16.5000, lng: 120.6000 },
  'ifugao': { name: 'Ifugao', region: 'Cordillera Administrative Region (CAR)', lat: 16.8500, lng: 121.1500 },
  'kalinga': { name: 'Kalinga', region: 'Cordillera Administrative Region (CAR)', lat: 17.4000, lng: 121.2000 },
  'mountain province': { name: 'Mountain Province', region: 'Cordillera Administrative Region (CAR)', lat: 17.0833, lng: 121.0000 },

  // ── Negros Island Region (NIR) ──
  'negros occidental': { name: 'Negros Occidental', region: 'Negros Island Region (NIR)', lat: 10.6765, lng: 122.9509 },
  'negros oriental': { name: 'Negros Oriental', region: 'Negros Island Region (NIR)', lat: 9.3068, lng: 123.3054 },

  // ── Capital Region ──
  'metro manila': { name: 'Metro Manila (NCR)', region: 'National Capital Region', lat: 14.5995, lng: 120.9842 },
  'ncr': { name: 'Metro Manila (NCR)', region: 'National Capital Region', lat: 14.5995, lng: 120.9842 },
  'manila': { name: 'City of Manila', region: 'National Capital Region', lat: 14.5995, lng: 120.9842 },
  'quezon city': { name: 'Quezon City', region: 'National Capital Region', lat: 14.6760, lng: 121.0437 },

  // ── Aliases & Alternate Names ──
  'compostela valley': { name: 'Davao de Oro', region: 'Davao Region (Region XI)', lat: 7.6000, lng: 126.0000 },
  'north cotabato': { name: 'Cotabato', region: 'SOCCSKSARGEN (Region XII)', lat: 7.2000, lng: 124.9000 },
  'western samar': { name: 'Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.7500, lng: 124.9500 },
  'maguindanao': { name: 'Maguindanao del Sur', region: 'BARMM', lat: 6.9500, lng: 124.5000 },
  'shariff kabunsuan': { name: 'Maguindanao del Norte', region: 'BARMM', lat: 7.2000, lng: 124.2500 },
  'dinagat': { name: 'Dinagat Islands', region: 'Caraga (Region XIII)', lat: 10.1300, lng: 125.6000 },
  'mindoro': { name: 'Mindoro Island', region: 'MIMAROPA (Region IV-B)', lat: 13.1500, lng: 121.3000 },

  // ── Municipal & Barangay Hubs (Preserving Granular Pins) ──
  'tagnipa': { name: 'Brgy. Tagnipa, Maasin City', region: 'Eastern Visayas (Region VIII)', lat: 10.1385, lng: 124.8605 },
  'combado': { name: 'Brgy. Combado, Maasin City', region: 'Eastern Visayas (Region VIII)', lat: 10.1335, lng: 124.8732 },
  'dongon': { name: 'Brgy. Dongon, Maasin City', region: 'Eastern Visayas (Region VIII)', lat: 10.1430, lng: 124.8850 },
  'mantahan': { name: 'Brgy. Mantahan, Maasin City', region: 'Eastern Visayas (Region VIII)', lat: 10.1290, lng: 124.8700 },
  'asuncion': { name: 'Brgy. Asuncion, Maasin City', region: 'Eastern Visayas (Region VIII)', lat: 10.1250, lng: 124.8580 },
  'maasin': { name: 'Maasin City, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.1333, lng: 124.8667 },
  'macrohon': { name: 'Macrohon, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.0500, lng: 124.9500 },
  'sogod': { name: 'Sogod, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.3800, lng: 124.9800 },
  'malitbog': { name: 'Malitbog, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.1600, lng: 125.0000 },
  'bontoc': { name: 'Bontoc, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.3600, lng: 124.9600 },
  'saint bernard': { name: 'Saint Bernard, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.3200, lng: 125.1300 },
  'liloan': { name: 'Liloan, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.1600, lng: 125.1300 },
  'san juan': { name: 'San Juan, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.2700, lng: 125.1800 },
  'hinunangan': { name: 'Hinunangan, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.4000, lng: 125.2000 },
  'hinundayan': { name: 'Hinundayan, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.3500, lng: 125.2500 },
  'silago': { name: 'Silago, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.5300, lng: 125.1600 },
  'limasawa': { name: 'Limasawa Island, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 9.9200, lng: 125.0700 },
  'padre burgos': { name: 'Padre Burgos, Southern Leyte', region: 'Eastern Visayas (Region VIII)', lat: 10.0800, lng: 125.0200 },
  'tacloban': { name: 'Tacloban City, Leyte', region: 'Eastern Visayas (Region VIII)', lat: 11.2433, lng: 125.0047 },
  'ormoc': { name: 'Ormoc City, Leyte', region: 'Eastern Visayas (Region VIII)', lat: 11.0050, lng: 124.6075 },
  'guiuan': { name: 'Guiuan, Eastern Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.0300, lng: 125.7200 },
  'borongan': { name: 'Borongan City, Eastern Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.6075, lng: 125.4319 },
  'catbalogan': { name: 'Catbalogan City, Samar', region: 'Eastern Visayas (Region VIII)', lat: 11.7800, lng: 124.8800 },
  'tagbilaran': { name: 'Tagbilaran City, Bohol', region: 'Central Visayas (Region VII)', lat: 9.6729, lng: 123.8730 },
  'montesuerte': { name: 'Carmen / Montesuerte, Bohol', region: 'Central Visayas (Region VII)', lat: 9.8728, lng: 124.2083 },
  'mandaue': { name: 'Mandaue City, Cebu', region: 'Central Visayas (Region VII)', lat: 10.3333, lng: 123.9333 },
  'dumaguete': { name: 'Dumaguete City, Negros Oriental', region: 'Negros Island Region (NIR)', lat: 9.3068, lng: 123.3054 },
  'bacolod': { name: 'Bacolod City, Negros Occidental', region: 'Negros Island Region (NIR)', lat: 10.6765, lng: 122.9509 },
  'legazpi': { name: 'Legazpi City, Albay', region: 'Bicol Region (Region V)', lat: 13.1391, lng: 123.7438 },
  'naga': { name: 'Naga City, Camarines Sur', region: 'Bicol Region (Region V)', lat: 13.6218, lng: 123.1948 },
  'baguio': { name: 'Baguio City', region: 'Cordillera Administrative Region (CAR)', lat: 16.4023, lng: 120.5960 },
  'davao city': { name: 'Davao City', region: 'Davao Region (Region XI)', lat: 7.1907, lng: 125.4553 },
  'cagayan de oro': { name: 'Cagayan de Oro City', region: 'Northern Mindanao (Region X)', lat: 8.4542, lng: 124.6319 },
  'butuan': { name: 'Butuan City', region: 'Caraga (Region XIII)', lat: 8.9475, lng: 125.5406 },
  'general santos': { name: 'General Santos City', region: 'SOCCSKSARGEN (Region XII)', lat: 6.1164, lng: 125.1716 },
  'marawi': { name: 'Marawi City / Lanao del Sur', region: 'BARMM', lat: 8.0000, lng: 124.2800 },
  'zamboanga city': { name: 'Zamboanga City', region: 'Zamboanga Peninsula (Region IX)', lat: 6.9214, lng: 122.0790 }
};

// ── Disaster Severity Alert Scale (GDACS / FEMA International 6-Tier System) ──
const DOPPLER_TIERS = {
  1: {
    level: 1,
    label: 'Low Need',
    rainDesc: 'Level 1: 1 Campaign',
    rangeTag: '1 Campaign',
    min: 1,
    max: 1,
    color: '#0284c7', // Rich Cerulean Blue
    glowColor: 'rgba(2, 132, 199, 0.40)',
    badgeBg: '#0284c7',
    badgeText: '#ffffff',
    pulseSpeed: '3.2s',
    cloudRadius: 9000,
    coreRadius: 3500,
    badgeClass: 'tier-cyan'
  },
  2: {
    level: 2,
    label: 'Moderate Need',
    rainDesc: 'Level 2: 2–3 Campaigns',
    rangeTag: '2–3 Campaigns',
    min: 2,
    max: 3,
    color: '#2563eb', // Rich Cobalt Blue
    glowColor: 'rgba(37, 99, 235, 0.40)',
    badgeBg: '#2563eb',
    badgeText: '#ffffff',
    pulseSpeed: '2.6s',
    cloudRadius: 12000,
    coreRadius: 4800,
    badgeClass: 'tier-blue'
  },
  3: {
    level: 3,
    label: 'High Need',
    rainDesc: 'Level 3: 4–6 Campaigns',
    rangeTag: '4–6 Campaigns',
    min: 4,
    max: 6,
    color: '#f59e0b', // Rich Radiant Golden Sun Amber (Warm & Visible)
    glowColor: 'rgba(245, 158, 11, 0.45)',
    badgeBg: '#d97706',
    badgeText: '#ffffff',
    pulseSpeed: '2.0s',
    cloudRadius: 15000,
    coreRadius: 6200,
    badgeClass: 'tier-yellow'
  },
  4: {
    level: 4,
    label: 'Severe Need',
    rainDesc: 'Level 4: 7–11 Campaigns',
    rangeTag: '7–11 Campaigns',
    min: 7,
    max: 11,
    color: '#ea580c', // Deep Vibrant Alert Fire Orange (Never Muddy Brown)
    glowColor: 'rgba(234, 88, 12, 0.45)',
    badgeBg: '#ea580c',
    badgeText: '#ffffff',
    pulseSpeed: '1.6s',
    cloudRadius: 19000,
    coreRadius: 7800,
    badgeClass: 'tier-orange'
  },
  5: {
    level: 5,
    label: 'Critical Need',
    rainDesc: 'Level 5: 12–19 Campaigns',
    rangeTag: '12–19 Campaigns',
    min: 12,
    max: 19,
    color: '#dc2626', // Deep Emergency Crimson Red (Crisp & Pure)
    glowColor: 'rgba(220, 38, 38, 0.50)',
    badgeBg: '#dc2626',
    badgeText: '#ffffff',
    pulseSpeed: '1.2s',
    cloudRadius: 23000,
    coreRadius: 9500,
    badgeClass: 'tier-red'
  },
  6: {
    level: 6,
    label: 'Maximum Urgency',
    rainDesc: 'Level 6: 20+ Campaigns',
    rangeTag: '20+ Campaigns',
    min: 20,
    max: Infinity,
    color: '#7c3aed', // Deep Electric Royal Violet Purple
    glowColor: 'rgba(124, 58, 237, 0.55)',
    badgeBg: '#7c3aed',
    badgeText: '#ffffff',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    pulseSpeed: '0.9s',
    cloudRadius: 28000,
    coreRadius: 11500,
    badgeClass: 'tier-purple'
  }
};

const getTier = (count) => {
  if (count <= 0) return null;
  if (count <= 1) return DOPPLER_TIERS[1];
  if (count <= 3) return DOPPLER_TIERS[2];
  if (count <= 6) return DOPPLER_TIERS[3];
  if (count <= 11) return DOPPLER_TIERS[4];
  if (count <= 19) return DOPPLER_TIERS[5];
  return DOPPLER_TIERS[6];
};

// Ray-casting point-in-ring test (ring coords are [lng, lat])
function pointInGeoRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) && (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeoFeature(lng, lat, feat) {
  const g = feat?.geometry;
  if (!g) return false;
  if (g.type === 'Polygon') return pointInGeoRing(lng, lat, g.coordinates[0]);
  if (g.type === 'MultiPolygon') return g.coordinates.some((poly) => pointInGeoRing(lng, lat, poly[0]));
  return false;
}

function ringSignedAreaAndCentroid(ring) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const x0 = ring[j][0], y0 = ring[j][1];
    const x1 = ring[i][0], y1 = ring[i][1];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const absArea = Math.abs(area2) * 0.5;
  if (Math.abs(area2) < 1e-12) {
    let sx = 0, sy = 0;
    for (const pt of ring) { sx += pt[0]; sy += pt[1]; }
    return { area: 0, cx: sx / Math.max(1, ring.length), cy: sy / Math.max(1, ring.length) };
  }
  return { area: absArea, cx: cx / (3 * area2), cy: cy / (3 * area2) };
}

// Compute a guaranteed-on-land interior point for any Philippine province polygon
// (prevents crescent/archipelagic provinces like Southern Leyte, Sorsogon, Quezon, Surigao from placing beacons in the sea)
function computeInteriorLandCentroid(feat) {
  const g = feat?.geometry;
  if (!g) return null;
  const outerRings = g.type === 'Polygon'
    ? [g.coordinates[0]]
    : g.type === 'MultiPolygon'
      ? g.coordinates.map((poly) => poly[0])
      : [];
  if (outerRings.length === 0) return null;

  let bestRing = outerRings[0];
  let bestMeta = ringSignedAreaAndCentroid(bestRing);
  for (let k = 1; k < outerRings.length; k++) {
    const meta = ringSignedAreaAndCentroid(outerRings[k]);
    if (meta.area > bestMeta.area) {
      bestMeta = meta;
      bestRing = outerRings[k];
    }
  }

  // If the largest landmass shoelace centroid already lies strictly inside land, use it directly
  if (pointInGeoRing(bestMeta.cx, bestMeta.cy, bestRing)) {
    return { lat: bestMeta.cy, lng: bestMeta.cx };
  }

  // Fallback for concave/bay-shaped provinces: horizontal scanline sweep to find widest interior land span
  let minY = 90, maxY = -90;
  for (const pt of bestRing) {
    if (pt[1] < minY) minY = pt[1];
    if (pt[1] > maxY) maxY = pt[1];
  }
  let widestSpan = -1;
  let bestPt = { lat: bestMeta.cy, lng: bestMeta.cx };
  const STEPS = 28;
  for (let s = 1; s < STEPS; s++) {
    const y = minY + ((maxY - minY) * s) / STEPS;
    const xs = [];
    for (let i = 0, j = bestRing.length - 1; i < bestRing.length; j = i++) {
      const x0 = bestRing[j][0], y0 = bestRing[j][1];
      const x1 = bestRing[i][0], y1 = bestRing[i][1];
      if ((y0 > y) !== (y1 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let m = 0; m + 1 < xs.length; m += 2) {
      const span = xs[m + 1] - xs[m];
      const midX = (xs[m] + xs[m + 1]) / 2;
      if (span > widestSpan && pointInGeoRing(midX, y, bestRing)) {
        widestSpan = span;
        bestPt = { lat: y, lng: midX };
      }
    }
  }
  return bestPt;
}

function distSqToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return (px - projX) * (px - projX) + (py - projY) * (py - projY);
}

function minDistSqToRingSegments(lng, lat, ring) {
  let minD = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const d = distSqToSegment(lng, lat, ring[j][0], ring[j][1], ring[i][0], ring[i][1]);
    if (d < minD) minD = d;
  }
  return minD;
}

// Pre-indexed GeoJSON features with bounding boxes for instant O(1) rejection during point-in-polygon lookups
const PROVINCE_FEATURE_INDEX = (() => {
  const byName = new Map();
  const list = [];
  if (!PH_PROVINCES_GEOJSON?.features) return { byName, list };
  for (const feat of PH_PROVINCES_GEOJSON.features) {
    const g = feat.geometry;
    if (!g) continue;
    const rings = g.type === 'Polygon'
      ? [g.coordinates[0]]
      : g.type === 'MultiPolygon'
        ? g.coordinates.map((p) => p[0])
        : [];
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const r of rings) {
      for (let i = 0; i < r.length; i++) {
        const x = r[i][0], y = r[i][1];
        if (x < minLng) minLng = x;
        if (x > maxLng) maxLng = x;
        if (y < minLat) minLat = y;
        if (y > maxLat) maxLat = y;
      }
    }
    const entry = { feat, rings, minLng, maxLng, minLat, maxLat };
    list.push(entry);
    const n = String(feat.properties?.name || '').toLowerCase().trim();
    const alt = String(feat.properties?.alt_name || '').toLowerCase().trim();
    if (n) byName.set(n, entry);
    if (alt) byName.set(alt, entry);
    if (n === 'metropolitan manila') byName.set('metro manila', entry);
  }
  return { byName, list };
})();

function getFeatureByProvinceName(name) {
  if (!name) return null;
  const target = String(name).toLowerCase().trim();
  return PROVINCE_FEATURE_INDEX.byName.get(target)?.feat || null;
}

const _geoPointProvCache = new Map();

// Find the exact Philippine GeoJSON province containing (or within coastal segment tolerance of) a GPS point
function findGeoJsonProvinceForPoint(lat, lng, hintProvName = '') {
  if (!PROVINCE_FEATURE_INDEX.list.length || isNaN(lat) || isNaN(lng)) return null;
  const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}|${hintProvName || ''}`;
  if (_geoPointProvCache.has(cacheKey)) return _geoPointProvCache.get(cacheKey);

  const finalize = (val) => {
    if (_geoPointProvCache.size > 4000) _geoPointProvCache.clear();
    _geoPointProvCache.set(cacheKey, val);
    return val;
  };

  for (const item of PROVINCE_FEATURE_INDEX.list) {
    if (lng < item.minLng || lng > item.maxLng || lat < item.minLat || lat > item.maxLat) continue;
    if (pointInGeoFeature(lng, lat, item.feat)) {
      const name = item.feat.properties?.name;
      if (name) {
        return finalize(PROVINCE_CENTROIDS[name.toLowerCase().trim()] || { name, region: item.feat.properties?.region || 'Philippines Disaster Zone', lat, lng });
      }
    }
  }

  // Coastal tolerance fallback (~12km / 0.11 deg) using true point-to-segment distance + bbox pre-filter
  const COASTAL_PAD = 0.11;
  const MAX_COASTAL_SQ = COASTAL_PAD * COASTAL_PAD;
  if (hintProvName) {
    const hintEntry = PROVINCE_FEATURE_INDEX.byName.get(String(hintProvName).toLowerCase().trim());
    if (hintEntry && lng >= hintEntry.minLng - COASTAL_PAD && lng <= hintEntry.maxLng + COASTAL_PAD && lat >= hintEntry.minLat - COASTAL_PAD && lat <= hintEntry.maxLat + COASTAL_PAD) {
      let hintMin = Infinity;
      for (const r of hintEntry.rings) {
        const d = minDistSqToRingSegments(lng, lat, r);
        if (d < hintMin) hintMin = d;
      }
      if (hintMin <= MAX_COASTAL_SQ) {
        const key = hintEntry.feat.properties.name.toLowerCase().trim();
        return finalize(PROVINCE_CENTROIDS[key] || { name: hintEntry.feat.properties.name, region: hintEntry.feat.properties?.region || 'Philippines Disaster Zone', lat, lng });
      }
    }
  }

  let closestFeat = null;
  let closestDistSq = MAX_COASTAL_SQ;
  for (const item of PROVINCE_FEATURE_INDEX.list) {
    if (lng < item.minLng - COASTAL_PAD || lng > item.maxLng + COASTAL_PAD || lat < item.minLat - COASTAL_PAD || lat > item.maxLat + COASTAL_PAD) continue;
    for (const r of item.rings) {
      const d = minDistSqToRingSegments(lng, lat, r);
      if (d < closestDistSq) {
        closestDistSq = d;
        closestFeat = item.feat;
      }
    }
  }
  if (closestFeat?.properties?.name) {
    const key = closestFeat.properties.name.toLowerCase().trim();
    return finalize(PROVINCE_CENTROIDS[key] || { name: closestFeat.properties.name, region: closestFeat.properties?.region || 'Philippines Disaster Zone', lat, lng });
  }
  return finalize(null);
}

// Clean text for province/regional matching by stripping street names, compound highways & infrastructure words
export function stripStreetInfrastructure(str = '') {
  if (!str) return '';
  return String(str)
    .replace(/\b[A-Za-z]+-[A-Za-z]+\s+(?:road|rd\.?|highway|hwy\.?|bridge|expressway|avenue|ave\.?|boulevard|blvd\.?)\b/gi, ' ')
    .replace(/\b(?:dr\.?\s*)?(?:jose\s*)?rizal\s+(?:street|st\.?|avenue|ave\.?|boulevard|blvd\.?|highway|hwy\.?|road|rd\.?|lane|ln\.?|drive|dr\.?|way|bridge|monument|memorial|park|center|hall)\b/gi, ' ')
    .replace(/\b(?:street|st\.?|avenue|ave\.?|boulevard|blvd\.?|highway|hwy\.?|road|rd\.?|lane|ln\.?|drive|dr\.?|way)\s+(?:dr\.?\s*)?(?:jose\s*)?rizal\b/gi, ' ')
    .replace(/\b(?:street|st\.?|avenue|ave\.?|boulevard|blvd\.?|highway|hwy\.?|road|rd\.?|lane|ln\.?|drive|dr\.?|way|expressway|corner|cor\.|building|bldg|floor|flr|room|rm|unit|block|blk|lot)\b/gi, ' ')
    .replace(/\b(?:barangay|brgy\.?|purok|sitio|zone)\b/gi, ' ');
}

// Parse explicit GPS coordinates from a campaign, rejecting legacy hardcoded Maasin fallback when locationRegion names another province
function parseExplicitCampaignGps(campaign) {
  const gpsStr = campaign?.gpsCoordinates || campaign?.gps_coordinates || campaign?.gps || '';
  if (!gpsStr || typeof gpsStr !== 'string') return null;

  let lat = NaN;
  let lng = NaN;
  const matchDeg = gpsStr.match(/(\d+\.?\d*)\s*°?\s*([NS])?[\s,]+(\d+\.?\d*)\s*°?\s*([EW])?/i);
  if (matchDeg) {
    lat = parseFloat(matchDeg[1]);
    lng = parseFloat(matchDeg[3]);
    if ((matchDeg[2] || '').toUpperCase() === 'S') lat = -lat;
    if ((matchDeg[4] || '').toUpperCase() === 'W') lng = -lng;
  } else {
    const matchSimple = gpsStr.match(/(-?\d+\.\d+)[\s,]+(-?\d+\.\d+)/);
    if (matchSimple) {
      lat = parseFloat(matchSimple[1]);
      lng = parseFloat(matchSimple[2]);
    }
  }

  if (isNaN(lat) || isNaN(lng) || lat <= 4 || lat >= 22 || lng <= 115 || lng >= 130) {
    return null;
  }

  // Guard against legacy hardcoded Maasin City fallback (10.1335, 124.8732 / 124.8436) on campaigns outside Southern Leyte
  const isLegacyMaasinFallback =
    Math.abs(lat - 10.1335) < 0.002 &&
    (Math.abs(lng - 124.8732) < 0.002 || Math.abs(lng - 124.8436) < 0.002);
  if (isLegacyMaasinFallback && campaign?.locationRegion) {
    const locLower = stripStreetInfrastructure(campaign.locationRegion).toLowerCase();
    const mentionsSouthernLeyte = /southern\s+leyte|maasin|macrohon|sogod|combado|malitbog|bontoc|liloan|hinunangan|st\.?\s*bernard|saint\s+bernard/i.test(locLower);
    if (!mentionsSouthernLeyte) {
      const textProv = getProvinceMatchFromTextOnly(campaign);
      if (textProv && textProv.name.toLowerCase() !== 'southern leyte') {
        return null;
      }
    }
  }

  return [lat, lng];
}

const resolveCampaignCoords = (campaign) => {
  const explicitGps = parseExplicitCampaignGps(campaign);
  if (explicitGps) return explicitGps;

  // Clean text for province/regional matching (sorted longest-key-first so specific provinces/cities match first)
  const cleanLoc = stripStreetInfrastructure(campaign?.locationRegion || campaign?.location_region || '');
  const cleanTitle = stripStreetInfrastructure(campaign?.title || '');
  const text = `${cleanLoc} ${cleanTitle}`.toLowerCase();

  const sortedLocations = SORTED_PH_LOCATIONS;
  for (const [key, val] of sortedLocations) {
    if (key === 'leyte' && text.includes('southern leyte')) continue;
    if (key === 'samar' && (text.includes('eastern samar') || text.includes('northern samar'))) continue;
    if (key === 'rizal') {
      if (text.includes('albay') || text.includes('bicol') || text.includes('leyte') || text.includes('visayas') || text.includes('mindanao')) continue;
      const hasRizalTown = /antipolo|cainta|taytay|binangonan|san mateo|tanay|morong|angono|baras|cardona|jalajala|jala-jala|pililla|teresa|montalban|\brodriguez\b/i.test(text);
      const isRizalProvince = /\bprovince\s+of\s+rizal\b|\brizal\s+province\b/i.test(text) ||
        (/\brizal\b/i.test(text) && (/calabarzon|region\s+iv-a/i.test(text) || !text.includes('street')));
      if (!hasRizalTown && !isRizalProvince) continue;
    }
    if (text.includes(key)) {
      return [val.lat, val.lng];
    }
  }

  const provMatch = getProvinceMatchFromTextOnly(campaign);
  if (provMatch) return [provMatch.lat, provMatch.lng];

  return [10.1335, 124.8436];
};

const reverseGeocodeApproxCoords = (coords) => {
  if (!coords || !coords[0] || !coords[1]) return null;
  const lat = Number(coords[0]);
  const lng = Number(coords[1]);
  // Southern Leyte bounds: lat 9.8 - 10.6, lng 124.7 - 125.4
  if (lat >= 9.8 && lat <= 10.6 && lng >= 124.7 && lng <= 125.4) {
    return { name: 'Southern Leyte', region: 'Region VIII (Eastern Visayas)' };
  }
  // Leyte bounds: lat 10.5 - 11.5, lng 124.3 - 125.1
  if (lat >= 10.5 && lat <= 11.5 && lng >= 124.3 && lng <= 125.1) {
    return { name: 'Leyte', region: 'Region VIII (Eastern Visayas)' };
  }
  // Albay / Bicol bounds: lat 13.0 - 13.4, lng 123.4 - 123.9
  if (lat >= 13.0 && lat <= 13.4 && lng >= 123.4 && lng <= 123.9) {
    return { name: 'Albay', region: 'Region V (Bicol)' };
  }
  // Metro Manila / NCR: lat 14.4 - 14.7, lng 120.9 - 121.1
  if (lat >= 14.4 && lat <= 14.7 && lng >= 120.9 && lng <= 121.1) {
    return { name: 'Metro Manila', region: 'National Capital Region (NCR)' };
  }
  return null;
};

const getClusterKey = (campaign, coords) => {
  const provMatch = getProvinceMatchForCampaign(campaign);
  if (provMatch && provMatch.name) return provMatch.name;

  const geoMatch = reverseGeocodeApproxCoords(coords);
  if (geoMatch && geoMatch.name) return geoMatch.name;

  const cleanLoc = stripStreetInfrastructure(campaign.locationRegion || '');
  const cleanTitle = stripStreetInfrastructure(campaign.title || '');
  const cleanDesc = stripStreetInfrastructure(campaign.description || '');
  const text = `${cleanLoc} ${cleanTitle} ${cleanDesc}`.toLowerCase();
  for (const [key, val] of Object.entries(PH_LOCATIONS)) {
    if (key === 'rizal') {
      if (text.includes('albay') || text.includes('bicol') || text.includes('leyte') || text.includes('visayas') || text.includes('mindanao')) continue;
      const hasRizalTown = /antipolo|cainta|taytay|binangonan|san mateo|tanay|morong|angono|baras|cardona|jalajala|jala-jala|pililla|teresa|montalban|\brodriguez\b/i.test(text);
      const isRizalProvince = /\bprovince\s+of\s+rizal\b|\brizal\s+province\b/i.test(text) ||
        (/\brizal\b/i.test(text) && (/calabarzon|region\s+iv-a/i.test(text) || !text.includes('street')));
      if (!hasRizalTown && !isRizalProvince) continue;
    }
    if (text.includes(key)) {
      return val.name;
    }
  }
  return coords && coords[0] ? `${coords[0].toFixed(1)}°N, ${coords[1].toFixed(1)}°E` : 'Philippines Disaster Zone';
};

// ── Province Centroids Computed from Official GeoJSON Boundaries ──
// Ensures regional cluster beacons sit directly at the geographic center of the province,
// rather than being placed on top of the last campaign deployed.
export const PROVINCE_CENTROIDS = (() => {
  const centroids = {};
  if (PH_PROVINCES_GEOJSON && PH_PROVINCES_GEOJSON.features) {
    PH_PROVINCES_GEOJSON.features.forEach(feat => {
      const name = feat.properties?.name;
      if (!name) return;
      const key = name.toLowerCase().trim();
      const interior = computeInteriorLandCentroid(feat);
      if (interior) {
        centroids[key] = {
          name,
          region: feat.properties?.region || 'Philippines Disaster Zone',
          lat: interior.lat,
          lng: interior.lng
        };
      }
    });
  }
  return centroids;
})();

const SORTED_PROVINCE_CENTROIDS = Object.entries(PROVINCE_CENTROIDS).sort((a, b) => b[0].length - a[0].length);
const SORTED_PH_LOCATIONS = Object.entries(PH_LOCATIONS).sort((a, b) => b[0].length - a[0].length);

function getProvinceMatchFromTextOnly(campaign) {
  const cleanLoc = stripStreetInfrastructure(campaign?.locationRegion || campaign?.location_region || '');
  const cleanTitle = stripStreetInfrastructure(campaign?.title || '');
  const text = `${cleanLoc} ${cleanTitle}`.toLowerCase();

  // 1. Direct match with GeoJSON province name (using module-level pre-sorted array)
  const sortedProvCentroids = SORTED_PROVINCE_CENTROIDS;
  for (const [pKey, pData] of sortedProvCentroids) {
    if (pKey === 'leyte' && text.includes('southern leyte')) continue;
    if (pKey === 'samar' && (text.includes('eastern samar') || text.includes('northern samar'))) continue;
    if (pKey === 'davao del sur' && text.includes('davao occidental')) continue;
    if (pKey === 'rizal') {
      if (text.includes('albay') || text.includes('bicol') || text.includes('leyte') || text.includes('visayas') || text.includes('mindanao')) continue;
      const hasRizalTown = /antipolo|cainta|taytay|binangonan|san mateo|tanay|morong|angono|baras|cardona|jalajala|jala-jala|pililla|teresa|montalban|\brodriguez\b/i.test(text);
      const isRizalProvince = /\bprovince\s+of\s+rizal\b|\brizal\s+province\b/i.test(text) ||
        (/\brizal\b/i.test(text) && (/calabarzon|region\s+iv-a/i.test(text) || !text.includes('street')));
      if (!hasRizalTown && !isRizalProvince) continue;
    }
    if (text.includes(pKey)) {
      return pData;
    }
  }

  // 2. City / Municipality lookup from PH_LOCATIONS (using module-level pre-sorted array)
  const sortedLocations = SORTED_PH_LOCATIONS;
  for (const [locKey, locVal] of sortedLocations) {
    if (locKey === 'leyte' && text.includes('southern leyte')) continue;
    if (locKey === 'samar' && (text.includes('eastern samar') || text.includes('northern samar'))) continue;
    if (locKey === 'rizal') {
      if (text.includes('albay') || text.includes('bicol') || text.includes('leyte') || text.includes('visayas') || text.includes('mindanao')) continue;
      const hasRizalTown = /antipolo|cainta|taytay|binangonan|san mateo|tanay|morong|angono|baras|cardona|jalajala|jala-jala|pililla|teresa|montalban|\brodriguez\b/i.test(text);
      const isRizalProvince = /\bprovince\s+of\s+rizal\b|\brizal\s+province\b/i.test(text) ||
        (/\brizal\b/i.test(text) && (/calabarzon|region\s+iv-a/i.test(text) || !text.includes('street')));
      if (!hasRizalTown && !isRizalProvince) continue;
    }
    if (text.includes(locKey)) {
      const locName = locVal.name.toLowerCase();
      for (const [pKey, pData] of sortedProvCentroids) {
        if (pKey === 'leyte' && locName.includes('southern leyte')) continue;
        if (pKey === 'samar' && (locName.includes('eastern samar') || locName.includes('northern samar'))) continue;
        if (pKey === 'davao del sur' && locName.includes('davao occidental')) continue;
        if (locName.includes(pKey)) {
          return pData;
        }
      }
      return {
        name: locVal.name.split(',')[0].trim(),
        region: locVal.region,
        lat: locVal.lat,
        lng: locVal.lng
      };
    }
  }

  return null;
}

const _campaignProvinceMatchCache = new WeakMap();

export const getProvinceMatchForCampaign = (campaign) => {
  if (!campaign || typeof campaign !== 'object') return null;
  if (_campaignProvinceMatchCache.has(campaign)) {
    return _campaignProvinceMatchCache.get(campaign);
  }

  let result = null;
  // 1. Authoritative GPS Point-in-Polygon match first (with text hint only for coastal strait tie-breaking)
  const explicitGps = parseExplicitCampaignGps(campaign);
  if (explicitGps) {
    const textHint = getProvinceMatchFromTextOnly(campaign)?.name || '';
    const polyProv = findGeoJsonProvinceForPoint(explicitGps[0], explicitGps[1], textHint);
    if (polyProv) result = polyProv;
  }

  // 2. Fallback to cleaned address / title matching
  if (!result) {
    result = getProvinceMatchFromTextOnly(campaign);
  }

  _campaignProvinceMatchCache.set(campaign, result);
  return result;
};

// ── Resolve Campaign Disaster Category, Semantic Color & Theme Metadata ───────
export const getCampaignCategoryMeta = (camp) => {
  const cat = String(camp?.category || '').toUpperCase();
  const title = String(camp?.title || '').toLowerCase();
  const desc = String(camp?.description || '').toLowerCase();
  const text = `${title} ${desc}`.toLowerCase();

  // 1. Volcano Eruption & Ashfall
  if (cat === 'VOLCANO' || /volcano|bulkan|ashfall|eruption|kanlaon|taal|mayon/i.test(text)) {
    return {
      key: 'VOLCANO',
      label: 'Volcano Response',
      shortLabel: 'VOLCANO',
      icon: 'volcano',
      color: '#dc2626',             // Magma Red
      glowColor: 'rgba(220, 38, 38, 0.5)',
      badgeBg: 'rgba(220, 38, 38, 0.16)',
      badgeText: '#f87171',
      pillBorder: 'rgba(220, 38, 38, 0.45)'
    };
  }

  // 2. Landslide & Mudslide (Critical in Southern Leyte, e.g. St. Bernard, Guinsaugon)
  if (cat === 'LANDSLIDE' || /landslide|mudslide|guinsaugon|rockfall|debris flow|soil erosion|erosyon/i.test(text)) {
    return {
      key: 'LANDSLIDE',
      label: 'Landslide Relief',
      shortLabel: 'LANDSLIDE',
      icon: 'landslide',
      color: '#b45309',             // Warm Terracotta Amber
      glowColor: 'rgba(180, 83, 9, 0.5)',
      badgeBg: 'rgba(180, 83, 9, 0.16)',
      badgeText: '#fbbf24',
      pillBorder: 'rgba(180, 83, 9, 0.45)'
    };
  }

  // 3. Earthquake & Seismic Tremor
  if (cat === 'EARTHQUAKE' || /earthquake|lindol|tremor|seismic|aftershock|tectonic|ground rupture/i.test(text)) {
    return {
      key: 'EARTHQUAKE',
      label: 'Earthquake Relief',
      shortLabel: 'EARTHQUAKE',
      icon: 'earthquake',
      color: '#ea580c',             // Tectonic Orange
      glowColor: 'rgba(234, 88, 12, 0.5)',
      badgeBg: 'rgba(234, 88, 12, 0.16)',
      badgeText: '#fb923c',
      pillBorder: 'rgba(234, 88, 12, 0.45)'
    };
  }

  // 4. Fire Disaster / Residential Blaze
  if (cat === 'FIRE' || /fire|sunog|blaze|conflagration|residential fire|fire victim/i.test(text)) {
    return {
      key: 'FIRE',
      label: 'Fire Disaster Aid',
      shortLabel: 'FIRE AID',
      icon: 'local_fire_department',
      color: '#f97316',             // Flame Orange
      glowColor: 'rgba(249, 115, 22, 0.5)',
      badgeBg: 'rgba(249, 115, 22, 0.16)',
      badgeText: '#fdba74',
      pillBorder: 'rgba(249, 115, 22, 0.45)'
    };
  }

  // 5. Typhoon / Storm / Cyclone
  if (cat === 'TYPHOON' || /typhoon|bagyo|cyclone|super typhoon|storm|odette|haiyan|kristine|tropical storm|gale|habagat/i.test(text)) {
    return {
      key: 'TYPHOON',
      label: 'Typhoon Relief',
      shortLabel: 'TYPHOON',
      icon: 'cyclone',
      color: '#0070f3',             // Vercel Electric Blue (--accent-blue)
      glowColor: 'rgba(0, 112, 243, 0.45)',
      badgeBg: 'rgba(0, 112, 243, 0.14)',
      badgeText: '#38bdf8',
      pillBorder: 'rgba(0, 112, 243, 0.40)'
    };
  }

  // 6. Flood & Flash Flood
  if (cat === 'FLOOD' || /flood|flash flood|baha|inundat|overflow|submerged|water level|river swell/i.test(text)) {
    return {
      key: 'FLOOD',
      label: 'Flood Response',
      shortLabel: 'FLOOD',
      icon: 'flood',
      color: '#06b6d4',             // Ocean Teal / Cyan
      glowColor: 'rgba(6, 182, 212, 0.5)',
      badgeBg: 'rgba(6, 182, 212, 0.16)',
      badgeText: '#22d3ee',
      pillBorder: 'rgba(6, 182, 212, 0.45)'
    };
  }

  // 7. Clean Drinking Water (Specifically Potable / Drinking water)
  if (cat === 'WATER' || /drinking water|potable water|mineral water|clean water|water filtration|water gallon|water station|water supply|water purification|tubig/i.test(text)) {
    return {
      key: 'WATER',
      label: 'Clean Water Supply',
      shortLabel: 'WATER AID',
      icon: 'water_drop',
      color: '#38bdf8',             // Crystal Sky Blue
      glowColor: 'rgba(56, 189, 248, 0.5)',
      badgeBg: 'rgba(56, 189, 248, 0.16)',
      badgeText: '#7dd3fc',
      pillBorder: 'rgba(56, 189, 248, 0.45)'
    };
  }

  // 8. Food Packs & Feeding Programs (Meals, Rice, Rations, Groceries)
  if (cat === 'FOOD_WATER' || cat === 'FOOD' || /food|rice|bigas|meal|grocery|ration|nutrition|canned|hunger|feeding|hot meal|food pack|ayuda/i.test(text)) {
    return {
      key: 'FOOD',
      label: 'Food & Rations',
      shortLabel: 'FOOD AID',
      icon: 'restaurant',           // Clear dining/meal icon instead of confusing water droplet
      color: '#f59e0b',             // Warm Amber Gold (--accent-orange)
      glowColor: 'rgba(245, 158, 11, 0.5)',
      badgeBg: 'rgba(245, 158, 11, 0.16)',
      badgeText: '#fbbf24',
      pillBorder: 'rgba(245, 158, 11, 0.45)'
    };
  }

  // 9. Shelter & House Reconstruction (Roofing, Tents, Lumber)
  if (cat === 'SHELTER' || /shelter|roof|roofing|yero|corrugated|tarpaulin|tent|rebuild|reconstruction|housing|evacuat|lumber|plywood|homeless/i.test(text)) {
    return {
      key: 'SHELTER',
      label: 'Shelter Recovery',
      shortLabel: 'SHELTER',
      icon: 'roofing',
      color: '#10b981',             // Emerald Green
      glowColor: 'rgba(16, 185, 129, 0.5)',
      badgeBg: 'rgba(16, 185, 129, 0.16)',
      badgeText: '#34d399',
      pillBorder: 'rgba(16, 185, 129, 0.45)'
    };
  }

  // 10. Medical Aid & First Aid Supplies
  if (cat === 'MEDICAL' || /medical|medicine|gamot|doctor|nurse|clinic|hospital|first aid|hygiene|sanitation|surgical|health|vaccin|pharmacy/i.test(text)) {
    return {
      key: 'MEDICAL',
      label: 'Medical Mission',
      shortLabel: 'MEDICAL',
      icon: 'medical_services',
      color: '#ef4444',             // Crimson Red (--danger)
      glowColor: 'rgba(239, 68, 68, 0.5)',
      badgeBg: 'rgba(239, 68, 68, 0.16)',
      badgeText: '#f87171',
      pillBorder: 'rgba(239, 68, 68, 0.45)'
    };
  }

  // 11. Search & Rescue / Evacuation Dispatch
  if (cat === 'RESCUE' || /search and rescue|rescue|airlift|rubber boat|ambulance|emergency transport|first responder|responder/i.test(text)) {
    return {
      key: 'RESCUE',
      label: 'Search & Rescue',
      shortLabel: 'RESCUE',
      icon: 'emergency',
      color: '#e11d48',             // Rose Red
      glowColor: 'rgba(225, 29, 72, 0.5)',
      badgeBg: 'rgba(225, 29, 72, 0.16)',
      badgeText: '#fb7185',
      pillBorder: 'rgba(225, 29, 72, 0.45)'
    };
  }

  // 12. Children & Education Support (Schools, Student kits)
  if (cat === 'EDUCATION' || /school|student|children|child|bata|education|classroom|learning|books|school supply/i.test(text)) {
    return {
      key: 'EDUCATION',
      label: 'Education Support',
      shortLabel: 'EDUCATION',
      icon: 'school',
      color: '#8b5cf6',             // Violet Purple
      glowColor: 'rgba(139, 92, 246, 0.5)',
      badgeBg: 'rgba(139, 92, 246, 0.16)',
      badgeText: '#a78bfa',
      pillBorder: 'rgba(139, 92, 246, 0.45)'
    };
  }

  // 13. Livelihood & Cash Assistance (Fisherfolk, Farmers, Small business)
  if (cat === 'LIVELIHOOD' || /livelihood|cash assistance|pangkabuhayan|financial aid|banca|fishing boat|farmer|crops|seeds|fisherman/i.test(text)) {
    return {
      key: 'LIVELIHOOD',
      label: 'Livelihood Aid',
      shortLabel: 'LIVELIHOOD',
      icon: 'payments',
      color: '#14b8a6',             // Teal
      glowColor: 'rgba(20, 184, 166, 0.5)',
      badgeBg: 'rgba(20, 184, 166, 0.16)',
      badgeText: '#2dd4bf',
      pillBorder: 'rgba(20, 184, 166, 0.45)'
    };
  }

  // 14. Default / General Emergency: Theme Accent (#22c55e)
  return {
    key: 'EMERGENCY',
    label: 'Emergency Relief',
    shortLabel: 'RELIEF',
    icon: 'crisis_alert',
    color: '#22c55e',               // Theme Green Accent (--accent)
    glowColor: 'rgba(34, 197, 94, 0.5)',
    badgeBg: 'rgba(34, 197, 94, 0.16)',
    badgeText: '#4ade80',
    pillBorder: 'rgba(34, 197, 94, 0.45)'
  };
};

const SOUTHERN_LEYTE_MUNICIPALITIES = [
  'Maasin City', 'Maasin', 'Macrohon', 'Padre Burgos', 'Malitbog', 'Tomas Oppus',
  'Bontoc', 'Sogod', 'Libagon', 'Liloan', 'San Francisco', 'Pintuyan',
  'San Ricardo', 'Saint Bernard', 'San Juan', 'Anahawan', 'Hinundayan',
  'Hinunangan', 'Silago', 'Limasawa'
];

const resolveCampaignSubLocation = (camp, focusedProvince = '') => {
  if (!camp) return focusedProvince || 'Disaster Zone';
  const rawLoc = String(camp.locationRegion || '').trim();
  const title = String(camp.title || '').trim();
  const desc = String(camp.description || '').trim();
  const provNorm = (focusedProvince || '').toLowerCase().trim();

  // 1. If comma-separated address exists (e.g. from Nominatim/DB like "A. Mabini Street, Santa Cruz, Macrohon, Southern Leyte, 6601, Philippines")
  if (rawLoc.includes(',')) {
    const rawParts = rawLoc.split(',').map(s => s.trim()).filter(Boolean);
    const filtered = rawParts.filter(p => {
      const pNorm = p.toLowerCase();
      if (pNorm === 'philippines' || pNorm === 'ph') return false;
      if (!isNaN(Number(pNorm))) return false; // postal code / numeric
      if (provNorm && (pNorm === provNorm || pNorm.includes(provNorm))) return false;
      // Filter out general province names from sublocation to avoid "Southern Leyte, Southern Leyte"
      if (['southern leyte', 'leyte', 'bohol', 'cebu', 'eastern samar', 'northern samar', 'samar'].includes(pNorm)) return false;
      return true;
    });
    if (filtered.length > 0) {
      // Pick the most specific local parts (e.g. "Santa Cruz, Macrohon" or "Javier, Sogod" or "Poblacion, Libagon")
      return filtered.slice(-2).join(', ');
    }
  }

  // 2. Scan for specific municipality/city in text
  const fullText = `${rawLoc} ${title} ${desc}`.toLowerCase();
  for (const mun of SOUTHERN_LEYTE_MUNICIPALITIES) {
    if (new RegExp(`\\b${mun.toLowerCase()}\\b`).test(fullText)) {
      if (fullText.includes('combado')) return `Barangay Combado, ${mun}`;
      if (fullText.includes('tagnipa')) return `Tagnipa, ${mun}`;
      if (fullText.includes('santa cruz')) return `Santa Cruz, ${mun}`;
      if (fullText.includes('san bernardo')) return `San Bernardo, ${mun}`;
      if (fullText.includes('poblacion ubos')) return `Poblacion Ubos, ${mun}`;
      if (fullText.includes('poblacion')) return `Poblacion, ${mun}`;
      return mun;
    }
  }

  // 3. Fallback: if rawLoc is not empty and not identical to province
  if (rawLoc && rawLoc.toLowerCase() !== provNorm && rawLoc.toLowerCase() !== 'philippines') {
    return rawLoc;
  }
  return focusedProvince || 'Disaster Zone';
};

const _EMPTY_CAMPS = Object.freeze([]);
const _provinceBucketsCache = new WeakMap();
const _normalizeProvKey = (p) => {
  const n = String(p || '').toLowerCase().trim();
  if (n === 'metro manila' || n === 'metropolitan manila' || n === 'ncr') return 'metropolitan manila';
  return n;
};

const getProvinceCampaigns = (provinceName, allCampaigns) => {
  if (!provinceName || !allCampaigns || !allCampaigns.length) return _EMPTY_CAMPS;
  const norm = provinceName.toLowerCase().trim();
  const targetNorm = _normalizeProvKey(norm);

  // Build O(N) bucket index once per campaigns array reference so all 83 province style lookups are O(1)
  let bucketEntry = _provinceBucketsCache.get(allCampaigns);
  if (!bucketEntry) {
    const byProv = new Map();
    const uncategorized = [];
    for (let i = 0; i < allCampaigns.length; i++) {
      const c = allCampaigns[i];
      const canonical = getProvinceMatchForCampaign(c);
      if (canonical && canonical.name) {
        const key = _normalizeProvKey(canonical.name);
        let list = byProv.get(key);
        if (!list) {
          list = [];
          byProv.set(key, list);
        }
        list.push(c);
      } else {
        uncategorized.push(c);
      }
    }
    bucketEntry = { byProv, uncategorized };
    _provinceBucketsCache.set(allCampaigns, bucketEntry);
  }

  const direct = bucketEntry.byProv.get(targetNorm) || _EMPTY_CAMPS;
  if (bucketEntry.uncategorized.length === 0) return direct;

  const extra = bucketEntry.uncategorized.filter(c => {
    if (!c) return false;

    // Fallback text matching only when neither GPS nor canonical province matched
    const cleanLoc = stripStreetInfrastructure(c.locationRegion || '');
    const cleanTitle = stripStreetInfrastructure(c.title || '');
    const text = `${cleanLoc} ${cleanTitle}`.toLowerCase();

    if (norm === 'southern leyte') {
      return text.includes('southern leyte') || text.includes('maasin') || text.includes('macrohon') ||
        text.includes('sogod') || text.includes('combado') || text.includes('limasawa') ||
        text.includes('padre burgos') || text.includes('bontoc') || text.includes('malitbog') ||
        text.includes('libagon') || text.includes('pintuyan') || text.includes('san juan') ||
        text.includes('saint bernard') || text.includes('san ricardo') || text.includes('liloan') ||
        text.includes('silago') || text.includes('tagnipa');
    }
    if (norm === 'leyte') {
      return text.replace(/southern\s+leyte/g, '').includes('leyte') || text.includes('tacloban') || text.includes('ormoc') || text.includes('palo') || text.includes('baybay') || text.includes('tanauan');
    }
    if (norm === 'eastern samar') {
      return text.includes('eastern samar') || text.includes('borongan') || text.includes('guiuan');
    }
    if (norm === 'northern samar') {
      return text.includes('northern samar') || text.includes('catarman');
    }
    if (norm === 'samar') {
      const clean = text.replace(/eastern\s+samar/g, '').replace(/northern\s+samar/g, '');
      return clean.includes('samar') || text.includes('catbalogan');
    }
    if (norm === 'bohol') return text.includes('bohol') || text.includes('tagbilaran') || text.includes('tubigon') || text.includes('loay') || text.includes('panglao');
    if (norm === 'cebu') return text.includes('cebu') || text.includes('mandaue') || text.includes('lapu-lapu') || text.includes('talisay') || text.includes('danao');
    if (norm === 'albay') return text.includes('albay') || text.includes('legazpi') || text.includes('mayon') || text.includes('daraga') || text.includes('tabaco') || text.includes('bacacay');
    if (norm === 'camarines sur') return text.includes('camarines sur') || text.includes('naga city') || text.includes('pili');
    if (norm === 'camarines norte') return text.includes('camarines norte') || text.includes('daet');
    if (norm === 'catanduanes') return text.includes('catanduanes') || text.includes('virac');
    if (norm === 'sorsogon') return text.includes('sorsogon');
    if (norm === 'masbate') return text.includes('masbate');
    if (norm === 'isabela') return (text.includes('isabela') && !text.includes('basilan') && !text.includes('isabela city')) || text.includes('ilagan');
    if (norm === 'cagayan') return (text.includes('cagayan') && !text.includes('cagayan de oro')) || text.includes('tuguegarao');
    if (norm === 'benguet') return text.includes('benguet') || text.includes('baguio');
    if (norm === 'pangasinan') return text.includes('pangasinan') || text.includes('dagupan');
    if (norm === 'pampanga') return text.includes('pampanga') || text.includes('san fernando') || text.includes('angeles');
    if (norm === 'bulacan') return text.includes('bulacan') || text.includes('malolos');
    if (norm === 'cavite') return text.includes('cavite') || text.includes('tagaytay') || text.includes('dasmarinas');
    if (norm === 'laguna') return text.includes('laguna') || text.includes('calamba') || text.includes('santa rosa');
    if (norm === 'batangas') return text.includes('batangas') || text.includes('lipa');
    if (norm === 'rizal') {
      // Strict anti-imposter check: must NOT match Albay, Bicol, Leyte, Visayas, or Mindanao
      if (text.includes('albay') || text.includes('bicol') || text.includes('leyte') || text.includes('visayas') || text.includes('mindanao')) return false;
      const hasRizalTown = /antipolo|cainta|taytay|binangonan|san mateo|tanay|morong|angono|baras|cardona|jalajala|jala-jala|pililla|teresa|montalban|\brodriguez\b/i.test(text);
      const isRizalProvince = /\bprovince\s+of\s+rizal\b|\brizal\s+province\b/i.test(text) ||
        (/\brizal\b/i.test(text) && (/calabarzon|region\s+iv-a/i.test(text) || !text.includes('street')));
      return hasRizalTown || isRizalProvince;
    }
    if (norm === 'quezon') {
      const clean = text.replace(/quezon\s+city/g, '').replace(/\bqc\b/g, '');
      return (clean.includes('quezon') && (text.includes('calabarzon') || text.includes('region iv-a') || clean.includes('province'))) || text.includes('lucena') || text.includes('tayabas');
    }
    if (norm === 'metropolitan manila' || norm.includes('manila')) {
      return text.includes('metro manila') || text.includes('manila') || text.includes('quezon city') || text.includes('ncr') || text.includes('makati') || text.includes('taguig');
    }
    if (norm === 'davao del sur') return text.includes('davao del sur') || text.includes('davao city');
    if (norm === 'davao del norte') return text.includes('davao del norte') || text.includes('tagum');
    if (norm === 'davao oriental') return text.includes('davao oriental') || text.includes('mati');
    if (norm === 'davao de oro') return text.includes('davao de oro') || text.includes('compostela');
    if (norm === 'davao occidental') return text.includes('davao occidental') || text.includes('malita');
    if (norm === 'misamis oriental') return text.includes('misamis oriental') || text.includes('cagayan de oro');
    if (norm === 'misamis occidental') return text.includes('misamis occidental') || text.includes('ozamiz');
    if (norm === 'bukidnon') return text.includes('bukidnon') || text.includes('malaybalay');
    if (norm === 'zamboanga del sur') return text.includes('zamboanga del sur') || text.includes('zamboanga city');
    if (norm === 'surigao del norte') return text.includes('surigao del norte') || text.includes('siargao');
    if (norm === 'surigao del sur') return text.includes('surigao del sur');
    if (norm === 'palawan') return text.includes('palawan') || text.includes('puerto princesa');
    if (norm === 'occidental mindoro') return text.includes('occidental mindoro') || text.includes('san jose');
    if (norm === 'oriental mindoro') return text.includes('oriental mindoro') || text.includes('calapan');
    return text.includes(norm);
  });
  return extra.length > 0 ? [...direct, ...extra] : direct;
};

// ── Simulated Mission Generator for Archipelagic Campaign Density Visualization ──
// Allows previewing a fully populated Philippine disaster radar (counts 1 to 30 per province)
// WITHOUT creating mock campaigns in the database or smart contracts.
export function generateSimulatedMissions(seed = 1, realCampaigns = []) {
  let s = (Math.abs(seed) % 2147483647) || 1;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const DISASTER_TEMPLATES = [
    { cat: 'TYPHOON', title: 'Typhoon Relief & Rapid Response', desc: 'Emergency supply drops, high-capacity tarpaulins, and family food packs deployed to coastal evacuation sites.' },
    { cat: 'FLOOD', title: 'Flash Flood Rescue & Evacuation Aid', desc: 'Deploying rescue boats, dry emergency rations, and potable water filtration kits for submerged communities.' },
    { cat: 'MEDICAL', title: 'Emergency Medical Triage & First Aid', desc: 'Mobile health teams providing emergency antibiotics, sterile wound dressings, and pediatric supplies in disaster shelters.' },
    { cat: 'FOOD', title: 'Food Rations & Clean Water Distribution', desc: 'Fortified rice, canned provisions, and clean drinking water cisterns delivered to isolated high-risk barangays.' },
    { cat: 'SHELTER', title: 'Temporary Shelter Recovery Kit', desc: 'Heavy-duty framing lumber, corrugated galvanized roofing, and rebuilding toolsets for displaced households.' },
    { cat: 'EMERGENCY', title: 'Resilience Power & Satellite Comms Grid', desc: 'Off-grid solar generator banks, satellite communications, and urgent logistics for search-and-rescue teams.' }
  ];

  const NGOS = [
    'Philippine Red Cross',
    'GMA Kapuso Foundation',
    'Ayala Foundation',
    'Caritas Philippines',
    'UNICEF Philippines',
    'Angat Buhay',
    'ABS-CBN Sagip Kapamilya',
    'Waves for Water Philippines'
  ];

  const URGENCIES = ['HIGH', 'CRITICAL', 'URGENT'];

  const simulated = [];
  const provEntries = Object.entries(PROVINCE_CENTROIDS);

  provEntries.forEach(([provKey, centroid]) => {
    const provName = centroid.name;
    const realProvCamps = getProvinceCampaigns(provName, realCampaigns);
    const realCount = realProvCamps.length;

    // Focus simulated disaster missions on a realistic regional crisis corridor (e.g. 6-10 affected provinces)
    // instead of cluttering every corner of all 82 provinces.
    const roll = rand();
    let targetCount = 0;
    if (roll < 0.88) {
      // ~88% of provinces remain clear for clean, realistic geospatial focus
      targetCount = 0;
    } else if (roll < 0.94) {
      // Tier 1: 1 cause (Emerging)
      targetCount = 1;
    } else if (roll < 0.97) {
      // Tier 2: 2-3 causes (Moderate)
      targetCount = 2 + Math.floor(rand() * 2);
    } else if (roll < 0.985) {
      // Tier 3: 4-6 causes (High)
      targetCount = 4 + Math.floor(rand() * 3);
    } else if (roll < 0.995) {
      // Tier 4: 7-11 causes (Severe)
      targetCount = 7 + Math.floor(rand() * 5);
    } else {
      // Tier 5/6: 12-20 causes (Epicenter)
      targetCount = 12 + Math.floor(rand() * 9);
    }

    // Number of simulated missions needed on top of any existing real campaigns
    const needed = Math.max(0, targetCount - realCount);

    for (let i = 0; i < needed; i++) {
      const template = DISASTER_TEMPLATES[Math.floor(rand() * DISASTER_TEMPLATES.length)];
      const ngo = NGOS[Math.floor(rand() * NGOS.length)];
      const urgency = URGENCIES[Math.floor(rand() * URGENCIES.length)];

      const targetEth = parseFloat((5.0 + rand() * 30.0).toFixed(2));
      const raisedEth = parseFloat((rand() * targetEth * 0.92).toFixed(2));

      // Golden spiral distribution so individual pins spread gracefully across the province
      const angle = (i * 2.39996) + (rand() * 0.5);
      const dist = 0.022 + (Math.sqrt(i + 1) * 0.024);
      const pinLat = centroid.lat + Math.sin(angle) * dist;
      const pinLng = centroid.lng + Math.cos(angle) * dist;

      const SIMULATED_AFTERMATH_SAMPLES = [
        'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=800&q=80'
      ];
      const pIdx1 = Math.floor(rand() * SIMULATED_AFTERMATH_SAMPLES.length);
      const pIdx2 = (pIdx1 + 1) % SIMULATED_AFTERMATH_SAMPLES.length;
      const simDisasterPhotos = [SIMULATED_AFTERMATH_SAMPLES[pIdx1], SIMULATED_AFTERMATH_SAMPLES[pIdx2]];

      simulated.push({
        id: `sim-${provKey}-${seed}-${i + 1}`,
        title: `${provName} ${template.title}`,
        description: `${template.desc} Coordinated in ${provName}, ${centroid.region}.`,
        locationRegion: provName,
        category: template.cat,
        urgency,
        orgName: ngo,
        targetAmount: targetEth,
        currentAmount: raisedEth,
        raised_eth: raisedEth,
        target_eth: targetEth,
        gpsCoordinates: `${pinLat.toFixed(4)}, ${pinLng.toFixed(4)}`,
        isSimulated: true,
        disasterImages: simDisasterPhotos,
        disaster_images_json: JSON.stringify(simDisasterPhotos)
      });
    }
  });

  return simulated;
}

// Basemap URL resolver based on active Theme
const resolveBasemapLayers = (themeMode, activeLayer) => {
  if (activeLayer === 'provinces') {
    // Pure vector canvas on clean cartographic background - NO external tiles, NO API keys
    return {
      base: null,
      labels: null,
      maxZoom: 18
    };
  }
  if (activeLayer === 'satellite') {
    return {
      base: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      labels: null,
      maxZoom: 20
    };
  }
  if (activeLayer === 'terrain') {
    // High-contrast Physical Elevation & Topography (Lush shaded relief, rich greenery, highway shields)
    return {
      base: 'https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
      labels: null,
      maxZoom: 20
    };
  }
  if (activeLayer === 'osm') {
    return {
      base: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      labels: null,
      maxZoom: 19
    };
  }

  // Tactical Basemap: ArcGIS Canvas Dark / Light (100% Free, Zero Watermarks, No API Key Required)
  if (themeMode === 'light') {
    return {
      base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 16,
      subdomains: ''
    };
  }

  return {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 16,
    subdomains: ''
  };
};

// ── Dynamic Viewport-Proximity Cluster Aggregator ──
// Prevents screen overcrowding by collapsing nearby provincial nodes into regional hubs at national scale.
// As the user zooms in, hubs automatically split into individual provinces, and then municipal relief stations.
function aggregateClustersByScreenDistance(clusterList, currentZoom, map) {
  if (!map || !clusterList || clusterList.length === 0) return [];
  // If map container layout is not yet ready, return clusterList directly
  try {
    const size = map.getSize ? map.getSize() : null;
    if (size && (size.x <= 0 || size.y <= 0)) return clusterList;
  } catch (_) { }

  // At zoom >= 7.5, provincial nodes have plenty of screen room — never merge distinct provinces
  if (currentZoom >= 7.5) return clusterList;

  // Only aggregate when two markers would physically collide on screen
  const thresholdPx = currentZoom <= 6.2 ? 30 : 20;

  const results = [];
  const processed = new Set();

  for (let i = 0; i < clusterList.length; i++) {
    if (processed.has(i)) continue;
    const primary = clusterList[i];
    processed.add(i);

    let ptPrimary;
    try {
      ptPrimary = map.latLngToContainerPoint([primary.lat, primary.lng]);
    } catch (_) {
      ptPrimary = { x: 0, y: 0 };
    }

    const primCamps = Array.isArray(primary.campaigns) ? primary.campaigns : [];
    const primCount = primCamps.length;
    const mergedCampaigns = [...primCamps];
    let totalRaised = primary.totalRaised || 0;
    let totalTarget = primary.totalTarget || 0;
    const members = [{ name: primary.name, count: primCount, tier: primary.tier, lat: primary.lat, lng: primary.lng }];
    let sumLat = primary.lat * primCount;
    let sumLng = primary.lng * primCount;
    let totalWeight = primCount;

    for (let j = i + 1; j < clusterList.length; j++) {
      if (processed.has(j)) continue;
      const candidate = clusterList[j];

      let ptCandidate;
      try {
        ptCandidate = map.latLngToContainerPoint([candidate.lat, candidate.lng]);
      } catch (_) {
        ptCandidate = { x: 0, y: 0 };
      }

      const distPx = Math.hypot(ptPrimary.x - ptCandidate.x, ptPrimary.y - ptCandidate.y);
      if (distPx < thresholdPx) {
        processed.add(j);
        const candCamps = Array.isArray(candidate.campaigns) ? candidate.campaigns : [];
        const candCount = candCamps.length;
        mergedCampaigns.push(...candCamps);
        totalRaised += candidate.totalRaised || 0;
        totalTarget += candidate.totalTarget || 0;
        members.push({ name: candidate.name, count: candCount, tier: candidate.tier, lat: candidate.lat, lng: candidate.lng });
        sumLat += candidate.lat * candCount;
        sumLng += candidate.lng * candCount;
        totalWeight += candCount;
      }
    }

    if (members.length === 1) {
      results.push(primary);
    } else {
      // Anchor macro hub on the highest-count member province's true on-land centroid (never in the sea between islands)
      const leadMember = members.reduce((best, m) => (m.count > best.count ? m : best), members[0]);
      const combinedCount = mergedCampaigns.length;
      const combinedTier = getTier(combinedCount);
      const mainRegion = (primary.regionName || '').split('(')[0].trim() || 'Regional Cluster';

      results.push({
        id: `agg-${primary.id}-${members.length}`,
        name: `${mainRegion} (${members.length} Provinces)`,
        regionName: `${members.length} Aggregated Sectors: ${members.map(m => m.name.split(',')[0].trim()).join(', ')}`,
        lat: leadMember.lat,
        lng: leadMember.lng,
        campaigns: mergedCampaigns,
        totalRaised,
        totalTarget,
        tier: combinedTier,
        isMacroHub: true,
        memberProvinces: members,
        zoomTarget: Math.min(8.5, currentZoom + 2.0)
      });
    }
  }

  return results;
}

const FALLBACK_ETH_TO_PHP = 170000;

function getCampaignPhpAmounts(camp) {
  if (!camp) return { raisedPhp: 0, targetPhp: 0, pct: 0 };
  const raisedEth = parseFloat(camp.currentAmount || camp.raised_eth || 0) || 0;
  const targetEth = parseFloat(camp.targetAmount || camp.target_eth || 0) || 0;

  const rawRaisedPhp = Number(camp.raised_php ?? camp.currentAmountPhp ?? camp.raisedPhp);
  const rawTargetPhp = Number(camp.target_php ?? camp.targetAmountPhp ?? camp.targetPhp);

  const raisedPhp = Number.isFinite(rawRaisedPhp) && rawRaisedPhp > 0
    ? Math.round(rawRaisedPhp)
    : Math.round(raisedEth * FALLBACK_ETH_TO_PHP);
  const targetPhp = Number.isFinite(rawTargetPhp) && rawTargetPhp > 0
    ? Math.round(rawTargetPhp)
    : Math.round(targetEth * FALLBACK_ETH_TO_PHP);

  const pct = targetPhp > 0 ? Math.min(100, (raisedPhp / targetPhp) * 100) : 0;
  return { raisedPhp, targetPhp, pct };
}

function formatQuakeAgo(ts) {
  if (!ts) return '';
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

// ── Philippine Live Hazard Datasets & Telemetry Helpers ──
const PH_WEATHER_STATIONS = [
  { id: 'mnl', name: 'Manila', region: 'NCR', lat: 14.5995, lng: 120.9842 },
  { id: 'bag', name: 'Baguio', region: 'CAR', lat: 16.4023, lng: 120.5960 },
  { id: 'tug', name: 'Tuguegarao', region: 'Cagayan Valley', lat: 17.6132, lng: 121.7270 },
  { id: 'leg', name: 'Legazpi', region: 'Bicol', lat: 13.1391, lng: 123.7438 },
  { id: 'ilo', name: 'Iloilo', region: 'Western Visayas', lat: 10.7202, lng: 122.5621 },
  { id: 'ceb', name: 'Cebu', region: 'Central Visayas', lat: 10.3157, lng: 123.8854 },
  { id: 'tac', name: 'Tacloban', region: 'Eastern Visayas', lat: 11.2447, lng: 125.0037 },
  { id: 'pps', name: 'P. Princesa', region: 'Palawan', lat: 9.7392, lng: 118.7353 },
  { id: 'cdo', name: 'CDO', region: 'Northern Mindanao', lat: 8.4542, lng: 124.6319 },
  { id: 'dvo', name: 'Davao', region: 'Davao Region', lat: 7.1907, lng: 125.4553 },
  { id: 'zbo', name: 'Zamboanga', region: 'Zamboanga Pen.', lat: 6.9214, lng: 122.0790 },
  { id: 'ges', name: 'GenSan', region: 'SOCCSKSARGEN', lat: 6.1164, lng: 125.1716 }
];

function decodeWmoWeather(code) {
  const c = Number(code);
  if (c === 0) return { label: 'Clear Sky', icon: 'sunny', tone: 'calm' };
  if (c >= 1 && c <= 2) return { label: 'Partly Cloudy', icon: 'partly_cloudy_day', tone: 'calm' };
  if (c === 3) return { label: 'Overcast', icon: 'cloud', tone: 'calm' };
  if (c === 45 || c === 48) return { label: 'Fog / Mist', icon: 'foggy', tone: 'calm' };
  if ((c >= 51 && c <= 57) || (c >= 61 && c <= 63) || c === 80) return { label: 'Light Rain', icon: 'rainy', tone: 'rain' };
  if ((c >= 65 && c <= 67) || c === 81 || c === 82) return { label: 'Heavy Rain', icon: 'rainy', tone: 'heavy' };
  if (c >= 95 && c <= 99) return { label: 'Thunderstorm', icon: 'thunderstorm', tone: 'storm' };
  return { label: 'Cloudy', icon: 'cloud', tone: 'calm' };
}

function formatWindCompass(deg) {
  if (deg === undefined || deg === null || Number.isNaN(Number(deg))) return '';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((Number(deg) % 360) + 360) % 360) / 45) % 8];
}

const PH_ACTIVE_VOLCANOES = [
  { id: 'mayon', name: 'Mayon Volcano', province: 'Albay, Bicol', lat: 13.2572, lng: 123.6856, elevationM: 2462, pdzKm: 6, note: 'Most active stratovolcano in the Philippines' },
  { id: 'taal', name: 'Taal Volcano', province: 'Batangas, CALABARZON', lat: 14.0113, lng: 120.9977, elevationM: 311, pdzKm: 4, note: 'Active caldera volcano island within Taal Lake' },
  { id: 'kanlaon', name: 'Kanlaon Volcano', province: 'Negros Occidental / Oriental', lat: 10.4120, lng: 123.1320, elevationM: 2465, pdzKm: 4, note: 'Highest peak & active stratovolcano in Visayas' },
  { id: 'bulusan', name: 'Bulusan Volcano', province: 'Sorsogon, Bicol', lat: 12.7690, lng: 124.0560, elevationM: 1565, pdzKm: 4, note: 'Phreatic eruption-prone stratovolcano in Southern Luzon' },
  { id: 'pinatubo', name: 'Mt. Pinatubo', province: 'Zambales / Tarlac / Pampanga', lat: 15.1429, lng: 120.3496, elevationM: 1486, pdzKm: 4, note: 'Monitored caldera volcano in Central Luzon' },
  { id: 'hibok', name: 'Mt. Hibok-Hibok', province: 'Camiguin, Northern Mindanao', lat: 9.2030, lng: 124.6730, elevationM: 1332, pdzKm: 4, note: 'Active dome-complex stratovolcano in Mindanao' }
];

const PAGASA_PAR_POLYGON = [
  [25.0, 120.0],
  [25.0, 135.0],
  [5.0, 135.0],
  [5.0, 115.0],
  [15.0, 115.0],
  [21.0, 120.0],
  [25.0, 120.0]
];

const PH_TECTONIC_FAULTS = [
  {
    id: 'pfz',
    name: 'Philippine Fault Zone',
    kind: 'Active Strike-Slip Fault',
    color: '#f43f5e',
    detail: '1,200 km left-lateral fault spine traversing Luzon, Masbate, Leyte, Surigao, and Davao.',
    coords: [
      [18.20, 120.65], [16.50, 120.95], [15.55, 121.20], [14.70, 121.65],
      [13.90, 122.35], [12.35, 123.62], [11.25, 124.60], [10.15, 125.15],
      [9.45, 125.55], [8.10, 125.95], [6.95, 126.15]
    ]
  },
  {
    id: 'wvf',
    name: 'West Valley Fault',
    kind: 'High-Risk Urban Fault',
    color: '#ef4444',
    detail: '100 km active fault segment crossing Bulacan, Metro Manila, Rizal, Cavite, and Laguna.',
    coords: [
      [14.96, 121.13], [14.76, 121.11], [14.62, 121.08], [14.48, 121.05],
      [14.32, 121.03], [14.16, 121.04]
    ]
  },
  {
    id: 'manila-trench',
    name: 'Manila Trench',
    kind: 'Subduction Trench',
    color: '#f97316',
    detail: 'Offshore West Luzon subduction zone capable of generating major megathrust & tsunami events.',
    coords: [
      [20.20, 119.50], [18.50, 119.25], [16.80, 119.15], [15.10, 119.20],
      [13.70, 119.60], [12.50, 120.20]
    ]
  },
  {
    id: 'ph-trench',
    name: 'Philippine Trench',
    kind: 'Deep Subduction Trench',
    color: '#f97316',
    detail: 'Eastern deep-sea trench running along Samar, Leyte, Surigao, and Davao Oriental.',
    coords: [
      [14.20, 125.60], [12.50, 126.20], [10.80, 126.65], [9.10, 126.95],
      [7.30, 127.15], [5.40, 127.30]
    ]
  },
  {
    id: 'cotabato-trench',
    name: 'Cotabato Trench',
    kind: 'Subduction Trench',
    color: '#fb923c',
    detail: 'Southwest Mindanao offshore seismic zone bordering Sultan Kudarat and Sarangani.',
    coords: [
      [7.40, 123.35], [6.50, 123.75], [5.60, 124.25], [4.75, 124.85]
    ]
  }
];

const PAGASA_PAR_CORNERS = [
  { lat: 25.0, lng: 120.0, label: '25°N 120°E' },
  { lat: 25.0, lng: 135.0, label: '25°N 135°E' },
  { lat: 5.0, lng: 135.0, label: '5°N 135°E' },
  { lat: 5.0, lng: 115.0, label: '5°N 115°E' },
  { lat: 15.0, lng: 115.0, label: '15°N 115°E' },
  { lat: 21.0, lng: 120.0, label: '21°N 120°E' }
];

const PH_WIND_GRID_LATS = [2.5, 6.3, 10.1, 14.0, 17.8, 21.6, 25.5];
const PH_WIND_GRID_LNGS = [112.0, 116.1, 120.2, 124.3, 128.4, 132.5, 137.0];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function estimateQuakeShake(mag, depthKm) {
  const m = Number(mag || 0);
  const d = Math.max(5, Number(depthKm ?? 30));
  // Shallow quakes radiate stronger local shaking; deep subduction quakes feel broader but milder
  const depthFactor = d < 35 ? 1.15 : d < 100 ? 0.92 : 0.72;
  const radiusKm = Math.round(Math.max(18, Math.min(280, Math.pow(10, 0.42 * m - 0.32) * depthFactor)));
  let peis = 'PEIS II (Slightly Felt)';
  if (m >= 6.5) peis = 'PEIS VII (Destructive)';
  else if (m >= 5.8) peis = 'PEIS VI (Very Strong)';
  else if (m >= 5.1) peis = 'PEIS V (Strong)';
  else if (m >= 4.4) peis = 'PEIS IV (Moderately Strong)';
  else if (m >= 3.6) peis = 'PEIS III (Weak)';
  return { radiusKm, peis };
}

function buildAshfallConePolygon(lat, lng, windFromDeg, lengthKm = 20, halfAngleDeg = 22) {
  // Meteorological wind_direction_10m is the direction wind blows FROM; ash drifts downwind (+180 deg)
  const downwindDeg = (Number(windFromDeg || 0) + 180) % 360;
  const pts = [[lat, lng]];
  const steps = 10;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const angleDeg = downwindDeg - halfAngleDeg + (2 * halfAngleDeg * i) / steps;
    const rad = (angleDeg * Math.PI) / 180;
    const dLat = (lengthKm * Math.cos(rad)) / 111.32;
    const dLng = (lengthKm * Math.sin(rad)) / (111.32 * cosLat);
    pts.push([lat + dLat, lng + dLng]);
  }
  pts.push([lat, lng]);
  return { pts, downwindDeg };
}

function interpolateWindVector(grid, lat, lng) {
  if (!grid || !grid.rows || !grid.cols) return null;
  const { lats, lngs, uMatrix, vMatrix } = grid;
  const minLat = lats[0];
  const maxLat = lats[lats.length - 1];
  const minLng = lngs[0];
  const maxLng = lngs[lngs.length - 1];
  const clLat = Math.max(minLat, Math.min(maxLat, lat));
  const clLng = Math.max(minLng, Math.min(maxLng, lng));
  const rPos = ((clLat - minLat) / (maxLat - minLat)) * (lats.length - 1);
  const cPos = ((clLng - minLng) / (maxLng - minLng)) * (lngs.length - 1);
  const r0 = Math.min(lats.length - 2, Math.floor(rPos));
  const c0 = Math.min(lngs.length - 2, Math.floor(cPos));
  const fr = rPos - r0;
  const fc = cPos - c0;

  const bilerp = (mat) => {
    const a = mat[r0][c0] * (1 - fc) + mat[r0][c0 + 1] * fc;
    const b = mat[r0 + 1][c0] * (1 - fc) + mat[r0 + 1][c0 + 1] * fc;
    return a * (1 - fr) + b * fr;
  };

  const u = bilerp(uMatrix);
  const v = bilerp(vMatrix);
  const speed = Math.hypot(u, v);
  return { u, v, speed };
}

function getWindSpeedColor(kmh) {
  if (kmh >= 48) return 'rgba(244, 63, 94, 0.95)';   // Typhoon / Gale crimson
  if (kmh >= 32) return 'rgba(245, 158, 11, 0.92)';  // Strong amber
  if (kmh >= 18) return 'rgba(56, 189, 248, 0.88)';  // Moderate cyan
  return 'rgba(45, 212, 191, 0.78)';                 // Light breeze teal
}

const PH_RAIN_GRID_LATS = Array.from({ length: 9 }, (_, i) => +(3.0 + i * (22.0 / 8)).toFixed(2));
const PH_RAIN_GRID_LNGS = Array.from({ length: 9 }, (_, j) => +(113.0 + j * (23.0 / 8)).toFixed(2));

function catmullRom1D(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function bicubicScalarGrid(lats, lngs, matrix, lat, lng) {
  if (!matrix || !matrix.length) return 0;
  const rows = lats.length;
  const cols = lngs.length;
  const minLat = lats[0];
  const maxLat = lats[rows - 1];
  const minLng = lngs[0];
  const maxLng = lngs[cols - 1];
  if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) return 0;

  const rPos = ((lat - minLat) / (maxLat - minLat)) * (rows - 1);
  const cPos = ((lng - minLng) / (maxLng - minLng)) * (cols - 1);
  const r1 = Math.min(rows - 2, Math.floor(rPos));
  const c1 = Math.min(cols - 2, Math.floor(cPos));
  const fr = rPos - r1;
  const fc = cPos - c1;

  const clampR = (r) => Math.max(0, Math.min(rows - 1, r));
  const clampC = (c) => Math.max(0, Math.min(cols - 1, c));

  const rowVals = [0, 0, 0, 0];
  for (let dr = -1; dr <= 2; dr++) {
    const rr = clampR(r1 + dr);
    rowVals[dr + 1] = catmullRom1D(
      matrix[rr][clampC(c1 - 1)],
      matrix[rr][clampC(c1)],
      matrix[rr][clampC(c1 + 1)],
      matrix[rr][clampC(c1 + 2)],
      fc
    );
  }
  return Math.max(0, catmullRom1D(rowVals[0], rowVals[1], rowVals[2], rowVals[3], fr));
}

// Windy / Apple Weather-inspired silky meteorological precipitation ramp (mm/h -> [r, g, b, alpha 0-255])
function rainMmToRgba(mm, opacityScale = 0.9) {
  if (mm < 0.035) return null;
  let r = 56, g = 189, b = 248, a = 0;
  if (mm < 0.22) {
    const t = (mm - 0.035) / 0.185;
    r = Math.round(56 - 24 * t);
    g = Math.round(189 - 10 * t);
    b = Math.round(248 - 8 * t);
    a = Math.round((24 + 112 * Math.pow(t, 0.85)) * opacityScale);
  } else if (mm < 0.75) {
    const t = (mm - 0.22) / 0.53;
    r = Math.round(32 - 12 * t);
    g = Math.round(179 + 38 * t);
    b = Math.round(240 - 65 * t);
    a = Math.round((136 + 52 * t) * opacityScale);
  } else if (mm < 1.65) {
    const t = (mm - 0.75) / 0.90;
    r = Math.round(20 + 210 * t);
    g = Math.round(217 - 7 * t);
    b = Math.round(175 - 145 * t);
    a = Math.round((188 + 32 * t) * opacityScale);
  } else if (mm < 3.6) {
    const t = (mm - 1.65) / 1.95;
    r = Math.round(230 + 19 * t);
    g = Math.round(210 - 105 * t);
    b = Math.round(30 - 12 * t);
    a = Math.round((220 + 20 * t) * opacityScale);
  } else {
    const t = Math.min(1, (mm - 3.6) / 4.0);
    r = Math.round(249 - 24 * t);
    g = Math.round(105 - 55 * t);
    b = Math.round(18 + 205 * t);
    a = Math.round(244 * opacityScale);
  }
  return [r, g, b, Math.min(248, Math.max(0, a))];
}

// ── 60 FPS Fluid Rain Radar Precomputed Lookup Tables (Zero per-frame trig or PNG decode) ──
const RAIN_FIELD_W = 144;
const RAIN_FIELD_H = 144;
const RAIN_LUT_SIZE = 512;
const RAIN_LUT_MAX_MM = 7.6;
const RAIN_NOISE_W = 256;
const RAIN_NOISE_MASK = 255;
const RAIN_IS_LE = typeof Uint32Array !== 'undefined' && new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

const RAIN_LUT_RGB = new Uint32Array(RAIN_LUT_SIZE);
const RAIN_LUT_R = new Uint8Array(RAIN_LUT_SIZE);
const RAIN_LUT_G = new Uint8Array(RAIN_LUT_SIZE);
const RAIN_LUT_B = new Uint8Array(RAIN_LUT_SIZE);
const RAIN_LUT_A = new Uint8Array(RAIN_LUT_SIZE);
for (let i = 0; i < RAIN_LUT_SIZE; i++) {
  const mm = (i / (RAIN_LUT_SIZE - 1)) * RAIN_LUT_MAX_MM;
  const rgba = rainMmToRgba(mm, 0.96);
  if (rgba) {
    RAIN_LUT_R[i] = rgba[0];
    RAIN_LUT_G[i] = rgba[1];
    RAIN_LUT_B[i] = rgba[2];
    RAIN_LUT_A[i] = rgba[3];
    RAIN_LUT_RGB[i] = (rgba[2] << 16) | (rgba[1] << 8) | rgba[0];
  }
}

// Seamless tileable 256x256 organic rain-band modulation texture (periodic over 2*PI -> zero wrap seam)
const RAIN_NOISE_LUT = new Float32Array(RAIN_NOISE_W * RAIN_NOISE_W);
for (let y = 0; y < RAIN_NOISE_W; y++) {
  const ty = (y / RAIN_NOISE_W) * Math.PI * 2;
  for (let x = 0; x < RAIN_NOISE_W; x++) {
    const tx = (x / RAIN_NOISE_W) * Math.PI * 2;
    const v =
      0.11 * Math.sin(ty * 2 + tx * 2) +
      0.08 * Math.cos(ty * 4 - tx * 3 + 0.7) +
      0.05 * Math.sin(ty * 7 + tx * 6 + 1.4);
    RAIN_NOISE_LUT[y * RAIN_NOISE_W + x] = 1.0 + v;
  }
}

// Smooth 14px feathered edge fade around the PAR domain so there are zero hard rectangular borders
const RAIN_EDGE_MASK = new Float32Array(RAIN_FIELD_W * RAIN_FIELD_H);
for (let y = 0; y < RAIN_FIELD_H; y++) {
  const ey = Math.min(1, Math.min(y, RAIN_FIELD_H - 1 - y) / 14);
  for (let x = 0; x < RAIN_FIELD_W; x++) {
    const ex = Math.min(1, Math.min(x, RAIN_FIELD_W - 1 - x) / 14);
    RAIN_EDGE_MASK[y * RAIN_FIELD_W + x] = ex * ey;
  }
}

// Module-level session store: preserves map camera, basemap, hazard overlays, filters,
// and precomputed weather fields when navigating across tabs/pages, while resetting naturally on full browser refresh.
const RADAR_CACHE_TTL_MS = 12 * 60 * 1000;
const RADAR_WIND_STORAGE_KEY = 'bbdrts_radar_wind_grid_v1';
const RADAR_RAIN_STORAGE_KEY = 'bbdrts_radar_rain_grid_v1';

const RADAR_SESSION_STATE = {
  center: [11.2, 123.8],
  zoom: 6,
  activeLayer: null,
  isCommandHudCollapsed: true,
  isHazardIntelCollapsed: null,
  hudSearchQuery: '',
  mapSearchQuery: '',
  filterCategory: 'ALL',
  filterRegion: 'ALL',
  focusedTier: null,
  needsFundingOnly: false,
  includeConcluded: false,
  focusedProvince: null,
  preFocusView: null,
  isDossierOpen: false,
  simulateDensity: false,
  simSeed: 1,
  showCampaigns: true,
  showWeatherRadar: false,
  weatherRadarPlaying: true,
  weatherRadarSpeed: 1,
  weatherRadarFrameIdx: 0,
  rainAnimTime: null,
  rainCache: null,
  showWindFlow: false,
  windCache: null,
  showEarthquakes: false,
  quakeWindowDays: 30,
  showVolcanoes: false
};

// ── Shared Deduplicated Weather Fetchers, Lazy Rain Field Synthesis & sessionStorage Warm Cache ──
let windGridInFlightPromise = null;
let rainGridInFlightPromise = null;

const computeRainHourField = (hourlyRain, hourlyClouds, hIdx) => {
  const minLat = 3.0, maxLat = 25.0, minLng = 113.0, maxLng = 136.0;
  const rainMat = hourlyRain[hIdx];
  const cloudMat = hourlyClouds[hIdx];
  const field = new Float32Array(RAIN_FIELD_W * RAIN_FIELD_H);
  if (!rainMat) return field;
  let p = 0;
  for (let y = 0; y < RAIN_FIELD_H; y++) {
    const lat = maxLat - (y / (RAIN_FIELD_H - 1)) * (maxLat - minLat);
    for (let x = 0; x < RAIN_FIELD_W; x++, p++) {
      const lng = minLng + (x / (RAIN_FIELD_W - 1)) * (maxLng - minLng);
      const baseMm = bicubicScalarGrid(PH_RAIN_GRID_LATS, PH_RAIN_GRID_LNGS, rainMat, lat, lng);
      if (baseMm >= 0.015) {
        const cloudPct = cloudMat
          ? Math.max(0.35, Math.min(1.18, bicubicScalarGrid(PH_RAIN_GRID_LATS, PH_RAIN_GRID_LNGS, cloudMat, lat, lng) / 85))
          : 0.7;
        field[p] = baseMm * cloudPct;
      }
    }
  }
  return field;
};

const ensureRainHourGrid = (cache, hIdx) => {
  if (!cache || !cache.grids) return null;
  const clamped = Math.max(0, Math.min(cache.grids.length - 1, hIdx));
  if (!cache.grids[clamped] && cache.hourlyRain) {
    cache.grids[clamped] = computeRainHourField(cache.hourlyRain, cache.hourlyClouds || [], clamped);
  }
  return cache.grids[clamped];
};

const scheduleIdleRainWarmup = (cache) => {
  if (!cache || !cache.grids || !cache.hourlyRain || cache._warming) return;
  cache._warming = true;
  let cursor = 0;
  const total = cache.grids.length;
  const step = () => {
    if (RADAR_SESSION_STATE.rainCache !== cache) {
      cache._warming = false;
      return;
    }
    let computed = 0;
    while (cursor < total && computed < 2) {
      if (!cache.grids[cursor]) {
        cache.grids[cursor] = computeRainHourField(cache.hourlyRain, cache.hourlyClouds || [], cursor);
        computed += 1;
      }
      cursor += 1;
    }
    if (cursor < total) {
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(step, { timeout: 250 });
      } else {
        setTimeout(step, 35);
      }
    } else {
      cache._warming = false;
    }
  };
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(step, { timeout: 300 });
  } else {
    setTimeout(step, 60);
  }
};

const buildRainCacheFromRaw = (raw, fetchedAt = Date.now()) => {
  const { hourlyRain, hourlyClouds, times, nowHourIdx } = raw;
  const rows = PH_RAIN_GRID_LATS.length;
  const cols = PH_RAIN_GRID_LNGS.length;

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const parseDateMeta = (isoStr) => {
    const datePart = String(isoStr).split('T')[0] || '';
    const parts = datePart.split('-').map(Number);
    const yr = parts[0] || 2026;
    const mo = parts[1] || 1;
    const dy = parts[2] || 1;
    const dow = DAYS_SHORT[new Date(Date.UTC(yr, mo - 1, dy)).getUTCDay()] || '';
    const shortDate = `${MONTHS_SHORT[mo - 1] || 'Jan'} ${dy}`;
    return {
      dateKey: datePart,
      dateLabel: shortDate,
      weekdayLabel: dow ? `${dow}, ${shortDate}` : shortDate
    };
  };

  const formatTimeLabel = (isoStr, addHalfHour = false) => {
    const hhmm = String(isoStr).split('T')[1] || '00:00';
    const [hStr] = hhmm.split(':');
    const hNum = Number(hStr);
    const ampm = hNum >= 12 ? 'PM' : 'AM';
    const h12 = hNum % 12 === 0 ? 12 : hNum % 12;
    return `${h12}:${addHalfHour ? '30' : '00'} ${ampm}`;
  };

  const builtFrames = [];
  for (let h = 0; h < hourlyRain.length; h++) {
    const steps = h < hourlyRain.length - 1 ? [0, 0.5] : [0];
    const { dateKey, dateLabel, weekdayLabel } = parseDateMeta(times[h]);
    steps.forEach((alpha) => {
      let peakMm = 0;
      let activeCells = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = alpha === 0
            ? hourlyRain[h][r][c]
            : hourlyRain[h][r][c] * (1 - alpha) + hourlyRain[h + 1][r][c] * alpha;
          if (v >= 0.05) activeCells += 1;
          if (v > peakMm) peakMm = v;
        }
      }

      const relHrs = h + alpha - nowHourIdx;
      let relTag = 'NOW';
      if (relHrs < 0) {
        relTag = `${Number.isInteger(relHrs) ? relHrs : relHrs.toFixed(1)}h`;
      } else if (relHrs > 0) {
        relTag = relHrs >= 24
          ? `+${Math.round(relHrs)}h`
          : `+${Number.isInteger(relHrs) ? relHrs : relHrs.toFixed(1)}h`;
      }
      builtFrames.push({
        time: `${times[h]}-${alpha}`,
        dateKey,
        dateLabel,
        weekdayLabel,
        timeLabel: formatTimeLabel(times[h], alpha === 0.5),
        relTag,
        peakMm,
        activeCells
      });
    });
  }

  const totalHours = Math.max(1, hourlyRain.length - 1);
  const startIdx = Math.min(nowHourIdx * 2, builtFrames.length - 1);
  // Lazy grids array: compute only the active NOW pair immediately (~4ms) and warm the rest during idle frames
  const grids = new Array(hourlyRain.length).fill(null);
  const cache = {
    fetchedAt,
    grids,
    hourlyRain,
    hourlyClouds,
    totalHours,
    builtFrames,
    startIdx
  };
  ensureRainHourGrid(cache, nowHourIdx);
  ensureRainHourGrid(cache, Math.min(totalHours, nowHourIdx + 1));
  return cache;
};

const buildWindGridFromPayload = (payload) => {
  const list = Array.isArray(payload) ? payload : [payload];
  const times = Array.isArray(list[0]?.hourly?.time) ? list[0].hourly.time : [];
  if (!times.length) throw new Error('Empty wind grid');

  const rows = PH_WIND_GRID_LATS.length;
  const cols = PH_WIND_GRID_LNGS.length;
  const nowHourIdx = Math.min(3, times.length - 1);

  const hourlyU = [];
  const hourlyV = [];
  const hourlyStats = [];

  for (let t = 0; t < times.length; t++) {
    const uMat = Array.from({ length: rows }, () => Array(cols).fill(0));
    const vMat = Array.from({ length: rows }, () => Array(cols).fill(0));
    let maxSpeed = 0;
    let maxGust = 0;
    let avgSum = 0;
    let count = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hData = list[r * cols + c]?.hourly || {};
        const spd = Number(hData.wind_speed_10m?.[t] || 0);
        const gust = Number(hData.wind_gusts_10m?.[t] || spd);
        const dirRad = (Number(hData.wind_direction_10m?.[t] || 0) * Math.PI) / 180;
        uMat[r][c] = -spd * Math.sin(dirRad);
        vMat[r][c] = -spd * Math.cos(dirRad);
        if (spd > maxSpeed) maxSpeed = spd;
        if (gust > maxGust) maxGust = gust;
        avgSum += spd;
        count += 1;
      }
    }

    hourlyU.push(uMat);
    hourlyV.push(vMat);
    hourlyStats.push({
      maxSpeed: Math.round(maxSpeed),
      maxGust: Math.round(maxGust),
      avgSpeed: count ? Math.round(avgSum / count) : 0
    });
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const builtFrames = [];
  for (let h = 0; h < times.length; h++) {
    const isoStr = String(times[h] || '');
    const datePart = isoStr.split('T')[0] || '';
    const parts = datePart.split('-').map(Number);
    const yr = parts[0] || 2026;
    const mo = parts[1] || 1;
    const dy = parts[2] || 1;
    const dow = DAYS_SHORT[new Date(Date.UTC(yr, mo - 1, dy)).getUTCDay()] || '';
    const shortDate = `${MONTHS_SHORT[mo - 1] || 'Jan'} ${dy}`;
    const weekdayLabel = dow ? `${dow}, ${shortDate}` : shortDate;
    const hhmm = isoStr.split('T')[1] || '00:00';
    const hNum = Number(hhmm.split(':')[0]);
    const ampm = hNum >= 12 ? 'PM' : 'AM';
    const h12 = hNum % 12 === 0 ? 12 : hNum % 12;

    const steps = h < times.length - 1 ? [0, 0.5] : [0];
    steps.forEach((step) => {
      const offsetH = h + step - nowHourIdx;
      const isNow = Math.abs(offsetH) < 0.01;
      const relTag = isNow ? 'NOW' : offsetH > 0 ? `+${offsetH}h` : `${offsetH}h`;
      const stA = hourlyStats[h] || { maxSpeed: 0, maxGust: 0 };
      const stB = hourlyStats[Math.min(times.length - 1, h + 1)] || stA;
      const peakWindKmh = Math.round(stA.maxSpeed * (1 - step) + stB.maxSpeed * step);
      const maxGustKmh = Math.round(stA.maxGust * (1 - step) + stB.maxGust * step);
      builtFrames.push({
        dateKey: datePart,
        dateLabel: shortDate,
        weekdayLabel,
        timeLabel: `${h12}:${step > 0 ? '30' : '00'} ${ampm}`,
        relTag,
        isNow,
        peakWindKmh,
        maxGustKmh
      });
    });
  }

  const stats = hourlyStats[nowHourIdx] || hourlyStats[0];
  return {
    lats: PH_WIND_GRID_LATS,
    lngs: PH_WIND_GRID_LNGS,
    rows,
    cols,
    uMatrix: hourlyU[nowHourIdx],
    vMatrix: hourlyV[nowHourIdx],
    stats,
    hourlyU,
    hourlyV,
    hourlyStats,
    builtFrames,
    nowHourIdx
  };
};

const getFreshWindCache = () => {
  const mem = RADAR_SESSION_STATE.windCache;
  if (
    mem &&
    mem.grid?.hourlyU?.length &&
    mem.grid?.builtFrames?.length &&
    Date.now() - mem.fetchedAt < RADAR_CACHE_TTL_MS
  ) {
    return mem.grid;
  }
  try {
    const raw = sessionStorage.getItem(RADAR_WIND_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.grid?.hourlyU?.length &&
        parsed.grid?.builtFrames?.length &&
        Date.now() - parsed.fetchedAt < RADAR_CACHE_TTL_MS
      ) {
        RADAR_SESSION_STATE.windCache = parsed;
        return parsed.grid;
      }
    }
  } catch (_) {}
  return null;
};

const getFreshRainCache = () => {
  const mem = RADAR_SESSION_STATE.rainCache;
  if (mem && mem.grids?.length && Date.now() - mem.fetchedAt < RADAR_CACHE_TTL_MS) {
    return mem;
  }
  try {
    const raw = sessionStorage.getItem(RADAR_RAIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.raw?.hourlyRain?.length &&
        Date.now() - parsed.fetchedAt < RADAR_CACHE_TTL_MS
      ) {
        const hydrated = buildRainCacheFromRaw(parsed.raw, parsed.fetchedAt);
        RADAR_SESSION_STATE.rainCache = hydrated;
        scheduleIdleRainWarmup(hydrated);
        return hydrated;
      }
    }
  } catch (_) {}
  return null;
};

const fetchWindGridShared = () => {
  const fresh = getFreshWindCache();
  if (fresh) return Promise.resolve(fresh);
  if (windGridInFlightPromise) return windGridInFlightPromise;

  const lats = [];
  const lngs = [];
  PH_WIND_GRID_LATS.forEach((la) => {
    PH_WIND_GRID_LNGS.forEach((lo) => {
      lats.push(la);
      lngs.push(lo);
    });
  });

  const gridUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lngs.join(',')}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&past_hours=3&forecast_hours=69&timezone=Asia%2FManila`;
  windGridInFlightPromise = fetch(gridUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((payload) => {
      const grid = buildWindGridFromPayload(payload);
      const entry = { fetchedAt: Date.now(), grid };
      RADAR_SESSION_STATE.windCache = entry;
      try {
        sessionStorage.setItem(RADAR_WIND_STORAGE_KEY, JSON.stringify(entry));
      } catch (_) {}
      return grid;
    })
    .finally(() => {
      windGridInFlightPromise = null;
    });

  return windGridInFlightPromise;
};

const fetchRainGridShared = () => {
  const fresh = getFreshRainCache();
  if (fresh) return Promise.resolve(fresh);
  if (rainGridInFlightPromise) return rainGridInFlightPromise;

  const lats = [];
  const lngs = [];
  PH_RAIN_GRID_LATS.forEach((la) => {
    PH_RAIN_GRID_LNGS.forEach((lo) => {
      lats.push(la);
      lngs.push(lo);
    });
  });

  const rainUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lngs.join(',')}&hourly=precipitation,rain,showers,cloud_cover&past_hours=3&forecast_hours=69&timezone=Asia%2FManila`;
  rainGridInFlightPromise = fetch(rainUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((payload) => {
      const list = Array.isArray(payload) ? payload : [payload];
      const times = Array.isArray(list[0]?.hourly?.time) ? list[0].hourly.time : [];
      if (!times.length) throw new Error('Empty rain grid');

      const rows = PH_RAIN_GRID_LATS.length;
      const cols = PH_RAIN_GRID_LNGS.length;
      const nowHourIdx = Math.min(3, times.length - 1);

      const hourlyRain = times.map((_, tIdx) => {
        const mat = Array.from({ length: rows }, () => Array(cols).fill(0));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pData = list[r * cols + c]?.hourly;
            mat[r][c] = Number(pData?.precipitation?.[tIdx] ?? pData?.rain?.[tIdx] ?? 0);
          }
        }
        return mat;
      });

      const hourlyClouds = times.map((_, tIdx) => {
        const mat = Array.from({ length: rows }, () => Array(cols).fill(50));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pData = list[r * cols + c]?.hourly;
            mat[r][c] = Number(pData?.cloud_cover?.[tIdx] ?? 50);
          }
        }
        return mat;
      });

      const raw = { hourlyRain, hourlyClouds, times, nowHourIdx };
      const fetchedAt = Date.now();
      const cache = buildRainCacheFromRaw(raw, fetchedAt);
      RADAR_SESSION_STATE.rainCache = cache;
      scheduleIdleRainWarmup(cache);
      try {
        sessionStorage.setItem(RADAR_RAIN_STORAGE_KEY, JSON.stringify({ fetchedAt, raw }));
      } catch (_) {}
      return cache;
    })
    .finally(() => {
      rainGridInFlightPromise = null;
    });

  return rainGridInFlightPromise;
};

const prefetchRadarWeatherGrids = () => {
  fetchRainGridShared().catch(() => {});
  fetchWindGridShared().catch(() => {});
};

function DisasterRadarHeatmapInner({
  campaigns = [],
  onSelectCampaign,
  className = '',
  title = 'Philippine Disaster Relief Radar Heatmap',
  height = '620px',
  allowFullscreen = true,
  theme: propTheme,
  defaultLayer = 'terrain',
  lowBandwidthMode = false,
  reducedMotion = false,
  language = 'en'
}) {
  const wt = useMemo(() => getWorkspaceStrings(language), [language]);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const baseLayerRef = useRef(null);
  const labelLayerRef = useRef(null);
  const rainOverlayRef = useRef(null);
  const rainGridFramesRef = useRef([]);
  const rainHourlyFieldsRef = useRef(null);
  const rainCanvasRef = useRef(null);
  const rainStreaksCanvasRef = useRef(null);
  const rainCurrentMaskRef = useRef(null);
  const rainOffscreenRef = useRef(null);
  const rainAnimTimeRef = useRef(RADAR_SESSION_STATE.rainAnimTime ?? 0);
  const rainAnimRafRef = useRef(null);
  const rainPlayingRef = useRef(RADAR_SESSION_STATE.weatherRadarPlaying);
  const rainSpeedRef = useRef(RADAR_SESSION_STATE.weatherRadarSpeed || 1);
  const rainRenderFnRef = useRef(null);
  const rainScrubberWrapRef = useRef(null);
  const rainScrubberInputRef = useRef(null);
  const timelineDateTextRef = useRef(null);
  const timelineTimeTextRef = useRef(null);
  const timelineRelTagRef = useRef(null);
  const rainLastDiscreteIdxRef = useRef(RADAR_SESSION_STATE.weatherRadarFrameIdx ?? -1);
  const owmRainLayerRef = useRef(null);
  const windCanvasRef = useRef(null);
  const windFieldGridRef = useRef(
    RADAR_SESSION_STATE.windCache &&
    RADAR_SESSION_STATE.windCache.grid?.hourlyU?.length &&
    RADAR_SESSION_STATE.windCache.grid?.builtFrames?.length &&
    (Date.now() - RADAR_SESSION_STATE.windCache.fetchedAt < RADAR_CACHE_TTL_MS)
      ? RADAR_SESSION_STATE.windCache.grid
      : null
  );
  const windAnimFrameRef = useRef(null);
  const showWeatherRadarRef = useRef(RADAR_SESSION_STATE.showWeatherRadar);
  const earthquakeGroupRef = useRef(null);
  const volcanoesGroupRef = useRef(null);
  const volcanoPlumesRef = useRef([]);
  const hazardVectorRendererRef = useRef(null);
  const heatCloudGroupRef = useRef(null);
  const markersGroupRef = useRef(null);
  const provinceGeoGroupRef = useRef(null);
  const campaignPinsGroupRef = useRef(null);
  const geoJsonLayerRef = useRef(null);
  const spotlightLayerRef = useRef(null);
  const spotlightRendererRef = useRef(null);
  const provinceRendererRef = useRef(null);
  const clusterMarkersByProvinceRef = useRef(new Map());
  const provinceLayersByNameRef = useRef(new Map());

  const [currentTheme, setCurrentTheme] = useState(() => {
    return propTheme || document.documentElement.getAttribute('data-theme') || 'dark';
  });

  const resolveVisibleLayer = (layer) => {
    if (lowBandwidthMode) return 'tactical';
    return ['tactical', 'terrain', 'satellite', 'osm'].includes(layer) ? layer : 'terrain';
  };
  const [activeLayer, setActiveLayer] = useState(() =>
    resolveVisibleLayer(RADAR_SESSION_STATE.activeLayer || defaultLayer)
  ); // 'satellite' | 'terrain' | 'tactical' | 'osm'
  useEffect(() => {
    if (lowBandwidthMode) {
      setActiveLayer('tactical');
    } else if (!RADAR_SESSION_STATE.activeLayer) {
      setActiveLayer(resolveVisibleLayer(defaultLayer));
    }
  }, [lowBandwidthMode, defaultLayer]);
  // Command HUD collapsed state (restored from session across tab/page navigation)
  const [isCommandHudCollapsed, setIsCommandHudCollapsed] = useState(() => RADAR_SESSION_STATE.isCommandHudCollapsed);
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [isBasemapMenuOpen, setIsBasemapMenuOpen] = useState(false);
  const [isRainDateMenuOpen, setIsRainDateMenuOpen] = useState(false);
  const [hudSearchQuery, setHudSearchQuery] = useState(() => RADAR_SESSION_STATE.hudSearchQuery);
  const [mapSearchQuery, setMapSearchQuery] = useState(() => RADAR_SESSION_STATE.mapSearchQuery);
  const [filterCategory, setFilterCategory] = useState(() => RADAR_SESSION_STATE.filterCategory);
  const [needsFundingOnly, setNeedsFundingOnly] = useState(() => RADAR_SESSION_STATE.needsFundingOnly);
  const [hoveredCorridorName, setHoveredCorridorName] = useState(null);
  const [currentZoomLevel, setCurrentZoomLevel] = useState(() => RADAR_SESSION_STATE.zoom);
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [focusedProvince, setFocusedProvince] = useState(() => RADAR_SESSION_STATE.focusedProvince);
  const focusedProvinceRef = useRef(RADAR_SESSION_STATE.focusedProvince);
  const isProvinceClickRef = useRef(false);
  const lastFocusCenterRef = useRef(RADAR_SESSION_STATE.center);
  // Preserves exact camera zoom & center before clicking a province so disclicking outside smoothly returns
  const preFocusViewRef = useRef(RADAR_SESSION_STATE.preFocusView);
  const [simulateDensity, setSimulateDensity] = useState(() => RADAR_SESSION_STATE.simulateDensity);
  const [simSeed, setSimSeed] = useState(() => RADAR_SESSION_STATE.simSeed);
  const [includeConcluded, setIncludeConcluded] = useState(() => RADAR_SESSION_STATE.includeConcluded);

  // ── Core Live Philippine Hazard Overlays (Rain Radar, Wind Flow, Earthquakes, Volcanoes) ──
  const [mapReady, setMapReady] = useState(false);
  const [isHazardIntelCollapsed, setIsHazardIntelCollapsed] = useState(() =>
    RADAR_SESSION_STATE.isHazardIntelCollapsed !== null
      ? RADAR_SESSION_STATE.isHazardIntelCollapsed
      : (typeof window !== 'undefined' ? window.innerWidth <= 640 : false)
  );

  const [showWindFlow, setShowWindFlow] = useState(() => RADAR_SESSION_STATE.showWindFlow);
  const [windFlowLoading, setWindFlowLoading] = useState(false);
  const [windFlowStats, setWindFlowStats] = useState(() =>
    RADAR_SESSION_STATE.windCache?.grid?.stats || null
  );
  const [windTimelineFrames, setWindTimelineFrames] = useState(() =>
    RADAR_SESSION_STATE.windCache?.grid?.builtFrames || []
  );
  const [windFlowError, setWindFlowError] = useState('');

  const [showWeatherRadar, setShowWeatherRadar] = useState(() => RADAR_SESSION_STATE.showWeatherRadar);
  const [weatherRadarFrames, setWeatherRadarFrames] = useState(() =>
    RADAR_SESSION_STATE.rainCache?.builtFrames || []
  );
  const [weatherRadarFrameIdx, setWeatherRadarFrameIdx] = useState(() => RADAR_SESSION_STATE.weatherRadarFrameIdx);
  const [weatherRadarPlaying, setWeatherRadarPlaying] = useState(() => RADAR_SESSION_STATE.weatherRadarPlaying);
  const [weatherRadarSpeed, setWeatherRadarSpeed] = useState(() => RADAR_SESSION_STATE.weatherRadarSpeed || 1);
  const [weatherRadarLoading, setWeatherRadarLoading] = useState(false);
  const [weatherRadarError, setWeatherRadarError] = useState('');

  const [showEarthquakes, setShowEarthquakes] = useState(() => RADAR_SESSION_STATE.showEarthquakes);
  const [quakeWindowDays, setQuakeWindowDays] = useState(() => RADAR_SESSION_STATE.quakeWindowDays);
  const [earthquakes, setEarthquakes] = useState([]);
  const [earthquakesLoading, setEarthquakesLoading] = useState(false);
  const [earthquakesError, setEarthquakesError] = useState('');

  const [showVolcanoes, setShowVolcanoes] = useState(() => RADAR_SESSION_STATE.showVolcanoes);
  const [eonetEvents, setEonetEvents] = useState([]);
  const [volcanoWindMap, setVolcanoWindMap] = useState({});
  const [volcanoesLoading, setVolcanoesLoading] = useState(false);

  const [showCampaigns, setShowCampaigns] = useState(() => RADAR_SESSION_STATE.showCampaigns);

  const activeHazardCount =
    (showWeatherRadar ? 1 : 0) +
    (showWindFlow ? 1 : 0) +
    (showEarthquakes ? 1 : 0) +
    (showVolcanoes ? 1 : 0) +
    (simulateDensity ? 1 : 0);

  const hasLiveHazardTelemetry =
    showWeatherRadar || showWindFlow || showEarthquakes || showVolcanoes;

  const strongestQuake = useMemo(() => {
    if (!earthquakes.length) return null;
    return earthquakes.reduce((best, cur) => {
      const bm = Number(best?.properties?.mag || 0);
      const cm = Number(cur?.properties?.mag || 0);
      return cm > bm ? cur : best;
    }, earthquakes[0]);
  }, [earthquakes]);

  const handleClearAllHazards = () => {
    setShowWeatherRadar(false);
    setShowWindFlow(false);
    setShowEarthquakes(false);
    setShowVolcanoes(false);
    setSimulateDensity(false);
    setShowCampaigns(true);
  };

  const flyToHazardPoint = (lat, lng, zoom = 8) => {
    if (!mapRef.current || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) return;
    setIsLayersOpen(false);
    mapRef.current.flyTo([Number(lat), Number(lng)], zoom, {
      animate: !reducedMotion,
      duration: 0.85
    });
  };

  const handleFlyToStrongestQuake = () => {
    if (!strongestQuake) return;
    const coords = strongestQuake?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return;
    flyToHazardPoint(coords[1], coords[0], 8);
  };

  // ── Interactive Beacon Focus Experience State ──
  const [selectedBeaconCampaign, setSelectedBeaconCampaign] = useState(null);
  const [selectedBeaconCoords, setSelectedBeaconCoords] = useState(null);
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const [lightboxPhotos, setLightboxPhotos] = useState([]);
  const [activeLightboxIdx, setActiveLightboxIdx] = useState(null);
  const openLightbox = (photos = [], idx = 0) => {
    if (!photos || photos.length === 0) return;
    setLightboxPhotos(photos);
    setActiveLightboxIdx(idx);
  };
  const [activeDossierPhotoIdx, setActiveDossierPhotoIdx] = useState(0);
  const selectedBeaconRef = useRef(null);
  const selectedBeaconCoordsRef = useRef(null);
  const userPannedBeaconRef = useRef(false);
  const preBeaconViewRef = useRef(null);
  const pinCoordsByCampIdRef = useRef(new Map());

  const concludedCampaignCount = useMemo(() => {
    return (campaigns || []).filter(c => c.isActive === false || c.isClosed).length;
  }, [campaigns]);

  // Base campaigns (before category/search/funding filters) so category filter pills stay accurate
  const baseActiveCampaigns = useMemo(() => {
    const base = includeConcluded
      ? (campaigns || [])
      : (campaigns || []).filter(c => c.isActive !== false && !c.isClosed);
    if (!simulateDensity) return base;
    const simulated = generateSimulatedMissions(simSeed, base);
    return [...base, ...simulated];
  }, [campaigns, includeConcluded, simulateDensity, simSeed]);

  // Dynamic list of disaster categories present in the current dataset
  const availableCategories = useMemo(() => {
    const map = new Map();
    baseActiveCampaigns.forEach((c) => {
      const meta = getCampaignCategoryMeta(c);
      if (!map.has(meta.key)) {
        map.set(meta.key, { key: meta.key, label: meta.shortLabel, icon: meta.icon, color: meta.color, count: 1 });
      } else {
        map.get(meta.key).count += 1;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [baseActiveCampaigns]);

  // Filtered campaigns driving map polygons, pins, clusters, and drawers in real time
  const activeCampaigns = useMemo(() => {
    const q = mapSearchQuery.trim().toLowerCase();
    return baseActiveCampaigns.filter((c) => {
      if (filterCategory !== 'ALL') {
        const meta = getCampaignCategoryMeta(c);
        if (meta.key !== filterCategory) return false;
      }
      if (needsFundingOnly) {
        const { pct } = getCampaignPhpAmounts(c);
        if (pct >= 50) return false;
      }
      if (q) {
        const provMatch = getProvinceMatchForCampaign(c);
        const haystack = [
          c.title,
          c.orgName,
          c.org_name,
          c.locationRegion,
          c.location_region,
          c.category,
          provMatch?.name,
          provMatch?.region
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [baseActiveCampaigns, filterCategory, needsFundingOnly, mapSearchQuery]);

  const activeLayerRef = useRef(activeLayer);
  activeLayerRef.current = activeLayer;
  const currentThemeRef = useRef(currentTheme);
  currentThemeRef.current = currentTheme;
  const campaignsRef = useRef(activeCampaigns);
  campaignsRef.current = activeCampaigns;
  selectedBeaconCoordsRef.current = selectedBeaconCoords;
  const isMapMovingRef = useRef(false);
  const hoveredProvinceLayersRef = useRef(new Set());

  // Smooth linear camera transition (avoids flyTo's parabolic scale warp that corrupts SVG layer coordinates)
  const smoothNavigateTo = (targetCenter, targetZoom) => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const currentZ = map.getZoom();
    const targetZ = typeof targetZoom === 'number' ? targetZoom : currentZ;

    isMapMovingRef.current = true;

    // If already at target zoom, panTo is 100% linear translation with zero scale distortion
    if (Math.abs(currentZ - targetZ) < 0.1) {
      map.panTo(targetCenter, { animate: true, duration: 0.5 });
    } else {
      map.setView(targetCenter, targetZ, { animate: true, duration: 0.6 });
    }
  };

  // Dynamically calculate camera zoom tailored to the exact geographical dimensions & size of any province
  const getProvinceOptimalZoom = (bounds, map) => {
    if (!bounds || !bounds.isValid() || !map) return 9;
    const boundsZoom = map.getBoundsZoom(bounds, false, [70, 70]);
    const latSpan = Math.abs(bounds.getNorth() - bounds.getSouth());
    const lngSpan = Math.abs(bounds.getEast() - bounds.getWest());
    const maxSpan = Math.max(latSpan, lngSpan);

    // Large provinces (Palawan, Isabela, Cagayan, Bukidnon): span > 1.8 deg -> zoom 7.5 to 8
    if (maxSpan > 2.0) {
      return Math.min(boundsZoom, 7.5);
    }
    if (maxSpan > 1.2) {
      return Math.min(Math.max(boundsZoom, 8), 8.5);
    }
    // Small island provinces & compact territories (Guimaras, Siquijor, Camiguin, Batanes, Biliran): span < 0.45 deg -> zoom 10.5
    if (maxSpan < 0.45) {
      return Math.max(boundsZoom, 10.5);
    }
    // Standard medium provinces (Southern Leyte, Cebu, Bohol, Albay, Batangas): zoom 9 to 9.5
    return Math.min(Math.max(boundsZoom, 8.5), 10);
  };

  // ── Reposition Selected Beacon Toward the Left Side of the Screen at Zoom ──
  const computeOffsetCenter = (lat, lng, targetZoom, map) => {
    if (!map) return [lat, lng];
    const size = map.getSize();
    const isMobile = size.x < 768;

    const targetPt = map.project([lat, lng], targetZoom);
    // Desktop: shift camera center right by 22% of container width so beacon sits at ~28% from the left edge
    const offsetPxX = isMobile ? 0 : (size.x * 0.22);
    // Mobile: shift camera center down so beacon sits in the upper portion above the bottom drawer
    const offsetPxY = isMobile ? (size.y * 0.18) : 0;

    const cameraCenterPt = L.point(targetPt.x + offsetPxX, targetPt.y + offsetPxY);
    return map.unproject(cameraCenterPt, targetZoom);
  };

  // ── Update CSS classes on pin markers for isolation & highlight ──
  const updatePinIsolationStyles = (selectedCampId) => {
    if (!campaignPinsGroupRef.current) return;
    campaignPinsGroupRef.current.eachLayer(pinMarker => {
      const el = pinMarker.getElement();
      if (!el) return;
      const inner = el.querySelector('.exact-campaign-tactical-pin');
      const markerCampId = pinMarker._campaignId;

      if (selectedCampId) {
        if (markerCampId === selectedCampId) {
          pinMarker.setZIndexOffset(100000);
          el.classList.add('is-beacon-selected');
          el.classList.remove('is-beacon-dimmed');
          if (inner) {
            inner.classList.add('is-beacon-selected');
            inner.classList.remove('is-beacon-dimmed');
          }
        } else {
          pinMarker.setZIndexOffset(0);
          el.classList.remove('is-beacon-selected');
          el.classList.add('is-beacon-dimmed');
          if (inner) {
            inner.classList.remove('is-beacon-selected');
            inner.classList.add('is-beacon-dimmed');
          }
        }
      } else {
        pinMarker.setZIndexOffset(0);
        el.classList.remove('is-beacon-selected', 'is-beacon-dimmed');
        if (inner) {
          inner.classList.remove('is-beacon-selected', 'is-beacon-dimmed');
        }
      }
    });
  };

  // ── Beacon Selection & Repositioning Handler ──
  const handleSelectBeacon = (camp, coords) => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Record previous camera zoom & center before entering beacon focus
    if (!selectedBeaconRef.current) {
      preBeaconViewRef.current = {
        zoom: map.getZoom(),
        center: map.getCenter()
      };
    }

    const campId = String(camp.id || camp.title);
    selectedBeaconRef.current = campId;
    selectedBeaconCoordsRef.current = coords;
    userPannedBeaconRef.current = false;
    setSelectedBeaconCampaign(camp);
    setSelectedBeaconCoords(coords);
    setIsOverviewExpanded(false);
    setActiveDossierPhotoIdx(0);

    // Auto-collapse the left operations corridor HUD so the left screen is clean for the beacon
    setIsCommandHudCollapsed(true);
    setIsDossierOpen(false);

    const targetZoom = 14;
    const offsetCenter = computeOffsetCenter(coords[0], coords[1], targetZoom, map);

    isMapMovingRef.current = true;
    map.flyTo(offsetCenter, targetZoom, {
      animate: true,
      duration: 0.85,
      easeLinearity: 0.25
    });

    updatePinIsolationStyles(campId);
  };

  // ── Close Beacon Focus & Smoothly Return to Previous Map State ──
  const handleCloseBeaconFocus = () => {
    setSelectedBeaconCampaign(null);
    setSelectedBeaconCoords(null);
    selectedBeaconRef.current = null;
    selectedBeaconCoordsRef.current = null;
    userPannedBeaconRef.current = false;
    setIsOverviewExpanded(false);
    updatePinIsolationStyles(null);

    // Smoothly restore previous map zoom and viewport
    if (preBeaconViewRef.current && mapRef.current) {
      const { zoom: returnZoom, center: returnCenter } = preBeaconViewRef.current;
      isMapMovingRef.current = true;
      mapRef.current.flyTo(returnCenter, returnZoom, {
        animate: true,
        duration: 0.75,
        easeLinearity: 0.25
      });
      preBeaconViewRef.current = null;
    }
  };

  // ── Step Through Campaigns Within the Focused Sector ──
  const handleStepBeacon = (direction) => {
    if (!focusedProvince || !selectedBeaconCampaign) return;
    const provCamps = getProvinceCampaigns(focusedProvince, activeCampaigns);
    if (provCamps.length <= 1) return;

    const currentId = String(selectedBeaconCampaign.id || selectedBeaconCampaign.title);
    const currentIndex = provCamps.findIndex(c => String(c.id || c.title) === currentId);
    let nextIndex = currentIndex + direction;
    if (nextIndex < 0) nextIndex = provCamps.length - 1;
    if (nextIndex >= provCamps.length) nextIndex = 0;

    const nextCamp = provCamps[nextIndex];
    const nextId = String(nextCamp.id || nextCamp.title);
    const nextCoords = pinCoordsByCampIdRef.current.get(nextId) || resolveCampaignCoords(nextCamp);

    handleSelectBeacon(nextCamp, nextCoords);
  };
  const [isDossierOpen, setIsDossierOpen] = useState(() => RADAR_SESSION_STATE.isDossierOpen);
  const [isLegendExpanded, setIsLegendExpanded] = useState(false);
  const [filterRegion, setFilterRegion] = useState(() => RADAR_SESSION_STATE.filterRegion);
  const [focusedTier, setFocusedTier] = useState(() => RADAR_SESSION_STATE.focusedTier);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Continuously persist user-selected map state across in-app tab/page navigation
  useEffect(() => {
    RADAR_SESSION_STATE.activeLayer = activeLayer;
    RADAR_SESSION_STATE.isCommandHudCollapsed = isCommandHudCollapsed;
    RADAR_SESSION_STATE.isHazardIntelCollapsed = isHazardIntelCollapsed;
    RADAR_SESSION_STATE.hudSearchQuery = hudSearchQuery;
    RADAR_SESSION_STATE.mapSearchQuery = mapSearchQuery;
    RADAR_SESSION_STATE.filterCategory = filterCategory;
    RADAR_SESSION_STATE.filterRegion = filterRegion;
    RADAR_SESSION_STATE.focusedTier = focusedTier;
    RADAR_SESSION_STATE.needsFundingOnly = needsFundingOnly;
    RADAR_SESSION_STATE.includeConcluded = includeConcluded;
    RADAR_SESSION_STATE.focusedProvince = focusedProvince;
    RADAR_SESSION_STATE.preFocusView = preFocusViewRef.current;
    RADAR_SESSION_STATE.isDossierOpen = isDossierOpen;
    RADAR_SESSION_STATE.simulateDensity = simulateDensity;
    RADAR_SESSION_STATE.simSeed = simSeed;
    RADAR_SESSION_STATE.showCampaigns = showCampaigns;
    RADAR_SESSION_STATE.showWeatherRadar = showWeatherRadar;
    RADAR_SESSION_STATE.weatherRadarPlaying = weatherRadarPlaying;
    RADAR_SESSION_STATE.weatherRadarSpeed = weatherRadarSpeed;
    RADAR_SESSION_STATE.weatherRadarFrameIdx = weatherRadarFrameIdx;
    RADAR_SESSION_STATE.showWindFlow = showWindFlow;
    RADAR_SESSION_STATE.showEarthquakes = showEarthquakes;
    RADAR_SESSION_STATE.quakeWindowDays = quakeWindowDays;
    RADAR_SESSION_STATE.showVolcanoes = showVolcanoes;
  }, [
    activeLayer,
    isCommandHudCollapsed,
    isHazardIntelCollapsed,
    hudSearchQuery,
    mapSearchQuery,
    filterCategory,
    filterRegion,
    focusedTier,
    needsFundingOnly,
    includeConcluded,
    focusedProvince,
    isDossierOpen,
    simulateDensity,
    simSeed,
    showCampaigns,
    showWeatherRadar,
    weatherRadarPlaying,
    weatherRadarSpeed,
    weatherRadarFrameIdx,
    showWindFlow,
    showEarthquakes,
    quakeWindowDays,
    showVolcanoes
  ]);

  // Synchronize Theme Changes (Dark, Light)
  useEffect(() => {
    if (propTheme) {
      setCurrentTheme(propTheme);
    }
  }, [propTheme]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const themeAttr = document.documentElement.getAttribute('data-theme') || 'dark';
      setCurrentTheme(themeAttr);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const escHazardHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  // Zero-React-re-render direct DOM update for the 60 FPS timeline clock readout
  const syncTimelineReadoutDOM = (frame) => {
    if (!frame) return;
    if (timelineDateTextRef.current) {
      timelineDateTextRef.current.textContent = frame.dateLabel || 'Today';
    }
    if (timelineTimeTextRef.current) {
      timelineTimeTextRef.current.textContent = frame.timeLabel || '--:--';
    }
    if (timelineRelTagRef.current) {
      timelineRelTagRef.current.textContent = frame.relTag || 'NOW';
      timelineRelTagRef.current.classList.toggle('is-now', frame.relTag === 'NOW');
    }
  };

  // Keep showWeatherRadarRef synced so Rain Radar and Wind Flow share one continuous 3-day timeline clock
  useEffect(() => {
    showWeatherRadarRef.current = showWeatherRadar;
  }, [showWeatherRadar]);

  // Silent background prefetch of Rain Radar & Wind Flow weather grids once the map finishes initial paint
  useEffect(() => {
    if (!mapReady || lowBandwidthMode) return;
    let idleId = null;
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => prefetchRadarWeatherGrids(), { timeout: 1500 });
      } else {
        prefetchRadarWeatherGrids();
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      if (idleId !== null && typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [mapReady, lowBandwidthMode]);

  // ── 0A. Live Animated Wind Flow Streamlines (49-Point PAR Vector Field, Standalone or Synced 3-Day Forecast Timeline) ──
  useEffect(() => {
    const map = mapRef.current;

    const restoreVolcanoPlumesToLive = () => {
      if (!volcanoPlumesRef.current.length) return;
      volcanoPlumesRef.current.forEach((plume) => {
        if (!plume?.ashCone) return;
        const { pts, downwindDeg } = buildAshfallConePolygon(
          plume.volcano.lat,
          plume.volcano.lng,
          plume.baseDirDeg,
          plume.baseLenKm,
          20
        );
        plume.ashCone.setLatLngs(pts);
        plume.currentDownwindDeg = downwindDeg;
        plume.renderedDownwindDeg = downwindDeg;
        plume.currentLenKm = plume.baseLenKm;
        plume.renderedLenKm = plume.baseLenKm;
        plume.lastTipKey = '';
        const compass = formatWindCompass(downwindDeg);
        plume.ashCone.setTooltipContent(
          `<div class="radar-quake-tip">
            <div class="radar-quake-tip-head">
              <span class="radar-quake-mag" style="color:${plume.isLiveActive ? '#f43f5e' : '#f59e0b'}">${escHazardHtml(plume.volcano.name)} Ashfall Plume</span>
              <span class="radar-quake-ago">LIVE WIND</span>
            </div>
            <div class="radar-quake-place">Drifting ${compass} (${Math.round(plume.baseLenKm)} km sector) at ${Math.round(plume.baseSpeed)} km/h</div>
            <div class="radar-quake-depth">Computed from live Open-Meteo wind vector</div>
          </div>`
        );
      });
    };

    const cleanupWindCanvas = () => {
      if (windAnimFrameRef.current) {
        cancelAnimationFrame(windAnimFrameRef.current);
        windAnimFrameRef.current = null;
      }
      if (windCanvasRef.current && windCanvasRef.current.parentNode) {
        windCanvasRef.current.parentNode.removeChild(windCanvasRef.current);
      }
      windCanvasRef.current = null;
    };

    if (!showWindFlow || !map || !mapReady) {
      cleanupWindCanvas();
      if (!showWindFlow) {
        restoreVolcanoPlumesToLive();
        setWindFlowStats(null);
        setWindFlowError('');
      }
      return;
    }

    const weatherPane = map.getPane('weatherPane');
    if (!weatherPane) return;

    cleanupWindCanvas();
    // Use leaflet-zoom-animated (NOT leaflet-zoom-hide) + 50% overscan so wind NEVER disappears on drag or zoom
    const canvas = document.createElement('canvas');
    canvas.className = 'radar-wind-canvas is-active leaflet-zoom-animated';
    canvas.setAttribute('aria-hidden', 'true');
    weatherPane.appendChild(canvas);
    windCanvasRef.current = canvas;

    const windCtx = canvas.getContext('2d');
    if (!windCtx) return;

    let cancelled = false;
    let isZooming = false;
    let padX = 0;
    let padY = 0;
    let logicalW = 0;
    let logicalH = 0;
    let activeGrid = null;
    let liveGridView = null;
    let lastZoomLevel = map.getZoom();

    const TRAIL_LEN = 12;
    const PARTICLE_COUNT = reducedMotion ? 120 : 360;
    const PAR_MIN_LAT = 1.6;
    const PAR_MAX_LAT = 26.4;
    const PAR_MIN_LNG = 110.6;
    const PAR_MAX_LNG = 138.4;

    const latToMercY = (lat) => {
      const cl = Math.max(-85, Math.min(85, lat));
      return Math.log(Math.tan(Math.PI / 4 + (cl * Math.PI) / 360));
    };
    const mercYToLat = (my) => (2 * Math.atan(Math.exp(my)) - Math.PI / 2) * (180 / Math.PI);
    const PAR_MIN_MERC_Y = latToMercY(PAR_MIN_LAT);
    const PAR_MAX_MERC_Y = latToMercY(PAR_MAX_LAT);

    // 4 speed tiers x 4 tapered alpha bands -> max 16 batched ctx.stroke() calls per frame
    const WIND_STROKE_STYLES = [
      // Tier 0: Light breeze teal (< 18 km/h)
      'rgba(45, 212, 191, 0.14)', 'rgba(45, 212, 191, 0.32)', 'rgba(45, 212, 191, 0.56)', 'rgba(45, 212, 191, 0.85)',
      // Tier 1: Moderate cyan (18-31 km/h)
      'rgba(56, 189, 248, 0.16)', 'rgba(56, 189, 248, 0.38)', 'rgba(56, 189, 248, 0.66)', 'rgba(56, 189, 248, 0.94)',
      // Tier 2: Strong amber (32-47 km/h)
      'rgba(245, 158, 11, 0.18)', 'rgba(245, 158, 11, 0.42)', 'rgba(245, 158, 11, 0.72)', 'rgba(245, 158, 11, 0.96)',
      // Tier 3: Gale / Typhoon crimson (>= 48 km/h)
      'rgba(244, 63, 94, 0.20)', 'rgba(244, 63, 94, 0.46)', 'rgba(244, 63, 94, 0.76)', 'rgba(244, 63, 94, 0.98)'
    ];
    const strokeBuckets = Array.from({ length: 16 }, () => []);

    const getWindTier = (kmh) => (kmh >= 48 ? 3 : kmh >= 32 ? 2 : kmh >= 18 ? 1 : 0);

    // Pre-allocated geographic ring-buffer particles (zero per-frame heap allocations)
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      lat: 12.5,
      lng: 122.0,
      age: 0,
      maxAge: 65,
      head: 0,
      len: 0,
      tier: 0,
      trailLng: new Float64Array(TRAIL_LEN),
      trailMercY: new Float64Array(TRAIL_LEN)
    }));

    const getProjection = () => {
      const m = mapRef.current;
      if (!m) return null;
      const size = m.getSize();
      const w = Math.max(1, Math.floor(size.x));
      const h = Math.max(1, Math.floor(size.y));
      const dw = w + padX * 2;
      const dh = h + padY * 2;
      const nwLL = m.containerPointToLatLng([-padX, -padY]);
      const seLL = m.containerPointToLatLng([w + padX, h + padY]);
      const originLng = nwLL.lng;
      const spanLng = seLL.lng - nwLL.lng;
      const originMercY = latToMercY(nwLL.lat);
      const seMercY = latToMercY(seLL.lat);
      const spanMercY = originMercY - seMercY;
      if (spanLng <= 1e-6 || spanMercY <= 1e-6) return null;
      const padLngFrac = padX / dw;
      const padMercFrac = padY / dh;
      return {
        w, h, dw, dh,
        originLng, seLng: seLL.lng,
        originMercY, seMercY,
        visMinLng: originLng + spanLng * padLngFrac,
        visMaxLng: seLL.lng - spanLng * padLngFrac,
        visMaxMercY: originMercY - spanMercY * padMercFrac,
        visMinMercY: seMercY + spanMercY * padMercFrac,
        pxPerDegLng: dw / spanLng,
        pxPerMercY: dh / spanMercY,
        zoom: m.getZoom()
      };
    };

    const respawnParticle = (p, proj, preferInner, preStepCount = 0) => {
      if (!proj) {
        p.len = 0;
        return;
      }
      const boxMinLng = preferInner ? proj.visMinLng : proj.originLng;
      const boxMaxLng = preferInner ? proj.visMaxLng : proj.seLng;
      const boxMinMercY = preferInner ? proj.visMinMercY : proj.seMercY;
      const boxMaxMercY = preferInner ? proj.visMaxMercY : proj.originMercY;

      let minLng = Math.max(boxMinLng, PAR_MIN_LNG);
      let maxLng = Math.min(boxMaxLng, PAR_MAX_LNG);
      let minMercY = Math.max(boxMinMercY, PAR_MIN_MERC_Y);
      let maxMercY = Math.min(boxMaxMercY, PAR_MAX_MERC_Y);

      if (minLng >= maxLng || minMercY >= maxMercY) {
        minLng = Math.max(proj.originLng, PAR_MIN_LNG);
        maxLng = Math.min(proj.seLng, PAR_MAX_LNG);
        minMercY = Math.max(proj.seMercY, PAR_MIN_MERC_Y);
        maxMercY = Math.min(proj.originMercY, PAR_MAX_MERC_Y);
      }
      if (minLng >= maxLng || minMercY >= maxMercY) {
        p.len = 0;
        return;
      }

      const lng = minLng + Math.random() * (maxLng - minLng);
      const mercY = minMercY + Math.random() * (maxMercY - minMercY);
      const lat = mercYToLat(mercY);

      p.lng = lng;
      p.lat = lat;
      p.age = 0;
      p.maxAge = 50 + Math.floor(Math.random() * 48);
      p.head = 0;
      p.len = 1;
      p.trailLng[0] = lng;
      p.trailMercY[0] = mercY;

      if (liveGridView) {
        const initVec = interpolateWindVector(liveGridView, lat, lng);
        p.tier = initVec ? getWindTier(initVec.speed) : 0;
        if (preStepCount > 0 && initVec) {
          const speedScale = Math.max(0.055, Math.min(0.22, 0.088 * Math.pow(1.12, proj.zoom - 6)));
          for (let s = 0; s < preStepCount; s++) {
            const vec = interpolateWindVector(liveGridView, p.lat, p.lng);
            if (!vec) break;
            const boost = vec.speed < 8 ? 1.85 : 1.0;
            const dxPx = vec.u * speedScale * boost;
            const dyPx = -vec.v * speedScale * boost;
            p.lng += dxPx / proj.pxPerDegLng;
            const nextMercY = p.trailMercY[p.head] - dyPx / proj.pxPerMercY;
            p.lat = mercYToLat(nextMercY);
            if (p.lat < PAR_MIN_LAT || p.lat > PAR_MAX_LAT || p.lng < PAR_MIN_LNG || p.lng > PAR_MAX_LNG) break;
            p.head = (p.head + 1) % TRAIL_LEN;
            p.trailLng[p.head] = p.lng;
            p.trailMercY[p.head] = nextMercY;
            if (p.len < TRAIL_LEN) p.len += 1;
            p.tier = getWindTier(vec.speed);
          }
        }
      } else {
        p.tier = 0;
      }
    };

    const syncCanvasSize = () => {
      if (!canvas || !mapRef.current) return;
      const size = mapRef.current.getSize();
      const w = Math.max(1, Math.floor(size.x));
      const h = Math.max(1, Math.floor(size.y));
      // 38% overscan at 1x backing resolution -> ~3x lower GPU fill-rate while staying covered through zoom-out
      padX = Math.round(w * 0.38);
      padY = Math.round(h * 0.38);
      const dw = w + padX * 2;
      const dh = h + padY * 2;

      if (canvas.width !== dw || canvas.height !== dh || logicalW !== dw || logicalH !== dh) {
        canvas.width = dw;
        canvas.height = dh;
        canvas.style.width = `${dw}px`;
        canvas.style.height = `${dh}px`;
        logicalW = dw;
        logicalH = dh;
      }
      L.DomUtil.setPosition(canvas, mapRef.current.containerPointToLayerPoint([-padX, -padY]));
    };

    const seedAllParticles = () => {
      const proj = getProjection();
      if (!proj) return;
      for (let i = 0; i < particles.length; i++) {
        const preferInner = i < Math.floor(particles.length * 0.72);
        const preSteps = 3 + Math.floor(Math.random() * 6);
        respawnParticle(particles[i], proj, preferInner, preSteps);
        particles[i].age = Math.floor(Math.random() * Math.max(1, particles[i].maxAge - 12));
      }
    };

    const drawWindFrame = (dtScale) => {
      if (isZooming || cancelled || !canvas || !mapRef.current || !liveGridView) return;
      const m = mapRef.current;
      const ctx = windCtx;

      const proj = getProjection();
      if (!proj) return;

      L.DomUtil.setPosition(canvas, m.containerPointToLayerPoint([-padX, -padY]));
      ctx.clearRect(0, 0, proj.dw, proj.dh);

      const speedOpt = rainSpeedRef.current || 1;
      const visualSpeedMult = Math.pow(speedOpt, 0.72);
      const ageSpeedMult = Math.max(0.7, Math.pow(speedOpt, 0.45));
      const speedScale = dtScale > 0
        ? Math.max(0.055, Math.min(0.22, 0.088 * Math.pow(1.12, proj.zoom - 6))) * dtScale * visualSpeedMult
        : 0;
      const innerCutoff = Math.floor(particles.length * 0.72);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const preferInner = i < innerCutoff;

        if (p.len === 0) {
          if (dtScale > 0) respawnParticle(p, proj, preferInner, 2);
          continue;
        }

        if (dtScale > 0) {
          const headCx = (p.lng - proj.originLng) * proj.pxPerDegLng;
          const headCy = (proj.originMercY - p.trailMercY[p.head]) * proj.pxPerMercY;

          if (
            p.age >= p.maxAge ||
            headCx < -36 || headCx > proj.dw + 36 ||
            headCy < -36 || headCy > proj.dh + 36 ||
            p.lat < PAR_MIN_LAT || p.lat > PAR_MAX_LAT ||
            p.lng < PAR_MIN_LNG || p.lng > PAR_MAX_LNG
          ) {
            respawnParticle(p, proj, preferInner, 0);
            continue;
          }

          const vec = interpolateWindVector(liveGridView, p.lat, p.lng);
          if (!vec) {
            respawnParticle(p, proj, preferInner, 0);
            continue;
          }

          const boost = vec.speed < 8 ? 1.85 : 1.0;
          const dxPx = vec.u * speedScale * boost;
          const dyPx = -vec.v * speedScale * boost;

          p.lng += dxPx / proj.pxPerDegLng;
          const nextMercY = p.trailMercY[p.head] - dyPx / proj.pxPerMercY;
          p.lat = mercYToLat(nextMercY);
          p.head = (p.head + 1) % TRAIL_LEN;
          p.trailLng[p.head] = p.lng;
          p.trailMercY[p.head] = nextMercY;
          if (p.len < TRAIL_LEN) p.len += 1;
          p.tier = getWindTier(vec.speed);
          p.age += dtScale * ageSpeedMult;
        }

        const segCount = p.len - 1;
        if (segCount <= 0) continue;

        // Smooth fade-out during the particle's final 10 frames so trails dissolve organically
        const remaining = p.maxAge - p.age;
        const fadeShift = remaining < 3.5 ? 2 : remaining < 8 ? 1 : 0;

        // Oldest index in the ring buffer
        const startIdx = (p.head - segCount + TRAIL_LEN) % TRAIL_LEN;
        let prevX = (p.trailLng[startIdx] - proj.originLng) * proj.pxPerDegLng;
        let prevY = (proj.originMercY - p.trailMercY[startIdx]) * proj.pxPerMercY;

        for (let s = 1; s <= segCount; s++) {
          const idx = (startIdx + s) % TRAIL_LEN;
          const curX = (p.trailLng[idx] - proj.originLng) * proj.pxPerDegLng;
          const curY = (proj.originMercY - p.trailMercY[idx]) * proj.pxPerMercY;

          // Guard against huge stretched segments after sudden multi-level zoom jumps
          if (Math.abs(curX - prevX) + Math.abs(curY - prevY) < 90) {
            const rawBand = Math.min(3, Math.floor((s / segCount) * 4));
            const band = Math.max(0, rawBand - fadeShift);
            const bucket = strokeBuckets[(p.tier << 2) + band];
            bucket.push(prevX, prevY, curX, curY);
          }

          prevX = curX;
          prevY = curY;
        }
      }

      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      for (let b = 0; b < 16; b++) {
        const segs = strokeBuckets[b];
        if (!segs.length) continue;
        ctx.beginPath();
        ctx.strokeStyle = WIND_STROKE_STYLES[b];
        for (let k = 0; k < segs.length; k += 4) {
          ctx.moveTo(segs[k], segs[k + 1]);
          ctx.lineTo(segs[k + 2], segs[k + 3]);
        }
        ctx.stroke();
        segs.length = 0;
      }
    };

    const startAnimLoop = (grid) => {
      if (windAnimFrameRef.current) {
        cancelAnimationFrame(windAnimFrameRef.current);
        windAnimFrameRef.current = null;
      }
      activeGrid = grid;
      syncCanvasSize();

      const totalHrs = Math.max(1, (grid.hourlyU?.length || 1) - 1);
      const wrapLen = 0.85;
      const cycleLen = totalHrs + wrapLen;
      const hoursPerSec = 2.4;
      const windFrames = grid.builtFrames || [];

      if (windFrames.length) {
        setWindTimelineFrames(windFrames);
      }

      // If Wind Flow starts standalone (Rain Radar OFF), hydrate the shared 3-day timeline cursor
      if (!showWeatherRadarRef.current && windFrames.length) {
        const maxFrameIdx = Math.max(1, windFrames.length - 1);
        const restoredTime = RADAR_SESSION_STATE.rainAnimTime !== null && RADAR_SESSION_STATE.rainAnimTime <= totalHrs
          ? RADAR_SESSION_STATE.rainAnimTime
          : (grid.nowHourIdx || 0);
        const restoredIdx = Math.min(maxFrameIdx, Math.round(restoredTime * 2));
        rainAnimTimeRef.current = restoredTime;
        RADAR_SESSION_STATE.rainAnimTime = restoredTime;
        rainLastDiscreteIdxRef.current = restoredIdx;
        setWeatherRadarFrameIdx(restoredIdx);
        const initPct = (Math.min(totalHrs, restoredTime) / totalHrs) * 100;
        if (rainScrubberWrapRef.current) {
          rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${initPct.toFixed(2)}%`);
        }
        if (rainScrubberInputRef.current) {
          rainScrubberInputRef.current.value = String(Math.round(Math.min(totalHrs, restoredTime) * 20));
        }
      }

      // Reusable 7x7 scratch buffers for zero-allocation 60 FPS temporal wind interpolation
      const blendU = Array.from({ length: grid.rows }, () => Array(grid.cols).fill(0));
      const blendV = Array.from({ length: grid.rows }, () => Array(grid.cols).fill(0));
      liveGridView = {
        lats: grid.lats,
        lngs: grid.lngs,
        rows: grid.rows,
        cols: grid.cols,
        uMatrix: grid.uMatrix,
        vMatrix: grid.vMatrix
      };
      let lastStatsHour = -1;
      let lastStatsSyncTs = 0;
      let lastFrameSyncTs = 0;
      let lastPlumeUpdateTs = 0;
      let lastTooltipSyncTs = 0;
      let lastFrameTs = performance.now();

      const updateTemporalField = (nowTs) => {
        if (!activeGrid || !liveGridView) return 0;
        if (activeGrid.hourlyU && activeGrid.hourlyU.length > 1) {
          const rawT = rainAnimTimeRef.current ?? (activeGrid.nowHourIdx || 0);
          const wrappedT = ((rawT % cycleLen) + cycleLen) % cycleLen;

          let uA, uB, vA, vB, frac, displayHour;
          if (wrappedT <= totalHrs) {
            const h0 = Math.min(totalHrs - 1, Math.floor(wrappedT));
            const h1 = Math.min(totalHrs, h0 + 1);
            uA = activeGrid.hourlyU[h0];
            uB = activeGrid.hourlyU[h1];
            vA = activeGrid.hourlyV[h0];
            vB = activeGrid.hourlyV[h1];
            frac = wrappedT - h0;
            displayHour = Math.min(totalHrs, Math.round(wrappedT));
          } else {
            uA = activeGrid.hourlyU[totalHrs];
            uB = activeGrid.hourlyU[0];
            vA = activeGrid.hourlyV[totalHrs];
            vB = activeGrid.hourlyV[0];
            const u = (wrappedT - totalHrs) / wrapLen;
            frac = u * u * (3 - 2 * u);
            displayHour = totalHrs;
          }

          const inv = 1 - frac;
          for (let r = 0; r < activeGrid.rows; r++) {
            for (let c = 0; c < activeGrid.cols; c++) {
              blendU[r][c] = uA[r][c] * inv + uB[r][c] * frac;
              blendV[r][c] = vA[r][c] * inv + vB[r][c] * frac;
            }
          }
          liveGridView.uMatrix = blendU;
          liveGridView.vMatrix = blendV;

          // Throttle React KPI state updates to ~2 Hz during playback to avoid full component re-renders
          if (
            displayHour !== lastStatsHour &&
            activeGrid.hourlyStats?.[displayHour] &&
            (!rainPlayingRef.current || nowTs - lastStatsSyncTs >= 450 || lastStatsHour === -1)
          ) {
            lastStatsHour = displayHour;
            lastStatsSyncTs = nowTs;
            setWindFlowStats(activeGrid.hourlyStats[displayHour]);
          }
          return displayHour;
        }
        return activeGrid.nowHourIdx || 0;
      };

      // Subtly & gradually sweep volcano ashfall fan cones (~10 FPS vector updates -> zero Leaflet canvas thrash)
      const updateVolcanoPlumes = (nowTs, displayHour) => {
        const plumes = volcanoPlumesRef.current;
        if (!plumes.length || !liveGridView || isZooming) return;
        if (lastPlumeUpdateTs && nowTs - lastPlumeUpdateTs < 95) return;
        const dtPlume = lastPlumeUpdateTs ? Math.min(0.25, (nowTs - lastPlumeUpdateTs) / 1000) : 0.1;
        lastPlumeUpdateTs = nowTs;

        const speedOpt = rainSpeedRef.current || 1;
        const dampRate = 1.65 + Math.min(2.6, speedOpt * 0.65);
        const alpha = 1 - Math.exp(-dtPlume * dampRate);
        const isForecastOffset = displayHour !== (activeGrid?.nowHourIdx ?? 3);
        const deltaHrs = displayHour - (activeGrid?.nowHourIdx ?? 3);
        const relTag = deltaHrs === 0 ? 'NOW' : deltaHrs > 0 ? `+${deltaHrs}h` : `${deltaHrs}h`;
        const canRefreshTooltip = nowTs - lastTooltipSyncTs >= 600;
        let refreshedAnyTip = false;

        for (let i = 0; i < plumes.length; i++) {
          const plume = plumes[i];
          if (!plume?.ashCone) continue;
          const v = plume.volcano;
          const vec = interpolateWindVector(liveGridView, v.lat, v.lng);
          if (!vec) continue;

          const targetDownwindDeg = ((Math.atan2(vec.u, vec.v) * 180) / Math.PI + 360) % 360;
          const targetLenKm = plume.isLiveActive
            ? Math.max(24, Math.min(48, 22 + vec.speed * 0.6))
            : Math.max(13, Math.min(26, 12 + vec.speed * 0.35));

          const deltaDeg = ((targetDownwindDeg - plume.currentDownwindDeg + 540) % 360) - 180;
          plume.currentDownwindDeg = (plume.currentDownwindDeg + deltaDeg * alpha + 360) % 360;
          plume.currentLenKm += (targetLenKm - plume.currentLenKm) * alpha;

          const renderedDiff = Math.abs(((plume.currentDownwindDeg - plume.renderedDownwindDeg + 540) % 360) - 180);
          const lenDiff = Math.abs(plume.currentLenKm - plume.renderedLenKm);
          if (renderedDiff >= 0.75 || lenDiff >= 0.35) {
            const { pts } = buildAshfallConePolygon(
              v.lat,
              v.lng,
              (plume.currentDownwindDeg + 180) % 360,
              plume.currentLenKm,
              20
            );
            plume.ashCone.setLatLngs(pts);
            plume.renderedDownwindDeg = plume.currentDownwindDeg;
            plume.renderedLenKm = plume.currentLenKm;
          }

          if (canRefreshTooltip || plume.ashCone.isTooltipOpen?.()) {
            const compass = formatWindCompass(plume.currentDownwindDeg);
            const roundedKm = Math.round(plume.currentLenKm);
            const roundedSpd = Math.round(vec.speed);
            const tipKey = `${compass}|${roundedKm}|${roundedSpd}|${relTag}`;
            if (tipKey !== plume.lastTipKey) {
              plume.lastTipKey = tipKey;
              refreshedAnyTip = true;
              plume.ashCone.setTooltipContent(
                `<div class="radar-quake-tip">
                  <div class="radar-quake-tip-head">
                    <span class="radar-quake-mag" style="color:${plume.isLiveActive ? '#f43f5e' : '#f59e0b'}">${escHazardHtml(v.name)} Ashfall Plume</span>
                    <span class="radar-quake-ago">${isForecastOffset ? `WIND ${relTag}` : 'LIVE WIND'}</span>
                  </div>
                  <div class="radar-quake-place">Drifting ${compass} (${roundedKm} km sector) at ${roundedSpd} km/h</div>
                  <div class="radar-quake-depth">${isForecastOffset ? 'Synced to 3-day Open-Meteo forecast wind' : 'Computed from live Open-Meteo wind vector'}</div>
                </div>`
              );
            }
          }
        }
        if (refreshedAnyTip) lastTooltipSyncTs = nowTs;
      };

      updateTemporalField(lastFrameTs);
      seedAllParticles();
      drawWindFrame(0);

      const step = (nowTs) => {
        if (cancelled || !mapRef.current) return;
        const dtMs = Math.min(50, Math.max(4, nowTs - lastFrameTs));
        lastFrameTs = nowTs;
        const dtSec = dtMs / 1000;
        const dtScale = dtMs / 16.667;

        // When Wind Flow is active without Rain Radar, Wind Flow drives the shared 3-day forecast timeline directly
        if (!showWeatherRadarRef.current && rainPlayingRef.current && !reducedMotion && !isZooming && windFrames.length > 1) {
          rainAnimTimeRef.current = (rainAnimTimeRef.current + dtSec * hoursPerSec * (rainSpeedRef.current || 1)) % cycleLen;
          const displayHour = Math.min(totalHrs, rainAnimTimeRef.current);
          RADAR_SESSION_STATE.rainAnimTime = displayHour;
          const pct = (displayHour / totalHrs) * 100;

          if (rainScrubberWrapRef.current) {
            rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${pct.toFixed(2)}%`);
          }
          if (rainScrubberInputRef.current) {
            rainScrubberInputRef.current.value = String(Math.round(displayHour * 20));
          }

          const discreteIdx = Math.min(windFrames.length - 1, Math.round(displayHour * 2));
          if (discreteIdx !== rainLastDiscreteIdxRef.current) {
            rainLastDiscreteIdxRef.current = discreteIdx;
            RADAR_SESSION_STATE.weatherRadarFrameIdx = discreteIdx;
            syncTimelineReadoutDOM(windFrames[discreteIdx]);
            if (nowTs - lastFrameSyncTs >= 450) {
              lastFrameSyncTs = nowTs;
              setWeatherRadarFrameIdx(discreteIdx);
            }
          }
        }

        const displayHour = updateTemporalField(nowTs);
        updateVolcanoPlumes(nowTs, displayHour);
        drawWindFrame(dtScale);

        windAnimFrameRef.current = requestAnimationFrame(step);
      };

      windAnimFrameRef.current = requestAnimationFrame(step);
    };

    const handleZoomAnim = (e) => {
      const m = mapRef.current;
      if (!m || typeof m._latLngToNewLayerPoint !== 'function') return;
      isZooming = true;
      const scale = m.getZoomScale(e.zoom);
      const nw = m.containerPointToLatLng([-padX, -padY]);
      L.DomUtil.setTransform(canvas, m._latLngToNewLayerPoint(nw, e.zoom, e.center), scale);
    };
    const handleMove = () => {
      if (!isZooming) {
        drawWindFrame(0);
      }
    };
    const handleZoomEnd = () => {
      isZooming = false;
      syncCanvasSize();
      const m = mapRef.current;
      const newZoom = m ? m.getZoom() : lastZoomLevel;
      if (newZoom < lastZoomLevel && liveGridView) {
        // When zooming out, immediately populate 30% of trails into the newly expanded view without wiping center trails
        const proj = getProjection();
        if (proj) {
          for (let i = 0; i < particles.length; i += 3) {
            respawnParticle(particles[i], proj, i % 6 === 0, 5);
          }
        }
      }
      lastZoomLevel = newZoom;
      drawWindFrame(0);
    };
    const handleResize = () => {
      syncCanvasSize();
      drawWindFrame(0);
    };

    map.on('zoomanim', handleZoomAnim);
    map.on('move', handleMove);
    map.on('zoomend', handleZoomEnd);
    map.on('resize', handleResize);

    const cachedWindGrid = (windFieldGridRef.current?.hourlyU?.length && windFieldGridRef.current?.builtFrames?.length)
      ? windFieldGridRef.current
      : getFreshWindCache();

    if (cachedWindGrid) {
      windFieldGridRef.current = cachedWindGrid;
      if (cachedWindGrid.stats) {
        setWindFlowStats(cachedWindGrid.stats);
      }
      setWindFlowLoading(false);
      startAnimLoop(cachedWindGrid);
    } else {
      setWindFlowLoading(true);
      setWindFlowError('');
      fetchWindGridShared()
        .then((grid) => {
          if (cancelled) return;
          windFieldGridRef.current = grid;
          setWindFlowStats(grid.stats);
          startAnimLoop(grid);
        })
        .catch(() => {
          if (!cancelled) setWindFlowError('Wind grid temporarily unreachable');
        })
        .finally(() => {
          if (!cancelled) setWindFlowLoading(false);
        });
    }

    return () => {
      cancelled = true;
      map.off('zoomanim', handleZoomAnim);
      map.off('move', handleMove);
      map.off('zoomend', handleZoomEnd);
      map.off('resize', handleResize);
      cleanupWindCanvas();
    };
  }, [showWindFlow, mapReady, reducedMotion, isFullscreen]);

  // Keep rainPlayingRef & rainSpeedRef synced for zero-teardown 60 FPS playback control
  useEffect(() => {
    rainPlayingRef.current = weatherRadarPlaying;
    if (!weatherRadarPlaying && rainLastDiscreteIdxRef.current >= 0) {
      setWeatherRadarFrameIdx(rainLastDiscreteIdxRef.current);
    }
  }, [weatherRadarPlaying]);

  useEffect(() => {
    rainSpeedRef.current = weatherRadarSpeed;
  }, [weatherRadarSpeed]);

  // Initialize scrubber visual position once when radar or wind timeline frames mount (60 FPS rAF drives it smoothly thereafter)
  useEffect(() => {
    const activeFrames = (showWeatherRadar && weatherRadarFrames.length)
      ? weatherRadarFrames
      : (showWindFlow && windTimelineFrames.length)
        ? windTimelineFrames
        : [];
    if (!activeFrames.length) return;
    const totalHours = Math.max(1, (activeFrames.length - 1) / 2);
    const curHour = Math.min(totalHours, rainAnimTimeRef.current);
    const pct = (curHour / totalHours) * 100;
    if (rainScrubberWrapRef.current) {
      rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${pct.toFixed(2)}%`);
    }
    if (rainScrubberInputRef.current) {
      rainScrubberInputRef.current.value = String(Math.round(curHour * 20));
    }
  }, [weatherRadarFrames.length, windTimelineFrames.length, showWeatherRadar, showWindFlow]);

  // ── 1. True 60 FPS GPU-Accelerated Fluid Philippine Rain Radar (81-Pt Full-PAR Bicubic Continuous Field) ──
  useEffect(() => {
    const map = mapRef.current;

    const cleanupRainEngine = () => {
      if (rainAnimRafRef.current) {
        cancelAnimationFrame(rainAnimRafRef.current);
        rainAnimRafRef.current = null;
      }
      if (rainCanvasRef.current && rainCanvasRef.current.parentNode) {
        rainCanvasRef.current.parentNode.removeChild(rainCanvasRef.current);
      }
      rainCanvasRef.current = null;
      if (rainStreaksCanvasRef.current && rainStreaksCanvasRef.current.parentNode) {
        rainStreaksCanvasRef.current.parentNode.removeChild(rainStreaksCanvasRef.current);
      }
      rainStreaksCanvasRef.current = null;
      rainRenderFnRef.current = null;
      rainHourlyFieldsRef.current = null;
      if (rainOverlayRef.current && mapRef.current && mapRef.current.hasLayer(rainOverlayRef.current)) {
        mapRef.current.removeLayer(rainOverlayRef.current);
      }
      rainOverlayRef.current = null;
      if (owmRainLayerRef.current && mapRef.current && mapRef.current.hasLayer(owmRainLayerRef.current)) {
        mapRef.current.removeLayer(owmRainLayerRef.current);
      }
      owmRainLayerRef.current = null;
    };

    if (!showWeatherRadar || lowBandwidthMode || !map || !mapReady) {
      cleanupRainEngine();
      if (!showWeatherRadar) {
        setWeatherRadarFrames([]);
        if (!showWindFlow) {
          setWeatherRadarFrameIdx(0);
        }
        setWeatherRadarError('');
      }
      return;
    }

    const weatherPane = map.getPane('weatherPane');
    if (!weatherPane) return;

    let cancelled = false;
    setWeatherRadarLoading(true);
    setWeatherRadarError('');
    cleanupRainEngine();

    // If VITE_OPENWEATHER_API_KEY is configured, also stream official OpenWeatherMap HD precipitation tiles
    const owmKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
    if (owmKey) {
      const owmLayer = L.tileLayer(
        `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${encodeURIComponent(owmKey)}`,
        {
          pane: 'weatherPane',
          opacity: 0.72,
          maxZoom: 17,
          crossOrigin: true
        }
      );
      owmLayer.addTo(map);
      owmRainLayerRef.current = owmLayer;
    }

    // Create 2x overscanned display canvas inside Leaflet's weatherPane (uses leaflet-zoom-animated so it NEVER disappears on zoom)
    const displayCanvas = document.createElement('canvas');
    displayCanvas.className = 'radar-rain-canvas leaflet-zoom-animated';
    displayCanvas.setAttribute('aria-hidden', 'true');
    weatherPane.insertBefore(displayCanvas, weatherPane.firstChild);
    rainCanvasRef.current = displayCanvas;

    // Crisp unblurred canvas right above the blurred rain field for falling-rain droplets (also zoom-animated, zero disappear)
    const streaksCanvas = document.createElement('canvas');
    streaksCanvas.className = 'radar-rain-streaks-canvas leaflet-zoom-animated';
    streaksCanvas.setAttribute('aria-hidden', 'true');
    weatherPane.insertBefore(streaksCanvas, displayCanvas.nextSibling);
    rainStreaksCanvasRef.current = streaksCanvas;

    // Reusable 144x144 offscreen raster canvas & live intensity mask (zero per-frame heap allocations -> zero GC jank)
    if (!rainOffscreenRef.current) {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = RAIN_FIELD_W;
      offCanvas.height = RAIN_FIELD_H;
      const offCtx = offCanvas.getContext('2d');
      const imgData = offCtx ? offCtx.createImageData(RAIN_FIELD_W, RAIN_FIELD_H) : null;
      const buf32 = imgData ? new Uint32Array(imgData.data.buffer) : null;
      rainOffscreenRef.current = { canvas: offCanvas, ctx: offCtx, imgData, buf32 };
    }
    if (!rainCurrentMaskRef.current) {
      rainCurrentMaskRef.current = new Float32Array(RAIN_FIELD_W * RAIN_FIELD_H);
    }

    // Pool of lightweight normalized-viewport rain droplets with deterministic rank for dramatic intensity-scaled count
    const RAIN_STREAK_COUNT = reducedMotion ? 0 : 1400;
    const rainStreaks = Array.from({ length: RAIN_STREAK_COUNT }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.22 + Math.random() * 0.16,
      len: 0.68 + Math.random() * 0.42,
      rank: (idx + 0.5) / Math.max(1, RAIN_STREAK_COUNT)
    }));

    const displayCtx = displayCanvas.getContext('2d');
    const streaksCtx = streaksCanvas.getContext('2d');
    const RAIN_DISPLAY_SCALE = 0.5; // Half-res backing buffer + hardware bilinear smoothing -> velvety look at 4x lower GPU cost

    let isZooming = false;
    let padX = 0;
    let padY = 0;

    const syncDisplaySize = () => {
      if (!displayCanvas || !streaksCanvas || !mapRef.current) return;
      const size = mapRef.current.getSize();
      const w = Math.max(1, Math.floor(size.x));
      const h = Math.max(1, Math.floor(size.y));

      // 50% overscan on every side (2w x 2h) rendered at 0.5x backing store -> smooth & zero zoom cut-off
      padX = Math.round(w * 0.5);
      padY = Math.round(h * 0.5);
      const dw = w + padX * 2;
      const dh = h + padY * 2;
      const bw = Math.max(1, Math.round(dw * RAIN_DISPLAY_SCALE));
      const bh = Math.max(1, Math.round(dh * RAIN_DISPLAY_SCALE));

      if (displayCanvas.width !== bw || displayCanvas.height !== bh) {
        displayCanvas.width = bw;
        displayCanvas.height = bh;
        displayCanvas.style.width = `${dw}px`;
        displayCanvas.style.height = `${dh}px`;
      }
      L.DomUtil.setPosition(displayCanvas, mapRef.current.containerPointToLayerPoint([-padX, -padY]));

      // 1x backing store for thin falling raindrops -> 4x lower GPU fill-rate than dpr=2
      if (streaksCanvas.width !== w || streaksCanvas.height !== h) {
        streaksCanvas.width = w;
        streaksCanvas.height = h;
        streaksCanvas.style.width = `${w}px`;
        streaksCanvas.style.height = `${h}px`;
      }
      L.DomUtil.setPosition(streaksCanvas, mapRef.current.containerPointToLayerPoint([0, 0]));
    };

    const drawRainStreaks = (dt) => {
      if (isZooming || reducedMotion || !streaksCanvas || !streaksCtx || !mapRef.current || !rainCurrentMaskRef.current) return;
      const m = mapRef.current;
      const sctx = streaksCtx;

      const size = m.getSize();
      const w = size.x;
      const h = size.y;
      if (w <= 0 || h <= 0) return;

      L.DomUtil.setPosition(streaksCanvas, m.containerPointToLayerPoint([0, 0]));
      const tl = m.latLngToContainerPoint([25.0, 113.0]);
      const br = m.latLngToContainerPoint([3.0, 136.0]);
      const rectW = br.x - tl.x;
      const rectH = br.y - tl.y;

      sctx.clearRect(0, 0, w, h);
      if (rectW <= 1 || rectH <= 1) return;

      const mask = rainCurrentMaskRef.current;
      const lightSegs = [];
      const modSegs = [];
      const heavySegs = [];
      const intenseSegs = [];
      const slantRatio = 0.24; // Subtle natural tropical rain slant

      for (let i = 0; i < rainStreaks.length; i++) {
        const p = rainStreaks[i];
        const curSx = p.x * w;
        const curSy = p.y * h;
        const curU = (curSx - tl.x) / rectW;
        const curV = (curSy - tl.y) / rectH;

        let mm = 0;
        if (curU >= 0 && curU < 1 && curV >= 0 && curV < 1) {
          const gx = (curU * RAIN_FIELD_W) | 0;
          const gy = (curV * RAIN_FIELD_H) | 0;
          mm = mask[gy * RAIN_FIELD_W + gx];
        }

        // Brisker fall inside heavier storm cells, gentler drift in light drizzle
        const inten = mm > 0.055 ? Math.min(1, (mm - 0.055) / 3.4) : 0;
        const speedMult = 0.78 + inten * 0.68;

        p.y += p.speed * speedMult * dt;
        p.x -= p.speed * speedMult * slantRatio * dt;
        if (p.y > 1.03) {
          p.y -= 1.06;
          p.x = Math.random();
        }
        if (p.x < -0.03) p.x += 1.06;

        if (mm < 0.055) continue;

        // Strong exponential count scaling: super sparse in light drizzle (~3-7%), steady in green (~15-30%), pouring in yellow/red/magenta (~65-100%)
        const normIntensity = Math.min(1, Math.max(0, (mm - 0.055) / 4.2));
        const densityCap = Math.min(1, 0.032 + Math.pow(normIntensity, 1.32) * 0.968);
        if (p.rank > densityCap) continue;

        const sx = p.x * w;
        const sy = p.y * h;
        // Keep raindrops uniformly short & crisp across all intensities (~4.5px to 6.2px)
        const dropLen = 4.0 + p.len * 2.0;
        const dx = -dropLen * slantRatio;
        const dy = dropLen;

        if (mm >= 2.6) {
          intenseSegs.push(sx, sy, sx + dx, sy + dy);
        } else if (mm >= 1.1) {
          heavySegs.push(sx, sy, sx + dx, sy + dy);
        } else if (mm >= 0.35) {
          modSegs.push(sx, sy, sx + dx, sy + dy);
        } else {
          lightSegs.push(sx, sy, sx + dx, sy + dy);
        }
      }

      sctx.lineCap = 'round';

      if (lightSegs.length) {
        sctx.strokeStyle = 'rgba(224, 244, 255, 0.20)';
        sctx.lineWidth = 0.85;
        sctx.beginPath();
        for (let i = 0; i < lightSegs.length; i += 4) {
          sctx.moveTo(lightSegs[i], lightSegs[i + 1]);
          sctx.lineTo(lightSegs[i + 2], lightSegs[i + 3]);
        }
        sctx.stroke();
      }

      if (modSegs.length) {
        sctx.strokeStyle = 'rgba(232, 248, 255, 0.31)';
        sctx.lineWidth = 1.0;
        sctx.beginPath();
        for (let i = 0; i < modSegs.length; i += 4) {
          sctx.moveTo(modSegs[i], modSegs[i + 1]);
          sctx.lineTo(modSegs[i + 2], modSegs[i + 3]);
        }
        sctx.stroke();
      }

      if (heavySegs.length) {
        sctx.strokeStyle = 'rgba(244, 251, 255, 0.42)';
        sctx.lineWidth = 1.12;
        sctx.beginPath();
        for (let i = 0; i < heavySegs.length; i += 4) {
          sctx.moveTo(heavySegs[i], heavySegs[i + 1]);
          sctx.lineTo(heavySegs[i + 2], heavySegs[i + 3]);
        }
        sctx.stroke();
      }

      if (intenseSegs.length) {
        sctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
        sctx.lineWidth = 1.25;
        sctx.beginPath();
        for (let i = 0; i < intenseSegs.length; i += 4) {
          sctx.moveTo(intenseSegs[i], intenseSegs[i + 1]);
          sctx.lineTo(intenseSegs[i + 2], intenseSegs[i + 3]);
        }
        sctx.stroke();
      }
    };

    const blitOffscreenToMap = () => {
      if (isZooming || !displayCanvas || !displayCtx || !mapRef.current || !rainOffscreenRef.current) return;
      const m = mapRef.current;
      const dctx = displayCtx;
      L.DomUtil.setPosition(displayCanvas, m.containerPointToLayerPoint([-padX, -padY]));
      const tl = m.latLngToContainerPoint([25.0, 113.0]);
      const br = m.latLngToContainerPoint([3.0, 136.0]);
      dctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);
      dctx.imageSmoothingEnabled = true;
      dctx.imageSmoothingQuality = 'high';
      dctx.drawImage(
        rainOffscreenRef.current.canvas,
        (tl.x + padX) * RAIN_DISPLAY_SCALE,
        (tl.y + padY) * RAIN_DISPLAY_SCALE,
        (br.x - tl.x) * RAIN_DISPLAY_SCALE,
        (br.y - tl.y) * RAIN_DISPLAY_SCALE
      );
    };

    // Synthesize one smooth interpolated rain frame at continuous floating-point hour `tFloat` (~0.35ms)
    const renderAtTime = (tFloat) => {
      const fields = rainHourlyFieldsRef.current;
      const off = rainOffscreenRef.current;
      if (!fields || !off || !off.ctx || !off.imgData || !off.buf32) return;

      const { grids, totalHours } = fields;
      if (!grids.length) return;

      const wrapLen = 0.85;
      const cycleLen = totalHours + wrapLen;
      const wrappedT = ((tFloat % cycleLen) + cycleLen) % cycleLen;

      let gridA;
      let gridB;
      let frac;
      if (wrappedT <= totalHours) {
        const h0 = Math.min(totalHours - 1, Math.floor(wrappedT));
        const h1 = Math.min(totalHours, h0 + 1);
        gridA = ensureRainHourGrid(fields, h0);
        gridB = ensureRainHourGrid(fields, h1);
        frac = wrappedT - h0;
      } else {
        // Seamless loop morph from last hour back into hour 0 (zero snap at cycle end)
        gridA = ensureRainHourGrid(fields, totalHours);
        gridB = ensureRainHourGrid(fields, 0);
        const u = (wrappedT - totalHours) / wrapLen;
        // Smoothstep easing across the wrap seam
        frac = u * u * (3 - 2 * u);
      }
      if (!gridA || !gridB) return;

      const invFrac = 1 - frac;
      const lutScale = (RAIN_LUT_SIZE - 1) / RAIN_LUT_MAX_MM;
      const buf32 = off.buf32;
      const buf8 = off.imgData.data;
      const mask = rainCurrentMaskRef.current;

      // Continuous sub-pixel advection drift across the tileable noise field (zero discrete jumps)
      const driftX = tFloat * 7.2;
      const driftY = tFloat * 2.6;
      const ixBase = Math.floor(driftX);
      const iyBase = Math.floor(driftY);
      const fx = driftX - ixBase;
      const fy = driftY - iyBase;
      const invFx = 1 - fx;
      const invFy = 1 - fy;

      let pIdx = 0;
      for (let y = 0; y < RAIN_FIELD_H; y++) {
        const ny0 = (y + iyBase) & RAIN_NOISE_MASK;
        const ny1 = (ny0 + 1) & RAIN_NOISE_MASK;
        const row0 = ny0 * RAIN_NOISE_W;
        const row1 = ny1 * RAIN_NOISE_W;

        for (let x = 0; x < RAIN_FIELD_W; x++, pIdx++) {
          const baseMm = gridA[pIdx] * invFrac + gridB[pIdx] * frac;
          if (baseMm < 0.024) {
            buf32[pIdx] = 0;
            if (mask) mask[pIdx] = 0;
            continue;
          }

          const nx0 = (x + ixBase) & RAIN_NOISE_MASK;
          const nx1 = (nx0 + 1) & RAIN_NOISE_MASK;
          const nTop = RAIN_NOISE_LUT[row0 + nx0] * invFx + RAIN_NOISE_LUT[row0 + nx1] * fx;
          const nBot = RAIN_NOISE_LUT[row1 + nx0] * invFx + RAIN_NOISE_LUT[row1 + nx1] * fx;
          const mm = baseMm * (nTop * invFy + nBot * fy);

          if (mm < 0.035) {
            buf32[pIdx] = 0;
            if (mask) mask[pIdx] = 0;
            continue;
          }

          let lutIdx = (mm * lutScale) | 0;
          if (lutIdx >= RAIN_LUT_SIZE) lutIdx = RAIN_LUT_SIZE - 1;
          const edgeFade = RAIN_EDGE_MASK[pIdx];
          const a = (RAIN_LUT_A[lutIdx] * edgeFade) | 0;
          if (a <= 0) {
            buf32[pIdx] = 0;
            if (mask) mask[pIdx] = 0;
            continue;
          }

          if (mask) mask[pIdx] = mm * edgeFade;

          if (RAIN_IS_LE) {
            buf32[pIdx] = (a << 24) | RAIN_LUT_RGB[lutIdx];
          } else {
            const o = pIdx << 2;
            buf8[o] = RAIN_LUT_R[lutIdx];
            buf8[o + 1] = RAIN_LUT_G[lutIdx];
            buf8[o + 2] = RAIN_LUT_B[lutIdx];
            buf8[o + 3] = a;
          }
        }
      }

      off.ctx.putImageData(off.imgData, 0, 0);
      blitOffscreenToMap();
    };

    rainRenderFnRef.current = renderAtTime;

    const handleZoomAnim = (e) => {
      const m = mapRef.current;
      if (!m || typeof m._latLngToNewLayerPoint !== 'function') return;
      isZooming = true;
      const scale = m.getZoomScale(e.zoom);
      const nwRain = m.containerPointToLatLng([-padX, -padY]);
      const nwStreaks = m.containerPointToLatLng([0, 0]);
      L.DomUtil.setTransform(displayCanvas, m._latLngToNewLayerPoint(nwRain, e.zoom, e.center), scale);
      L.DomUtil.setTransform(streaksCanvas, m._latLngToNewLayerPoint(nwStreaks, e.zoom, e.center), scale);
    };
    const handleMove = () => {
      if (!isZooming) {
        blitOffscreenToMap();
        drawRainStreaks(0);
      }
    };
    const handleMoveEnd = () => {
      isZooming = false;
      syncDisplaySize();
      blitOffscreenToMap();
      drawRainStreaks(0);
    };

    map.on('zoomanim', handleZoomAnim);
    map.on('move', handleMove);
    map.on('moveend zoomend resize', handleMoveEnd);

    const startRainLoopFromData = (data) => {
      if (cancelled || !mapRef.current) return;
      const { grids, totalHours, builtFrames, startIdx } = data;
      const maxFrameIdx = Math.max(1, builtFrames.length - 1);
      const restoredTime = RADAR_SESSION_STATE.rainAnimTime !== null && RADAR_SESSION_STATE.rainAnimTime <= totalHours
        ? RADAR_SESSION_STATE.rainAnimTime
        : startIdx / 2;
      const restoredIdx = Math.min(maxFrameIdx, Math.round(restoredTime * 2));

      rainHourlyFieldsRef.current = data;
      rainGridFramesRef.current = builtFrames;
      rainAnimTimeRef.current = restoredTime;
      rainLastDiscreteIdxRef.current = restoredIdx;

      setWeatherRadarFrames(builtFrames);
      setWeatherRadarFrameIdx(restoredIdx);
      setWeatherRadarLoading(false);

      syncDisplaySize();
      renderAtTime(rainAnimTimeRef.current);

      // Sync scrubber DOM immediately to restored position
      const initPct = (Math.min(totalHours, restoredTime) / totalHours) * 100;
      if (rainScrubberWrapRef.current) {
        rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${initPct.toFixed(2)}%`);
      }
      if (rainScrubberInputRef.current) {
        rainScrubberInputRef.current.value = String(Math.round(Math.min(totalHours, restoredTime) * 20));
      }

      // Start smooth requestAnimationFrame loop: 30 FPS rain field synthesis + 60 FPS droplets + zero-re-render DOM clock
      let lastTs = performance.now();
      let lastRainRenderTs = 0;
      let lastFrameSyncTs = 0;
      const wrapLen = 0.85;
      const cycleLen = totalHours + wrapLen;
      const hoursPerSec = 2.4;

      const tick = (now) => {
        if (cancelled || !mapRef.current) return;
        const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;

        if (rainPlayingRef.current && !reducedMotion && !isZooming) {
          rainAnimTimeRef.current = (rainAnimTimeRef.current + dt * hoursPerSec * (rainSpeedRef.current || 1)) % cycleLen;

          if (now - lastRainRenderTs >= 32) {
            lastRainRenderTs = now;
            renderAtTime(rainAnimTimeRef.current);
          }

          const displayHour = Math.min(totalHours, rainAnimTimeRef.current);
          RADAR_SESSION_STATE.rainAnimTime = displayHour;
          const pct = (displayHour / totalHours) * 100;

          if (rainScrubberWrapRef.current) {
            rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${pct.toFixed(2)}%`);
          }
          if (rainScrubberInputRef.current) {
            rainScrubberInputRef.current.value = String(Math.round(displayHour * 20));
          }

          const discreteIdx = Math.min(builtFrames.length - 1, Math.round(displayHour * 2));
          if (discreteIdx !== rainLastDiscreteIdxRef.current) {
            rainLastDiscreteIdxRef.current = discreteIdx;
            RADAR_SESSION_STATE.weatherRadarFrameIdx = discreteIdx;
            syncTimelineReadoutDOM(builtFrames[discreteIdx]);
            if (now - lastFrameSyncTs >= 450) {
              lastFrameSyncTs = now;
              setWeatherRadarFrameIdx(discreteIdx);
            }
          }
        }

        if (!reducedMotion && !isZooming) {
          drawRainStreaks(dt);
        }

        rainAnimRafRef.current = requestAnimationFrame(tick);
      };

      rainAnimRafRef.current = requestAnimationFrame(tick);
    };

    const cachedRain = getFreshRainCache();
    if (cachedRain) {
      startRainLoopFromData(cachedRain);
    } else {
      setWeatherRadarLoading(true);
      setWeatherRadarError('');
      fetchRainGridShared()
        .then((freshCache) => {
          if (cancelled || !mapRef.current) return;
          startRainLoopFromData(freshCache);
        })
        .catch(() => {
          if (!cancelled) setWeatherRadarError('Live rain radar temporarily unreachable');
        })
        .finally(() => {
          if (!cancelled) setWeatherRadarLoading(false);
        });
    }

    return () => {
      cancelled = true;
      RADAR_SESSION_STATE.rainAnimTime = rainAnimTimeRef.current;
      map.off('zoomanim', handleZoomAnim);
      map.off('move', handleMove);
      map.off('moveend zoomend resize', handleMoveEnd);
      cleanupRainEngine();
    };
  }, [showWeatherRadar, lowBandwidthMode, mapReady, reducedMotion]);

  // ── 2. Live Philippine Earthquakes Overlay (USGS 7d/30d M2.5+ in Elevated hazardMarkerPane) ──
  useEffect(() => {
    const map = mapRef.current;
    if (!showEarthquakes || !map || !mapReady) {
      if (earthquakeGroupRef.current && map && map.hasLayer(earthquakeGroupRef.current)) {
        map.removeLayer(earthquakeGroupRef.current);
      }
      earthquakeGroupRef.current = null;
      if (!showEarthquakes) setEarthquakesError('');
      return;
    }

    let cancelled = false;
    setEarthquakesLoading(true);
    setEarthquakesError('');
    const startIso = new Date(Date.now() - quakeWindowDays * 24 * 60 * 60 * 1000).toISOString();
    const usgsUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${encodeURIComponent(startIso)}&minmagnitude=2.5&minlatitude=4&maxlatitude=22&minlongitude=115&maxlongitude=128&limit=60`;

    fetch(usgsUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((geo) => {
        if (cancelled || !mapRef.current) return;
        const feats = Array.isArray(geo?.features) ? geo.features : [];
        setEarthquakes(feats);

        if (earthquakeGroupRef.current && mapRef.current.hasLayer(earthquakeGroupRef.current)) {
          mapRef.current.removeLayer(earthquakeGroupRef.current);
        }

        const group = L.layerGroup();
        const campCoordsList = (activeCampaigns || []).map((c) => {
          const pt = resolveCampaignCoords(c);
          return Array.isArray(pt) && pt.length >= 2 ? { lat: Number(pt[0]), lng: Number(pt[1]), title: c.title } : null;
        }).filter(Boolean);

        feats.forEach((f) => {
          const coords = f?.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return;
          const lng = Number(coords[0]);
          const lat = Number(coords[1]);
          const depthKm = coords[2] !== undefined ? Math.round(Number(coords[2])) : null;
          const mag = Number(f?.properties?.mag || 0);
          const place = escHazardHtml(f?.properties?.place || 'Philippine Archipelago');
          const ago = formatQuakeAgo(f?.properties?.time);
          const reportUrl = typeof f?.properties?.url === 'string' && f.properties.url.startsWith('https://')
            ? f.properties.url
            : '';

          const color = mag >= 5.5 ? '#ef4444' : mag >= 4.5 ? '#f97316' : '#eab308';
          const size = Math.max(16, Math.min(34, Math.round((mag - 1.8) * 8.5)));
          const showLabel = mag >= 4.4;
          const shake = estimateQuakeShake(mag, depthKm);
          const nearbyOpsCount = campCoordsList.filter((cp) => haversineKm(lat, lng, cp.lat, cp.lng) <= Math.max(140, shake.radiusKm * 2)).length;

          // Geographically scaled Felt Shake Intensity Halo (MMI / PEIS radius)
          if (mag >= 4.0) {
            const halo = L.circle([lat, lng], {
              radius: shake.radiusKm * 1000,
              renderer: hazardVectorRendererRef.current,
              pane: 'hazardVectorPane',
              color,
              weight: 1,
              opacity: 0.42,
              dashArray: mag >= 5.0 ? undefined : '4 4',
              fillColor: color,
              fillOpacity: mag >= 5.0 ? 0.14 : 0.08,
              interactive: false
            });
            group.addLayer(halo);
          }

          const icon = L.divIcon({
            className: 'radar-quake-divicon-wrap',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            html: `<div class="radar-quake-beacon${mag >= 5.0 ? ' is-major' : ''}" style="--q-color:${color};--q-size:${size}px;">
              <span class="radar-quake-pulse"></span>
              <span class="radar-quake-core">${showLabel ? mag.toFixed(1) : ''}</span>
            </div>`
          });

          const marker = L.marker([lat, lng], {
            icon,
            pane: 'hazardMarkerPane',
            interactive: true
          });

          marker.on('mousedown', (ev) => {
            L.DomEvent.stopPropagation(ev);
            isProvinceClickRef.current = true;
            setTimeout(() => { isProvinceClickRef.current = false; }, 250);
          });

          marker.bindTooltip(
            `<div class="radar-quake-tip">
              <div class="radar-quake-tip-head">
                <span class="radar-quake-mag" style="color:${color}">M${mag.toFixed(1)} · ${escHazardHtml(shake.peis.split(' ')[0])} ${escHazardHtml(shake.peis.split(' ')[1] || '')}</span>
                <span class="radar-quake-ago">${ago}</span>
              </div>
              <div class="radar-quake-place">${place}</div>
              <div class="radar-quake-depth">${depthKm !== null ? `Depth ${depthKm} km · ` : ''}Shake ~${shake.radiusKm} km${nearbyOpsCount > 0 ? ` · ${nearbyOpsCount} relief ops nearby` : ''}</div>
            </div>`,
            { direction: 'top', offset: [0, -(size / 2 + 4)], className: 'radar-quake-leaflet-tip' }
          );

          marker.bindPopup(
            `<div class="radar-hazard-popup">
              <div class="radar-quake-tip-head">
                <span class="radar-quake-mag" style="color:${color}">Magnitude ${mag.toFixed(1)}</span>
                <span class="radar-quake-ago">${ago}</span>
              </div>
              <div class="radar-quake-place">${place}</div>
              <div class="radar-quake-depth">${escHazardHtml(shake.peis)} · Felt halo ~${shake.radiusKm} km</div>
              <div class="radar-quake-depth">${depthKm !== null ? `Depth: ${depthKm} km · ` : ''}${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E</div>
              ${nearbyOpsCount > 0 ? `<div class="radar-hazard-popup-badge">${nearbyOpsCount} active relief ${nearbyOpsCount === 1 ? 'operation' : 'operations'} in proximity</div>` : ''}
              ${reportUrl ? `<a class="radar-hazard-popup-link" href="${escHazardHtml(reportUrl)}" target="_blank" rel="noopener noreferrer">Open USGS Event Report ↗</a>` : ''}
            </div>`,
            { className: 'radar-hazard-leaflet-popup', closeButton: true }
          );

          group.addLayer(marker);
        });

        group.addTo(mapRef.current);
        earthquakeGroupRef.current = group;
      })
      .catch(() => {
        if (!cancelled) setEarthquakesError('USGS seismic feed unreachable');
      })
      .finally(() => {
        if (!cancelled) setEarthquakesLoading(false);
      });

    return () => {
      cancelled = true;
      if (earthquakeGroupRef.current && mapRef.current && mapRef.current.hasLayer(earthquakeGroupRef.current)) {
        mapRef.current.removeLayer(earthquakeGroupRef.current);
      }
      earthquakeGroupRef.current = null;
    };
  }, [showEarthquakes, quakeWindowDays, mapReady]);

  // ── 4. Active PH Volcanoes (PHIVOLCS) + Live NASA EONET Natural Events ──
  useEffect(() => {
    const map = mapRef.current;
    if (!showVolcanoes || !map || !mapReady) {
      if (volcanoesGroupRef.current && map && map.hasLayer(volcanoesGroupRef.current)) {
        map.removeLayer(volcanoesGroupRef.current);
      }
      volcanoesGroupRef.current = null;
      volcanoPlumesRef.current = [];
      return;
    }

    let cancelled = false;
    setVolcanoesLoading(true);

    const renderVolcanoAndEonetLayer = (liveEvents = [], windByVolcanoId = {}) => {
      if (cancelled || !mapRef.current) return;
      if (volcanoesGroupRef.current && mapRef.current.hasLayer(volcanoesGroupRef.current)) {
        mapRef.current.removeLayer(volcanoesGroupRef.current);
      }
      volcanoPlumesRef.current = [];

      const group = L.layerGroup();
      const matchedEventIds = new Set();

      PH_ACTIVE_VOLCANOES.forEach((v) => {
        const keyToken = v.name.toLowerCase().replace(/^mt\.\s*/i, '').split(' ')[0];
        const liveMatch = liveEvents.find((ev) => String(ev?.title || '').toLowerCase().includes(keyToken));
        if (liveMatch?.id) matchedEventIds.add(liveMatch.id);
        const isLiveActive = Boolean(liveMatch);
        const liveWind = windByVolcanoId[v.id];

        // Extended Danger Zone (EDZ 8km) subtle outer perimeter
        const edzCircle = L.circle([v.lat, v.lng], {
          radius: (v.pdzKm + 4) * 1000,
          renderer: hazardVectorRendererRef.current,
          pane: 'hazardVectorPane',
          color: isLiveActive ? '#f97316' : '#fbbf24',
          weight: 1,
          opacity: 0.4,
          dashArray: '2 5',
          fillColor: isLiveActive ? '#f97316' : '#fbbf24',
          fillOpacity: 0.04,
          interactive: false
        });
        group.addLayer(edzCircle);

        // Permanent Danger Zone (PDZ 4-6km) inner circle
        const pdzCircle = L.circle([v.lat, v.lng], {
          radius: v.pdzKm * 1000,
          renderer: hazardVectorRendererRef.current,
          pane: 'hazardVectorPane',
          color: isLiveActive ? '#ef4444' : '#f59e0b',
          weight: 1.6,
          dashArray: '4 4',
          fillColor: isLiveActive ? '#ef4444' : '#f59e0b',
          fillOpacity: isLiveActive ? 0.18 : 0.09,
          interactive: false
        });
        group.addLayer(pdzCircle);

        // Live Wind-Driven Ashfall Drift Plume Cone (real-time Open-Meteo summit wind!)
        let driftCompass = '';
        if (liveWind && liveWind.dirDeg !== undefined) {
          const coneLenKm = isLiveActive ? Math.max(24, Math.min(48, 22 + liveWind.speed * 0.6)) : 16;
          const { pts, downwindDeg } = buildAshfallConePolygon(v.lat, v.lng, liveWind.dirDeg, coneLenKm, 20);
          driftCompass = formatWindCompass(downwindDeg);
          const ashCone = L.polygon(pts, {
            renderer: hazardVectorRendererRef.current,
            pane: 'hazardVectorPane',
            color: isLiveActive ? '#ef4444' : '#f59e0b',
            weight: 1.25,
            opacity: isLiveActive ? 0.72 : 0.45,
            dashArray: '5 4',
            fillColor: isLiveActive ? '#f43f5e' : '#f59e0b',
            fillOpacity: isLiveActive ? 0.18 : 0.09,
            interactive: true
          });
          ashCone.bindTooltip(
            `<div class="radar-quake-tip">
              <div class="radar-quake-tip-head">
                <span class="radar-quake-mag" style="color:${isLiveActive ? '#f43f5e' : '#f59e0b'}">${escHazardHtml(v.name)} Ashfall Plume</span>
                <span class="radar-quake-ago">LIVE WIND</span>
              </div>
              <div class="radar-quake-place">Drifting ${driftCompass} (${Math.round(coneLenKm)} km sector) at ${Math.round(liveWind.speed)} km/h</div>
              <div class="radar-quake-depth">Computed from live Open-Meteo wind vector</div>
            </div>`,
            { sticky: true, className: 'radar-quake-leaflet-tip' }
          );
          group.addLayer(ashCone);
          volcanoPlumesRef.current.push({
            volcano: v,
            isLiveActive,
            ashCone,
            baseDirDeg: Number(liveWind.dirDeg || 0),
            baseSpeed: Number(liveWind.speed || 0),
            baseLenKm: coneLenKm,
            currentDownwindDeg: downwindDeg,
            currentLenKm: coneLenKm,
            renderedDownwindDeg: downwindDeg,
            renderedLenKm: coneLenKm,
            lastTipKey: ''
          });
        }

        const icon = L.divIcon({
          className: 'radar-volcano-divicon-wrap',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div class="radar-volcano-pin${isLiveActive ? ' is-live-alert' : ''}">
            ${isLiveActive ? '<span class="radar-volcano-pulse"></span>' : ''}
            <span class="material-symbols-outlined">volcano</span>
          </div>`
        });

        const marker = L.marker([v.lat, v.lng], {
          icon,
          pane: 'hazardMarkerPane',
          interactive: true
        });

        marker.on('mousedown', (ev) => {
          L.DomEvent.stopPropagation(ev);
          isProvinceClickRef.current = true;
          setTimeout(() => { isProvinceClickRef.current = false; }, 250);
        });

        marker.bindTooltip(
          `<div class="radar-quake-tip">
            <div class="radar-quake-tip-head">
              <span class="radar-quake-mag" style="color:${isLiveActive ? '#ef4444' : '#f59e0b'}">${escHazardHtml(v.name)}</span>
              <span class="radar-quake-ago">${isLiveActive ? 'NASA EONET ACTIVE' : 'PHIVOLCS Monitored'}</span>
            </div>
            <div class="radar-quake-place">${escHazardHtml(v.province)} · ${v.elevationM.toLocaleString()}m</div>
            <div class="radar-quake-depth">${v.pdzKm} km PDZ${driftCompass ? ` · Ashfall drift ${driftCompass} (${Math.round(liveWind.speed)} km/h)` : ''}</div>
          </div>`,
          { direction: 'top', offset: [0, -16], className: 'radar-quake-leaflet-tip' }
        );
        group.addLayer(marker);
      });

      // Plot any additional live NASA EONET events (severe storms, wildfires, floods, other volcanoes)
      liveEvents.forEach((ev) => {
        if (matchedEventIds.has(ev.id)) return;
        const geom = Array.isArray(ev.geometry) && ev.geometry.length ? ev.geometry[ev.geometry.length - 1] : null;
        if (!geom || !Array.isArray(geom.coordinates) || geom.coordinates.length < 2) return;
        const lng = Number(geom.coordinates[0]);
        const lat = Number(geom.coordinates[1]);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return;
        const catTitle = ev?.categories?.[0]?.title || 'Natural Hazard';
        const isStorm = /storm|cyclone|typhoon/i.test(catTitle);
        const isFire = /fire/i.test(catTitle);
        const matIcon = isStorm ? 'cyclone' : isFire ? 'local_fire_department' : 'warning';
        const color = isStorm ? '#38bdf8' : isFire ? '#f97316' : '#ef4444';

        const icon = L.divIcon({
          className: 'radar-volcano-divicon-wrap',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div class="radar-volcano-pin is-live-alert" style="--v-color:${color}">
            <span class="radar-volcano-pulse"></span>
            <span class="material-symbols-outlined">${matIcon}</span>
          </div>`
        });

        const marker = L.marker([lat, lng], { icon, pane: 'hazardMarkerPane', interactive: true });
        marker.bindTooltip(
          `<div class="radar-quake-tip">
            <div class="radar-quake-tip-head">
              <span class="radar-quake-mag" style="color:${color}">${escHazardHtml(catTitle)}</span>
              <span class="radar-quake-ago">NASA EONET Live</span>
            </div>
            <div class="radar-quake-place">${escHazardHtml(ev.title)}</div>
          </div>`,
          { direction: 'top', offset: [0, -16], className: 'radar-quake-leaflet-tip' }
        );
        group.addLayer(marker);
      });

      group.addTo(mapRef.current);
      volcanoesGroupRef.current = group;
    };

    // Render PHIVOLCS volcanoes immediately, then enrich with live NASA EONET alerts + real-time summit wind ashfall cones
    renderVolcanoAndEonetLayer([], volcanoWindMap);

    const vLats = PH_ACTIVE_VOLCANOES.map((v) => v.lat).join(',');
    const vLngs = PH_ACTIVE_VOLCANOES.map((v) => v.lng).join(',');

    Promise.allSettled([
      fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&bbox=114,3,132,23&limit=25').then((r) => (r.ok ? r.json() : null)),
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${vLats}&longitude=${vLngs}&current=wind_speed_10m,wind_direction_10m&timezone=Asia%2FManila`).then((r) => (r.ok ? r.json() : null))
    ])
      .then(([eonetRes, windRes]) => {
        if (cancelled) return;
        const evs = eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events) ? eonetRes.value.events : [];
        const wList = windRes.status === 'fulfilled' && windRes.value
          ? (Array.isArray(windRes.value) ? windRes.value : [windRes.value])
          : [];
        const nextWindMap = {};
        PH_ACTIVE_VOLCANOES.forEach((v, idx) => {
          const cur = wList[idx]?.current;
          if (cur) {
            const dirDeg = Number(cur.wind_direction_10m || 0);
            nextWindMap[v.id] = {
              speed: Number(cur.wind_speed_10m || 0),
              dirDeg,
              driftDir: formatWindCompass((dirDeg + 180) % 360)
            };
          }
        });
        setEonetEvents(evs);
        setVolcanoWindMap(nextWindMap);
        renderVolcanoAndEonetLayer(evs, nextWindMap);
      })
      .finally(() => {
        if (!cancelled) setVolcanoesLoading(false);
      });

    return () => {
      cancelled = true;
      if (volcanoesGroupRef.current && mapRef.current && mapRef.current.hasLayer(volcanoesGroupRef.current)) {
        mapRef.current.removeLayer(volcanoesGroupRef.current);
      }
      volcanoesGroupRef.current = null;
      volcanoPlumesRef.current = [];
    };
  }, [showVolcanoes, mapReady]);

  // ── Unified Live Hazard Intelligence Feed & Campaign Proximity Risk Exposure ──
  const hazardIntelSummary = useMemo(() => {
    const items = [];
    const riskZones = [];

    if (showVolcanoes) {
      PH_ACTIVE_VOLCANOES.forEach((v) => {
        const keyToken = v.name.toLowerCase().replace(/^mt\.\s*/i, '').split(' ')[0];
        const isLiveActive = eonetEvents.some((ev) => String(ev?.title || '').toLowerCase().includes(keyToken));
        const wInfo = volcanoWindMap[v.id];
        if (isLiveActive) {
          riskZones.push({ lat: v.lat, lng: v.lng, radiusKm: 90 });
          items.push({
            id: `volc-${v.id}`,
            kind: 'volcano',
            badge: 'ACTIVE',
            tone: 'crimson',
            title: v.name,
            meta: wInfo ? `Ashfall drift ${wInfo.driftDir} · ${Math.round(wInfo.speed)} km/h` : `${v.province} · ${v.pdzKm}km PDZ`,
            lat: v.lat,
            lng: v.lng,
            zoom: 10
          });
        }
      });
    }

    if (showEarthquakes && earthquakes.length > 0) {
      const topQuakes = [...earthquakes]
        .sort((a, b) => Number(b?.properties?.mag || 0) - Number(a?.properties?.mag || 0))
        .slice(0, 5);
      topQuakes.forEach((f, idx) => {
        const coords = f?.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return;
        const mag = Number(f?.properties?.mag || 0);
        const depthKm = coords[2] !== undefined ? Math.round(Number(coords[2])) : null;
        const shake = estimateQuakeShake(mag, depthKm);
        riskZones.push({ lat: Number(coords[1]), lng: Number(coords[0]), radiusKm: Math.max(120, shake.radiusKm) });
        items.push({
          id: `quake-${f.id || idx}`,
          kind: 'quake',
          badge: `M${mag.toFixed(1)}`,
          tone: mag >= 5.0 ? 'crimson' : 'orange',
          title: f?.properties?.place || 'Philippine Archipelago',
          meta: `${formatQuakeAgo(f?.properties?.time)}${depthKm !== null ? ` · ${depthKm}km deep` : ''}`,
          lat: Number(coords[1]),
          lng: Number(coords[0]),
          zoom: 8
        });
      });
    }

    let exposedOpsCount = 0;
    if (riskZones.length > 0 && Array.isArray(activeCampaigns) && activeCampaigns.length > 0) {
      activeCampaigns.forEach((c) => {
        const pt = resolveCampaignCoords(c);
        if (!Array.isArray(pt) || pt.length < 2) return;
        const hit = riskZones.some((z) => haversineKm(Number(pt[0]), Number(pt[1]), z.lat, z.lng) <= z.radiusKm);
        if (hit) exposedOpsCount += 1;
      });
    }

    return {
      items: items.slice(0, 6),
      exposedOpsCount,
      peakWindKmh: windFlowStats?.maxSpeed || null
    };
  }, [
    showVolcanoes,
    eonetEvents,
    volcanoWindMap,
    showEarthquakes,
    earthquakes,
    windFlowStats,
    activeCampaigns
  ]);

  // Spatial clustering: Groups campaigns into provincial clusters with exact PHP funding sums
  const clusters = useMemo(() => {
    const map = new Map();

    (activeCampaigns || []).forEach(c => {
      const coords = resolveCampaignCoords(c);
      const provMatch = getProvinceMatchForCampaign(c);
      const clusterKey = provMatch ? provMatch.name : getClusterKey(c, coords);
      const regionName = provMatch ? provMatch.region : 'Philippines Disaster Zone';

      if (!map.has(clusterKey)) {
        map.set(clusterKey, {
          id: clusterKey,
          name: clusterKey,
          regionName,
          lat: provMatch?.lat ?? coords[0],
          lng: provMatch?.lng ?? coords[1],
          campaigns: [],
          totalRaised: 0,
          totalTarget: 0,
          totalRaisedPhp: 0,
          totalTargetPhp: 0
        });
      }

      const cluster = map.get(clusterKey);
      const php = getCampaignPhpAmounts(c);
      cluster.campaigns.push(c);
      cluster.totalRaised += parseFloat(c.currentAmount || 0);
      cluster.totalTarget += parseFloat(c.targetAmount || 0);
      cluster.totalRaisedPhp += php.raisedPhp;
      cluster.totalTargetPhp += php.targetPhp;
    });

    // Anchor each province cluster beacon to its campaigns' ACTUAL deployed GPS coordinates
    // (never forcibly displacing a pinned city 30-60 km away to an empty geometric province centroid).
    return Array.from(map.values()).map(cl => {
      const provKey = cl.name.toLowerCase().trim();
      const campCoords = cl.campaigns.map((camp) => ({
        coords: resolveCampaignCoords(camp),
        hasExplicit: Boolean(parseExplicitCampaignGps(camp))
      }));
      const explicitList = campCoords.filter((item) => item.hasExplicit);
      const sourceList = explicitList.length > 0 ? explicitList : campCoords;

      let lat = cl.lat;
      let lng = cl.lng;

      if (sourceList.length === 1) {
        lat = sourceList[0].coords[0];
        lng = sourceList[0].coords[1];
      } else if (sourceList.length > 1) {
        const meanLat = sourceList.reduce((s, item) => s + item.coords[0], 0) / sourceList.length;
        const meanLng = sourceList.reduce((s, item) => s + item.coords[1], 0) / sourceList.length;
        const provFeat = getFeatureByProvinceName(cl.name);
        if (!provFeat || pointInGeoFeature(meanLng, meanLat, provFeat)) {
          lat = meanLat;
          lng = meanLng;
        } else {
          // If multi-island average lands in sea water, snap to the real campaign pin closest to the mean
          let nearest = sourceList[0].coords;
          let bestDist = Infinity;
          for (const item of sourceList) {
            const d = (item.coords[0] - meanLat) ** 2 + (item.coords[1] - meanLng) ** 2;
            if (d < bestDist) {
              bestDist = d;
              nearest = item.coords;
            }
          }
          lat = nearest[0];
          lng = nearest[1];
        }
      } else if (PROVINCE_CENTROIDS[provKey]) {
        lat = PROVINCE_CENTROIDS[provKey].lat;
        lng = PROVINCE_CENTROIDS[provKey].lng;
      }

      return {
        ...cl,
        lat,
        lng,
        tier: getTier(cl.campaigns.length)
      };
    });
  }, [activeCampaigns]);

  // Filtered clusters
  const visibleClusters = useMemo(() => {
    let result = clusters;
    if (filterRegion === 'LUZON') {
      result = result.filter(c => c.lat >= 12.5);
    } else if (filterRegion === 'VISAYAS') {
      result = result.filter(c => c.lat >= 9.0 && c.lat < 12.5);
    } else if (filterRegion === 'MINDANAO') {
      result = result.filter(c => c.lat < 9.0);
    }

    if (focusedTier !== null) {
      result = result.filter(c => c.tier.level === focusedTier);
    }

    return result;
  }, [clusters, filterRegion, focusedTier]);

  // Derive active cluster for the dossier HUD: either from selectedCluster or focusedProvince
  const activeDossierCluster = useMemo(() => {
    if (selectedCluster) return selectedCluster;
    if (!focusedProvince) return null;

    const normProv = focusedProvince.toLowerCase().trim();
    const match = clusters.find(c => {
      const cName = c.name.toLowerCase().trim();
      return cName === normProv || c.id.toLowerCase().trim() === normProv || cName.includes(normProv) || normProv.includes(cName);
    });
    if (match) return match;

    const provCamps = getProvinceCampaigns(focusedProvince, activeCampaigns);
    if (!provCamps || provCamps.length === 0) return null;

    const centroid = PROVINCE_CENTROIDS[normProv] || { lat: 12.8797, lng: 121.7740 };
    let totalRaised = 0;
    let totalTarget = 0;
    let totalRaisedPhp = 0;
    let totalTargetPhp = 0;
    provCamps.forEach(c => {
      const php = getCampaignPhpAmounts(c);
      totalRaised += parseFloat(c.currentAmount || c.raised_eth || 0);
      totalTarget += parseFloat(c.targetAmount || c.target_eth || 0);
      totalRaisedPhp += php.raisedPhp;
      totalTargetPhp += php.targetPhp;
    });

    return {
      id: focusedProvince,
      name: focusedProvince,
      regionName: 'Philippine Relief Area',
      lat: centroid.lat,
      lng: centroid.lng,
      campaigns: provCamps,
      totalRaised,
      totalTarget,
      totalRaisedPhp,
      totalTargetPhp,
      tier: getTier(provCamps.length)
    };
  }, [selectedCluster, focusedProvince, clusters, activeCampaigns]);

  const totalTrackedCampaigns = (activeCampaigns || []).length;

  // Sorted active crisis corridors for Command HUD (Ranked by highest GDACS emergency level and campaign count)
  const sortedCorridors = useMemo(() => {
    return [...clusters].sort((a, b) => {
      if (b.tier.level !== a.tier.level) return b.tier.level - a.tier.level;
      return b.campaigns.length - a.campaigns.length;
    });
  }, [clusters]);

  const filteredCorridors = useMemo(() => {
    if (!hudSearchQuery.trim()) return sortedCorridors;
    const q = hudSearchQuery.toLowerCase().trim();
    return sortedCorridors.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.regionName.toLowerCase().includes(q) ||
      c.tier.label.toLowerCase().includes(q)
    );
  }, [sortedCorridors, hudSearchQuery]);

  // Initialize Map
  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const provRenderer = L.svg({ padding: 2.5 });
      provinceRendererRef.current = provRenderer;

      const map = L.map(containerRef.current, {
        center: RADAR_SESSION_STATE.center,
        zoom: RADAR_SESSION_STATE.zoom,
        minZoom: 5,
        maxZoom: 17,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false,
        fadeAnimation: !reducedMotion,
        zoomAnimation: !reducedMotion,
        markerZoomAnimation: !reducedMotion,
        renderer: provRenderer,
        maxBounds: [
          [2.5, 113.0],
          [25.5, 136.5]
        ],
        maxBoundsViscosity: 0.75
      });

      // Keep selected beacon locked to its exact spot on screen whenever zooming in/out
      const origZoomIn = map.zoomIn.bind(map);
      const origZoomOut = map.zoomOut.bind(map);
      const zoomLockedOnBeacon = (delta, options) => {
        const locked = selectedBeaconCoordsRef.current;
        if (!locked || !Array.isArray(locked) || locked.length < 2) return false;
        const baseZ = typeof map._animateToZoom === 'number' ? map._animateToZoom : map.getZoom();
        const nextZ = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), Math.round(baseZ + delta)));
        if (nextZ === map.getZoom() && nextZ === baseZ) return true;
        if (userPannedBeaconRef.current) {
          map.setZoomAround(L.latLng(locked[0], locked[1]), nextZ, options || { animate: true });
        } else {
          const nextCenter = computeOffsetCenter(locked[0], locked[1], nextZ, map);
          map.setView(nextCenter, nextZ, { animate: true, duration: 0.25 });
        }
        return true;
      };
      map.zoomIn = (delta = map.options.zoomDelta || 1, options) => {
        if (zoomLockedOnBeacon(delta, options)) return map;
        return origZoomIn(delta, options);
      };
      map.zoomOut = (delta = map.options.zoomDelta || 1, options) => {
        if (zoomLockedOnBeacon(-delta, options)) return map;
        return origZoomOut(delta, options);
      };
      map.on('dragstart', () => {
        if (selectedBeaconCoordsRef.current) {
          userPannedBeaconRef.current = true;
        }
      });

      // Zoom controls are integrated directly into the unified bottom command dock

      const cfg = resolveBasemapLayers(currentTheme, activeLayer);
      if (cfg.base) {
        const base = L.tileLayer(cfg.base, {
          maxZoom: cfg.maxZoom,
          subdomains: cfg.subdomains || '',
          keepBuffer: 8,
          updateWhenIdle: true,
          updateWhenZooming: false
        }).addTo(map);
        baseLayerRef.current = base;
      }

      if (cfg.labels) {
        const labels = L.tileLayer(cfg.labels, {
          maxZoom: cfg.maxZoom,
          pane: 'overlayPane',
          keepBuffer: 8,
          updateWhenIdle: true,
          updateWhenZooming: false
        }).addTo(map);
        labelLayerRef.current = labels;
      }

      if (!map.getPane('spotlightPane')) {
        const spPane = map.createPane('spotlightPane');
        spPane.style.zIndex = '350';
        spPane.style.pointerEvents = 'none';
      }
      spotlightRendererRef.current = L.svg({ pane: 'spotlightPane', padding: 2.0 });

      if (!map.getPane('weatherPane')) {
        const wp = map.createPane('weatherPane');
        wp.style.zIndex = '440';
        wp.style.pointerEvents = 'none';
      }
      if (!map.getPane('hazardVectorPane')) {
        const hvp = map.createPane('hazardVectorPane');
        hvp.style.zIndex = '460';
        hvp.style.pointerEvents = 'auto';
      }
      if (!map.getPane('hazardMarkerPane')) {
        const hmp = map.createPane('hazardMarkerPane');
        hmp.style.zIndex = '560';
        hmp.style.pointerEvents = 'auto';
      }
      hazardVectorRendererRef.current = L.svg({ pane: 'hazardVectorPane', padding: 2.0 });

      provinceGeoGroupRef.current = L.layerGroup();
      heatCloudGroupRef.current = L.layerGroup();
      markersGroupRef.current = L.layerGroup();
      campaignPinsGroupRef.current = L.layerGroup();
      if (RADAR_SESSION_STATE.showCampaigns) {
        provinceGeoGroupRef.current.addTo(map);
        heatCloudGroupRef.current.addTo(map);
        markersGroupRef.current.addTo(map);
        campaignPinsGroupRef.current.addTo(map);
      }

      // User requirement: "clicking outside the country should deactivate the focus to improve efficiency"
      // User requirement: "I changed my mind, unfocusing on a country doesn't zoom out even a little"
      // Clicking outside deactivates the focus immediately with zero camera zoom out
      map.on('click', () => {
        if (isProvinceClickRef.current) return;

        // 1. If a beacon is focused, deselect the beacon and restore province camera view
        if (selectedBeaconRef.current) {
          handleCloseBeaconFocus();
          return;
        }

        if (campaignPinsGroupRef.current) {
          campaignPinsGroupRef.current.eachLayer(otherMarker => {
            otherMarker.setZIndexOffset(0);
            const otherEl = otherMarker.getElement();
            if (otherEl) {
              otherEl.classList.remove('is-marker-pinned', 'is-marker-hovered');
              const otherInner = otherEl.querySelector('.exact-campaign-tactical-pin');
              if (otherInner) {
                otherInner.classList.remove('is-card-pinned', 'is-card-hovered');
              }
            }
          });
        }
        if (isProvinceClickRef.current) return;
        if (focusedProvinceRef.current) {
          setFocusedProvince(null);
          focusedProvinceRef.current = null;
          setSelectedCluster(null);
          setIsDossierOpen(false);

          // Disclicking outside returns the zoom to the exact zoom height it was at before clicking the province
          if (preFocusViewRef.current && mapRef.current) {
            const { zoom: returnZoom, center: returnCenter } = preFocusViewRef.current;
            smoothNavigateTo(returnCenter, returnZoom);
            preFocusViewRef.current = null;
          }
        }
      });

      // Track movement states to prevent mid-flight hover recalculations that offset vector paths
      map.on('movestart zoomstart', () => {
        isMapMovingRef.current = true;
        clearAllHoveredProvinces();
      });

      // Clear any stuck hover highlight whenever the mouse enters ocean or empty map canvas
      map.on('mousemove', (e) => {
        if (!hoveredProvinceLayersRef.current || hoveredProvinceLayersRef.current.size === 0) return;
        const origTarget = e.originalEvent && e.originalEvent.target;
        if (!origTarget) return;

        // If cursor is over any pin, marker, beacon, or tooltip card, user is interacting with it
        if (origTarget.closest && origTarget.closest('.leaflet-marker-icon, .tactical-radar-node-wrapper, .tactical-radar-node, .province-leaflet-tooltip, .leaflet-tooltip, .exact-tactical-pin-wrapper')) {
          return;
        }

        // If cursor is over one of the currently hovered province vector paths, keep it highlighted
        let isOverHoveredLayer = false;
        hoveredProvinceLayersRef.current.forEach(hl => {
          if (hl._path && hl._path === origTarget) {
            isOverHoveredLayer = true;
          }
          if (typeof hl.eachLayer === 'function') {
            hl.eachLayer(sub => {
              if (sub._path && sub._path === origTarget) isOverHoveredLayer = true;
            });
          }
        });
        if (isOverHoveredLayer) return;

        // If cursor is over ANY other province path in GeoJSON, let that province's mouseover handle it
        if (origTarget.tagName === 'path' && origTarget.classList && origTarget.classList.contains('leaflet-interactive')) {
          return;
        }

        // Cursor is over ocean, map canvas, or unassociated tiles: clear all hover outlines
        clearAllHoveredProvinces();
      });

      // Clear any stuck hover highlight if the cursor leaves the map stage
      map.on('mouseout', () => {
        clearAllHoveredProvinces();
      });

      // Real-time progressive opacity fade while zooming
      const syncProvinceZoomStyles = () => {
        const currentFocused = focusedProvinceRef.current;
        const currentZ = map.getZoom();
        const activeL = activeLayerRef.current;
        const camps = campaignsRef.current;

        if (containerRef.current) {
          containerRef.current.classList.toggle('is-deep-zoom', currentZ >= 11 && currentZ < 13);
          containerRef.current.classList.toggle('is-ultra-zoom', currentZ >= 13);
        }

        if (geoJsonLayerRef.current) {
          geoJsonLayerRef.current.eachLayer((layer) => {
            const feature = layer.feature;
            if (feature) {
              const pName = feature.properties?.name || '';
              const isThisFocused = Boolean(currentFocused && (pName.toLowerCase() === currentFocused.toLowerCase()));
              const style = getProvinceStyle(feature, currentFocused, activeL, camps, currentZ);
              layer.setStyle(style);
              if (layer._path && typeof style.fillOpacity === 'number') {
                layer._path.setAttribute('fill-opacity', String(style.fillOpacity));
                layer._path.style.fillOpacity = String(style.fillOpacity);
              }
              if (isThisFocused) {
                layer.bringToFront();
              }
            }
          });
        }
      };

      let zoomRafId = null;
      let lastZoomState = map.getZoom();
      map.on('zoom', () => {
        if (zoomRafId) return;
        zoomRafId = requestAnimationFrame(() => {
          zoomRafId = null;
          if (mapRef.current) syncProvinceZoomStyles();
        });
      });

      // Automatic vector synchronization on motion end + persist camera for seamless page switching
      map.on('moveend zoomend', () => {
        isMapMovingRef.current = false;
        const currentZ = map.getZoom();
        const c = map.getCenter();
        RADAR_SESSION_STATE.center = [c.lat, c.lng];
        RADAR_SESSION_STATE.zoom = currentZ;
        if (Math.abs(currentZ - lastZoomState) >= 0.05) {
          lastZoomState = currentZ;
          setCurrentZoomLevel(currentZ);
        }
        syncProvinceZoomStyles();
      });

      // Barrier: Close any sector overview card immediately if a province is focused
      map.on('tooltipopen', (e) => {
        if (focusedProvinceRef.current) {
          const el = e.tooltip?.getElement();
          if (el && el.querySelector('.province-tooltip-card')) {
            e.tooltip.close();
          }
        }
      });

      if (containerRef.current) {
        const initZ = map.getZoom();
        containerRef.current.classList.toggle('is-deep-zoom', initZ >= 11 && initZ < 13);
        containerRef.current.classList.toggle('is-ultra-zoom', initZ >= 13);
      }

      mapRef.current = map;
    }

    const timer = setTimeout(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    }, 200);
    setMapReady(true);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        const c = mapRef.current.getCenter();
        RADAR_SESSION_STATE.center = [c.lat, c.lng];
        RADAR_SESSION_STATE.zoom = mapRef.current.getZoom();
      }
      setMapReady(false);
      if (spotlightLayerRef.current && mapRef.current) {
        if (mapRef.current.hasLayer(spotlightLayerRef.current)) {
          mapRef.current.removeLayer(spotlightLayerRef.current);
        }
        spotlightLayerRef.current = null;
      }
      spotlightRendererRef.current = null;
      hazardVectorRendererRef.current = null;
      provinceRendererRef.current = null;
      rainOverlayRef.current = null;
      owmRainLayerRef.current = null;
      earthquakeGroupRef.current = null;
      volcanoesGroupRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      provinceGeoGroupRef.current = null;
      heatCloudGroupRef.current = null;
      markersGroupRef.current = null;
      campaignPinsGroupRef.current = null;
    };
  }, []);

  // Update Basemap Layer when activeLayer OR currentTheme changes
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const cfg = resolveBasemapLayers(currentTheme, activeLayer);

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }

    if (cfg.base) {
      const newBase = L.tileLayer(cfg.base, {
        maxZoom: cfg.maxZoom,
        subdomains: cfg.subdomains || '',
        keepBuffer: 8,
        updateWhenIdle: true,
        updateWhenZooming: false
      }).addTo(map);
      baseLayerRef.current = newBase;
    }

    if (cfg.labels) {
      const newLabels = L.tileLayer(cfg.labels, {
        maxZoom: cfg.maxZoom,
        pane: 'overlayPane',
        keepBuffer: 8,
        updateWhenIdle: true,
        updateWhenZooming: false
      }).addTo(map);
      labelLayerRef.current = newLabels;
    }
  }, [activeLayer, currentTheme]);

  // ── Canonical Sector Tooltip HTML Generator (Unified Inspection Card) ──
  // Shared identically between Province Vector Polygons and Tactical Cluster Node Pins to eliminate redundancy
  function createSectorTooltipHtml({
    pName = 'Province',
    regionName = '',
    count = 0,
    tier = null,
    totalEth = 0,
    isHub = false,
    memberProvinces = []
  }) {
    const safeTier = tier || getTier(count);
    const causesLabel = count === 1 ? 'Campaign' : 'Campaigns';
    // Strip redundant parenthesized campaign count since the card directly below shows active campaigns
    const cleanBadgeText = (safeTier.rainDesc || safeTier.label || '').replace(/\s*\(\d+\s*(?:Causes?|Campaigns?)\)/i, '').trim();
    const ethFormatted = (typeof totalEth === 'number' ? totalEth : parseFloat(totalEth) || 0).toFixed(2);

    let displayTitle = pName;
    let displayRegion = regionName;
    if (displayTitle && displayTitle.includes('°N') && displayTitle.includes('°E')) {
      displayTitle = 'Southern Leyte';
      displayRegion = 'Region VIII (Eastern Visayas)';
    }

    return `
      <div class="province-tooltip-card ${isHub ? 'is-macro-hub' : ''}">
        <div class="prov-tooltip-header">
          <div class="prov-tooltip-title-col">
            <span class="prov-tooltip-title">${displayTitle}</span>
            ${displayRegion ? `<span class="prov-tooltip-region">${displayRegion}</span>` : ''}
          </div>
        </div>
        <div class="prov-tooltip-badge" style="--badge-tier: ${safeTier.color}; background: ${safeTier.color}1f; color: ${safeTier.color}; border: 1px solid ${safeTier.color}55;">
          <span class="prov-badge-pulse-dot" style="background: ${safeTier.color};"></span>
          <span>${cleanBadgeText}</span>
        </div>
        <div class="prov-tooltip-stats-grid">
          <div class="prov-stat-cardlet">
            <span class="prov-stat-k">Relief Operations</span>
            <span class="prov-stat-v text-accent"><strong>${count}</strong> Active ${causesLabel}</span>
          </div>
          <div class="prov-stat-cardlet">
            <span class="prov-stat-k">Funds Mobilized</span>
            <span class="prov-stat-v"><strong>₱${Number(Math.round(totalEth * 170000)).toLocaleString('en-US')}</strong></span>
          </div>
        </div>
        ${isHub && memberProvinces && memberProvinces.length > 0 ? `
          <div class="macro-breakdown-list">
            ${memberProvinces.map(m => `
              <div class="macro-breakdown-row">
                <span class="macro-dot" style="background-color: ${m.tier?.color || '#3b82f6'};"></span>
                <span class="macro-name">${m.name.split(',')[0]}</span>
                <strong class="macro-val">${m.count} campaign${m.count > 1 ? 's' : ''}</strong>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  // Helper function to calculate style for any province tuned specifically per basemap
  function getProvinceStyle(feature, currentFocused, currentLayer, currentCampaigns, zoomLevel) {
    const pName = feature.properties?.name || '';
    const provCamps = getProvinceCampaigns(pName, currentCampaigns);
    const count = provCamps.length;
    const isPlainWhite = currentLayer === 'provinces';
    const hasFocus = Boolean(currentFocused);
    const isThisFocused = Boolean(hasFocus && (currentFocused.toLowerCase() === pName.toLowerCase()));
    const isHovered = Boolean(hoveredCorridorName && (hoveredCorridorName.toLowerCase() === pName.toLowerCase()));

    const z = typeof zoomLevel === 'number' ? zoomLevel : (mapRef.current ? mapRef.current.getZoom() : 6);
    const isZoomedOut = z <= 6.5;
    const isLightMode = currentTheme === 'light';

    // ── DYNAMIC PROVINCE COLOR OPACITY LOGIC (ACROSS ALL MAP STYLES) ──
    // 1. Zoomed out (z <= 6): ~65% opacity (0.65) to keep fills deeply saturated without obscuring relief/terrain
    // 2. Zooming in (z = 6 to 10): smoothly transitions from 65% (0.65) down to a balanced 30% floor (0.30)
    // 3. Zoomed in deeply (z >= 10): clamped at 30% minimum opacity so colors remain vivid while roads/pins are crystal clear
    // 4. Selected / Focused: reduces that specific province's opacity strictly to 10% (0.10) to highlight granular assets
    const dynamicZoomOpacity = z <= 6
      ? 0.65
      : (z >= 10 ? 0.30 : Number((0.65 - ((z - 6) / 4) * (0.65 - 0.30)).toFixed(3)));

    // ── IF A PROVINCE IS FOCUSED AND THIS IS NOT THE ONE: ELEGANTLY DIMMED & MUTED ──
    if (hasFocus && !isThisFocused) {
      if (count > 0) {
        const tier = getTier(count);
        return {
          noClip: true,
          fillColor: tier.color,
          fillOpacity: Math.min(dynamicZoomOpacity, 0.25),
          color: isPlainWhite ? (isLightMode ? 'rgba(0, 0, 0, 0.15)' : 'rgba(255, 255, 255, 0.15)') : 'rgba(255, 255, 255, 0.20)',
          weight: 0.8,
          opacity: 0.60
        };
      }
      return {
        noClip: true,
        fillColor: isPlainWhite ? (isLightMode ? '#f5f5f5' : '#141414') : '#000000',
        fillOpacity: 0.04,
        color: isPlainWhite ? (isLightMode ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)') : 'rgba(255, 255, 255, 0.06)',
        weight: 0.5,
        opacity: 0.30
      };
    }

    // ── 1. ACTIVE DISASTER RELIEF PROVINCE (HIGH-CONTRAST TUNED PER BASEMAP) ──
    if (count > 0) {
      const tier = getTier(count);
      // Selected province's 10% opacity strictly overrides the normal zoom-based opacity
      const effectiveOpacity = isThisFocused
        ? 0.10
        : (isHovered ? Math.min(0.92, dynamicZoomOpacity + 0.08) : dynamicZoomOpacity);

      // SATELLITE: Photographic base with tier color-coded boundary at rest (White hover/focus outline)
      if (currentLayer === 'satellite') {
        return {
          noClip: true,
          fillColor: tier.color,
          fillOpacity: effectiveOpacity,
          color: isThisFocused ? '#ffffff' : (isHovered ? '#ffffff' : tier.color),
          weight: isThisFocused ? (z >= 9 ? 1.6 : 1.8) : (isHovered ? 2.2 : (isZoomedOut ? 0.8 : 1.2)),
          opacity: 0.95
        };
      }

      // PLAIN VECTOR: Clean choropleth with tier color-coded boundary at rest (Black hover/focus outline)
      if (isPlainWhite) {
        return {
          noClip: true,
          fillColor: tier.color,
          fillOpacity: effectiveOpacity,
          color: isThisFocused ? '#000000' : (isHovered ? '#000000' : tier.color),
          weight: isThisFocused ? (z >= 9 ? 1.6 : 1.8) : (isHovered ? 2.2 : (isZoomedOut ? 0.8 : 1.2)),
          opacity: 0.95
        };
      }

      // TERRAIN: Vivid saturation above hillshading with tier color-coded boundary at rest (Black hover/focus outline)
      if (currentLayer === 'terrain') {
        return {
          noClip: true,
          fillColor: tier.color,
          fillOpacity: effectiveOpacity,
          color: isThisFocused ? '#000000' : (isHovered ? '#000000' : tier.color),
          weight: isThisFocused ? (z >= 9 ? 1.6 : 1.8) : (isHovered ? 2.2 : (isZoomedOut ? 0.8 : 1.2)),
          opacity: 0.95
        };
      }

      // TACTICAL (ARCGIS CANVAS DARK / LIGHT): Luminous neon radar glow with tier color-coded boundary at rest (White hover/focus outline in dark mode, Black in light mode)
      if (currentLayer === 'tactical') {
        const tacticalHoverColor = isLightMode ? '#000000' : '#ffffff';
        return {
          noClip: true,
          fillColor: tier.color,
          fillOpacity: effectiveOpacity,
          color: isThisFocused ? tacticalHoverColor : (isHovered ? tacticalHoverColor : tier.color),
          weight: isThisFocused ? (z >= 9 ? 1.6 : 1.8) : (isHovered ? 2.2 : (isZoomedOut ? 0.8 : 1.2)),
          opacity: 0.95
        };
      }

      // STREET (OSM): Rich translucent overlay with tier color-coded boundary at rest (Black hover/focus outline)
      return {
        noClip: true,
        fillColor: tier.color,
        fillOpacity: effectiveOpacity,
        color: isThisFocused ? '#000000' : (isHovered ? '#000000' : tier.color),
        weight: isThisFocused ? (z >= 9 ? 1.6 : 1.8) : (isHovered ? 2.2 : (isZoomedOut ? 0.8 : 1.2)),
        opacity: 0.95
      };
    }

    // ── 2. UNAFFECTED PROVINCE (CLEAN NEUTRAL BOUNDARIES TUNED PER BASEMAP) ──
    if (currentLayer === 'satellite') {
      return {
        noClip: true,
        fillColor: isThisFocused ? 'rgba(255, 255, 255, 0.10)' : 'transparent',
        fillOpacity: isThisFocused ? 0.10 : 0,
        color: isThisFocused ? 'rgba(255, 255, 255, 0.90)' : 'rgba(255, 255, 255, 0.22)',
        weight: isThisFocused ? 1.4 : 0.6,
        opacity: 0.75
      };
    }

    if (isPlainWhite) {
      return {
        noClip: true,
        fillColor: isThisFocused ? (isLightMode ? 'rgba(0, 112, 243, 0.10)' : 'rgba(0, 112, 243, 0.10)') : (isLightMode ? '#f5f5f5' : '#141414'),
        fillOpacity: isThisFocused ? 0.10 : Math.max(0.15, 0.35 * (dynamicZoomOpacity / 0.80)),
        color: isThisFocused ? (isLightMode ? '#000000' : '#ffffff') : (isLightMode ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)'),
        weight: isThisFocused ? 1.4 : 0.6,
        opacity: 0.90
      };
    }

    if (currentLayer === 'tactical') {
      return {
        noClip: true,
        fillColor: isThisFocused ? (isLightMode ? 'rgba(0, 112, 243, 0.10)' : 'rgba(0, 112, 243, 0.10)') : 'transparent',
        fillOpacity: isThisFocused ? 0.10 : 0,
        color: isThisFocused ? (isLightMode ? '#000000' : '#ffffff') : (isLightMode ? 'rgba(0, 0, 0, 0.10)' : 'rgba(255, 255, 255, 0.10)'),
        weight: isThisFocused ? 1.4 : 0.6,
        opacity: 0.75
      };
    }

    // Terrain & Street unaffected
    return {
      noClip: true,
      fillColor: isThisFocused ? (isLightMode ? 'rgba(0, 112, 243, 0.10)' : 'rgba(0, 112, 243, 0.10)') : 'transparent',
      fillOpacity: isThisFocused ? 0.10 : 0,
      color: isThisFocused ? (isLightMode ? '#000000' : '#ffffff') : (isLightMode ? 'rgba(0, 0, 0, 0.10)' : 'rgba(255, 255, 255, 0.10)'),
      weight: isThisFocused ? 1.4 : 0.6,
      opacity: 0.75
    };
  }

  // Canonical style reset for any province vector layer (guarantees zero stuck hover strokes)
  function resetProvinceLayer(provLayer) {
    if (!provLayer || !provLayer.feature) return;
    const currentFocused = focusedProvinceRef.current;
    const pName = provLayer.feature.properties?.name || '';
    const isThisFocused = Boolean(currentFocused && (currentFocused.toLowerCase() === pName.toLowerCase()));
    if (isThisFocused) return; // Never reset the bold highlight of the focused province

    const currentActiveL = activeLayerRef.current || 'terrain';
    const currentCamps = campaignsRef.current || [];
    const currentZ = mapRef.current ? mapRef.current.getZoom() : 6;

    const freshStyle = getProvinceStyle(
      provLayer.feature,
      currentFocused,
      currentActiveL,
      currentCamps,
      currentZ
    );
    provLayer.setStyle(freshStyle);
    if (provLayer._path && typeof freshStyle.fillOpacity === 'number') {
      provLayer._path.setAttribute('fill-opacity', String(freshStyle.fillOpacity));
      provLayer._path.style.fillOpacity = String(freshStyle.fillOpacity);
    }
    if (currentFocused) {
      const focusedLayer = provinceLayersByNameRef.current.get(currentFocused.toLowerCase());
      if (focusedLayer && typeof focusedLayer.bringToFront === 'function') {
        focusedLayer.bringToFront();
      }
    }
  }

  // Clear all currently hovered province highlights safely
  function clearAllHoveredProvinces(keepLayer = null) {
    if (!hoveredProvinceLayersRef.current) return;
    hoveredProvinceLayersRef.current.forEach(layer => {
      if (layer !== keepLayer) {
        resetProvinceLayer(layer);
        hoveredProvinceLayersRef.current.delete(layer);
      }
    });
  }

  // Apply hover outline highlight safely to any province layer
  function setProvinceHoverHighlight(layer, hoverColor) {
    if (!layer || !layer.setStyle) return;
    const currentFocused = focusedProvinceRef.current;
    const pName = layer.feature?.properties?.name || '';
    if (currentFocused && currentFocused.toLowerCase() === pName.toLowerCase()) {
      return; // Do not alter the focused province style
    }
    hoveredProvinceLayersRef.current.add(layer);
    layer.setStyle({
      weight: 2.2,
      color: hoverColor,
      opacity: 1.0
    });
    if (typeof layer.bringToFront === 'function') {
      layer.bringToFront();
    }
  }

  // Hover outline color resolver:
  // - Terrain, Street (OSM), and Plain are always light maps -> Black (#000000)
  // - Satellite is always dark photographic base -> White (#ffffff)
  // - Tactical strictly adapts to app theme: White (#ffffff) in Dark Mode, Black (#000000) in Light Mode
  function getHoverOutlineColor(layerMode, themeMode) {
    if (layerMode === 'tactical') {
      return themeMode === 'light' ? '#000000' : '#ffffff';
    }
    if (layerMode === 'satellite') {
      return '#ffffff';
    }
    return '#000000'; // 'terrain', 'osm', 'provinces'
  }

  // Robust province layer resolver supporting canonical names, aliases, and comma-separated cities
  function resolveProvinceLayerForName(rawName) {
    if (!rawName || !provinceLayersByNameRef.current) return null;
    const clean = rawName.toLowerCase().trim();
    if (provinceLayersByNameRef.current.has(clean)) {
      return provinceLayersByNameRef.current.get(clean);
    }
    if (clean.includes(',')) {
      const parts = clean.split(',').map(p => p.trim());
      for (const part of parts) {
        if (provinceLayersByNameRef.current.has(part)) {
          return provinceLayersByNameRef.current.get(part);
        }
      }
    }
    for (const [key, layer] of provinceLayersByNameRef.current.entries()) {
      if (clean.includes(key) || key.includes(clean)) {
        return layer;
      }
    }
    return null;
  }

  // ── Initialize Philippine Provinces GeoJSON Layer (BUILT ONCE, ZERO FLICKER) ──
  useEffect(() => {
    if (!mapRef.current || !provinceGeoGroupRef.current) return;
    const geoGroup = provinceGeoGroupRef.current;
    geoGroup.clearLayers();

    const provRenderer = provinceRendererRef.current || L.svg({ padding: 2.5 });

    const geoJsonLayer = L.geoJSON(PH_PROVINCES_GEOJSON, {
      renderer: provRenderer,
      noClip: true,
      style: (feature) => ({
        noClip: true,
        ...getProvinceStyle(feature, focusedProvinceRef.current, activeLayer, activeCampaigns, mapRef.current ? mapRef.current.getZoom() : 6)
      }),
      onEachFeature: (feature, layer) => {
        const pName = feature.properties?.name || 'Province';
        const pKey = pName.toLowerCase().trim();
        provinceLayersByNameRef.current.set(pKey, layer);

        const provCamps = getProvinceCampaigns(pName, activeCampaigns);
        const count = provCamps.length;
        const tier = count > 0 ? getTier(count) : null;
        const totalEth = provCamps.reduce((acc, c) => acc + (parseFloat(c.currentAmount || c.raised_eth || 0) || 0), 0);
        const totalTargetEth = provCamps.reduce((acc, c) => acc + (parseFloat(c.targetAmount || c.target_eth || 0) || 0), 0);
        const provCentroid = PROVINCE_CENTROIDS[pKey];
        const regionName = provCentroid?.region || feature.properties?.region || '';

        // Only bind tooltips for provinces with active campaigns to prevent mousemove lag
        if (count > 0) {
          const tooltipHtml = createSectorTooltipHtml({
            pName,
            regionName,
            count,
            tier,
            totalEth
          });

          const tooltip = L.tooltip({
            sticky: true,
            direction: 'top',
            offset: [0, -14],
            opacity: 0.98,
            className: 'province-leaflet-tooltip'
          }).setContent(tooltipHtml);

          layer.bindTooltip(tooltip);
        }

        // Adaptive Bounds & Flip Logic for Province Polygon Tooltip:
        // Automatically flips down and clamps horizontally so card NEVER collides with or overlaps borders
        const updateLayerTooltipBounds = (e) => {
          const tt = layer.getTooltip();
          if (!tt || !mapRef.current || !e || !e.containerPoint) return;
          const pt = e.containerPoint;
          const size = mapRef.current.getSize();
          const flipDown = pt.y < 225;
          const targetDirection = flipDown ? 'bottom' : 'top';
          let offsetX = 0;
          const cardHalfWidth = 125;
          if (pt.x < cardHalfWidth + 16) {
            offsetX = (cardHalfWidth + 16) - pt.x;
          } else if (pt.x > size.x - (cardHalfWidth + 16)) {
            offsetX = -(pt.x - (size.x - (cardHalfWidth + 16)));
          }
          const offsetY = flipDown ? 20 : -14;

          const curOffset = tt.options.offset || [0, 0];
          if (tt.options.direction !== targetDirection || curOffset[0] !== offsetX || curOffset[1] !== offsetY) {
            tt.options.direction = targetDirection;
            tt.options.offset = [offsetX, offsetY];
            if (tt.isOpen && tt.isOpen()) {
              tt.update();
            }
          }
        };

        layer.on({
          mousedown: (e) => {
            // Prevent browser from focusing the SVG path element (stops Chrome from drawing bounding-box outline)
            if (e && e.originalEvent && typeof e.originalEvent.preventDefault === 'function') {
              e.originalEvent.preventDefault();
            }
          },
          mouseover: (e) => {
            if (isMapMovingRef.current) return;
            const currentFocused = focusedProvinceRef.current;
            const isThisFocused = Boolean(currentFocused && (currentFocused.toLowerCase() === pKey));

            // If this province is already focused, suppress its tooltip entirely —
            // the mission pins are already visible; the "Click to focus" tooltip is misleading.
            if (isThisFocused) {
              if (layer.getTooltip()) layer.closeTooltip();
              return; // Also skip hover highlight for the focused province border
            }

            // Immediately clear any other hovered provinces to eliminate stuck hover borders
            clearAllHoveredProvinces(e.target);

            updateLayerTooltipBounds(e);

            const currentActiveL = activeLayerRef.current || 'terrain';
            const currentThemeMode = currentThemeRef.current || 'dark';
            const hoverColor = getHoverOutlineColor(currentActiveL, currentThemeMode);

            setProvinceHoverHighlight(e.target, hoverColor);
          },
          mousemove: (e) => {
            if (isMapMovingRef.current) return;
            const currentFocused = focusedProvinceRef.current;
            const isThisFocused = Boolean(currentFocused && (currentFocused.toLowerCase() === pKey));
            if (isThisFocused) return;
            updateLayerTooltipBounds(e);
          },
          mouseout: (e) => {
            const relTarget = e.originalEvent && e.originalEvent.relatedTarget;
            const marker = clusterMarkersByProvinceRef.current.get(pKey);
            const markerEl = marker?.getElement ? marker.getElement() : null;

            // If cursor is moving directly into this province's cluster marker or its tooltip card, maintain outline
            if (relTarget) {
              if (markerEl && (relTarget === markerEl || markerEl.contains(relTarget))) return;
              if (relTarget.closest && relTarget.closest('.province-leaflet-tooltip, .leaflet-marker-icon')) return;
            }

            resetProvinceLayer(e.target);
            if (hoveredProvinceLayersRef.current) {
              hoveredProvinceLayersRef.current.delete(e.target);
            }
          },
          click: (e) => {
            if (e && e.originalEvent) {
              L.DomEvent.stopPropagation(e.originalEvent);
              // Explicitly blur the clicked element so the browser drops any focus ring immediately
              if (e.originalEvent.target && typeof e.originalEvent.target.blur === 'function') {
                e.originalEvent.target.blur();
              }
            }
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
              document.activeElement.blur();
            }
            if (layer._path && typeof layer._path.blur === 'function') {
              layer._path.blur();
            }

            // Close tooltip immediately across map — prevents the info card from remaining open
            if (layer.getTooltip()) layer.closeTooltip();
            if (mapRef.current) {
              mapRef.current.eachLayer(l => {
                if (typeof l.closeTooltip === 'function') {
                  try { l.closeTooltip(); } catch (_) { }
                }
              });
            }

            isProvinceClickRef.current = true;
            setTimeout(() => {
              isProvinceClickRef.current = false;
            }, 150);

            // Record zoom height and center before focusing so disclicking outside smoothly returns
            if (!focusedProvinceRef.current && mapRef.current) {
              preFocusViewRef.current = {
                zoom: mapRef.current.getZoom(),
                center: mapRef.current.getCenter()
              };
            }

            setFocusedProvince(pName);
            focusedProvinceRef.current = pName;
            // Do NOT open a dossier/cluster card on province click — mission pins are revealed instead
            setSelectedCluster(null);

            const bounds = layer.getBounds();
            if (mapRef.current && bounds && bounds.isValid()) {
              const center = bounds.getCenter();
              lastFocusCenterRef.current = [center.lat, center.lng];
              const optimalZoom = getProvinceOptimalZoom(bounds, mapRef.current);
              smoothNavigateTo(center, optimalZoom);
            }
          }
        });

        // Ensure path element has no tabindex and no outline
        if (layer._path) {
          layer._path.setAttribute('tabindex', '-1');
          layer._path.style.outline = 'none';
        }
      }
    });

    geoGroup.addLayer(geoJsonLayer);
    geoJsonLayerRef.current = geoJsonLayer;
  }, [activeCampaigns]);

  // ── Smoothly Update Province Styles on Focus Change ──
  useEffect(() => {
    focusedProvinceRef.current = focusedProvince;
    if (!geoJsonLayerRef.current) return;

    geoJsonLayerRef.current.eachLayer((layer) => {
      const feature = layer.feature;
      if (!feature) return;
      const pName = feature.properties?.name || '';
      const isThisFocused = Boolean(focusedProvince && (pName.toLowerCase() === focusedProvince.toLowerCase()));
      const provStyle = getProvinceStyle(feature, focusedProvince, activeLayer, activeCampaigns, mapRef.current ? mapRef.current.getZoom() : 6);

      // Explicitly update focus and dim classes on each province path
      if (layer._path) {
        layer._path.classList.remove('is-focused-province', 'is-dimmed-province');
        if (focusedProvince) {
          if (isThisFocused) {
            layer._path.classList.add('is-focused-province');
          } else {
            layer._path.classList.add('is-dimmed-province');
          }
        }
        layer._path.setAttribute('tabindex', '-1');
        layer._path.style.outline = 'none';
        if (typeof layer._path.blur === 'function') {
          layer._path.blur();
        }
      }

      // Explicitly set the exact style directly on each layer
      layer.setStyle(provStyle);
      if (layer._path && typeof provStyle.fillOpacity === 'number') {
        layer._path.setAttribute('fill-opacity', String(provStyle.fillOpacity));
        layer._path.style.fillOpacity = String(provStyle.fillOpacity);
      }

      if (isThisFocused && !isMapMovingRef.current) {
        layer.bringToFront();
      }
    });
  }, [focusedProvince, activeLayer, activeCampaigns, hoveredCorridorName, currentTheme]);

  // ── Native Vector Spotlight Dimmer (Punches 100% Crisp Hole in spotlightPane at zIndex 350) ──
  // Living strictly in spotlightPane (zIndex 350), it is BELOW markerPane (zIndex 600) and popupPane (zIndex 700)
  // so the HUD card and mission pins are NEVER darkened or clipped!
  const getOuterRing = (map) => {
    if (!map) return [[-35, 75], [-35, 165], [45, 165], [45, 75]];
    const b = map.getBounds().pad(2.0);
    return [
      [b.getSouth(), b.getWest()],
      [b.getSouth(), b.getEast()],
      [b.getNorth(), b.getEast()],
      [b.getNorth(), b.getWest()]
    ];
  };

  const getProvinceHoles = (provName) => {
    if (!provName) return [];
    const targetLower = provName.toLowerCase().trim();
    let feat = PH_PROVINCES_GEOJSON.features.find(f => {
      const n = (f.properties?.name || '').toLowerCase().trim();
      const alt = (f.properties?.alt_name || '').toLowerCase().trim();
      return n === targetLower || alt === targetLower;
    });
    if (!feat) {
      feat = PH_PROVINCES_GEOJSON.features.find(f => {
        const n = (f.properties?.name || '').toLowerCase().trim();
        const alt = (f.properties?.alt_name || '').toLowerCase().trim();
        return targetLower.startsWith(n) || n.startsWith(targetLower) ||
          (alt && (targetLower.startsWith(alt) || alt.startsWith(targetLower)));
      });
    }
    if (!feat || !feat.geometry) return [];

    if (feat.geometry.type === 'Polygon') {
      // GeoJSON is [lng, lat], Leaflet is [lat, lng]
      return [
        feat.geometry.coordinates[0].map(([lng, lat]) => [lat, lng])
      ];
    } else if (feat.geometry.type === 'MultiPolygon') {
      return feat.geometry.coordinates.map(poly =>
        poly[0].map(([lng, lat]) => [lat, lng])
      );
    }
    return [];
  };

  // Sync native vector spotlight overlay when focused province or theme changes
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const targetOpacity = currentTheme === 'light' ? 0.20 : 0.35;
    const targetColor = '#000000';

    if (focusedProvince && showCampaigns) {
      const holes = getProvinceHoles(focusedProvince);
      if (holes.length > 0) {
        const outerRing = getOuterRing(map);
        const latlngs = [outerRing, ...holes];

        if (spotlightLayerRef.current && map.hasLayer(spotlightLayerRef.current)) {
          spotlightLayerRef.current.setLatLngs(latlngs);
          spotlightLayerRef.current.setStyle({
            fillColor: targetColor,
            fillOpacity: targetOpacity
          });
          if (spotlightLayerRef.current.redraw) spotlightLayerRef.current.redraw();
        } else {
          const polygon = L.polygon(latlngs, {
            pane: 'spotlightPane',
            renderer: spotlightRendererRef.current,
            noClip: true,
            fillColor: targetColor,
            fillOpacity: targetOpacity,
            stroke: false,
            interactive: false,
            className: 'radar-spotlight-polygon'
          }).addTo(map);

          spotlightLayerRef.current = polygon;
        }
        return;
      }
    }

    // Unfocus or campaigns hidden: smooth fade out transition
    if (spotlightLayerRef.current) {
      const layer = spotlightLayerRef.current;
      layer.setStyle({ fillOpacity: 0 });
      const timer = setTimeout(() => {
        if ((!focusedProvinceRef.current || !showCampaigns) && spotlightLayerRef.current === layer) {
          if (mapRef.current && mapRef.current.hasLayer(layer)) {
            mapRef.current.removeLayer(layer);
          }
          spotlightLayerRef.current = null;
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [focusedProvince, currentTheme, showCampaigns]);

  // Keep outer ring aligned with viewport bounds on motion end
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    const onMotionEnd = () => {
      if (focusedProvinceRef.current && spotlightLayerRef.current) {
        const holes = getProvinceHoles(focusedProvinceRef.current);
        if (holes.length > 0) {
          const outerRing = getOuterRing(map);
          spotlightLayerRef.current.setLatLngs([outerRing, ...holes]);
        }
      }
    };

    map.on('moveend zoomend', onMotionEnd);
    return () => {
      map.off('moveend zoomend', onMotionEnd);
    };
  }, []);

  // Render Regional Doppler Precipitation Cloud & Markers
  // Color the part/section of the Philippines according to campaign density
  useEffect(() => {
    if (!mapRef.current || !heatCloudGroupRef.current || !markersGroupRef.current) return;

    const map = mapRef.current;
    const heatGroup = heatCloudGroupRef.current;
    const markersGroup = markersGroupRef.current;
    heatGroup.clearLayers();
    markersGroup.clearLayers();
    clusterMarkersByProvinceRef.current.clear();

    // When a province is focused OR Relief Campaigns display is toggled off, keep national cluster beacons & heat clouds completely hidden
    if (focusedProvince || !showCampaigns) {
      if (map.hasLayer(markersGroup)) {
        map.removeLayer(markersGroup);
      }
      if (map.hasLayer(heatGroup)) {
        map.removeLayer(heatGroup);
      }
      return;
    }

    // Ensure national layer groups are active on the map
    if (!map.hasLayer(markersGroup)) {
      map.addLayer(markersGroup);
    }
    if (!map.hasLayer(heatGroup)) {
      map.addLayer(heatGroup);
    }

    const currentZ = map.getZoom();

    // Dynamically aggregate clusters based on screen distance to guarantee ZERO overcrowding
    const rawClusters = aggregateClustersByScreenDistance(visibleClusters, currentZ, map);
    const clustersToRender = (rawClusters && rawClusters.length > 0) ? rawClusters : (visibleClusters || []);

    clustersToRender.forEach(cluster => {
      const { lat, lng, tier, campaigns: clusterCamps } = cluster;
      const count = clusterCamps.length;
      const isHub = Boolean(cluster.isMacroHub);
      const provName = cluster.name.split(',')[0].trim();
      const provKey = provName.toLowerCase();

      // ── Doppler Storm Beacon (Tactical Precision Node / Macro Hub) ──
      // Modern high-contrast tactical shield with tier color aura, alert icon, and directional ground pointer
      const markerHtml = `
        <div class="tactical-radar-node ${isHub ? 'macro-hub' : ''} tier-${tier.level}" style="--tier-color: ${tier.color}; --tier-glow: ${tier.glowColor};">
          <div class="node-sonar-pulse wave-1"></div>
          <div class="node-sonar-pulse wave-2"></div>
          <div class="node-badge-core">
            <span class="material-symbols-outlined node-icon">${isHub ? 'hub' : 'crisis_alert'}</span>
            <span class="node-count">${count}</span>
          </div>
          <div class="node-pointer-arrow"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'tactical-radar-node-wrapper',
        iconSize: isHub ? [54, 34] : [46, 30],
        iconAnchor: isHub ? [27, 34] : [23, 30]
      });

      const marker = L.marker([lat, lng], { icon: customIcon, interactive: true });

      // Map this marker for single canonical tooltip synchronization
      clusterMarkersByProvinceRef.current.set(provKey, marker);
      const canonicalProvLayer = resolveProvinceLayerForName(cluster.name);
      if (canonicalProvLayer?.feature?.properties?.name) {
        clusterMarkersByProvinceRef.current.set(canonicalProvLayer.feature.properties.name.toLowerCase().trim(), marker);
      }
      if (isHub && cluster.memberProvinces) {
        cluster.memberProvinces.forEach(m => {
          const memLayer = resolveProvinceLayerForName(m.name);
          if (memLayer?.feature?.properties?.name) {
            clusterMarkersByProvinceRef.current.set(memLayer.feature.properties.name.toLowerCase().trim(), marker);
          }
          const memKey = m.name.split(',')[0].trim().toLowerCase();
          clusterMarkersByProvinceRef.current.set(memKey, marker);
        });
      }

      const tooltipHtml = createSectorTooltipHtml({
        pName: cluster.name,
        regionName: cluster.regionName,
        count,
        tier,
        totalEth: cluster.totalRaised,
        isHub,
        memberProvinces: cluster.memberProvinces
      });

      // Adaptive Tooltip Bounds & Flip Logic: Ensures cluster card NEVER collides with or overlaps top/side borders
      const updateClusterTooltipBounds = () => {
        if (!mapRef.current) return;
        const pt = mapRef.current.latLngToContainerPoint([lat, lng]);
        const size = mapRef.current.getSize();
        const tt = marker.getTooltip();
        if (!tt) return;

        // Card height is ~155px. If pin is in the upper 225px of the map container, FLIP DOWN
        const flipDown = pt.y < 225;
        const targetDirection = flipDown ? 'bottom' : 'top';
        const cardHalfWidth = isHub ? 135 : 125;
        let offsetX = 0;
        if (pt.x < cardHalfWidth + 16) {
          offsetX = (cardHalfWidth + 16) - pt.x;
        } else if (pt.x > size.x - (cardHalfWidth + 16)) {
          offsetX = -(pt.x - (size.x - (cardHalfWidth + 16)));
        }
        const offsetY = flipDown ? (isHub ? 18 : 14) : (isHub ? -40 : -36);

        const curOffset = tt.options.offset || [0, 0];
        if (tt.options.direction !== targetDirection || curOffset[0] !== offsetX || curOffset[1] !== offsetY) {
          tt.options.direction = targetDirection;
          tt.options.offset = [offsetX, offsetY];
          if (tt.isOpen && tt.isOpen()) {
            tt.update();
          }
        }
      };

      marker._updateTooltipBounds = updateClusterTooltipBounds;

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: isHub ? [0, -40] : [0, -36],
        opacity: 0.98,
        className: 'province-leaflet-tooltip'
      });

      marker.on({
        mouseover: () => {
          updateClusterTooltipBounds();
          if (isMapMovingRef.current) return;
          const currentActiveL = activeLayerRef.current || 'terrain';
          const currentThemeMode = currentThemeRef.current || 'dark';
          const hoverColor = getHoverOutlineColor(currentActiveL, currentThemeMode);

          // Highlight underlying province polygon (black on terrain/osm, white on tactical/satellite)
          if (isHub && cluster.memberProvinces) {
            const memberLayers = [];
            cluster.memberProvinces.forEach(m => {
              const l = resolveProvinceLayerForName(m.name);
              if (l) memberLayers.push(l);
            });
            // Clear any layers not in this hub
            if (hoveredProvinceLayersRef.current) {
              hoveredProvinceLayersRef.current.forEach(hl => {
                if (!memberLayers.includes(hl)) {
                  resetProvinceLayer(hl);
                  hoveredProvinceLayersRef.current.delete(hl);
                }
              });
            }
            memberLayers.forEach(l => {
              setProvinceHoverHighlight(l, hoverColor);
            });
          } else {
            const provLayer = resolveProvinceLayerForName(cluster.name) || provinceLayersByNameRef.current.get(provKey);
            if (provLayer) {
              clearAllHoveredProvinces(provLayer);
              setProvinceHoverHighlight(provLayer, hoverColor);
            }
          }
        },
        mouseout: (e) => {
          const relTarget = e && e.originalEvent && e.originalEvent.relatedTarget;
          const markerEl = marker.getElement ? marker.getElement() : null;

          // If cursor is still inside this marker element or its tooltip, do NOT reset
          if (relTarget) {
            if (markerEl && (relTarget === markerEl || markerEl.contains(relTarget))) return;
            if (relTarget.closest && relTarget.closest('.province-leaflet-tooltip')) return;

            // If cursor moved directly onto the underlying province polygon, do NOT reset
            const provLayer = resolveProvinceLayerForName(cluster.name) || provinceLayersByNameRef.current.get(provKey);
            if (provLayer && provLayer._path && provLayer._path === relTarget) return;

            if (isHub && cluster.memberProvinces) {
              const isOverMemberPath = cluster.memberProvinces.some(m => {
                const l = resolveProvinceLayerForName(m.name);
                return l && l._path && l._path === relTarget;
              });
              if (isOverMemberPath) return;
            }
          }

          // Reset underlying province polygon style
          if (isHub && cluster.memberProvinces) {
            cluster.memberProvinces.forEach(m => {
              const l = resolveProvinceLayerForName(m.name);
              if (l) {
                resetProvinceLayer(l);
                if (hoveredProvinceLayersRef.current) hoveredProvinceLayersRef.current.delete(l);
              }
            });
          } else {
            const provLayer = resolveProvinceLayerForName(cluster.name) || provinceLayersByNameRef.current.get(provKey);
            if (provLayer) {
              resetProvinceLayer(provLayer);
              if (hoveredProvinceLayersRef.current) hoveredProvinceLayersRef.current.delete(provLayer);
            }
          }
        },
        click: (e) => {
          if (e && e.originalEvent) {
            L.DomEvent.stopPropagation(e.originalEvent);
          }
          if (marker.getTooltip()) marker.closeTooltip();
          if (mapRef.current) {
            mapRef.current.eachLayer(l => {
              if (typeof l.closeTooltip === 'function') {
                try { l.closeTooltip(); } catch (_) { }
              }
            });
          }

          isProvinceClickRef.current = true;
          setTimeout(() => {
            isProvinceClickRef.current = false;
          }, 150);

          // Save view before focus if not already focused
          if (!focusedProvinceRef.current && mapRef.current) {
            preFocusViewRef.current = {
              zoom: mapRef.current.getZoom(),
              center: mapRef.current.getCenter()
            };
          }

          if (cluster.isMacroHub) {
            // Clicking a regional macro hub smoothly zooms in to unpack the member provinces
            if (mapRef.current) {
              smoothNavigateTo([lat, lng], cluster.zoomTarget || 8.5);
            }
            return;
          }

          setSelectedCluster(cluster);
          const provName = cluster.name.split(',')[0].trim();
          setFocusedProvince(provName);
          focusedProvinceRef.current = provName;
          lastFocusCenterRef.current = [lat, lng];

          if (mapRef.current) {
            const provLayer = provinceLayersByNameRef.current.get(provName.toLowerCase());
            if (provLayer && provLayer.getBounds && provLayer.getBounds().isValid()) {
              const bounds = provLayer.getBounds();
              const optimalZoom = getProvinceOptimalZoom(bounds, mapRef.current);
              smoothNavigateTo(bounds.getCenter(), optimalZoom);
            } else {
              const currentZoom = mapRef.current.getZoom();
              const targetZoom = Math.max(currentZoom, 8.5);
              smoothNavigateTo([lat, lng], targetZoom);
            }
          }
        },
        tooltipopen: () => {
          updateClusterTooltipBounds();
        }
      });

      markersGroup.addLayer(marker);
    });

    // Re-check positioning of any open cluster tooltip when the map moves or zooms
    const handleMoveForClusterTooltips = () => {
      markersGroup.eachLayer(m => {
        if (typeof m._updateTooltipBounds === 'function') {
          const tt = m.getTooltip();
          if (tt && tt.isOpen && tt.isOpen()) {
            m._updateTooltipBounds();
          }
        }
      });
    };
    if (map) {
      map.on('move', handleMoveForClusterTooltips);
    }

    return () => {
      if (map) {
        map.off('move', handleMoveForClusterTooltips);
      }
    };
  }, [visibleClusters, currentTheme, currentZoomLevel, focusedProvince, activeLayer, showCampaigns]);

  // Toggle Cluster Beacon Visibility & Suppress Province Tooltips on Focus Change
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    // Explicitly close all tooltips on the map
    map.eachLayer(l => {
      if (typeof l.closeTooltip === 'function') {
        try { l.closeTooltip(); } catch (_) { }
      }
    });

    if (focusedProvince) {
      // 1. Hide cluster markers & heat cloud
      if (markersGroupRef.current) {
        markersGroupRef.current.eachLayer(m => {
          if (typeof m.closeTooltip === 'function') {
            try { m.closeTooltip(); } catch (_) { }
          }
        });
        if (map.hasLayer(markersGroupRef.current)) {
          map.removeLayer(markersGroupRef.current);
        }
      }
      if (heatCloudGroupRef.current && map.hasLayer(heatCloudGroupRef.current)) {
        map.removeLayer(heatCloudGroupRef.current);
      }

      // 2. Unbind tooltips on all GeoJSON province layers
      // This completely strips Leaflet's internal mousemove/mouseover listeners for tooltips
      if (geoJsonLayerRef.current) {
        geoJsonLayerRef.current.eachLayer(l => {
          if (typeof l.closeTooltip === 'function') {
            try { l.closeTooltip(); } catch (_) { }
          }
          if (typeof l.getTooltip === 'function' && l.getTooltip()) {
            l._savedSectorTooltip = l.getTooltip();
            l.unbindTooltip();
          }
        });
      }
    } else {
      // Restore cluster markers & heat cloud (only when Relief Campaigns layer is enabled)
      if (showCampaigns) {
        if (markersGroupRef.current && !map.hasLayer(markersGroupRef.current)) {
          map.addLayer(markersGroupRef.current);
        }
        if (heatCloudGroupRef.current && !map.hasLayer(heatCloudGroupRef.current)) {
          map.addLayer(heatCloudGroupRef.current);
        }
      }

      // Restore tooltips on GeoJSON province layers
      if (geoJsonLayerRef.current) {
        geoJsonLayerRef.current.eachLayer(l => {
          if (l._savedSectorTooltip && (!l.getTooltip || !l.getTooltip())) {
            l.bindTooltip(l._savedSectorTooltip);
            l._savedSectorTooltip = null;
          }
        });
      }
    }
  }, [focusedProvince, showCampaigns]);

  // ── Toggle Relief Campaign Cluster Pins, Province Density Heatmap & Exact Pins cleanly on/off ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (!showCampaigns) {
      if (markersGroupRef.current) {
        markersGroupRef.current.eachLayer((m) => {
          if (typeof m.closeTooltip === 'function') {
            try { m.closeTooltip(); } catch (_) { }
          }
        });
        if (map.hasLayer(markersGroupRef.current)) {
          map.removeLayer(markersGroupRef.current);
        }
      }
      if (heatCloudGroupRef.current && map.hasLayer(heatCloudGroupRef.current)) {
        map.removeLayer(heatCloudGroupRef.current);
      }
      if (campaignPinsGroupRef.current && map.hasLayer(campaignPinsGroupRef.current)) {
        map.removeLayer(campaignPinsGroupRef.current);
      }
      if (provinceGeoGroupRef.current) {
        if (geoJsonLayerRef.current) {
          geoJsonLayerRef.current.eachLayer((l) => {
            if (typeof l.closeTooltip === 'function') {
              try { l.closeTooltip(); } catch (_) { }
            }
          });
        }
        if (map.hasLayer(provinceGeoGroupRef.current)) {
          map.removeLayer(provinceGeoGroupRef.current);
        }
      }
    } else {
      if (provinceGeoGroupRef.current && !map.hasLayer(provinceGeoGroupRef.current)) {
        map.addLayer(provinceGeoGroupRef.current);
      }
      if (!focusedProvince) {
        if (markersGroupRef.current && !map.hasLayer(markersGroupRef.current)) {
          map.addLayer(markersGroupRef.current);
        }
        if (heatCloudGroupRef.current && !map.hasLayer(heatCloudGroupRef.current)) {
          map.addLayer(heatCloudGroupRef.current);
        }
      }
      if (campaignPinsGroupRef.current && !map.hasLayer(campaignPinsGroupRef.current)) {
        map.addLayer(campaignPinsGroupRef.current);
      }
    }
  }, [showCampaigns, focusedProvince, mapReady]);

  // ── Render Exact Campaign Pin Locations in Focused Province ─────────────
  // "Clicking it reveals exact pin location on where the campaign really is in that exact province location"
  useEffect(() => {
    if (!mapRef.current || !campaignPinsGroupRef.current) return;
    const pinsGroup = campaignPinsGroupRef.current;
    pinsGroup.clearLayers();

    if (!focusedProvince || !showCampaigns) return;

    const provCamps = getProvinceCampaigns(focusedProvince, activeCampaigns);
    if (!provCamps || provCamps.length === 0) return;

    // Precision placement: keep every beacon on its exact GPS coordinates.
    // Only apply a tiny ~45m micro-offset when two campaigns share literally identical coordinates (< 50m).
    const placedPins = [];
    const EXACT_STACK_THRESHOLD_DEG = 0.00045;
    pinCoordsByCampIdRef.current.clear();

    provCamps.forEach((camp, idx) => {
      const campId = String(camp.id || camp.title);
      const baseCoords = resolveCampaignCoords(camp);
      let lat = baseCoords[0];
      let lng = baseCoords[1];

      let stackedCount = 0;
      for (const placed of placedPins) {
        const dLat = placed.lat - baseCoords[0];
        const dLng = placed.lng - baseCoords[1];
        const dist = Math.sqrt(dLat * dLat + dLng * dLng);
        if (dist < EXACT_STACK_THRESHOLD_DEG) {
          stackedCount++;
        }
      }

      if (stackedCount > 0) {
        const angle = (stackedCount * (2 * Math.PI / Math.min(provCamps.length, 6))) + (idx * 0.6);
        const radius = 0.00038 + (stackedCount * 0.00018);
        lat = baseCoords[0] + Math.cos(angle) * radius;
        lng = baseCoords[1] + Math.sin(angle) * radius;
      }

      placedPins.push({ lat, lng });
      // Store exact un-shifted coordinates for beacon dossier readouts & camera targeting
      pinCoordsByCampIdRef.current.set(campId, [baseCoords[0], baseCoords[1]]);

      const raised = parseFloat(camp.currentAmount || camp.raised_eth || 0) || 0;
      const target = parseFloat(camp.targetAmount || camp.target_eth || 0) || 0;
      const pct = target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0;

      const ETH_TO_PHP = 170000;
      const raisedPhp = camp.raised_php || camp.currentAmountPhp || Math.round(raised * ETH_TO_PHP);
      const targetPhp = camp.target_php || camp.targetAmountPhp || Math.round(target * ETH_TO_PHP);

      const catMeta = getCampaignCategoryMeta(camp);
      const subLocation = resolveCampaignSubLocation(camp, focusedProvince);

      // 4-direction fan-out: each pin radiates its chip in a different direction
      // so nearby pins NEVER stack their chips on the same side (no vertical collision).
      const rawTitle = camp.title || 'Relief Mission';
      // Smart display title: strip generic noise words, keep specific identifiers legible
      const stripped = rawTitle.replace(/(operation|project)/gi, '').trim();
      const displayTitle = stripped.length > 20 ? stripped.slice(0, 18).trim() + '…' : stripped;

      const isThisBeaconSelected = Boolean(selectedBeaconRef.current && selectedBeaconRef.current === campId);
      const isOtherBeaconSelected = Boolean(selectedBeaconRef.current && selectedBeaconRef.current !== campId);

      // Resolve disaster aftermath photos if attached
      let pinDisasterPhotos = camp.disasterImages;
      if (!pinDisasterPhotos && (camp.disaster_images_json || camp.disasterImagesJson)) {
        try {
          const parsed = typeof (camp.disaster_images_json || camp.disasterImagesJson) === 'string'
            ? JSON.parse(camp.disaster_images_json || camp.disasterImagesJson)
            : (camp.disaster_images_json || camp.disasterImagesJson);
          if (Array.isArray(parsed) && parsed.length > 0) pinDisasterPhotos = parsed;
        } catch (_) {}
      }
      const firstPinPhoto = Array.isArray(pinDisasterPhotos) && pinDisasterPhotos.length > 0 ? pinDisasterPhotos[0] : null;
      const pinPhotoCount = Array.isArray(pinDisasterPhotos) ? pinDisasterPhotos.length : 0;

      const fullLocationText = subLocation && !subLocation.toLowerCase().includes((focusedProvince || '').toLowerCase())
        ? `${subLocation}, ${focusedProvince}`
        : (subLocation || camp.locationRegion || focusedProvince || 'Philippines');
      const isConcludedPin = String(camp.status || '').toLowerCase() === 'concluded' || camp.is_active === false || camp.isActive === false;
      const orgLabel = camp.orgName || 'Verified NGO';

      const pinHtml = `
        <div class="exact-campaign-tactical-pin ${isThisBeaconSelected ? 'is-beacon-selected' : ''} ${isOtherBeaconSelected ? 'is-beacon-dimmed' : ''}" style="--pin-color: ${catMeta.color}; --glow-color: ${catMeta.glowColor}; animation-delay: ${idx * 90}ms;">
          <!-- Visual Beacon Head, Stem, and Reticle (Scales dynamically on zoom in) -->
          <div class="pin-visual-beacon">
            <!-- Visible Sonar Pulse Waves -->
            <div class="pin-pulse-wave wave-1"></div>
            <div class="pin-pulse-wave wave-2"></div>

            <!-- Compact Tactical Reticle -->
            <div class="pin-target-reticle" style="border-color: ${catMeta.color};"></div>

            <!-- Ground Marker Head & Anchor Stem -->
            <div class="pin-head-disc" style="background: ${catMeta.color}; border-color: #ffffff; color: #ffffff;">
              <span class="material-symbols-outlined pin-symbol" style="color: inherit;">${catMeta.icon}</span>
            </div>
            <div class="pin-beacon-stem" style="background: linear-gradient(to bottom, ${catMeta.color}, rgba(255,255,255,0.7));"></div>
            <div class="pin-anchor-dot" style="background: ${catMeta.color};"></div>
          </div>
          
          <!-- Mission HUD Card (Editorial Hierarchy, Zero Box Clutter) -->
          <div class="pin-tactical-hud-card">
            <div class="hud-expanded-view">
              <!-- Eyebrow: Minimal Category + Status -->
              <div class="hud-exp-header">
                <div class="hud-exp-cat" style="color: ${catMeta.color};">
                  <span class="material-symbols-outlined" style="font-size: 13px; color: ${catMeta.color};">${catMeta.icon}</span>
                  <span>${catMeta.shortLabel}</span>
                </div>
                <div class="hud-exp-badge${isConcludedPin ? ' is-concluded' : ''}">
                  <span class="hud-status-pulse-dot"></span>
                  <span>${isConcludedPin ? 'Concluded' : 'Active'}</span>
                </div>
              </div>

              ${firstPinPhoto ? `
                <div class="hud-aftermath-thumb-wrap">
                  <img src="${firstPinPhoto}" alt="Disaster impact evidence" class="hud-aftermath-thumb-img" />
                  <span class="hud-aftermath-badge">
                    <span class="material-symbols-outlined" style="font-size: 11px;">photo_camera</span>
                    ${pinPhotoCount} Field Photo${pinPhotoCount > 1 ? 's' : ''}
                  </span>
                </div>
              ` : ''}

              <!-- Campaign Title -->
              <div class="hud-exp-title" title="${rawTitle}">${rawTitle}</div>

              <!-- Clean 2-Line Metadata Stack (Zero Mid-Word Clipping) -->
              <div class="hud-exp-meta-stack">
                <div class="hud-trust-inline" title="${orgLabel}">
                  <span class="material-symbols-outlined hud-trust-ico">verified</span>
                  <span class="hud-meta-ellipsis">${orgLabel}</span>
                </div>
                <div class="hud-exp-location" title="${fullLocationText}">
                  <span class="material-symbols-outlined hud-loc-ico">location_on</span>
                  <span class="hud-meta-ellipsis">${fullLocationText}</span>
                </div>
              </div>

              <!-- Streamlined Funding Progress (Hairline Separated, No Box-in-Box) -->
              <div class="hud-exp-funding-box">
                <div class="hud-exp-stats">
                  <div class="hud-raised-group">
                    <span class="hud-exp-raised">₱${Number(raisedPhp).toLocaleString('en-US')}</span>
                    <span class="hud-exp-goal">of ₱${Number(targetPhp).toLocaleString('en-US')}</span>
                  </div>
                  <span class="hud-exp-pct-tag">${pct}%</span>
                </div>
                <div class="hud-exp-prog-track">
                  <div class="hud-exp-prog-fill" style="width: ${Math.max(pct, pct > 0 ? 3 : 0)}%; background: ${catMeta.color};"></div>
                </div>
              </div>

              <!-- Crisp Borderless Primary Action -->
              <div class="hud-exp-btn-wrap">
                <button type="button" class="hud-campaign-redirect-btn" data-campaign-id="${camp.id || ''}" data-campaign-title="${encodeURIComponent(rawTitle)}">
                  <span>View Campaign Details</span>
                  <span class="material-symbols-outlined hud-btn-arrow" style="font-size: 15px;">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      const customPinIcon = L.divIcon({
        html: pinHtml,
        className: 'exact-tactical-pin-wrapper',
        iconSize: [40, 52],
        iconAnchor: [20, 52]
      });

      const pinMarker = L.marker([lat, lng], { icon: customPinIcon, interactive: true });
      pinMarker._campaignId = campId;
      pinMarker._campaignCoords = [lat, lng];

      if (isThisBeaconSelected) {
        pinMarker.setZIndexOffset(100000);
      }

      // Collision-Aware 4-Way Smart Placement (Left / Right / Above / Below) & Viewport Clamping:
      // Evaluates all 4 sides around the beacon, picking the side that fits cleanly inside the
      // map canvas (clear of edges, top-left province pill, and bottom dock) while covering the
      // fewest neighboring beacons.
      const updateCardBounds = () => {
        if (!mapRef.current) return;
        const el = pinMarker.getElement();
        const inner = el?.querySelector('.exact-campaign-tactical-pin');
        const cardEl = inner?.querySelector('.hud-expanded-view');
        if (!inner) return;

        const pt = mapRef.current.latLngToContainerPoint([lat, lng]);
        const size = mapRef.current.getSize();

        const cardW = (cardEl && cardEl.offsetWidth > 0) ? cardEl.offsetWidth : 288;
        const cardH = (cardEl && cardEl.offsetHeight > 0) ? cardEl.offsetHeight : (firstPinPhoto ? 348 : 244);

        const EDGE_PAD = 12;
        const BOTTOM_DOCK_PAD = 74; // Keep clear of floating Legend / Hazards / Terrain dock
        const TOP_PILL_CLEAR_Y = 58; // Keep clear of top-left province pill when overlapping left zone
        const TOP_PILL_CLEAR_X = 275;
        const bottomSafeY = size.y - BOTTOM_DOCK_PAD;
        const anchorViewportY = pt.y - 34; // Center of circular pin disc head

        // Reset placement classes & CSS offsets before computing
        inner.classList.remove('card-flip-down', 'card-place-right', 'card-place-left', 'card-align-left', 'card-align-right');
        inner.style.removeProperty('--hud-shift-x');
        inner.style.removeProperty('--hud-shift-y');
        inner.style.removeProperty('--hud-caret-y');

        // Gather screen coordinates of all other visible beacons to avoid covering neighbors
        const otherPinPts = [];
        pinsGroup.eachLayer((otherMarker) => {
          if (otherMarker !== pinMarker && typeof otherMarker.getLatLng === 'function') {
            otherPinPts.push(mapRef.current.latLngToContainerPoint(otherMarker.getLatLng()));
          }
        });

        const countCollisions = (rect) => {
          let hits = 0;
          for (let i = 0; i < otherPinPts.length; i += 1) {
            const op = otherPinPts[i];
            if (
              op.x + 20 > rect.left &&
              op.x - 20 < rect.right &&
              op.y + 4 > rect.top &&
              op.y - 50 < rect.bottom
            ) {
              hits += 1;
            }
          }
          return hits;
        };

        // Shared clamped X for above / below placements
        const idealLeft = pt.x - cardW / 2;
        const clampedLeft = Math.min(Math.max(idealLeft, EDGE_PAD), Math.max(EDGE_PAD, size.x - EDGE_PAD - cardW));
        const shiftX = Math.round(clampedLeft - idealLeft);
        const abTopSafe = clampedLeft < TOP_PILL_CLEAR_X ? TOP_PILL_CLEAR_Y : EDGE_PAD;

        const buildSideCandidate = (side) => {
          const isRight = side === 'right';
          const left = isRight ? (pt.x + 26) : (pt.x - 26 - cardW);
          const right = left + cardW;
          const topSafe = left < TOP_PILL_CLEAR_X ? TOP_PILL_CLEAR_Y : EDGE_PAD;
          const maxTop = Math.max(topSafe, bottomSafeY - cardH);
          const clampedTop = Math.min(Math.max(anchorViewportY - cardH / 2, topSafe), maxTop);
          const bottom = clampedTop + cardH;
          const overflowX = Math.max(0, EDGE_PAD - left) + Math.max(0, right - (size.x - EDGE_PAD));
          const overflowY = Math.max(0, topSafe - clampedTop) + Math.max(0, bottom - bottomSafeY);
          return {
            side,
            rect: { left, top: clampedTop, right, bottom },
            overflow: overflowX + overflowY,
            shiftY: Math.round(clampedTop - anchorViewportY),
            caretY: Math.min(Math.max(Math.round(anchorViewportY - clampedTop), 18), Math.max(18, cardH - 18))
          };
        };

        const aboveTop = pt.y - 58 - cardH;
        const belowTop = pt.y + 8;

        const candidates = [
          buildSideCandidate('left'),
          buildSideCandidate('right'),
          {
            side: 'above',
            rect: { left: clampedLeft, top: aboveTop, right: clampedLeft + cardW, bottom: pt.y - 58 },
            overflow: Math.max(0, abTopSafe - aboveTop),
            shiftX
          },
          {
            side: 'below',
            rect: { left: clampedLeft, top: belowTop, right: clampedLeft + cardW, bottom: belowTop + cardH },
            overflow: Math.max(0, (belowTop + cardH) - bottomSafeY),
            shiftX
          }
        ];

        const preferLeft = pt.x >= size.x * 0.5;
        const tieBias = preferLeft
          ? { left: 0, above: 8, right: 12, below: 16 }
          : { right: 0, above: 8, left: 12, below: 16 };

        let best = candidates[0];
        let bestScore = Infinity;

        for (let i = 0; i < candidates.length; i += 1) {
          const c = candidates[i];
          const collisions = countCollisions(c.rect);
          const score = (c.overflow > 0 ? 10000 + c.overflow * 10 : 0) + collisions * 200 + (tieBias[c.side] ?? 10);
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }

        if (best.side === 'left') {
          inner.classList.add('card-place-left');
          inner.style.setProperty('--hud-shift-y', `${best.shiftY}px`);
          inner.style.setProperty('--hud-caret-y', `${best.caretY}px`);
        } else if (best.side === 'right') {
          inner.classList.add('card-place-right');
          inner.style.setProperty('--hud-shift-y', `${best.shiftY}px`);
          inner.style.setProperty('--hud-caret-y', `${best.caretY}px`);
        } else if (best.side === 'below') {
          inner.classList.add('card-flip-down');
          inner.style.setProperty('--hud-shift-x', `${best.shiftX}px`);
        } else {
          inner.style.setProperty('--hud-shift-x', `${best.shiftX}px`);
        }
      };

      pinMarker._updateCardBounds = updateCardBounds;

      // Hover: strictly triggered ONLY when entering the circular beacon head disc or the open card
      pinMarker.on('mouseover', (e) => {
        // While a beacon is already selected in focus mode, suppress hover mini-cards
        if (selectedBeaconRef.current) return;

        if (e && e.originalEvent && !e.originalEvent.target.closest('.pin-head-disc, .pin-visual-beacon, .hud-expanded-view')) {
          return;
        }

        // Close ALL other hover cards across all markers immediately so only ONE card is ever open!
        pinsGroup.eachLayer(otherMarker => {
          if (otherMarker !== pinMarker) {
            const otherEl = otherMarker.getElement();
            if (otherEl) {
              otherEl.classList.remove('is-marker-hovered');
              const otherInner = otherEl.querySelector('.exact-campaign-tactical-pin');
              if (otherInner && !otherInner.classList.contains('is-card-pinned')) {
                otherInner.classList.remove('is-card-hovered');
              }
            }
            if (!otherMarker.getElement()?.querySelector('.exact-campaign-tactical-pin.is-card-pinned')) {
              otherMarker.setZIndexOffset(0);
            }
          }
        });

        pinMarker.setZIndexOffset(100000);
        const el = pinMarker.getElement();
        if (el) el.classList.add('is-marker-hovered');
        const inner = el?.querySelector('.exact-campaign-tactical-pin');
        if (inner) inner.classList.add('is-card-hovered');
        // Compute exact bounds AFTER card becomes display:flex so offsetHeight is accurate
        updateCardBounds();
      });

      // Mouseout: hide card and restore normal z-index unless moving within this exact pin or pinned open
      pinMarker.on('mouseout', (e) => {
        if (selectedBeaconRef.current) return;

        const el = pinMarker.getElement();
        // If the mouse is still inside THIS marker's element, do nothing
        if (e && e.originalEvent && e.originalEvent.relatedTarget && el && el.contains(e.originalEvent.relatedTarget)) {
          return;
        }

        const inner = el?.querySelector('.exact-campaign-tactical-pin');
        if (inner && !inner.classList.contains('is-card-pinned')) {
          inner.classList.remove('is-card-hovered');
          if (el) el.classList.remove('is-marker-hovered');
          pinMarker.setZIndexOffset(0);
        }
      });

      // Click: Triggers Interactive Beacon Selection, Camera Zoom, Repositioning, and Expanded Card!
      // Fully responsive whether clicking the beacon head, reticle, hover card, or button!
      pinMarker.on('click', (e) => {
        if (e && e.originalEvent) {
          L.DomEvent.stopPropagation(e.originalEvent);
        }
        isProvinceClickRef.current = true;
        setTimeout(() => { isProvinceClickRef.current = false; }, 150);

        // If clicking the already-selected beacon, toggle it off / close focus
        if (selectedBeaconRef.current === campId) {
          handleCloseBeaconFocus();
        } else {
          // Select and focus this beacon
          handleSelectBeacon(camp, [lat, lng]);
        }
      });

      pinsGroup.addLayer(pinMarker);
    });

    // If a beacon is currently selected when pins are initialized or updated, re-apply isolation styling
    if (selectedBeaconRef.current) {
      updatePinIsolationStyles(selectedBeaconRef.current);
    }

    // Re-check positioning of any pinned or hovered card when the map moves or zooms
    const handleMoveForPinnedCards = () => {
      pinsGroup.eachLayer(m => {
        if (typeof m._updateCardBounds === 'function') {
          const el = m.getElement();
          if (el && el.querySelector('.exact-campaign-tactical-pin.is-card-pinned, .exact-campaign-tactical-pin.is-card-hovered')) {
            m._updateCardBounds();
          }
        }
      });
    };

    // Close any unpinned hover card immediately when mouse moves outside all tactical pins
    const handleMapMouseMove = (e) => {
      if (selectedBeaconRef.current) return;
      if (e && e.originalEvent && !e.originalEvent.target.closest('.exact-tactical-pin-wrapper')) {
        pinsGroup.eachLayer(m => {
          const el = m.getElement();
          const inner = el?.querySelector('.exact-campaign-tactical-pin');
          if (inner && !inner.classList.contains('is-card-pinned') && inner.classList.contains('is-card-hovered')) {
            inner.classList.remove('is-card-hovered');
            if (el) el.classList.remove('is-marker-hovered');
            m.setZIndexOffset(0);
          }
        });
      }
    };

    const map = mapRef.current;
    map.on('move', handleMoveForPinnedCards);
    map.on('zoomend', handleMoveForPinnedCards);
    map.on('mousemove', handleMapMouseMove);

    return () => {
      map.off('move', handleMoveForPinnedCards);
      map.off('zoomend', handleMoveForPinnedCards);
      map.off('mousemove', handleMapMouseMove);
    };
  }, [focusedProvince, activeCampaigns, showCampaigns]);

  // Campaign Redirect Button Click Handler (delegated from map container)
  useEffect(() => {
    if (!mapRef.current) return;
    const container = mapRef.current.getContainer();

    const handleRedirectClick = (e) => {
      const btn = e.target.closest('.hud-campaign-redirect-btn');
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();

      const campId = btn.getAttribute('data-campaign-id');
      const targetCamp = activeCampaigns.find(c => String(c.id || c.title) === String(campId));
      if (!targetCamp) return;

      const targetCoords = pinCoordsByCampIdRef.current.get(campId) || resolveCampaignCoords(targetCamp);
      handleSelectBeacon(targetCamp, targetCoords);
    };

    container.addEventListener('click', handleRedirectClick, true);
    return () => {
      container.removeEventListener('click', handleRedirectClick, true);
    };
  }, [activeCampaigns, onSelectCampaign]);

  // Unpin all campaign cards when clicking on empty map space (not on a pin or province)
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    const unpinAll = (e) => {
      if (e && e.originalEvent && e.originalEvent.target && e.originalEvent.target.closest('.hud-campaign-redirect-btn')) {
        return;
      }
      document.querySelectorAll('.exact-campaign-tactical-pin.is-card-pinned').forEach(el => {
        el.classList.remove('is-card-pinned');
        el.classList.remove('is-card-hovered');
      });
    };

    map.on('click', unpinAll);
    return () => { map.off('click', unpinAll); };
  }, []); // Bind once on mount

  const handleResetFocus = () => {
    if (selectedBeaconRef.current) {
      handleCloseBeaconFocus();
    }
    setFocusedProvince(null);
    focusedProvinceRef.current = null;
    setSelectedCluster(null);
    setIsDossierOpen(false);

    // Return zoom and center to what it was before clicking on that province
    if (preFocusViewRef.current && mapRef.current) {
      const { zoom: returnZoom, center: returnCenter } = preFocusViewRef.current;
      smoothNavigateTo(returnCenter, returnZoom);
      preFocusViewRef.current = null;
    }
  };

  const handleFlyToCluster = (cluster) => {
    if (selectedBeaconRef.current) {
      handleCloseBeaconFocus();
    }
    setSelectedCluster(cluster);
    const provName = cluster.name.split(',')[0].trim();
    setFocusedProvince(provName);
    focusedProvinceRef.current = provName;
    lastFocusCenterRef.current = [cluster.lat, cluster.lng];
    setIsDossierOpen(false);
    if (mapRef.current) {
      const currentZoom = mapRef.current.getZoom();
      const targetZoom = Math.max(currentZoom, 8);
      smoothNavigateTo([cluster.lat, cluster.lng], targetZoom);
    }
  };

  const handleJumpRegion = (regionCode) => {
    if (selectedBeaconRef.current) {
      handleCloseBeaconFocus();
    }
    setFilterRegion(regionCode);
    setFocusedProvince(null);
    focusedProvinceRef.current = null;
    setSelectedCluster(null);
    preFocusViewRef.current = null;
    if (!mapRef.current) return;

    if (regionCode === 'ALL') {
      smoothNavigateTo([11.2, 123.8], 6);
    } else if (regionCode === 'LUZON') {
      smoothNavigateTo([15.2, 121.0], 7);
    } else if (regionCode === 'VISAYAS') {
      smoothNavigateTo([10.6, 124.0], 7.5);
    } else if (regionCode === 'MINDANAO') {
      smoothNavigateTo([7.8, 124.8], 7);
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(prev => !prev);
    [60, 180, 320].forEach(delay => {
      setTimeout(() => {
        if (mapRef.current) mapRef.current.invalidateSize();
      }, delay);
    });
  };

  // Keep Leaflet map tiles & weatherPane aligned whenever viewport resizes (mobile/tablet/orientation)
  useEffect(() => {
    if (!mapReady || !containerRef.current || typeof ResizeObserver === 'undefined') return;
    let rafId = null;
    const ro = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
        }
      });
    });
    ro.observe(containerRef.current);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [mapReady]);

  // Manage body scroll lock, scroll-wheel zoom policy, and Escape key listener for fullscreen mode
  useEffect(() => {
    const map = mapRef.current;
    if (isFullscreen) {
      document.body.classList.add('radar-fullscreen-active');
      document.body.style.overflow = 'hidden';
      if (map?.scrollWheelZoom) map.scrollWheelZoom.enable();
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          setIsFullscreen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      [60, 180, 320].forEach(delay => {
        setTimeout(() => {
          if (mapRef.current) mapRef.current.invalidateSize();
        }, delay);
      });
      return () => {
        document.body.classList.remove('radar-fullscreen-active');
        document.body.style.overflow = '';
        if (mapRef.current?.scrollWheelZoom) mapRef.current.scrollWheelZoom.disable();
        window.removeEventListener('keydown', handleKeyDown);
        [60, 180, 320].forEach(delay => {
          setTimeout(() => {
            if (mapRef.current) mapRef.current.invalidateSize();
          }, delay);
        });
      };
    } else {
      document.body.classList.remove('radar-fullscreen-active');
      document.body.style.overflow = '';
      if (map?.scrollWheelZoom) map.scrollWheelZoom.disable();
      [60, 180, 320].forEach(delay => {
        setTimeout(() => {
          if (mapRef.current) mapRef.current.invalidateSize();
        }, delay);
      });
    }
  }, [isFullscreen]);

  // Allow page scrolling over embedded map; zoom on Ctrl/Cmd + scroll when embedded,
  // and keep fullscreen scroll-wheel zoom locked to the selected beacon when in focus mode.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    let lastWheelZoomTs = 0;
    const handleWheel = (e) => {
      const hasLockedBeacon = Boolean(selectedBeaconCoordsRef.current);
      if (!isFullscreen && !(e.ctrlKey || e.metaKey)) return;
      if (isFullscreen && !hasLockedBeacon) return;
      const map = mapRef.current;
      if (!map) return;
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      if (now - lastWheelZoomTs < 140) return;
      lastWheelZoomTs = now;
      if (e.deltaY < 0) {
        map.zoomIn();
      } else if (e.deltaY > 0) {
        map.zoomOut();
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    return () => el.removeEventListener('wheel', handleWheel, { capture: true });
  }, [isFullscreen]);

  // Manage Escape and Arrow keys to navigate/exit lightbox preview, popovers, or beacon focus mode
  useEffect(() => {
    if (!selectedBeaconCampaign && activeLightboxIdx === null && !isLayersOpen && !isLegendExpanded && !isBasemapMenuOpen && !isRainDateMenuOpen) return;
    const handleKeyDown = (e) => {
      if (activeLightboxIdx !== null) {
        if (e.key === 'Escape') {
          setActiveLightboxIdx(null);
        } else if (e.key === 'ArrowLeft') {
          setActiveLightboxIdx(prev => (prev > 0 ? prev - 1 : (lightboxPhotos.length - 1)));
        } else if (e.key === 'ArrowRight') {
          setActiveLightboxIdx(prev => (prev < lightboxPhotos.length - 1 ? prev + 1 : 0));
        }
        return;
      }
      if (e.key === 'Escape') {
        if (isLayersOpen || isLegendExpanded || isBasemapMenuOpen || isRainDateMenuOpen) {
          setIsLayersOpen(false);
          setIsLegendExpanded(false);
          setIsBasemapMenuOpen(false);
          setIsRainDateMenuOpen(false);
          return;
        }
        if (selectedBeaconCampaign) {
          handleCloseBeaconFocus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBeaconCampaign, activeLightboxIdx, lightboxPhotos.length, isLayersOpen, isLegendExpanded, isBasemapMenuOpen, isRainDateMenuOpen]);

  return (
    <>
      {isFullscreen && (
        <div
          className="radar-fullscreen-backdrop"
          onClick={toggleFullscreen}
          title="Click to exit fullscreen"
          role="button"
          tabIndex={-1}
          aria-label="Exit fullscreen backdrop"
        />
      )}
      <div className={`bbdrts-radar-command ${isFullscreen ? 'radar-command-fullscreen' : ''} ${focusedProvince ? 'has-focused-province' : ''} ${selectedBeaconCampaign ? 'has-selected-beacon' : ''} ${className}`}>

        {/* ── Streamlined Map-First Command Bar ── */}
        <div className="radar-unified-command-bar">
          <div className="radar-bar-left">
            <div className="radar-brand-badge">
              <span className="material-symbols-outlined radar-spin-icon">radar</span>
              <span className="radar-brand-title">Relief Map</span>
              <span className="radar-live-pill">
                <span className="live-dot-ping"></span>
                <span>LIVE</span>
              </span>
            </div>

            <div className="radar-bar-divider" />

            {/* Regional Segmented Control */}
            <div className="radar-region-segmented-control">
              <button
                type="button"
                className={`region-segment-btn ${filterRegion === 'ALL' ? 'active' : ''}`}
                onClick={() => handleJumpRegion('ALL')}
              >
                All ({clusters.length})
              </button>
              <button
                type="button"
                className={`region-segment-btn ${filterRegion === 'LUZON' ? 'active' : ''}`}
                onClick={() => handleJumpRegion('LUZON')}
              >
                Luzon
              </button>
              <button
                type="button"
                className={`region-segment-btn ${filterRegion === 'VISAYAS' ? 'active' : ''}`}
                onClick={() => handleJumpRegion('VISAYAS')}
              >
                Visayas
              </button>
              <button
                type="button"
                className={`region-segment-btn ${filterRegion === 'MINDANAO' ? 'active' : ''}`}
                onClick={() => handleJumpRegion('MINDANAO')}
              >
                Mindanao
              </button>
            </div>

            {/* Inline Quick Map Search */}
            <div className="radar-bar-search">
              <span className="material-symbols-outlined radar-bar-search-ico">search</span>
              <input
                type="text"
                value={mapSearchQuery}
                onChange={(e) => setMapSearchQuery(e.target.value)}
                placeholder="Search province, city, or campaign..."
                className="radar-bar-search-input"
                aria-label="Search relief map"
              />
              {mapSearchQuery && (
                <button
                  type="button"
                  className="radar-bar-search-clear"
                  onClick={() => setMapSearchQuery('')}
                  aria-label="Clear search"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>

          <div className="radar-bar-right">
            {lowBandwidthMode && (
              <div className="data-saver-chip" title={wt.dataSaverDesc}>
                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>eco</span>
                <span>{wt.dataSaverRadar}</span>
              </div>
            )}

            {/* Category Quick Filter */}
            {availableCategories.length > 1 && (
              <select
                className={`radar-bar-select${filterCategory !== 'ALL' ? ' is-active' : ''}`}
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Filter by disaster category"
                title="Filter campaigns by disaster type"
              >
                <option value="ALL">All Types</option>
                {availableCategories.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label} ({cat.count})
                  </option>
                ))}
              </select>
            )}

            {/* Underfunded / Needs Funding Filter */}
            <button
              type="button"
              className={`radar-filter-chip${needsFundingOnly ? ' active' : ''}`}
              onClick={() => setNeedsFundingOnly((prev) => !prev)}
              aria-pressed={needsFundingOnly}
              title="Highlight campaigns under 50% funded"
            >
              <span className="material-symbols-outlined">priority_high</span>
              <span>Needs Funding</span>
            </button>

            {concludedCampaignCount > 0 && (
              <button
                type="button"
                className={`radar-filter-chip${includeConcluded ? ' active' : ''}`}
                onClick={() => setIncludeConcluded((prev) => !prev)}
                aria-pressed={includeConcluded}
                title={includeConcluded ? 'Showing active & concluded campaigns' : 'Include concluded campaigns'}
              >
                <span className="material-symbols-outlined">task_alt</span>
                <span>Concluded ({concludedCampaignCount})</span>
              </button>
            )}

            {/* Active Count Pill */}
            <div className="radar-telemetry-pill" title={includeConcluded ? 'Total active & concluded campaigns shown' : 'Active relief campaigns shown'}>
              <span className="telemetry-pill-dot"></span>
              <span className="telemetry-pill-val">{totalTrackedCampaigns}</span>
              <span className="telemetry-pill-label">{totalTrackedCampaigns === 1 ? 'Campaign' : 'Campaigns'}</span>
            </div>

            {/* Fullscreen Button */}
            {allowFullscreen && (
              <button
                type="button"
                className={`radar-tool-icon-btn ${isFullscreen ? 'active' : ''}`}
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                  {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* ── Viewport ── */}
        <div
          className={`radar-map-viewport ${activeLayer === 'provinces' ? 'is-plain-white-mode' : ''} ${focusedProvince ? 'has-focused-province' : ''} ${selectedBeaconCampaign ? 'has-selected-beacon' : ''}`}
          style={isFullscreen ? undefined : { '--radar-preferred-height': height }}
          onClick={() => {
            if (isLayersOpen) setIsLayersOpen(false);
            if (isLegendExpanded) setIsLegendExpanded(false);
            if (isBasemapMenuOpen) setIsBasemapMenuOpen(false);
            if (isRainDateMenuOpen) setIsRainDateMenuOpen(false);
          }}
        >

          {/* ── FLOATING COMMAND HUD PANEL (LINEAR / APPLE GLASSMORPHISM) ── */}
          {/* Organizes all active crisis corridors, mission counts, and quick-jumps without cluttering the map */}
          {isCommandHudCollapsed ? (
            <div className="radar-command-hud-collapsed-wrap" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
              {focusedProvince ? (
                <div className="hud-collapsed-focus-pill">
                  <span className="focused-beacon-dot"></span>
                  <span className="hud-focus-pill-name">{focusedProvince}</span>
                  <span className="hud-focus-pill-count">
                    {(() => {
                      const n = getProvinceCampaigns(focusedProvince, activeCampaigns).length;
                      return `${n} ${n === 1 ? 'Campaign' : 'Campaigns'}`;
                    })()}
                  </span>
                  <button
                    type="button"
                    className="hud-focus-pill-close"
                    onClick={handleResetFocus}
                    title="Clear Province Focus"
                    aria-label="Clear Province Focus"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>close</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="radar-command-hud-toggle-pill"
                  onClick={() => setIsCommandHudCollapsed(false)}
                  title="Expand Active Relief Areas"
                >
                  <span className="material-symbols-outlined hud-pill-icon">shield_with_heart</span>
                  <span className="hud-pill-label">Active Areas</span>
                  <span className="hud-pill-count">{sortedCorridors.length}</span>
                  <span className="material-symbols-outlined hud-pill-arrow">chevron_right</span>
                </button>
              )}
            </div>
          ) : (
            <div
              className="radar-command-hud"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              {/* HUD Header */}
              <div className="command-hud-header">
                <div className="hud-header-left">
                  <span className="hud-radar-pulse"></span>
                  <div>
                    <div className="hud-title">ACTIVE RELIEF AREAS</div>
                    <div className="hud-subtitle">
                      {sortedCorridors.length > 0
                        ? `${sortedCorridors.length} ${sortedCorridors.length === 1 ? 'Province' : 'Provinces'} Monitored`
                        : 'Archipelago Normal Monitoring'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="hud-collapse-btn"
                  onClick={() => setIsCommandHudCollapsed(true)}
                  title="Minimize HUD"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>close_fullscreen</span>
                </button>
              </div>

              {/* In-Focus Province Pinning Banner */}
              {focusedProvince && (
                <div className="hud-focused-sector-card">
                  <div className="focused-card-top">
                    <div className="focused-card-label">
                      <span className="focused-beacon-dot"></span>
                      <span>FOCUSED PROVINCE</span>
                    </div>
                    <button
                      type="button"
                      className="focused-card-close"
                      onClick={handleResetFocus}
                      title="Clear Province Focus"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>close</span>
                    </button>
                  </div>
                  <div className="focused-card-body">
                    <span className="focused-card-name">{focusedProvince}</span>
                    <span className="focused-card-badge">
                      {getProvinceCampaigns(focusedProvince, activeCampaigns).length} {getProvinceCampaigns(focusedProvince, activeCampaigns).length === 1 ? 'Campaign' : 'Campaigns'}
                    </span>
                  </div>
                  <div className="focused-card-actions">
                    {getProvinceCampaigns(focusedProvince, activeCampaigns).length > 0 && (
                      <button
                        type="button"
                        className={`focused-dossier-action-btn ${isDossierOpen ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!selectedCluster && activeDossierCluster) {
                            setSelectedCluster(activeDossierCluster);
                          }
                          setIsDossierOpen(prev => !prev);
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                          {isDossierOpen ? 'visibility_off' : 'list_alt'}
                        </span>
                        <span>{isDossierOpen ? 'Hide Campaigns' : 'View Campaigns'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="focused-reset-action-btn"
                      onClick={handleResetFocus}
                    >
                      <span>Reset View</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Search inside HUD */}
              {sortedCorridors.length > 2 && (
                <div className="command-hud-search-bar">
                  <span className="material-symbols-outlined hud-search-icon">search</span>
                  <input
                    type="text"
                    placeholder="Filter provinces..."
                    value={hudSearchQuery}
                    onChange={(e) => setHudSearchQuery(e.target.value)}
                    className="hud-search-input"
                  />
                  {hudSearchQuery && (
                    <button type="button" className="hud-search-clear" onClick={() => setHudSearchQuery('')}>
                      <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>close</span>
                    </button>
                  )}
                </div>
              )}

              {/* Areas Scroll List */}
              <div className="command-hud-body">
                {filteredCorridors.length === 0 ? (
                  <div className="command-hud-empty">
                    <span className="material-symbols-outlined" style={{ fontSize: '18px', opacity: 0.5 }}>travel_explore</span>
                    <span>No matching active areas</span>
                  </div>
                ) : (
                  filteredCorridors.map(c => {
                    const isFocused = focusedProvince?.toLowerCase() === c.name.toLowerCase();
                    const raisedPhp = c.totalRaisedPhp ?? Math.round((c.totalRaised || 0) * FALLBACK_ETH_TO_PHP);
                    const targetPhp = c.totalTargetPhp ?? Math.round((c.totalTarget || 0) * FALLBACK_ETH_TO_PHP);
                    const progressPct = targetPhp > 0 ? Math.min(100, Math.round((raisedPhp / targetPhp) * 100)) : 0;
                    return (
                      <div
                        key={c.id}
                        className={`command-hud-sector-item ${isFocused ? 'is-focused' : ''}`}
                        onClick={() => handleFlyToCluster(c)}
                        onMouseEnter={() => setHoveredCorridorName(c.name)}
                        onMouseLeave={() => setHoveredCorridorName(null)}
                        style={{ '--sector-color': c.tier.color }}
                        title={`Click to zoom to ${c.name}`}
                      >
                        <div className="sector-header-row">
                          <div className="sector-name-col">
                            <span className="sector-status-dot" style={{ backgroundColor: c.tier.color, boxShadow: `0 0 8px ${c.tier.color}` }}></span>
                            <span className="sector-name">{c.name}</span>
                          </div>
                          <span
                            className="sector-tier-badge"
                            style={{
                              color: c.tier.color,
                              borderColor: `${c.tier.color}44`,
                              backgroundColor: `${c.tier.color}18`
                            }}
                          >
                            L{c.tier.level} · {c.tier.label.split(' ')[0]}
                          </span>
                        </div>

                        <div className="sector-metrics-row">
                          <span className="sector-missions-count">
                            <strong>{c.campaigns.length}</strong> {c.campaigns.length === 1 ? 'Campaign' : 'Campaigns'}
                          </span>
                          <span className="sector-raised-eth">
                            ₱{Number(raisedPhp).toLocaleString('en-US')}
                            {targetPhp > 0 ? ` / ₱${Number(targetPhp).toLocaleString('en-US')}` : ''}
                          </span>
                        </div>

                        <div className="sector-progress-track">
                          <div
                            className="sector-progress-fill"
                            style={{
                              width: `${progressPct > 0 ? Math.max(progressPct, 4) : 0}%`,
                              backgroundColor: c.tier.color
                            }}
                          />
                        </div>

                        <div className="sector-action-hint">
                          <span>{isFocused ? 'Currently Focused' : 'View Area'}</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>
                            {isFocused ? 'my_location' : 'north_east'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* HUD Footer status */}
              <div className="command-hud-footer">
                <span className="hud-footer-hint">Click an area to focus & view relief operations</span>
              </div>
            </div>
          )
          }

          {/* Leaflet Map Stage */}
          <div
            ref={containerRef}
            className={`radar-leaflet-stage ${activeLayer === 'provinces' ? 'is-plain-white-mode' : ''} ${activeLayer === 'satellite' ? 'is-satellite-mode' : ''} ${currentZoomLevel <= 6 ? 'is-low-zoom' : ''} ${currentZoomLevel >= 13 ? 'is-ultra-zoom' : currentZoomLevel >= 11 ? 'is-deep-zoom' : ''}`}
          />

          {/* ── Top-Right Collapsible Live Hazard Intelligence HUD (Auto-hides if Dossier is open) ── */}
          {hasLiveHazardTelemetry && !isDossierOpen && !selectedBeaconCampaign && (
            <div
              className={`radar-hazard-intel-hud${isHazardIntelCollapsed ? ' is-collapsed' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation();
                isProvinceClickRef.current = true;
                setTimeout(() => { isProvinceClickRef.current = false; }, 250);
              }}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              {isHazardIntelCollapsed ? (
                <button
                  type="button"
                  className="radar-intel-collapsed-pill"
                  onClick={() => setIsHazardIntelCollapsed(false)}
                  title="Expand Live Hazard Intelligence Feed"
                >
                  <span className="radar-intel-live-dot" />
                  <span>HAZARD INTEL</span>
                  <span className="radar-layers-hazard-badge">{activeHazardCount}</span>
                </button>
              ) : (
                <div className="radar-intel-panel">
                  <div className="radar-intel-head">
                    <div className="radar-intel-title-wrap">
                      <span className="radar-intel-live-dot" />
                      <span className="radar-intel-title">LIVE HAZARD INTEL</span>
                    </div>
                    <div className="radar-intel-head-actions">
                      <button
                        type="button"
                        className="radar-intel-icon-btn"
                        onClick={() => setIsHazardIntelCollapsed(true)}
                        title="Minimize Hazard Intel"
                        aria-label="Minimize Hazard Intel"
                      >
                        <span className="material-symbols-outlined">remove</span>
                      </button>
                      <button
                        type="button"
                        className="radar-intel-icon-btn"
                        onClick={handleClearAllHazards}
                        title="Turn off all hazard overlays"
                        aria-label="Clear all hazards"
                      >
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    </div>
                  </div>

                  {/* Dynamic Contextual KPI Strip (Shows ONLY live metrics for active layers — zero empty dashes) */}
                  {(() => {
                    const activeRainFrame = weatherRadarFrames[weatherRadarFrameIdx];
                    const kpis = [];
                    if (showWeatherRadar) {
                      const peak = activeRainFrame?.peakMm ?? 0;
                      const rainGrade = peak >= 3.5 ? 'Heavy' : peak >= 1.2 ? 'Moderate' : peak >= 0.1 ? 'Light' : 'Clear';
                      kpis.push({
                        id: 'rain',
                        label: 'Peak Rain',
                        val: weatherRadarLoading ? '...' : `${peak.toFixed(1)} mm/h`,
                        sub: activeRainFrame ? `${rainGrade} · ${activeRainFrame.relTag}` : 'Syncing',
                        tone: peak >= 3.5 ? 'crimson' : 'sky'
                      });
                      if (!showWindFlow && !showEarthquakes && !showVolcanoes) {
                        const covPct = activeRainFrame ? Math.round((activeRainFrame.activeCells / 81) * 100) : 0;
                        kpis.push({
                          id: 'cov',
                          label: 'Coverage',
                          val: weatherRadarLoading ? '...' : `${covPct}% PAR`,
                          sub: activeRainFrame ? `${activeRainFrame.dateLabel} · ${activeRainFrame.timeLabel}` : 'Live',
                          tone: 'default'
                        });
                      }
                    }
                    if (showWindFlow) {
                      const spd = windFlowStats?.maxSpeed;
                      const activeWindFrame = (showWeatherRadar && weatherRadarFrames[weatherRadarFrameIdx])
                        || windTimelineFrames[weatherRadarFrameIdx]
                        || null;
                      const gustBase = windFlowStats?.maxGust ? `Gusts ${windFlowStats.maxGust}` : 'PAR Grid';
                      kpis.push({
                        id: 'wind',
                        label: 'Peak Wind',
                        val: windFlowLoading ? '...' : spd !== undefined ? `${spd} km/h` : 'Live',
                        sub: activeWindFrame?.relTag ? `${gustBase} · ${activeWindFrame.relTag}` : gustBase,
                        tone: spd >= 45 ? 'crimson' : 'sky'
                      });
                    }
                    if (showEarthquakes) {
                      const topMag = strongestQuake ? Number(strongestQuake?.properties?.mag || 0) : null;
                      kpis.push({
                        id: 'quake',
                        label: 'Peak Quake',
                        val: earthquakesLoading ? '...' : topMag !== null ? `M${topMag.toFixed(1)}` : 'None',
                        sub: `${earthquakes.length} in ${quakeWindowDays}d`,
                        tone: topMag >= 5.0 ? 'crimson' : 'orange'
                      });
                    }
                    if (showVolcanoes) {
                      kpis.push({
                        id: 'volc',
                        label: 'Volcanoes',
                        val: volcanoesLoading ? '...' : `${eonetEvents.length} Live`,
                        sub: '6 Monitored',
                        tone: eonetEvents.length > 0 ? 'crimson' : 'default'
                      });
                    }
                    if (showEarthquakes || showVolcanoes) {
                      kpis.push({
                        id: 'ops',
                        label: 'Ops Nearby',
                        val: `${hazardIntelSummary.exposedOpsCount}`,
                        sub: hazardIntelSummary.exposedOpsCount > 0 ? 'In risk zone' : 'Clear',
                        tone: hazardIntelSummary.exposedOpsCount > 0 ? 'accent' : 'default'
                      });
                    }
                    return kpis.length > 0 ? (
                      <div className={`radar-intel-kpis cols-${Math.min(3, kpis.length)}`}>
                        {kpis.slice(0, 3).map((k) => (
                          <div key={k.id} className="radar-intel-kpi">
                            <span className="radar-intel-kpi-lbl">{k.label}</span>
                            <span className={`radar-intel-kpi-val is-${k.tone}`}>{k.val}</span>
                            {k.sub && <span className="radar-intel-kpi-sub">{k.sub}</span>}
                          </div>
                        ))}
                      </div>
                    ) : null;
                  })()}

                  {/* Clickable Active Layers Chips (Click any chip to toggle that layer off) */}
                  <div className="radar-intel-active-tags">
                    {showWeatherRadar && (
                      <button type="button" className="radar-intel-tag sky" onClick={() => setShowWeatherRadar(false)} title="Turn off Rain Radar">
                        <span>Rain</span>
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    )}
                    {showWindFlow && (
                      <button type="button" className="radar-intel-tag sky" onClick={() => setShowWindFlow(false)} title="Turn off Wind Flow">
                        <span>Wind</span>
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    )}
                    {showEarthquakes && (
                      <button type="button" className="radar-intel-tag orange" onClick={() => setShowEarthquakes(false)} title="Turn off Earthquakes">
                        <span>Quakes {quakeWindowDays}d</span>
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    )}
                    {showVolcanoes && (
                      <button type="button" className="radar-intel-tag crimson" onClick={() => setShowVolcanoes(false)} title="Turn off Volcanoes">
                        <span>Volcanoes</span>
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    )}
                  </div>

                  {/* Clickable Live Events Feed */}
                  {hazardIntelSummary.items.length > 0 && (
                    <div className="radar-intel-feed">
                      {hazardIntelSummary.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="radar-intel-row"
                          onClick={() => flyToHazardPoint(item.lat, item.lng, item.zoom)}
                          title="Fly to hazard location"
                        >
                          <span className={`radar-intel-badge ${item.tone}`}>{item.badge}</span>
                          <span className="radar-intel-row-copy">
                            <span className="radar-intel-row-title">{item.title}</span>
                            <span className="radar-intel-row-meta">{item.meta}</span>
                          </span>
                          <span className="material-symbols-outlined radar-intel-go">north_east</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Unified Floating Bottom Control Dock (Apple Maps / Linear Style — Severity, Hazards, Map Style, Zoom & Integrated Radar Rail) ── */}
          {(() => {
            const basemapOptions = [
              { id: 'tactical', label: 'Tactical', desc: 'Minimal dark', icon: 'contrast' },
              { id: 'terrain', label: 'Terrain', desc: 'Topographic', icon: 'terrain' },
              { id: 'satellite', label: 'Satellite', desc: 'Aerial imagery', icon: 'satellite_alt' },
              { id: 'osm', label: 'Street', desc: 'Road network', icon: 'map' }
            ];
            const activeBasemap = basemapOptions.find((b) => b.id === activeLayer) || basemapOptions[1];
            const activeTimelineFrames = (showWeatherRadar && weatherRadarFrames.length > 0)
              ? weatherRadarFrames
              : (showWindFlow && windTimelineFrames.length > 0)
                ? windTimelineFrames
                : [];
            const isRainTimelineMode = showWeatherRadar && weatherRadarFrames.length > 0;
            const hasRainTimeline = activeTimelineFrames.length > 0;
            const safeFrameIdx = Math.min(Math.max(0, activeTimelineFrames.length - 1), weatherRadarFrameIdx);
            const curFrame = hasRainTimeline ? (activeTimelineFrames[safeFrameIdx] || {}) : {};
            const maxIdx = Math.max(1, activeTimelineFrames.length - 1);
            const pct = Math.round((safeFrameIdx / maxIdx) * 100);
            const nowIdx = Math.max(0, activeTimelineFrames.findIndex((f) => f.relTag === 'NOW'));
            const nowPct = Math.round((nowIdx / maxIdx) * 100);
            const nowDateKey = activeTimelineFrames[nowIdx]?.dateKey || '';
            const isNow = curFrame.relTag === 'NOW';

            // Group unique forecast days (e.g., Dec 9, Dec 10, Dec 11, Dec 12) for the Date dropdown
            const dayBuckets = [];
            if (hasRainTimeline) {
              const seen = new Map();
              activeTimelineFrames.forEach((f, idx) => {
                if (!f.dateKey) return;
                if (!seen.has(f.dateKey)) {
                  const bucket = {
                    dateKey: f.dateKey,
                    dateLabel: f.dateLabel,
                    weekdayLabel: f.weekdayLabel || f.dateLabel,
                    peakMm: f.peakMm || 0,
                    peakWindKmh: f.peakWindKmh || 0,
                    firstIdx: idx,
                    count: 1
                  };
                  seen.set(f.dateKey, bucket);
                  dayBuckets.push(bucket);
                } else {
                  const b = seen.get(f.dateKey);
                  b.count += 1;
                  if ((f.peakMm || 0) > b.peakMm) b.peakMm = f.peakMm || 0;
                  if ((f.peakWindKmh || 0) > b.peakWindKmh) b.peakWindKmh = f.peakWindKmh || 0;
                }
              });
            }
            const visibleDayBuckets = dayBuckets.filter((b, i) => i === 0 || b.count >= 4).slice(0, 4);
            const SPEED_STEPS = [0.5, 1, 2, 4];
            const cycleRadarSpeed = () => {
              setWeatherRadarSpeed((prev) => {
                const idx = SPEED_STEPS.indexOf(prev);
                return SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
              });
            };

            const seekRainToFrameIdx = (targetIdx) => {
              const clamped = Math.max(0, Math.min(maxIdx, targetIdx));
              const targetHour = clamped / 2;
              const targetPct = (clamped / maxIdx) * 100;
              rainAnimTimeRef.current = targetHour;
              RADAR_SESSION_STATE.rainAnimTime = targetHour;
              rainLastDiscreteIdxRef.current = clamped;
              setWeatherRadarFrameIdx(clamped);
              if (rainRenderFnRef.current) rainRenderFnRef.current(targetHour);
              if (rainScrubberWrapRef.current) {
                rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${targetPct.toFixed(2)}%`);
              }
              if (rainScrubberInputRef.current) {
                rainScrubberInputRef.current.value = String(clamped * 10);
              }
            };

            return (
              <div
                className={`radar-unified-bottom-dock${hasRainTimeline ? ' has-timeline' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  isProvinceClickRef.current = true;
                  setTimeout(() => { isProvinceClickRef.current = false; }, 250);
                }}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
              >
                {/* Popover 1: Map Legend & Province Campaign Density Filter */}
                {isLegendExpanded && (
                  <div className="radar-dock-popover is-severity" role="dialog" aria-label="Map legend and campaign density filter">
                    <div className="popover-header is-legend-head">
                      <div className="popover-head-copy">
                        <span className="popover-title">CAMPAIGN DENSITY</span>
                        <span className="popover-subtitle">Province shading by active relief campaigns</span>
                      </div>
                      {focusedTier !== null && (
                        <button type="button" className="popover-clear-btn" onClick={() => setFocusedTier(null)}>
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="popover-tiers-list">
                      {[1, 2, 3, 4, 5, 6].map((lvl) => {
                        const t = DOPPLER_TIERS[lvl];
                        const isFocused = focusedTier === lvl;
                        const count = clusters.filter((c) => c.tier.level === lvl).length;
                        return (
                          <div
                            key={lvl}
                            className={`popover-tier-row ${isFocused ? 'is-active' : ''}${count === 0 && !isFocused ? ' is-empty' : ''}`}
                            onClick={() => setFocusedTier(focusedTier === lvl ? null : lvl)}
                            title={`Filter provinces with ${t.rangeTag.toLowerCase()}`}
                          >
                            <span className="popover-tier-dot" style={{ backgroundColor: t.color }}></span>
                            <span className="popover-tier-lvl">L{lvl}</span>
                            <span className="popover-tier-label">{t.rangeTag}</span>
                            <span className="popover-tier-count">
                              {count > 0 ? `${count} ${count === 1 ? 'province' : 'provinces'}` : '0'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="popover-legend-hint">Click a tier to filter provinces on the map</div>

                    {showWeatherRadar && (
                      <div className="popover-hazard-scale">
                        <div className="popover-scale-title">RAIN INTENSITY (MM/H)</div>
                        <div className="popover-scale-bar is-rain" />
                        <div className="popover-scale-ticks">
                          <span>Light 0.1</span>
                          <span>Mod 1.5</span>
                          <span>Heavy 4.0+</span>
                        </div>
                      </div>
                    )}

                    {showWindFlow && (
                      <div className="popover-hazard-scale">
                        <div className="popover-scale-title">WIND SPEED (KM/H)</div>
                        <div className="popover-scale-bar is-wind" />
                        <div className="popover-scale-ticks">
                          <span>Breeze 10</span>
                          <span>Strong 30</span>
                          <span>Gale 50+</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Popover 2: Live Hazards & Display */}
                {isLayersOpen && (
                  <div className="radar-dock-popover radar-hazards-popover is-hazards" role="dialog" aria-label="Live hazard overlays">
                    <div className="radar-layers-section is-compact">
                      <div className="radar-layers-sec-header">
                        <span className="radar-layers-sec-title">Live Hazards</span>
                        {activeHazardCount > 0 && (
                          <button
                            type="button"
                            className="radar-hazards-clear-btn"
                            onClick={handleClearAllHazards}
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        className={`radar-overlay-toggle-row${showWeatherRadar ? ' is-on' : ''}`}
                        onClick={() => setShowWeatherRadar((prev) => !prev)}
                        disabled={lowBandwidthMode}
                        title={lowBandwidthMode ? 'Disabled in Low-Bandwidth Mode' : 'Smooth 12-hour animated Philippine rainfall radar'}
                      >
                        <span className="radar-overlay-row-left">
                          <span className="material-symbols-outlined radar-overlay-ico weather">rainy</span>
                          <span className="radar-overlay-name">Rain Radar</span>
                        </span>
                        <span className="radar-overlay-row-right">
                          {showWeatherRadar && (
                            <span className="radar-overlay-metric">
                              {weatherRadarLoading ? (
                                <span className="radar-inline-loading">
                                  <span className="material-symbols-outlined radar-inline-spin">progress_activity</span>
                                  <span>Loading</span>
                                </span>
                              ) : weatherRadarFrames[weatherRadarFrameIdx]?.peakMm > 0
                                ? `${weatherRadarFrames[weatherRadarFrameIdx].peakMm.toFixed(1)} mm/h`
                                : 'Live'}
                            </span>
                          )}
                          <span className={`radar-mini-switch${showWeatherRadar ? ' is-on' : ''}`} />
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`radar-overlay-toggle-row${showWindFlow ? ' is-on' : ''}`}
                        onClick={() => setShowWindFlow((prev) => !prev)}
                        title="Animated real-time wind streamlines across the Philippine archipelago"
                      >
                        <span className="radar-overlay-row-left">
                          <span className="material-symbols-outlined radar-overlay-ico wind">cyclone</span>
                          <span className="radar-overlay-name">Wind Flow</span>
                        </span>
                        <span className="radar-overlay-row-right">
                          {showWindFlow && (
                            <span className="radar-overlay-metric">
                              {windFlowLoading ? (
                                <span className="radar-inline-loading">
                                  <span className="material-symbols-outlined radar-inline-spin">progress_activity</span>
                                  <span>Loading</span>
                                </span>
                              ) : windFlowStats ? `${windFlowStats.maxSpeed} km/h` : ''}
                            </span>
                          )}
                          <span className={`radar-mini-switch${showWindFlow ? ' is-on' : ''}`} />
                        </span>
                      </button>

                      <div className="radar-overlay-group">
                        <button
                          type="button"
                          className={`radar-overlay-toggle-row${showEarthquakes ? ' is-on' : ''}`}
                          onClick={() => setShowEarthquakes((prev) => !prev)}
                          title="USGS M2.5+ Philippine earthquakes with PEIS felt shake halos"
                        >
                          <span className="radar-overlay-row-left">
                            <span className="material-symbols-outlined radar-overlay-ico quake">crisis_alert</span>
                            <span className="radar-overlay-name">Earthquakes</span>
                          </span>
                          <span className="radar-overlay-row-right">
                            {showEarthquakes && (
                              <span className="radar-overlay-metric">
                                {earthquakesLoading ? '...' : `${earthquakes.length}`}
                              </span>
                            )}
                            <span className={`radar-mini-switch${showEarthquakes ? ' is-on' : ''}`} />
                          </span>
                        </button>

                        {showEarthquakes && (
                          <div className="radar-hazard-subcontrols">
                            <div className="radar-quake-window-pills">
                              {[7, 30].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  className={`radar-hazard-mini-btn${quakeWindowDays === d ? ' active' : ''}`}
                                  onClick={() => setQuakeWindowDays(d)}
                                >
                                  {d}d
                                </button>
                              ))}
                            </div>
                            {strongestQuake && (
                              <button
                                type="button"
                                className="radar-hazard-mini-btn"
                                onClick={handleFlyToStrongestQuake}
                                title={`Fly to strongest quake: ${strongestQuake?.properties?.place || ''}`}
                              >
                                <span className="material-symbols-outlined">my_location</span>
                                <span>Peak M{Number(strongestQuake?.properties?.mag || 0).toFixed(1)}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className={`radar-overlay-toggle-row${showVolcanoes ? ' is-on' : ''}`}
                        onClick={() => setShowVolcanoes((prev) => !prev)}
                        title="PHIVOLCS volcanoes, PDZ rings, live wind ashfall plumes & NASA EONET alerts"
                      >
                        <span className="radar-overlay-row-left">
                          <span className="material-symbols-outlined radar-overlay-ico volcano">volcano</span>
                          <span className="radar-overlay-name">Volcanoes &amp; Alerts</span>
                        </span>
                        <span className="radar-overlay-row-right">
                          {showVolcanoes && (
                            <span className="radar-overlay-metric">
                              {volcanoesLoading ? '...' : eonetEvents.length > 0 ? `${eonetEvents.length} live` : '6'}
                            </span>
                          )}
                          <span className={`radar-mini-switch${showVolcanoes ? ' is-on' : ''}`} />
                        </span>
                      </button>
                    </div>

                    <div className="radar-layers-divider" />

                    <div className="radar-layers-section is-compact">
                      <div className="radar-layers-sec-title">Display</div>

                      <button
                        type="button"
                        className={`radar-overlay-toggle-row${showCampaigns ? ' is-on' : ''}`}
                        onClick={() => setShowCampaigns((prev) => !prev)}
                        title="Toggle relief campaign cluster pins & heatmap on/off for unobstructed hazard recon"
                      >
                        <span className="radar-overlay-row-left">
                          <span className="material-symbols-outlined radar-overlay-ico campaigns">volunteer_activism</span>
                          <span className="radar-overlay-name">Relief Campaigns</span>
                        </span>
                        <span className="radar-overlay-row-right">
                          <span className={`radar-mini-switch${showCampaigns ? ' is-on' : ''}`} />
                        </span>
                      </button>

                      <div className="radar-sim-inline-row">
                        <button
                          type="button"
                          className={`radar-overlay-toggle-row${simulateDensity ? ' is-on' : ''}`}
                          onClick={() => setSimulateDensity((prev) => !prev)}
                          title="Preview simulated multi-province relief density"
                        >
                          <span className="radar-overlay-row-left">
                            <span className="material-symbols-outlined radar-overlay-ico">hub</span>
                            <span className="radar-overlay-name">Simulate Density</span>
                          </span>
                          <span className="radar-overlay-row-right">
                            <span className={`radar-mini-switch${simulateDensity ? ' is-on' : ''}`} />
                          </span>
                        </button>
                        {simulateDensity && (
                          <button
                            type="button"
                            className="radar-reroll-icon-btn"
                            onClick={() => setSimSeed((prev) => prev + 1)}
                            title="Re-roll simulated distribution"
                            aria-label="Re-roll simulated distribution"
                          >
                            <span className="material-symbols-outlined">casino</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Popover 3: Map Style 2x2 Visual Picker */}
                {isBasemapMenuOpen && (
                  <div className="radar-dock-popover is-basemap" role="dialog" aria-label="Map style">
                    <div className="popover-header">
                      <span className="popover-title">MAP STYLE</span>
                    </div>
                    <div className="radar-basemap-grid">
                      {basemapOptions.map((opt) => {
                        const isActive = activeLayer === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`radar-basemap-card${isActive ? ' is-active' : ''}`}
                            onClick={() => {
                              setActiveLayer(opt.id);
                              setIsBasemapMenuOpen(false);
                            }}
                          >
                            <span className="material-symbols-outlined radar-basemap-card-ico">{opt.icon}</span>
                            <span className="radar-basemap-card-copy">
                              <span className="radar-basemap-card-name">{opt.label}</span>
                              <span className="radar-basemap-card-desc">{opt.desc}</span>
                            </span>
                            {isActive && (
                              <span className="material-symbols-outlined radar-basemap-card-check">check</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Popover 4: Forecast Date Picker (Opened from Rain Timeline Date Dropdown) */}
                {isRainDateMenuOpen && hasRainTimeline && (
                  <div className="radar-dock-popover is-rain-date" role="dialog" aria-label="Select forecast date">
                    <div className="popover-header">
                      <span className="popover-title">FORECAST DATE</span>
                      {!isNow && (
                        <button
                          type="button"
                          className="popover-clear-btn"
                          onClick={() => {
                            seekRainToFrameIdx(nowIdx);
                            setIsRainDateMenuOpen(false);
                          }}
                        >
                          Jump to Now
                        </button>
                      )}
                    </div>
                    <div className="radar-date-menu-list">
                      {visibleDayBuckets.map((day) => {
                        const isActiveDay = curFrame.dateKey === day.dateKey;
                        const isToday = day.dateKey === nowDateKey;
                        return (
                          <button
                            key={day.dateKey}
                            type="button"
                            className={`radar-date-menu-row${isActiveDay ? ' is-active' : ''}`}
                            onClick={() => {
                              seekRainToFrameIdx(isToday ? nowIdx : day.firstIdx);
                              setIsRainDateMenuOpen(false);
                            }}
                          >
                            <span className="radar-date-menu-left">
                              <span className="radar-date-menu-label">{day.weekdayLabel}</span>
                              {isToday && <span className="radar-date-today-badge">Today</span>}
                            </span>
                            <span className="radar-date-menu-right">
                              <span className="radar-date-peak">
                                {isRainTimelineMode
                                  ? (day.peakMm >= 0.1 ? `${day.peakMm.toFixed(1)} mm/h` : 'Light')
                                  : (day.peakWindKmh > 0 ? `${day.peakWindKmh} km/h` : 'Live')}
                              </span>
                              {isActiveDay && (
                                <span className="material-symbols-outlined radar-date-check">check</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Unified Glassmorphic Dock Shell */}
                <div className="radar-dock-shell">
                  {/* Integrated Ultra-Slim Single-Row Multi-Day 60 FPS Forecast Timeline Rail (Rain Radar & Wind Flow) */}
                  {hasRainTimeline && (
                    <div
                      className="radar-dock-timeline-rail"
                      title={
                        showWeatherRadar && showWindFlow
                          ? '3-Day Live Philippine Rain & Wind Forecast'
                          : showWindFlow
                            ? '3-Day Live Philippine Wind Flow Forecast'
                            : '3-Day Live Philippine Precipitation Forecast'
                      }
                    >
                      <button
                        type="button"
                        className="radar-playback-btn"
                        onClick={() => setWeatherRadarPlaying((p) => !p)}
                        aria-label={weatherRadarPlaying ? 'Pause radar loop' : 'Play radar loop'}
                      >
                        <span className="material-symbols-outlined">{weatherRadarPlaying ? 'pause' : 'play_arrow'}</span>
                      </button>

                      <button
                        type="button"
                        className={`radar-date-dropdown-btn${isRainDateMenuOpen ? ' is-open' : ''}`}
                        onClick={() => {
                          setIsRainDateMenuOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              setIsLegendExpanded(false);
                              setIsLayersOpen(false);
                              setIsBasemapMenuOpen(false);
                            }
                            return next;
                          });
                        }}
                        title="Select forecast date"
                        aria-expanded={isRainDateMenuOpen}
                      >
                        <span ref={timelineDateTextRef}>{curFrame.dateLabel || 'Today'}</span>
                        <span className="material-symbols-outlined radar-date-chevron">
                          {isRainDateMenuOpen ? 'expand_more' : 'expand_less'}
                        </span>
                      </button>

                      <span ref={timelineTimeTextRef} className="radar-playback-time-slim">{curFrame.timeLabel || '--:--'}</span>

                      <button
                        ref={timelineRelTagRef}
                        type="button"
                        className={`radar-playback-tag${isNow ? ' is-now' : ''}`}
                        onClick={() => {
                          setWeatherRadarPlaying(false);
                          seekRainToFrameIdx(nowIdx);
                        }}
                        title={isNow ? 'Current live hour' : 'Jump to NOW'}
                      >
                        {curFrame.relTag || 'NOW'}
                      </button>

                      <div
                        ref={rainScrubberWrapRef}
                        className="radar-scrubber-wrap"
                        style={{ '--now-pct': `${nowPct}%` }}
                      >
                        <span className="radar-scrubber-now-tick" aria-hidden="true" />
                        {visibleDayBuckets.slice(1).map((day) => (
                          <span
                            key={day.dateKey}
                            className="radar-scrubber-day-tick"
                            style={{ left: `${((day.firstIdx / maxIdx) * 100).toFixed(2)}%` }}
                            aria-hidden="true"
                          />
                        ))}
                        <input
                          ref={rainScrubberInputRef}
                          type="range"
                          min={0}
                          max={maxIdx * 10}
                          step={1}
                          defaultValue={safeFrameIdx * 10}
                          onChange={(e) => {
                            const rawVal = Number(e.target.value);
                            const maxFine = Math.max(1, maxIdx * 10);
                            const finePct = (rawVal / maxFine) * 100;
                            const targetHour = rawVal / 20;
                            const discreteIdx = Math.min(maxIdx, Math.round(rawVal / 10));
                            setWeatherRadarPlaying(false);
                            rainAnimTimeRef.current = targetHour;
                            RADAR_SESSION_STATE.rainAnimTime = targetHour;
                            if (rainRenderFnRef.current) rainRenderFnRef.current(targetHour);
                            if (rainScrubberWrapRef.current) {
                              rainScrubberWrapRef.current.style.setProperty('--scrubber-pct', `${finePct.toFixed(2)}%`);
                            }
                            if (discreteIdx !== rainLastDiscreteIdxRef.current) {
                              rainLastDiscreteIdxRef.current = discreteIdx;
                              setWeatherRadarFrameIdx(discreteIdx);
                            }
                          }}
                          className="radar-playback-scrubber"
                          aria-label="Scrub 3-day weather and wind forecast timeline"
                        />
                      </div>

                      <button
                        type="button"
                        className={`radar-speed-btn${weatherRadarSpeed !== 1 ? ' is-boosted' : ''}`}
                        onClick={cycleRadarSpeed}
                        title={`Playback speed: ${weatherRadarSpeed}x (click to cycle 0.5x / 1x / 2x / 4x)`}
                        aria-label={`Playback speed ${weatherRadarSpeed}x`}
                      >
                        {weatherRadarSpeed}x
                      </button>
                    </div>
                  )}

                  {/* Main Unified Control Row: Severity | Hazards | Map Style | Zoom */}
                  <div className="radar-dock-main-row">
                    {/* 1. Severity Scale Segment */}
                    <button
                      type="button"
                      className={`radar-dock-seg${isLegendExpanded ? ' is-open' : ''}${focusedTier !== null ? ' is-accent' : ''}`}
                      onClick={() => {
                        setIsLegendExpanded((prev) => {
                          const next = !prev;
                          if (next) {
                            setIsLayersOpen(false);
                            setIsBasemapMenuOpen(false);
                            setIsRainDateMenuOpen(false);
                          }
                          return next;
                        });
                      }}
                      title="Map Legend & Province Campaign Density Filter"
                      aria-expanded={isLegendExpanded}
                    >
                      <span className="radar-dock-severity-bar" aria-hidden="true">
                        <span style={{ backgroundColor: DOPPLER_TIERS[1].color }} />
                        <span style={{ backgroundColor: DOPPLER_TIERS[2].color }} />
                        <span style={{ backgroundColor: DOPPLER_TIERS[3].color }} />
                        <span style={{ backgroundColor: DOPPLER_TIERS[4].color }} />
                        <span style={{ backgroundColor: DOPPLER_TIERS[5].color }} />
                        <span style={{ backgroundColor: DOPPLER_TIERS[6].color }} />
                      </span>
                      <span className="radar-dock-seg-label">{focusedTier !== null ? `L${focusedTier}` : 'Legend'}</span>
                      <span className="material-symbols-outlined radar-dock-chevron">
                        {isLegendExpanded ? 'expand_more' : 'expand_less'}
                      </span>
                    </button>

                    <span className="radar-dock-sep" aria-hidden="true" />

                    {/* 2. Live Hazards Segment */}
                    <button
                      type="button"
                      className={`radar-dock-seg${isLayersOpen ? ' is-open' : ''}${activeHazardCount > 0 ? ' is-accent' : ''}`}
                      onMouseEnter={() => {
                        if (!lowBandwidthMode) prefetchRadarWeatherGrids();
                      }}
                      onClick={() => {
                        setIsLayersOpen((prev) => {
                          const next = !prev;
                          if (next) {
                            setIsLegendExpanded(false);
                            setIsBasemapMenuOpen(false);
                            setIsRainDateMenuOpen(false);
                          }
                          return next;
                        });
                      }}
                      title="Live Hazard Overlays"
                      aria-expanded={isLayersOpen}
                    >
                      <span className="material-symbols-outlined radar-dock-ico">thunderstorm</span>
                      <span className="radar-dock-seg-label">Hazards</span>
                      {activeHazardCount > 0 && (
                        <span className="radar-layers-hazard-badge">{activeHazardCount}</span>
                      )}
                      <span className="material-symbols-outlined radar-dock-chevron">
                        {isLayersOpen ? 'expand_more' : 'expand_less'}
                      </span>
                    </button>

                    <span className="radar-dock-sep" aria-hidden="true" />

                    {/* 3. Map Style Segment */}
                    <button
                      type="button"
                      className={`radar-dock-seg${isBasemapMenuOpen ? ' is-open' : ''}`}
                      onClick={() => {
                        setIsBasemapMenuOpen((prev) => {
                          const next = !prev;
                          if (next) {
                            setIsLegendExpanded(false);
                            setIsLayersOpen(false);
                            setIsRainDateMenuOpen(false);
                          }
                          return next;
                        });
                      }}
                      title="Switch Map Style"
                      aria-expanded={isBasemapMenuOpen}
                    >
                      <span className="material-symbols-outlined radar-dock-ico">{activeBasemap.icon}</span>
                      <span className="radar-dock-seg-label">{activeBasemap.label}</span>
                      <span className="material-symbols-outlined radar-dock-chevron">
                        {isBasemapMenuOpen ? 'expand_more' : 'expand_less'}
                      </span>
                    </button>

                    <span className="radar-dock-sep radar-dock-zoom-sep" aria-hidden="true" />

                    {/* 4. Integrated Zoom Controls */}
                    <div className="radar-dock-zoom-group" role="group" aria-label="Map zoom controls">
                      <button
                        type="button"
                        className="radar-dock-zoom-btn"
                        onClick={() => mapRef.current?.zoomOut()}
                        disabled={currentZoomLevel <= 5}
                        title="Zoom Out"
                        aria-label="Zoom out"
                      >
                        <span className="material-symbols-outlined">remove</span>
                      </button>
                      <button
                        type="button"
                        className="radar-dock-zoom-btn"
                        onClick={() => mapRef.current?.zoomIn()}
                        disabled={currentZoomLevel >= 18}
                        title="Zoom In"
                        aria-label="Zoom in"
                      >
                        <span className="material-symbols-outlined">add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── Hotspot Dossier HUD Drawer (Automatically hides when individual Beacon Dossier is open to prevent overlap) ── */}
          {activeDossierCluster && isDossierOpen && !selectedBeaconCampaign && (
            <div className="radar-dossier-panel">
              <div className="dossier-panel-header">
                <div className="dossier-header-text">
                  <div
                    className={`dossier-tier-pill ${activeDossierCluster.tier?.badgeClass || ''}`}
                    style={{
                      borderColor: activeDossierCluster.tier?.color || 'var(--accent)',
                      color: activeDossierCluster.tier?.color || 'var(--accent)'
                    }}
                  >
                    <span>{activeDossierCluster.tier?.label || activeDossierCluster.tier?.rainDesc || 'Relief Operations'}</span>
                  </div>
                  <h3 className="dossier-location-title">{activeDossierCluster.name}</h3>
                  <div className="dossier-region-label">{activeDossierCluster.regionName}</div>
                  <div className="dossier-gps-tag">
                    <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>location_on</span>
                    <span>{activeDossierCluster.lat?.toFixed(4)}° N, {activeDossierCluster.lng?.toFixed(4)}° E</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="dossier-dismiss-btn"
                  onClick={() => setIsDossierOpen(false)}
                  title="Close Panel"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
                </button>
              </div>

              {/* Accurate Real PHP Metrics */}
              <div className="dossier-metrics-strip">
                <div className="dossier-metric-cell">
                  <span className="dossier-num text-accent">{activeDossierCluster.campaigns.length}</span>
                  <span className="dossier-tag-label">Active Campaigns</span>
                </div>
                <div className="dossier-metric-cell">
                  <span className="dossier-num">
                    ₱{Number(activeDossierCluster.totalRaisedPhp ?? Math.round((activeDossierCluster.totalRaised ?? 0) * FALLBACK_ETH_TO_PHP)).toLocaleString('en-US')}
                  </span>
                  <span className="dossier-tag-label">Funds Raised</span>
                </div>
                <div className="dossier-metric-cell">
                  <span className="dossier-num">
                    ₱{Number(activeDossierCluster.totalTargetPhp ?? Math.round((activeDossierCluster.totalTarget ?? 0) * FALLBACK_ETH_TO_PHP)).toLocaleString('en-US')}
                  </span>
                  <span className="dossier-tag-label">Target Goal</span>
                </div>
              </div>

              {/* Campaign Cards in this province */}
              <div className="dossier-campaigns-body">
                <div className="dossier-subheading">
                  <span>Active Campaigns ({activeDossierCluster.campaigns.length})</span>
                </div>

                <div className="dossier-campaigns-scroll">
                  {activeDossierCluster.campaigns.map((c) => {
                    const { raisedPhp: cRaisedPhp, targetPhp: cTargetPhp, pct: cPctNum } = getCampaignPhpAmounts(c);
                    const pct = cPctNum.toFixed(1).replace(/\.0$/, '');

                    const campPhotos = c.disasterImages || (typeof c.disaster_images_json === 'string' ? (() => {
                      try { return JSON.parse(c.disaster_images_json || '[]'); } catch (_) { return []; }
                    })() : c.disaster_images_json) || [];

                    return (
                      <div key={c.id} className="dossier-card">
                        <div className="dossier-card-tags">
                          <span className="dossier-badge cat">{c.category || 'RELIEF'}</span>
                          <span className={`dossier-badge urgency ${c.urgency?.toLowerCase() || 'high'}`}>
                            {c.urgency || 'HIGH'}
                          </span>
                          <span className="dossier-badge org">{c.orgName || 'Accredited NGO'}</span>
                          {c.isSimulated && (
                            <span className="dossier-simulated-tag">SIMULATED PREVIEW</span>
                          )}
                        </div>

                        {campPhotos.length > 0 && (
                          <div
                            className="dossier-card-thumb-wrap"
                            onClick={(e) => {
                              e.stopPropagation();
                              openLightbox(campPhotos, 0);
                            }}
                            title="Click to view disaster aftermath field photo"
                          >
                            <img src={campPhotos[0]} alt="Disaster aftermath evidence" className="dossier-card-thumb" />
                            <span className="dossier-card-thumb-count">
                              <span className="material-symbols-outlined" style={{ fontSize: '11px' }}>photo_camera</span>
                              {campPhotos.length} {campPhotos.length === 1 ? 'Field Photo' : 'Field Photos'}
                            </span>
                          </div>
                        )}

                        <h4 className="dossier-camp-title">{c.title}</h4>
                        <p className="dossier-camp-desc">{c.description?.slice(0, 115)}...</p>

                        <div className="dossier-funding-progress">
                          <div className="dossier-progress-track">
                            <div className="dossier-progress-bar" style={{ width: `${Math.min(100, cPctNum)}%` }}></div>
                          </div>
                          <div className="dossier-progress-labels">
                            <span>₱{Number(cRaisedPhp).toLocaleString('en-US')} raised ({pct}%)</span>
                            <span>Goal: ₱{Number(cTargetPhp).toLocaleString('en-US')}</span>
                          </div>
                        </div>

                        <div className="dossier-action-row">
                          <button
                            type="button"
                            className={`dossier-cta-btn ${c.isSimulated ? 'simulated-btn' : ''}`}
                            onClick={() => {
                              if (c.isSimulated) return;
                              if (onSelectCampaign) {
                                onSelectCampaign(c);
                              } else {
                                const el = document.getElementById(`campaign-${c.id}`) || document.getElementById('campaigns');
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                              }
                            }}
                          >
                            <span>{c.isSimulated ? 'Simulated Preview' : 'Support Campaign'}</span>
                            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                              {c.isSimulated ? 'visibility' : 'arrow_forward'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* ── Expanded Tactical Beacon Dossier Card (Left-Aligned Beacon Focus Experience) ── */}
          {selectedBeaconCampaign && (() => {
            const rawCamp = selectedBeaconCampaign;
            const campId = String(rawCamp.id || rawCamp.title);
            // Ensure we always read the latest synced data from activeCampaigns if available
            const camp = activeCampaigns.find(c => String(c.id || c.title) === campId) || rawCamp;
            const catMeta = getCampaignCategoryMeta(camp);
            const subLocation = resolveCampaignSubLocation(camp, focusedProvince);
            const provCamps = focusedProvince ? getProvinceCampaigns(focusedProvince, activeCampaigns) : [];
            const currentIndex = provCamps.findIndex(c => String(c.id || c.title) === campId);
            const currentNum = currentIndex >= 0 ? currentIndex + 1 : 1;
            const totalCount = provCamps.length || 1;

            const { raisedPhp, targetPhp, pct: pctNum } = getCampaignPhpAmounts(camp);
            const raised = parseFloat(camp.currentAmount || camp.raised_eth || 0) || 0;
            const pct = pctNum.toFixed(1).replace(/\.0$/, '');
            const pctInt = Math.min(100, Math.round(pctNum));

            // Coordinates
            const coords = selectedBeaconCoords || (pinCoordsByCampIdRef.current ? pinCoordsByCampIdRef.current.get(campId) : null) || resolveCampaignCoords(camp);
            const latStr = coords && coords[0] ? coords[0].toFixed(4) : '10.1335';
            const lngStr = coords && coords[1] ? coords[1].toFixed(4) : '124.8736';

            const orgName = camp.orgName || camp.org_name || camp.organizationName || camp.beneficiary || 'Verified NGO';
            const urgencyLabel = (camp.urgency || 'HIGH PRIORITY').toUpperCase();

            // Real verified donations received from database multi-rail breakdown
            const realDonations = camp.donationCount
              ?? camp.railBreakdown?.totalDonations
              ?? (((camp.railBreakdown?.eth?.count || 0) + (camp.railBreakdown?.gcash?.count || 0) + (camp.railBreakdown?.maya?.count || 0) + (camp.railBreakdown?.bank?.count || 0)) || null)
              ?? camp.totalBackers
              ?? (raised > 0 ? 1 : 0);
            const donationsCount = typeof realDonations === 'number' ? realDonations : (parseInt(realDonations, 10) || 0);

            // Real verified or funding-adjusted beneficiaries from database record
            const rawBeneficiariesText = camp.beneficiariesImpact
              || camp.beneficiaries_impact
              || camp.beneficiaries
              || 'Displaced Families in Impact Zone';
            const isCampClosed = camp.isActive === false || camp.isAcceptingDonations === false;
            const beaconImpact = computeBeneficiaryImpact({
              rawText: rawBeneficiariesText,
              currentPhp: raisedPhp,
              targetPhp,
              verifiedReached: camp.beneficiariesReached || 0,
              isClosed: isCampClosed
            });
            const beneficiaries = beaconImpact.compactLabel;

            const descText = camp.description || 'Emergency disaster response, relief distribution, and rehabilitation operation.';
            const isLongOverview = descText.length > 130;

            const provClean = focusedProvince || '';
            const displayLocation = subLocation && !subLocation.toLowerCase().includes(provClean.toLowerCase())
              ? `${subLocation}, ${provClean}`
              : (subLocation || camp.locationRegion || provClean || 'Philippines');

            const rawPhotos = camp.disasterImages || camp.disaster_images_json || camp.disasterImagesJson;
            let disasterPhotos = [];
            if (Array.isArray(rawPhotos)) {
              disasterPhotos = rawPhotos;
            } else if (typeof rawPhotos === 'string') {
              try {
                const p = JSON.parse(rawPhotos);
                if (Array.isArray(p)) disasterPhotos = p;
              } catch (_) {}
            }

            return (
              <div
                className="radar-beacon-dossier-card"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                {/* ── Minimalist Topbar ── */}
                <div className="beacon-dossier-topbar">
                  <div className="beacon-topbar-left">
                    <span
                      className="beacon-cat-pill"
                      style={{
                        backgroundColor: `${catMeta.color}18`,
                        borderColor: `${catMeta.color}35`,
                        color: catMeta.color
                      }}
                    >
                      <span className="material-symbols-outlined beacon-cat-icon">{catMeta.icon}</span>
                      <span>{catMeta.shortLabel}</span>
                    </span>
                    <span className="beacon-status-chip">
                      <span className="beacon-status-pulse"></span>
                      <span>Active</span>
                    </span>
                  </div>

                  <div className="beacon-topbar-right">
                    {totalCount > 1 && (
                      <div className="beacon-stepper-control">
                        <button
                          type="button"
                          className="beacon-stepper-btn"
                          onClick={() => handleStepBeacon(-1)}
                          title="Previous Campaign in this Province"
                          aria-label="Previous Campaign"
                        >
                          <span className="material-symbols-outlined">chevron_left</span>
                        </button>
                        <span className="beacon-stepper-text">
                          {currentNum} of {totalCount}
                        </span>
                        <button
                          type="button"
                          className="beacon-stepper-btn"
                          onClick={() => handleStepBeacon(1)}
                          title="Next Campaign in this Province"
                          aria-label="Next Campaign"
                        >
                          <span className="material-symbols-outlined">chevron_right</span>
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      className="beacon-dossier-close-btn"
                      onClick={handleCloseBeaconFocus}
                      title="Return to Province View (Esc)"
                      aria-label="Close Beacon Focus"
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>
                </div>

                {/* ── Spacious Card Content ── */}
                <div className="beacon-dossier-body">
                  {/* Title & Metadata */}
                  <div className="beacon-header-block">
                    <h2 className="beacon-dossier-title">{camp.title}</h2>
                    <div className="beacon-meta-subtitle">
                      <span className="material-symbols-outlined beacon-loc-icon">location_on</span>
                      <span>{displayLocation}</span>
                    </div>
                  </div>

                  {/* Clean Funding & Progress Section (Unboxed) */}
                  <div className="beacon-funding-section">
                    <div className="beacon-funding-row">
                      <div className="beacon-funding-amounts">
                        <div className="beacon-amounts-primary">
                          <span className="beacon-raised-num">₱{Number(raisedPhp).toLocaleString('en-US')}</span>
                        </div>
                        <span className="beacon-goal-label">
                          Goal: ₱{Number(targetPhp).toLocaleString('en-US')}
                        </span>
                      </div>
                      <span
                        className="beacon-pct-tag"
                        style={{
                          backgroundColor: `${catMeta.color}18`,
                          color: catMeta.color,
                          borderColor: `${catMeta.color}35`
                        }}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div className="beacon-progress-track">
                      <div
                        className="beacon-progress-fill"
                        style={{
                          width: `${pctInt}%`,
                          background: 'linear-gradient(90deg, #0d9488 0%, #10b981 100%)'
                        }}
                      />
                    </div>

                    <div className="beacon-quick-stats">
                      <span className="beacon-stat-item">
                        <span className="material-symbols-outlined">volunteer_activism</span>
                        {donationsCount} {donationsCount === 1 ? 'donation' : 'donations'}
                      </span>
                      <span className="beacon-stat-sep">·</span>
                      <span className="beacon-stat-item">
                        <span className="material-symbols-outlined">family_restroom</span>
                        {beneficiaries}
                      </span>
                      <span className="beacon-stat-sep">·</span>
                      <span className="beacon-stat-item verified">
                        <span className="material-symbols-outlined">verified_user</span>
                        {orgName}
                      </span>
                    </div>
                  </div>

                  {/* Mission Narrative / Bio (Clean Prose) */}
                  <div className="beacon-overview-section">
                    <p className={`beacon-narrative-text ${isOverviewExpanded ? 'is-expanded' : 'is-clamped'}`}>
                      {descText}
                    </p>
                    {isLongOverview && (
                      <button
                        type="button"
                        className="beacon-overview-toggle-link"
                        onClick={() => setIsOverviewExpanded(prev => !prev)}
                      >
                        <span>{isOverviewExpanded ? 'Show less' : 'Show more...'}</span>
                        <span className="material-symbols-outlined">
                          {isOverviewExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* ── Disaster Impact & Aftermath Evidence Photos (Placed below bio) ── */}
                  {disasterPhotos.length > 0 && (
                    <div className="beacon-aftermath-gallery">
                      <div className="beacon-aftermath-header">
                        <span className="beacon-aftermath-title">
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>photo_camera</span>
                          DISASTER IMPACT EVIDENCE
                        </span>
                        {disasterPhotos.length > 1 && (
                          <span className="beacon-aftermath-counter">
                            Photo {(activeDossierPhotoIdx || 0) + 1} of {disasterPhotos.length}
                          </span>
                        )}
                      </div>

                      <div
                        className="beacon-aftermath-hero-wrap"
                        onClick={() => openLightbox(disasterPhotos, activeDossierPhotoIdx || 0)}
                        title="Click to view full photo evidence in full-screen lightbox"
                      >
                        <img
                          src={disasterPhotos[activeDossierPhotoIdx || 0] || disasterPhotos[0]}
                          alt="Disaster aftermath evidence"
                          className="beacon-aftermath-hero-img"
                        />
                        <div className="beacon-aftermath-hero-overlay">
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>zoom_in</span>
                          <span>Click to Enlarge</span>
                        </div>
                      </div>

                      {disasterPhotos.length > 1 && (() => {
                        const maxVisible = 6;
                        const hasOverflow = disasterPhotos.length > maxVisible;
                        const visiblePhotos = hasOverflow ? disasterPhotos.slice(0, maxVisible) : disasterPhotos;
                        const overflowCount = disasterPhotos.length - (maxVisible - 1);

                        return (
                          <div className="beacon-aftermath-thumbnails">
                            {visiblePhotos.map((photoUrl, pIdx) => {
                              const isOverflow = hasOverflow && pIdx === (maxVisible - 1);
                              const isActive = (activeDossierPhotoIdx || 0) === pIdx;

                              return (
                                <button
                                  key={pIdx}
                                  type="button"
                                  className={`beacon-aftermath-thumb-btn ${isActive ? 'is-active' : ''} ${isOverflow ? 'is-overflow' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveDossierPhotoIdx(pIdx);
                                    if (isOverflow) {
                                      openLightbox(disasterPhotos, pIdx);
                                    }
                                  }}
                                  title={isOverflow ? `+${overflowCount} more photo${overflowCount > 1 ? 's' : ''} (Click to view full gallery)` : `View photo ${pIdx + 1}`}
                                >
                                  <img src={photoUrl} alt={`Thumbnail ${pIdx + 1}`} />
                                  {isOverflow && (
                                    <div className="beacon-thumb-overflow-overlay">
                                      <span>+{overflowCount}</span>
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* ── Sleek Action Footer ── */}
                <div className="beacon-dossier-footer">
                  <button
                    type="button"
                    className="beacon-action-secondary"
                    onClick={handleCloseBeaconFocus}
                    title="Return to Province View"
                  >
                    <span className="material-symbols-outlined">arrow_back</span>
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    className={`beacon-action-primary ${camp.isSimulated ? 'is-simulated' : ''}`}
                    onClick={() => {
                      if (camp.isSimulated) return;
                      if (onSelectCampaign) {
                        onSelectCampaign(camp);
                      } else {
                        const el = document.getElementById(`campaign-${camp.id}`) || document.getElementById('campaigns');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    title={camp.isSimulated ? 'Simulated Campaign Preview' : 'Donate and Support this Campaign'}
                  >
                    <span className="material-symbols-outlined">
                      {camp.isSimulated ? 'visibility' : 'volunteer_activism'}
                    </span>
                    <span>{camp.isSimulated ? 'Simulated Preview' : 'Support Mission'}</span>
                  </button>
                </div>
              </div>
            );
          })()}

        </div>

      </div>

      {/* ── Disaster Aftermath Lightbox Modal (Root Document Body Portal) ── */}
      {typeof document !== 'undefined' && activeLightboxIdx !== null && lightboxPhotos.length > 0 && lightboxPhotos[activeLightboxIdx] && createPortal(
        <div
          className="disaster-lightbox-backdrop"
          onClick={() => setActiveLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="disaster-lightbox-content" onClick={(e) => e.stopPropagation()}>
            {/* Top Bar: Counter & Close */}
            <div className="disaster-lightbox-top-bar">
              <div className="disaster-lightbox-pill">
                <span className="material-symbols-outlined" style={{ fontSize: '15px', color: '#10b981' }}>photo_library</span>
                <span>Photo {activeLightboxIdx + 1} of {lightboxPhotos.length}</span>
              </div>
              <button
                type="button"
                className="disaster-lightbox-close"
                onClick={() => setActiveLightboxIdx(null)}
                title="Close Preview (Esc)"
                aria-label="Close Preview"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Middle Main Row: Prev Button + Big Image + Next Button */}
            <div className="disaster-lightbox-stage">
              {lightboxPhotos.length > 1 && (
                <button
                  type="button"
                  className="disaster-lightbox-nav-btn prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveLightboxIdx(prev => (prev > 0 ? prev - 1 : (lightboxPhotos.length - 1)));
                  }}
                  title="Previous Photo (Left Arrow)"
                  aria-label="Previous Photo"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
              )}

              <div className="disaster-lightbox-img-frame">
                <img
                  src={lightboxPhotos[activeLightboxIdx]}
                  alt={`Disaster Aftermath Evidence #${activeLightboxIdx + 1}`}
                  className="disaster-lightbox-img"
                />
              </div>

              {lightboxPhotos.length > 1 && (
                <button
                  type="button"
                  className="disaster-lightbox-nav-btn next"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveLightboxIdx(prev => (prev < lightboxPhotos.length - 1 ? prev + 1 : 0));
                  }}
                  title="Next Photo (Right Arrow)"
                  aria-label="Next Photo"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              )}
            </div>

            {/* Bottom Caption */}
            <div className="disaster-lightbox-caption">
              <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#10b981' }}>verified</span>
              <span>Disaster Impact & Aftermath Evidence • Ground Photographic Verification</span>
            </div>

            {/* Bottom Carousel / Thumbnails Strip */}
            {lightboxPhotos.length > 1 && (
              <div className="disaster-lightbox-thumbs-strip" onClick={(e) => e.stopPropagation()}>
                {lightboxPhotos.map((thumbUrl, tIdx) => (
                  <button
                    key={tIdx}
                    type="button"
                    className={`disaster-lightbox-strip-thumb ${tIdx === activeLightboxIdx ? 'is-active' : ''}`}
                    onClick={() => setActiveLightboxIdx(tIdx)}
                    title={`Switch to photo ${tIdx + 1}`}
                  >
                    <img src={thumbUrl} alt={`Thumbnail ${tIdx + 1}`} />
                    <span className="disaster-lightbox-thumb-num">{tIdx + 1}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

class RadarErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.warn('DisasterRadarHeatmap ErrorBoundary caught an issue:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '24px',
          background: 'var(--bg-card, #0a0a0a)',
          border: '1px solid var(--border, #262626)',
          borderRadius: '14px',
          color: 'var(--text-primary, #ffffff)',
          textAlign: 'center'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '36px', color: 'var(--warning, #f59e0b)' }}>warning</span>
          <h3 style={{ margin: '8px 0', fontSize: '1.1rem' }}>Relief Radar Initializing...</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted, #737373)', marginBottom: '14px' }}>
            Updating geospatial telemetry feeds. Click below to reconnect.
          </p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => this.setState({ hasError: false })}
          >
            Refresh Radar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function DisasterRadarHeatmap(props) {
  return (
    <RadarErrorBoundary>
      <DisasterRadarHeatmapInner {...props} />
    </RadarErrorBoundary>
  );
}
