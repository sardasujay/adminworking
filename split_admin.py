# Script to split admin.js into modules
import re

def extract_section(content, start_marker, end_marker=None):
    """Extract content between markers"""
    pattern = f"{re.escape(start_marker)}.*?(?={re.escape(end_marker)}|$)"
    match = re.search(pattern, content, re.DOTALL)
    return match.group(0) if match else ""

# Read the admin.js file
with open(r'c:\Workspace\WebAutomation\WebInterriorV1_Chatgpt\admin.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Module mappings
modules = {
    'state.js': ['// Global variable to store estimation products'],
    'auth.js': ['// ============ AUTHENTICATION ============'],
    'navigation.js': ['// ============ NAVIGATION ============'],
    'dashboard.js': ['// ============ DASHBOARD ============'],
    'estimates.js': ['function showAddEstimate()', 'function loadEstimates()'],
    'customers.js': ['// ============ CUSTOMERS ============'],
    'managers.js': ['// ============ MANAGERS ============'],
    'projects.js': ['// ============ PROJECTS ============'],
    'settings.js': ['// ============ SETTINGS ============'],
    'utils.js': ['// ============ MODAL ============', '// ============ SORTING FUNCTIONALITY ============'],
}

print("admin.js has", content.count('\n'), "lines")
print("Starting extraction...")
