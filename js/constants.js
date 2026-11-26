// ============================================
// CONSTANTS MODULE
// ============================================
// Purpose: Material pricing database for estimation calculator
// Contents: Plywood+Laminate rates, Hardware add-ons, Accessories pricing
// Dependencies: None (loads before estimates.js)
// ============================================

/**
 * COMBINATION_RATES: Plywood + Laminate pricing per sq.ft
 * Structure: { 'Plywood Type': { 'Laminate Type': rate } }
 * Used by: Estimation calculator for material cost calculation
 * Unit: Rupees per square foot (₹/sq.ft)
 */
const COMBINATION_RATES = {
  'MR Grade': {
    'Matte Finish': 1000,
    'Gloss Finish': 1000
  },
  'HDHMR': {
    'Matte Finish': 1150,
    'Gloss Finish': 1150,
    'Textured Laminate': 1250,
    'High Gloss': 1250,
    'Acrylic': 1350,
    'Veneer Finish': 1350
  },
  'BWR Grade': {
    'Matte Finish': 1100,
    'Gloss Finish': 1100,
    'Textured Laminate': 1200,
    'High Gloss': 1200,
    'Acrylic': 1300,
    'Veneer Finish': 1300
  },
  'BWP Grade': {
    'Matte Finish': 1200,
    'Gloss Finish': 1200,
    'Textured Laminate': 1300,
    'High Gloss': 1300,
    'Acrylic': 1400,
    'Veneer Finish': 1400
  },
  'Marine Grade': {
    'Matte Finish': 1300,
    'Gloss Finish': 1300,
    'Textured Laminate': 1400,
    'High Gloss': 1400,
    'Acrylic': 1500,
    'Veneer Finish': 1500
  },
  'WPC': {
    'Matte Finish': 1450,
    'Gloss Finish': 1450,
    'Textured Laminate': 1550,
    'High Gloss': 1550,
    'Acrylic': 1650,
    'Veneer Finish': 1650
  }
};

/**
 * HARDWARE_RATES: Hardware add-on pricing per sq.ft
 * Added to combination rate for final material cost
 * Unit: Rupees per square foot (₹/sq.ft)
 */
const HARDWARE_RATES = {
  'Basic': 30,
  'Economy': 30,
  'Standard': 70,
  'Premium': 110,
  'Luxury': 150
};

/**
 * ACCESSORIES_RATES: Fixed pricing for internal accessories
 * Added as flat amount to total product cost
 * Unit: Rupees (₹)
 */
const ACCESSORIES_RATES = {
  'None': 0,
  'Basic (Rod + Shelves)': 3000,
  'Premium (Tandem + Organizer)': 8000
};

console.log('✓ constants.js loaded');
