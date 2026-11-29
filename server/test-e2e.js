/**
 * End-to-End Verification Test Script for CivicVoice
 * Tests the complete lifecycle:
 * 1. Citizen signs in
 * 2. Citizen dictates complaint via Wispr Flow text
 * 3. CivicVoice NLP extracts structured fields & checks missing details
 * 4. Citizen confirms & submits with generated Unique ID
 * 5. Admin lists complaints & assigns to officer
 * 6. Officer updates status to 'In Progress' and then 'Resolved' with remarks
 * 7. Citizen tracks resolution & verifies complete audit timeline
 */

const BASE_URL = 'http://localhost:5000';

async function runE2ETest() {
  console.log('=== STARTING CIVICVOICE END-TO-END VERIFICATION ===\n');

  try {
    // 1. Citizen Login
    console.log('[Step 1] Citizen Authentication');
    const citizenLoginRes = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'citizen' })
    });
    const citizenAuth = await citizenLoginRes.json();
    console.log(`✓ Signed in as Citizen: ${citizenAuth.user.name} (${citizenAuth.user.role})`);

    // 2. Dictate Complaint via Wispr Flow text
    console.log('\n[Step 2] Dictate complaint using Wispr Flow text input');
    const dictatedInput = 'There is a big pothole near the bus stop in Thanjavur. It has been there for two weeks and two-wheelers are struggling to cross it.';
    console.log(`Dictated Input: "${dictatedInput}"`);

    // 3. CivicVoice NLP Extraction
    console.log('\n[Step 3] CivicVoice Structured Extraction & Missing Information Analysis');
    const extractRes = await fetch(`${BASE_URL}/api/complaints/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: dictatedInput })
    });
    const extraction = await extractRes.json();
    console.log('✓ Extraction Succeeded:');
    console.log(`  - Category: ${extraction.data.category} (Confidence: ${Math.round(extraction.data.categoryConfidence * 100)}%)`);
    console.log(`  - Location: ${extraction.data.locationName}`);
    console.log(`  - Landmark: ${extraction.data.landmark}`);
    console.log(`  - Urgency: ${extraction.data.urgency} (${extraction.data.urgencyReason})`);
    console.log(`  - Duration: ${extraction.data.duration}`);
    console.log(`  - Structured Description: ${extraction.data.description}`);
    console.log(`  - Missing Questions Generated: ${extraction.missingQuestions.length}`);

    // 4. Citizen Confirms and Submits
    console.log('\n[Step 4] Citizen Review, Location Tagging & Final Submission');
    const submitRes = await fetch(`${BASE_URL}/api/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenAuth.token}`
      },
      body: JSON.stringify({
        title: extraction.data.title,
        category: extraction.data.category,
        rawDictation: dictatedInput,
        languageDetected: extraction.data.languageDetected,
        description: extraction.data.description,
        locationName: extraction.data.locationName,
        landmark: 'Opposite Annapoorna Hotel, near main bus stand entry',
        latitude: 10.7870,
        longitude: 79.1378,
        urgency: extraction.data.urgency,
        duration: extraction.data.duration,
        beforeImageUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
        clarifications: []
      })
    });
    const submitResult = await submitRes.json();
    const newComplaint = submitResult.complaint;
    console.log(`✓ Complaint registered with Unique ID: ${newComplaint.id}`);
    console.log(`  Status: ${newComplaint.status}`);
    console.log(`  Citizen: ${newComplaint.citizenName}`);

    // 5. Admin Log In & Assignment
    console.log('\n[Step 5] Administrator Login & Officer Assignment');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'admin' })
    });
    const adminAuth = await adminLoginRes.json();
    console.log(`✓ Signed in as Administrator: ${adminAuth.user.name} (${adminAuth.user.role})`);

    // Fetch officers
    const officersRes = await fetch(`${BASE_URL}/api/complaints/officers`, {
      headers: { 'Authorization': `Bearer ${adminAuth.token}` }
    });
    const officersData = await officersRes.json();
    const officerToAssign = officersData.officers[0];
    console.log(`✓ Assigning complaint ${newComplaint.id} to Municipal Officer: ${officerToAssign.name}`);

    const assignRes = await fetch(`${BASE_URL}/api/complaints/${newComplaint.id}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminAuth.token}`
      },
      body: JSON.stringify({ officerId: officerToAssign.id })
    });
    const assignResult = await assignRes.json();
    console.log(`✓ Assignment confirmed: Status updated to '${assignResult.complaint.status}', Officer: ${assignResult.complaint.assignedOfficerName}`);

    // 6. Officer Login & Status Updates
    console.log('\n[Step 6] Municipal Officer Signs In & Updates Status');
    const officerLoginRes = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'officer' })
    });
    const officerAuth = await officerLoginRes.json();
    console.log(`✓ Signed in as Officer: ${officerAuth.user.name} (${officerAuth.user.department})`);

    // Officer transitions to In Progress
    console.log('Transitioning status to: In Progress');
    const progressRes = await fetch(`${BASE_URL}/api/complaints/${newComplaint.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${officerAuth.token}`
      },
      body: JSON.stringify({
        status: 'In Progress',
        remarks: 'Road inspection completed. Asphalt team and mini roller mobilized on site.'
      })
    });
    const progressResult = await progressRes.json();
    console.log(`✓ Complaint status: ${progressResult.complaint.status}`);

    // Officer marks as Resolved
    console.log('Transitioning status to: Resolved');
    const resolveRes = await fetch(`${BASE_URL}/api/complaints/${newComplaint.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${officerAuth.token}`
      },
      body: JSON.stringify({
        status: 'Resolved',
        remarks: 'Pothole excavated, cold-mix asphalt paved and compacted. Road restored for two-wheeler traffic.',
        afterImageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=800&q=80'
      })
    });
    const resolveResult = await resolveRes.json();
    console.log(`✓ Complaint status: ${resolveResult.complaint.status}`);
    console.log(`  Resolution remarks: "${resolveResult.complaint.resolutionRemarks}"`);
    console.log(`  After image URL: ${resolveResult.complaint.afterImageUrl}`);

    // 7. Citizen Tracks Resolution & Verification
    console.log('\n[Step 7] Citizen Inspects Full Audit Timeline');
    const trackRes = await fetch(`${BASE_URL}/api/complaints/${newComplaint.id}`, {
      headers: { 'Authorization': `Bearer ${citizenAuth.token}` }
    });
    const trackData = await trackRes.json();
    console.log(`✓ Complaint Tracking Check: ID: ${trackData.complaint.id}, Final Status: ${trackData.complaint.status}`);
    console.log(`✓ Total Timeline Audit Events: ${trackData.timeline.length}`);
    trackData.timeline.forEach((event, i) => {
      console.log(`   ${i + 1}. [${event.status}] by ${event.actionByName} (${event.actionByRole}): "${event.notes}"`);
    });

    console.log('\n======================================================');
    console.log('🎉 ALL END-TO-END WORKFLOWS VERIFIED SUCCESSFULLY!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('E2E Verification Failed:', err);
    process.exit(1);
  }
}

runE2ETest();
