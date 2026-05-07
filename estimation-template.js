// ============================================================
// INTERIORCREW - ADVANCED ESTIMATION TEMPLATE GENERATOR
// ============================================================
// This module generates professional Excel estimation templates
// for interior design projects with auto-calculating formulas
// ============================================================

/**
 * Generates an advanced modular interior estimation Excel template
 * Features:
 * - Multiple product types (Wardrobe, Kitchen, TV Unit, etc.)
 * - Auto-calculating formulas for area and costs
 * - Material summary with quantities
 * - Dropdown data in Master Data sheet
 * - Professional formatting and instructions
 */
function generateAdvancedEstimationTemplate() {
  try {
    // Check if XLSX library is available
    if (typeof XLSX === 'undefined') {
      alert('❌ Error: Excel library not loaded. Please refresh the page and try again.');
      return;
    }

    const wb = XLSX.utils.book_new();
    
    // ===== SHEET 1: Estimation Sheet =====
    const estimationData = [
      ['INTERIORCREW - ADVANCED ESTIMATION TEMPLATE', '', '', '', '', '', '', '', '', '', '', ''],
      ['Project Name:', '', '', '', '', 'Date:', new Date().toLocaleDateString(), '', '', '', '', ''],
      ['Customer Name:', '', '', '', '', 'Contact:', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['PRODUCT ESTIMATION', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['Sr.', 'Product Type', 'Room Name', 'Width (ft)', 'Height (ft)', 'Depth (ft)', 'Plywood Type', 'Laminate Type', 'Hardware Category', 'Internal Accessories', 'Area (Sq.ft)', 'Material Cost'],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      // Row 8 (index 7) - Sample row with formulas
      [1, 'Wardrobe', 'Master Bedroom', 8, 8, 2, 'BWR Grade', 'Matte Finish', 'Standard', 'Basic (Hanging Rod + Shelves)', '=D9*E9', '=K9*450'],
      [2, '', '', '', '', '', '', '', '', '', '', ''],
      [3, '', '', '', '', '', '', '', '', '', '', ''],
      [4, '', '', '', '', '', '', '', '', '', '', ''],
      [5, '', '', '', '', '', '', '', '', '', '', ''],
      [6, '', '', '', '', '', '', '', '', '', '', ''],
      [7, '', '', '', '', '', '', '', '', '', '', ''],
      [8, '', '', '', '', '', '', '', '', '', '', ''],
      [9, '', '', '', '', '', '', '', '', '', '', ''],
      [10, '', '', '', '', '', '', '', '', '', '', ''],
      [11, '', '', '', '', '', '', '', '', '', '', ''],
      [12, '', '', '', '', '', '', '', '', '', '', ''],
      [13, '', '', '', '', '', '', '', '', '', '', ''],
      [14, '', '', '', '', '', '', '', '', '', '', ''],
      [15, '', '', '', '', '', '', '', '', '', '', ''],
      [16, '', '', '', '', '', '', '', '', '', '', ''],
      [17, '', '', '', '', '', '', '', '', '', '', ''],
      [18, '', '', '', '', '', '', '', '', '', '', ''],
      [19, '', '', '', '', '', '', '', '', '', '', ''],
      [20, '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', 'TOTAL AREA:', '=SUM(K9:K28)', 'TOTAL COST:', '=SUM(L9:L28)', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['MATERIAL SUMMARY', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['Material Type', 'Total Quantity', 'Unit', 'Rate/Unit', 'Amount', '', '', '', '', '', '', ''],
      ['Plywood (Total)', '=SUMIF(G9:G28,"<>",K9:K28)', 'Sq.ft', 'TBD', '=B35*D35', '', '', '', '', '', '', ''],
      ['Laminate (Total)', '=SUMIF(H9:H28,"<>",K9:K28)', 'Sq.ft', 'TBD', '=B36*D36', '', '', '', '', '', '', ''],
      ['Hardware Sets', '=COUNTA(I9:I28)-COUNTBLANK(I9:I28)', 'Sets', 'TBD', '=B37*D37', '', '', '', '', '', '', ''],
      ['Internal Accessories', '=COUNTIF(J9:J28,"Basic*")+COUNTIF(J9:J28,"Premium*")', 'Sets', 'TBD', '=B38*D38', '', '', '', '', '', '', ''],
      ['Labor Charges', '=SUM(K9:K28)*150', 'Sq.ft', '', '=B39', '', '', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', '', '', 'GRAND TOTAL:', '=SUM(E35:E39)', '', '', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['NOTES:', '', '', '', '', '', '', '', '', '', '', ''],
      ['1. Area calculation: Width × Height', '', '', '', '', '', '', '', '', '', '', ''],
      ['2. Material cost is calculated as Area × Rate per Sq.ft', '', '', '', '', '', '', '', '', '', '', ''],
      ['3. Update rates in Material Summary section', '', '', '', '', '', '', '', '', '', '', ''],
      ['4. Use Master Data sheet for reference rates', '', '', '', '', '', '', '', '', '', '', ''],
      ['5. Labor charges calculated at ₹150 per Sq.ft (adjustable)', '', '', '', '', '', '', '', '', '', '', ''],
      ['6. Add 10% wastage margin for plywood and laminate', '', '', '', '', '', '', '', '', '', '', '']
    ];
    
    const wsEstimation = XLSX.utils.aoa_to_sheet(estimationData);
    
    // Set column widths
    wsEstimation['!cols'] = [
      {wch: 5},  // Sr
      {wch: 20}, // Product
      {wch: 18}, // Room
      {wch: 12}, // Width
      {wch: 12}, // Height
      {wch: 12}, // Depth
      {wch: 15}, // Plywood
      {wch: 15}, // Laminate
      {wch: 18}, // Hardware
      {wch: 30}, // Accessories
      {wch: 12}, // Area
      {wch: 15}  // Cost
    ];
    
    XLSX.utils.book_append_sheet(wb, wsEstimation, 'Estimation');
    
    // ===== SHEET 2: Master Data (Dropdowns Reference) =====
    const masterData = [
      ['MASTER DATA - DO NOT DELETE THIS SHEET', '', '', '', '', ''],
      ['This sheet contains reference data for dropdowns and calculations', '', '', '', '', ''],
      ['', '', '', '', '', ''],
      ['Product Types', 'Plywood Types', 'Laminate Types', 'Hardware Categories', 'Internal Accessories', 'Units'],
      ['Wardrobe', 'MR Grade', 'Matte Finish', 'Economy', 'None', 'Sq.ft'],
      ['Modular Kitchen', 'BWR Grade', 'Gloss Finish', 'Standard', 'Basic (Hanging Rod + Shelves)', 'Sets'],
      ['TV Unit', 'Marine Grade', 'Acrylic', 'Premium', 'Premium (Tandem + Organizer + Soft Close)', 'Pcs'],
      ['Bedroom Package', 'HDHMR', 'Veneer Finish', '', '', 'Running ft'],
      ['Crockery Unit', '', 'High Gloss', '', '', 'Linear ft'],
      ['Study Table', '', 'Textured Laminate', '', '', ''],
      ['Shoe Rack', '', '', '', '', ''],
      ['Bathroom Vanity', '', '', '', '', ''],
      ['Pooja Unit', '', '', '', '', ''],
      ['False Ceiling', '', '', '', '', ''],
      ['Storage Unit', '', '', '', '', ''],
      ['Dressing Table', '', '', '', '', ''],
      ['', '', '', '', '', ''],
      ['MATERIAL CALCULATION FACTORS', '', '', '', '', ''],
      ['(Area multipliers for accurate material estimation)', '', '', '', '', ''],
      ['', '', '', '', '', ''],
      ['Product Type', 'Plywood Factor', 'Laminate Factor', 'Hardware Factor', 'Notes', ''],
      ['Wardrobe', '1.0', '1.2', '1', 'Standard calculation', ''],
      ['Modular Kitchen', '1.1', '1.3', '2', 'Extra for cabinets', ''],
      ['TV Unit', '0.8', '1.0', '1', 'Smaller unit', ''],
      ['Bedroom Package', '1.5', '1.5', '3', 'Multiple items', ''],
      ['Crockery Unit', '0.9', '1.1', '2', 'Glass shelves add-on', ''],
      ['Study Table', '0.6', '0.8', '1', 'Compact design', ''],
      ['', '', '', '', '', ''],
      ['STANDARD RATES (₹ per unit)', '', '', '', '', ''],
      ['Update these rates based on current market prices', '', '', '', '', ''],
      ['', '', '', '', '', ''],
      ['Material/Service', 'Rate', 'Unit', 'Quality', 'Brand Reference', ''],
      ['Plywood - MR Grade', '85', 'per Sq.ft', 'Medium', 'Century/Greenply', ''],
      ['Plywood - BWR Grade', '95', 'per Sq.ft', 'Good', 'Century/Greenply', ''],
      ['Plywood - Marine Grade', '120', 'per Sq.ft', 'Premium', 'Century/Greenply', ''],
      ['Plywood - HDHMR', '110', 'per Sq.ft', 'High Density', 'Century/Greenply', ''],
      ['Laminate - Matte', '180', 'per Sq.ft', 'Standard', 'Merino/Greenlam', ''],
      ['Laminate - Gloss', '220', 'per Sq.ft', 'High Gloss', 'Merino/Greenlam', ''],
      ['Laminate - Acrylic', '280', 'per Sq.ft', 'Premium', 'Merino/Greenlam', ''],
      ['Laminate - Veneer', '350', 'per Sq.ft', 'Luxury', 'Natural Wood', ''],
      ['Hardware - Economy', '1500', 'per Set', 'Basic', 'Local brands', ''],
      ['Hardware - Standard', '2500', 'per Set', 'Quality', 'Ebco/Hafele', ''],
      ['Hardware - Premium', '4500', 'per Set', 'Luxury', 'Blum/Hettich', ''],
      ['Accessories - Basic', '3000', 'per Set', 'Standard', 'Rod + Shelves', ''],
      ['Accessories - Premium', '8000', 'per Set', 'Advanced', 'Tandem + Soft Close', ''],
      ['Labor - Carpenter', '150', 'per Sq.ft', 'Skilled', 'Installation', ''],
      ['Labor - Helper', '75', 'per Sq.ft', 'Assistant', 'Support work', ''],
      ['Finishing - Polish', '50', 'per Sq.ft', 'PU Finish', 'Final touch', ''],
      ['Finishing - Paint', '35', 'per Sq.ft', 'Enamel', 'Color coat', ''],
      ['Transport Charges', '2500', 'per trip', 'Local', 'Within city', ''],
      ['Installation Charges', '5000', 'per unit', 'Complete', 'Full setup', ''],
      ['', '', '', '', '', ''],
      ['WASTAGE FACTORS', '', '', '', '', ''],
      ['Material', 'Wastage %', 'Reason', '', '', ''],
      ['Plywood', '10%', 'Cutting and edge trimming', '', '', ''],
      ['Laminate', '8%', 'Pattern matching and cuts', '', '', ''],
      ['Hardware', '5%', 'Spare/replacement parts', '', '', ''],
      ['Glass', '12%', 'Breakage risk', '', '', ''],
      ['Edge Banding', '15%', 'Multiple applications', '', '', '']
    ];
    
    const wsMaster = XLSX.utils.aoa_to_sheet(masterData);
    wsMaster['!cols'] = [
      {wch: 25},
      {wch: 20},
      {wch: 20},
      {wch: 20},
      {wch: 30},
      {wch: 15}
    ];
    
    XLSX.utils.book_append_sheet(wb, wsMaster, 'Master Data');
    
    // ===== SHEET 3: Calculation Helper =====
    const calcData = [
      ['CALCULATION REFERENCE SHEET', '', '', '', ''],
      ['Understanding the Estimation Formulas', '', '', '', ''],
      ['', '', '', '', ''],
      ['AREA CALCULATION', '', '', '', ''],
      ['Formula: Width × Height = Area in Sq.ft', '', '', '', ''],
      ['Example: 8ft wide × 8ft height = 64 Sq.ft', '', '', '', ''],
      ['', '', '', '', ''],
      ['MATERIAL QUANTITY CALCULATION', '', '', '', ''],
      ['', '', '', '', ''],
      ['1. PLYWOOD REQUIRED:', '', '', '', ''],
      ['   Base Formula: Area × Plywood Factor', '', '', '', ''],
      ['   Wardrobe Example: 64 Sq.ft × 1.0 = 64 Sq.ft', '', '', '', ''],
      ['   Kitchen Example: 64 Sq.ft × 1.1 = 70.4 Sq.ft', '', '', '', ''],
      ['   Add 10% wastage: 64 × 1.10 = 70.4 Sq.ft', '', '', '', ''],
      ['', '', '', '', ''],
      ['2. LAMINATE REQUIRED:', '', '', '', ''],
      ['   Base Formula: Area × Laminate Factor', '', '', '', ''],
      ['   Wardrobe: 64 Sq.ft × 1.2 = 76.8 Sq.ft', '', '', '', ''],
      ['   (Laminate covers more area than plywood)', '', '', '', ''],
      ['   Add 8% wastage: 76.8 × 1.08 = 82.9 Sq.ft', '', '', '', ''],
      ['', '', '', '', ''],
      ['3. HARDWARE CALCULATION:', '', '', '', ''],
      ['   Depends on number of shutters/drawers', '', '', '', ''],
      ['   Wardrobe (2 doors): 1 set of hinges', '', '', '', ''],
      ['   Kitchen (10 shutters): 2-3 hardware sets', '', '', '', ''],
      ['   Factor is per unit from Master Data', '', '', '', ''],
      ['', '', '', '', ''],
      ['4. ACCESSORIES:', '', '', '', ''],
      ['   Counted based on selection', '', '', '', ''],
      ['   Basic: Rod + Shelves (₹3000)', '', '', '', ''],
      ['   Premium: Tandem + Organizers (₹8000)', '', '', '', ''],
      ['', '', '', '', ''],
      ['COST CALCULATION BREAKDOWN', '', '', '', ''],
      ['', '', '', '', ''],
      ['Component', 'Formula', 'Example (64 Sq.ft)', '', ''],
      ['Plywood Cost', 'Quantity × Rate', '70.4 × ₹95 = ₹6,688', '', ''],
      ['Laminate Cost', 'Quantity × Rate', '82.9 × ₹180 = ₹14,922', '', ''],
      ['Hardware Cost', 'Sets × Rate', '1 × ₹2,500 = ₹2,500', '', ''],
      ['Accessories', 'Sets × Rate', '1 × ₹3,000 = ₹3,000', '', ''],
      ['Labor Cost', 'Area × Labor rate', '64 × ₹150 = ₹9,600', '', ''],
      ['Transport', 'Fixed', '₹2,500', '', ''],
      ['TOTAL', 'Sum of all', '₹39,210', '', ''],
      ['', '', '', '', ''],
      ['PRICING TIERS (Per Sq.ft)', '', '', '', ''],
      ['', '', '', '', ''],
      ['Tier', 'Plywood', 'Laminate', 'Hardware', 'Total/Sq.ft'],
      ['Economy', 'MR Grade', 'Matte', 'Economy', '₹400-500'],
      ['Standard', 'BWR Grade', 'Gloss', 'Standard', '₹500-700'],
      ['Premium', 'Marine', 'Acrylic', 'Standard', '₹700-900'],
      ['Luxury', 'Marine', 'Veneer', 'Premium', '₹1000+'],
      ['', '', '', '', ''],
      ['QUICK ESTIMATION GUIDE', '', '', '', ''],
      ['Product', 'Small Size', 'Medium Size', 'Large Size', 'Avg. Cost'],
      ['Wardrobe', '4×7 ft', '6×8 ft', '8×8 ft', '₹25k-50k'],
      ['Kitchen', '8×7 ft', '10×8 ft', '15×8 ft', '₹80k-150k'],
      ['TV Unit', '5×6 ft', '6×7 ft', '8×7 ft', '₹15k-30k'],
      ['Crockery', '5×7 ft', '6×8 ft', '7×8 ft', '₹20k-40k'],
      ['Study Table', '4×3 ft', '5×3 ft', '6×3 ft', '₹8k-15k'],
      ['', '', '', '', ''],
      ['IMPORTANT NOTES', '', '', '', ''],
      ['• Always measure actual site dimensions', '', '', '', ''],
      ['• Consider ceiling height restrictions', '', '', '', ''],
      ['• Check door/window clearances', '', '', '', ''],
      ['• Add electrical points for kitchen', '', '', '', ''],
      ['• Verify plumbing for bathroom vanity', '', '', '', ''],
      ['• Get customer approval before procurement', '', '', '', ''],
      ['• Keep 15-20% buffer in budget', '', '', '', '']
    ];
    
    const wsCalc = XLSX.utils.aoa_to_sheet(calcData);
    wsCalc['!cols'] = [{wch: 30}, {wch: 25}, {wch: 25}, {wch: 20}, {wch: 15}];
    
    XLSX.utils.book_append_sheet(wb, wsCalc, 'Calculation Helper');
    
    // ===== SHEET 4: Instructions =====
    const instructionsData = [
      ['📋 HOW TO USE THIS ESTIMATION TEMPLATE', '', '', ''],
      ['Complete Step-by-Step Guide', '', '', ''],
      ['', '', '', ''],
      ['STEP 1: PROJECT DETAILS', '', '', ''],
      ['Fill in the following at the top of Estimation sheet:', '', '', ''],
      ['• Project Name: Client name or project identifier', '', '', ''],
      ['• Customer Name: Full name of the customer', '', '', ''],
      ['• Date: Today\'s date (auto-filled)', '', '', ''],
      ['• Contact: Customer\'s phone number', '', '', ''],
      ['', '', '', ''],
      ['STEP 2: ADD PRODUCTS', '', '', ''],
      ['For each product/item:', '', '', ''],
      ['', '', '', ''],
      ['1. Sr. No.: Enter sequential number (1, 2, 3...)', '', '', ''],
      ['', '', '', ''],
      ['2. Product Type: Select from options', '', '', ''],
      ['   • Wardrobe', '', '', ''],
      ['   • Modular Kitchen', '', '', ''],
      ['   • TV Unit', '', '', ''],
      ['   • Bedroom Package', '', '', ''],
      ['   • Crockery Unit', '', '', ''],
      ['   • Study Table', '', '', ''],
      ['   • Shoe Rack', '', '', ''],
      ['   • Bathroom Vanity', '', '', ''],
      ['   • Pooja Unit', '', '', ''],
      ['', '', '', ''],
      ['3. Room Name: Specify location', '', '', ''],
      ['   Examples: Master Bedroom, Living Room, Kids Room', '', '', ''],
      ['', '', '', ''],
      ['4. Dimensions (in feet):', '', '', ''],
      ['   • Width: Side-to-side measurement', '', '', ''],
      ['   • Height: Floor to ceiling or unit height', '', '', ''],
      ['   • Depth: Front to back measurement (standard 1.5-2 ft)', '', '', ''],
      ['', '', '', ''],
      ['5. Plywood Type: Choose quality grade', '', '', ''],
      ['   • MR Grade: Moisture Resistant (₹85/sq.ft)', '', '', ''],
      ['   • BWR Grade: Boiling Water Resistant (₹95/sq.ft)', '', '', ''],
      ['   • Marine Grade: Premium waterproof (₹120/sq.ft)', '', '', ''],
      ['   • HDHMR: High Density (₹110/sq.ft)', '', '', ''],
      ['', '', '', ''],
      ['6. Laminate Type: Choose finish', '', '', ''],
      ['   • Matte Finish: Non-reflective (₹180/sq.ft)', '', '', ''],
      ['   • Gloss Finish: Shiny surface (₹220/sq.ft)', '', '', ''],
      ['   • Acrylic: High-end glossy (₹280/sq.ft)', '', '', ''],
      ['   • Veneer Finish: Natural wood look (₹350/sq.ft)', '', '', ''],
      ['', '', '', ''],
      ['7. Hardware Category: Select quality tier', '', '', ''],
      ['   • Economy: Basic hinges/channels (₹1,500/set)', '', '', ''],
      ['   • Standard: Good quality brands (₹2,500/set)', '', '', ''],
      ['   • Premium: Imported soft-close (₹4,500/set)', '', '', ''],
      ['', '', '', ''],
      ['8. Internal Accessories: Choose add-ons', '', '', ''],
      ['   • None: Just basic shelves', '', '', ''],
      ['   • Basic: Hanging rod + Standard shelves (₹3,000)', '', '', ''],
      ['   • Premium: Tandem + Organizers + Soft-close (₹8,000)', '', '', ''],
      ['', '', '', ''],
      ['9. Area & Cost: AUTO-CALCULATED', '', '', ''],
      ['   • Area = Width × Height', '', '', ''],
      ['   • Material Cost = Area × Rate per sq.ft', '', '', ''],
      ['', '', '', ''],
      ['STEP 3: REVIEW TOTALS', '', '', ''],
      ['At the bottom of product list, check:', '', '', ''],
      ['• Total Area: Sum of all product areas', '', '', ''],
      ['• Total Cost: Sum of all material costs', '', '', ''],
      ['', '', '', ''],
      ['STEP 4: MATERIAL SUMMARY', '', '', ''],
      ['The Material Summary section shows:', '', '', ''],
      ['', '', '', ''],
      ['AUTO-CALCULATED quantities:', '', '', ''],
      ['• Total Plywood (Sq.ft): All plywood required', '', '', ''],
      ['• Total Laminate (Sq.ft): All laminate needed', '', '', ''],
      ['• Hardware Sets: Number of hardware sets', '', '', ''],
      ['• Internal Accessories: Count of accessory sets', '', '', ''],
      ['• Labor Charges: Area × ₹150/sq.ft', '', '', ''],
      ['', '', '', ''],
      ['UPDATE RATES:', '', '', ''],
      ['Enter current market rates in Rate/Unit column', '', '', ''],
      ['Grand Total will calculate automatically', '', '', ''],
      ['', '', '', ''],
      ['STEP 5: CUSTOMIZE RATES', '', '', ''],
      ['Go to "Master Data" sheet:', '', '', ''],
      ['• Browse standard rates for all materials', '', '', ''],
      ['• Update rates based on current market prices', '', '', ''],
      ['• Rates are organized by material type', '', '', ''],
      ['• Includes brand references', '', '', ''],
      ['', '', '', ''],
      ['💡 TIPS & BEST PRACTICES', '', '', ''],
      ['', '', '', ''],
      ['✓ Always measure on-site before finalizing', '', '', ''],
      ['✓ Add 10% buffer for material wastage', '', '', ''],
      ['✓ Consider standard sizes: 8ft height, 6-8ft width', '', '', ''],
      ['✓ Standard depth: Wardrobe 2ft, Kitchen 1.5-2ft', '', '', ''],
      ['✓ Update rates monthly based on market', '', '', ''],
      ['✓ Save different versions for different customers', '', '', ''],
      ['✓ Use copy-paste for multiple similar units', '', '', ''],
      ['✓ Add transport and installation in final quote', '', '', ''],
      ['✓ Keep 15-20% profit margin', '', '', ''],
      ['✓ Get advance payment before material purchase', '', '', ''],
      ['', '', '', ''],
      ['🎯 STANDARD MEASUREMENTS REFERENCE', '', '', ''],
      ['', '', '', ''],
      ['Wardrobe:', '', '', ''],
      ['• Width: 4-8 feet (6ft most common)', '', '', ''],
      ['• Height: 7-8 feet (standard ceiling)', '', '', ''],
      ['• Depth: 2 feet (standard)', '', '', ''],
      ['', '', '', ''],
      ['Modular Kitchen:', '', '', ''],
      ['• Width: Measure actual wall length', '', '', ''],
      ['• Height: 7-8 feet (base + wall cabinets)', '', '', ''],
      ['• Depth: Base 2ft, Wall 1.25ft', '', '', ''],
      ['', '', '', ''],
      ['TV Unit:', '', '', ''],
      ['• Width: 5-8 feet', '', '', ''],
      ['• Height: 6-7 feet', '', '', ''],
      ['• Depth: 1.5 feet', '', '', ''],
      ['', '', '', ''],
      ['📞 SUPPORT & CONTACT', '', '', ''],
      ['For questions or customization:', '', '', ''],
      ['Email: interiorcrewco@gmail.com', '', '', ''],
      ['Phone: +91 8792926571', '', '', ''],
      ['Website: www.interiorcrew.in', '', '', ''],
      ['', '', '', ''],
      ['⚠️ IMPORTANT WARNINGS', '', '', ''],
      ['', '', '', ''],
      ['• DO NOT delete "Master Data" sheet', '', '', ''],
      ['• DO NOT modify formula cells (Area & Cost columns)', '', '', ''],
      ['• ALWAYS keep a backup before major changes', '', '', ''],
      ['• VERIFY all calculations before sending to customer', '', '', ''],
      ['• UPDATE rates regularly for accuracy', '', '', ''],
      ['', '', '', ''],
      ['📌 VERSION CONTROL', '', '', ''],
      ['Template Version: 1.0', '', '', ''],
      ['Last Updated: March 2026', '', '', ''],
      ['Created by: INTERIORCREW Design Team', '', '', ''],
      ['', '', '', ''],
      ['For advanced features (VBA macros, automatic dropdowns):', '', '', ''],
      ['Contact technical support for customization', '', '', '']
    ];
    
    const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);
    wsInstructions['!cols'] = [{wch: 70}, {wch: 20}, {wch: 15}, {wch: 15}];
    
    XLSX.utils.book_append_sheet(wb, wsInstructions, 'Instructions');
    
    // Generate filename with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `InteriorCrew_Advanced_Estimation_Template_${timestamp}.xlsx`;
    
    // Download the file
    XLSX.writeFile(wb, filename);
    
    // Show success message
    alert('✅ Advanced Estimation Template Generated Successfully!\n\n' +
          '📋 The template includes 4 sheets:\n\n' +
          '1️⃣ ESTIMATION SHEET\n' +
          '   • Main working area with 20 product rows\n' +
          '   • Auto-calculating formulas\n' +
          '   • Material summary section\n\n' +
          '2️⃣ MASTER DATA\n' +
          '   • Product types and categories\n' +
          '   • Standard rates with brand references\n' +
          '   • Material calculation factors\n' +
          '   • Wastage guidelines\n\n' +
          '3️⃣ CALCULATION HELPER\n' +
          '   • Formula explanations\n' +
          '   • Example calculations\n' +
          '   • Pricing tiers guide\n' +
          '   • Quick estimation reference\n\n' +
          '4️⃣ INSTRUCTIONS\n' +
          '   • Complete step-by-step guide\n' +
          '   • Tips & best practices\n' +
          '   • Standard measurements\n' +
          '   • Support contact\n\n' +
          '👉 Open the "Instructions" sheet first!\n' +
          '📁 File saved as: ' + filename);
    
  } catch (error) {
    console.error('Error generating estimation template:', error);
    alert('❌ Error generating template: ' + error.message + '\n\nPlease try again or contact support.');
  }
}

// Export function for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { generateAdvancedEstimationTemplate };
}

